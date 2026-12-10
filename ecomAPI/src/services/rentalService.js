// Cho thuê váy: lịch trống, báo giá, đặt thuê, trả đồ và tất toán cọc.
// Mỗi size có `rentQuantity` bộ dành cho thuê (tách riêng hàng bán).
// Một đơn thuê giữ đồ từ startDate đến endDate + RENTAL_BUFFER_DAYS (ngày giặt/kiểm tra đồ).
import db from "../models/index";
import { v4 as uuidv4 } from 'uuid';
import checkoutService from './checkoutService';
import orderService from './orderService';
const { Op } = require("sequelize");
require('dotenv').config();

const { CheckoutError, signCheckoutToken, verifyCheckoutToken, toErrorResponse } = checkoutService

const RENTAL_STATUS = {
    PENDING: 'B1',   // Chờ xác nhận
    CONFIRMED: 'B2', // Đã xác nhận
    RENTING: 'B3',   // Đang thuê (đã giao đồ)
    RETURNED: 'B4',  // Đã trả + tất toán cọc
    CANCELLED: 'B5', // Đã huỷ
}
const ACTIVE_STATUSES = [RENTAL_STATUS.PENDING, RENTAL_STATUS.CONFIRMED, RENTAL_STATUS.RENTING]
const STATUS_LABEL = { B1: 'Chờ xác nhận', B2: 'Đã xác nhận', B3: 'Đang thuê', B4: 'Đã trả', B5: 'Đã huỷ' }

const bufferDays = () => {
    const n = parseInt(process.env.RENTAL_BUFFER_DAYS, 10)
    return Number.isFinite(n) && n >= 0 ? n : 1
}
const freeShipMinQty = () => {
    const n = parseInt(process.env.RENTAL_FREE_SHIP_MIN_QTY, 10)
    return Number.isFinite(n) && n > 0 ? n : 2
}
const DEFAULT_MIN_DAYS = 1
const DEFAULT_MAX_DAYS = 14
const MAX_ADVANCE_DAYS = 180 // đặt trước tối đa 6 tháng

// ---- Ngày dạng 'YYYY-MM-DD', tính theo UTC để không lệch múi giờ ----
const DAY = 86400000
const isDateStr = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + 'T00:00:00Z'))
const toMs = (s) => Date.parse(s + 'T00:00:00Z')
const fromMs = (ms) => new Date(ms).toISOString().slice(0, 10)
const addDays = (s, n) => fromMs(toMs(s) + n * DAY)
const diffDays = (a, b) => Math.round((toMs(b) - toMs(a)) / DAY)
// "Hôm nay" theo giờ Việt Nam
const todayVN = () => fromMs(Date.now() + 7 * 3600000)

/**
 * Số bộ đã bị giữ theo từng ngày trong [from, to] của 1 size.
 * Đơn chưa huỷ/chưa trả giữ đồ từ startDate tới endDate + buffer.
 * Đơn đang thuê mà quá hạn trả thì vẫn giữ đồ tới hôm nay + buffer.
 */
let getReservedByDay = async (sizeId, from, to, { transaction, excludeId } = {}) => {
    const buf = bufferDays()
    const today = todayVN()
    let where = {
        productDetailSizeId: sizeId,
        statusId: { [Op.in]: ACTIVE_STATUSES },
        startDate: { [Op.lte]: to },
    }
    if (excludeId) where.id = { [Op.ne]: excludeId }
    const rows = await db.RentalBooking.findAll({ where, raw: true, transaction })
    const span = diffDays(from, to)
    const counts = new Array(span + 1).fill(0)
    rows.forEach(b => {
        let holdUntil = addDays(b.endDate, buf)
        if (b.statusId === RENTAL_STATUS.RENTING && b.endDate < today) holdUntil = addDays(today, buf)
        if (holdUntil < from) return
        const s = Math.max(0, diffDays(from, b.startDate))
        const e = Math.min(span, diffDays(from, holdUntil))
        for (let i = s; i <= e; i++) counts[i] += Number(b.quantity) || 0
    })
    return counts
}

let loadRentable = async (sizeId, transaction, lock) => {
    const size = await db.ProductDetailSize.findOne({
        where: { id: sizeId }, raw: true, transaction,
        ...(lock && transaction ? { lock: transaction.LOCK.UPDATE } : {})
    })
    if (!size) throw new CheckoutError(4, 'Size không tồn tại')
    const detail = await db.ProductDetail.findOne({ where: { id: size.productdetailId }, raw: true, transaction })
    const product = detail ? await db.Product.findOne({ where: { id: detail.productId }, raw: true, transaction }) : null
    if (!detail || !product || product.statusId !== 'S1') throw new CheckoutError(4, 'Sản phẩm đã ngừng kinh doanh')
    if (!detail.rentEnabled || !(Number(detail.rentPricePerDay) > 0)) throw new CheckoutError(4, 'Mẫu này không cho thuê')
    if (!(Number(size.rentQuantity) > 0)) throw new CheckoutError(4, 'Size này không có đồ cho thuê')
    return { size, detail, product }
}

let validateDates = (detail, startDate, endDate) => {
    if (!isDateStr(startDate) || !isDateStr(endDate)) throw new CheckoutError(1, 'Ngày nhận / ngày trả không hợp lệ')
    const today = todayVN()
    if (startDate < today) throw new CheckoutError(2, 'Ngày nhận đồ phải từ hôm nay trở đi')
    if (diffDays(today, startDate) > MAX_ADVANCE_DAYS) throw new CheckoutError(2, `Chỉ đặt trước tối đa ${MAX_ADVANCE_DAYS} ngày`)
    if (endDate < startDate) throw new CheckoutError(2, 'Ngày trả phải sau ngày nhận')
    // Nhận và trả cùng ngày tính là 1 ngày
    const days = Math.max(1, diffDays(startDate, endDate))
    const min = Number(detail.minRentDays) || DEFAULT_MIN_DAYS
    const max = Number(detail.maxRentDays) || DEFAULT_MAX_DAYS
    if (days < min) throw new CheckoutError(2, `Thuê tối thiểu ${min} ngày`)
    if (days > max) throw new CheckoutError(2, `Thuê tối đa ${max} ngày`)
    return days
}

/**
 * Báo giá + kiểm tra còn đồ. Mọi số tiền do server tính.
 * input: { productDetailSizeId, quantity, startDate, endDate, addressUserId?, typeShipId?, note? }
 */
let buildRentalQuote = async (userId, input, { transaction, lock, excludeId } = {}) => {
    const sizeId = input && input.productDetailSizeId
    const quantity = parseInt(input && input.quantity, 10) || 1
    if (!sizeId) throw new CheckoutError(1, 'Missing required parameter !')
    if (quantity < 1 || quantity > 10) throw new CheckoutError(2, 'Số lượng thuê không hợp lệ')

    const { size, detail, product } = await loadRentable(sizeId, transaction, lock)
    const days = validateDates(detail, input.startDate, input.endDate)

    const counts = await getReservedByDay(sizeId, input.startDate, addDays(input.endDate, bufferDays()), { transaction, excludeId })
    const maxReserved = counts.reduce((m, c) => Math.max(m, c), 0)
    const available = Number(size.rentQuantity) - maxReserved
    if (quantity > available) {
        throw new CheckoutError(5, available > 0
            ? `Khoảng ngày này chỉ còn ${available} bộ size này`
            : 'Khoảng ngày này đã hết đồ size này, hãy chọn ngày khác', { available: Math.max(0, available) })
    }

    let shipFee = 0, addressUserId = null, typeShipId = null
    if (userId && input.addressUserId) {
        const address = await db.AddressUser.findOne({ where: { id: input.addressUserId, userId }, raw: true, transaction })
        if (!address) throw new CheckoutError(2, 'Địa chỉ giao hàng không hợp lệ')
        addressUserId = address.id
    }
    if (input.typeShipId) {
        const ship = await db.TypeShip.findOne({ where: { id: input.typeShipId }, raw: true, transaction })
        if (!ship) throw new CheckoutError(2, 'Đơn vị vận chuyển không hợp lệ')
        if (!addressUserId) throw new CheckoutError(2, 'Chọn địa chỉ để giao đồ, hoặc bỏ vận chuyển để nhận tại shop')
        typeShipId = ship.id
        shipFee = Number(ship.price) || 0
    }
    // Nội quy: thuê từ RENTAL_FREE_SHIP_MIN_QTY bộ (mặc định 2) được miễn phí ship
    const freeShip = typeShipId && quantity >= freeShipMinQty()
    if (freeShip) shipFee = 0

    const pricePerDay = Number(detail.rentPricePerDay)
    const rentTotal = pricePerDay * days * quantity
    const deposit = (Number(detail.rentDeposit) || 0) * quantity
    return {
        productDetailSizeId: size.id,
        productName: `${product.name} | ${detail.nameDetail}`,
        quantity, startDate: input.startDate, endDate: input.endDate, days,
        pricePerDay, rentTotal, deposit, shipFee, freeShip: !!freeShip,
        total: rentTotal + deposit + shipFee,
        lateFeePerDay: Number(detail.lateFeePerDay) || 0,
        available,
        addressUserId, typeShipId,
        note: input.note ? String(input.note).slice(0, 255) : '',
    }
}

let pickRentalInput = (data) => ({
    productDetailSizeId: data.productDetailSizeId,
    quantity: data.quantity,
    startDate: data.startDate,
    endDate: data.endDate,
    addressUserId: data.addressUserId || null,
    typeShipId: data.typeShipId || null,
    note: data.note || '',
})

// Tạo đơn thuê trong transaction, khoá dòng size để 2 người không đặt trùng bộ cuối cùng
let placeRental = async (userId, input, { isPaymentOnline = 0, paymentRef = null, expectedTotal = null } = {}) => {
    return db.sequelize.transaction(async (transaction) => {
        if (paymentRef) {
            const existed = await db.RentalBooking.findOne({ where: { paymentRef }, raw: true, transaction })
            if (existed) throw new CheckoutError(7, 'Giao dịch này đã được dùng để tạo đơn thuê', { bookingId: existed.id })
        }
        const q = await buildRentalQuote(userId, input, { transaction, lock: true })
        if (expectedTotal !== null && Math.round(q.total) !== Math.round(expectedTotal)) {
            throw new CheckoutError(8, 'Số tiền đã thanh toán không khớp với đơn thuê. Vui lòng liên hệ shop để được hỗ trợ.', {
                paid: expectedTotal, total: q.total
            })
        }
        const booking = await db.RentalBooking.create({
            code: 'RT' + Date.now().toString(36).toUpperCase() + uuidv4().slice(0, 4).toUpperCase(),
            userId,
            addressUserId: q.addressUserId,
            typeShipId: q.typeShipId,
            productDetailSizeId: q.productDetailSizeId,
            quantity: q.quantity,
            startDate: q.startDate,
            endDate: q.endDate,
            days: q.days,
            pricePerDay: q.pricePerDay,
            rentTotal: q.rentTotal,
            deposit: q.deposit,
            shipFee: q.shipFee,
            total: q.total,
            lateFeePerDay: q.lateFeePerDay,
            statusId: RENTAL_STATUS.PENDING,
            isPaymentOnline: isPaymentOnline ? 1 : 0,
            paymentRef,
            note: q.note,
        }, { transaction })
        return { bookingId: booking.id, code: booking.code, total: q.total }
    })
}

// ===================== API cho khách =====================

// Thông số chung để trang Nội quy hiển thị đúng với logic tính tiền
let getRentalPolicy = () => ({
    errCode: 0,
    data: {
        bufferDays: bufferDays(),
        defaultMinDays: DEFAULT_MIN_DAYS,
        defaultMaxDays: DEFAULT_MAX_DAYS,
        maxAdvanceDays: MAX_ADVANCE_DAYS,
        overdueReminderDays: 7,
        freeShipMinQty: freeShipMinQty(),
    }
})

// Lịch trống của 1 size trong N ngày tới (để frontend tô ngày đã kín)
let getAvailability = async (query) => {
    try {
        const sizeId = query.productDetailSizeId
        const { size, detail } = await loadRentable(sizeId)
        const from = isDateStr(query.from) && query.from >= todayVN() ? query.from : todayVN()
        const n = Math.min(Math.max(parseInt(query.days, 10) || 60, 1), MAX_ADVANCE_DAYS)
        const to = addDays(from, n - 1)
        const counts = await getReservedByDay(sizeId, from, to)
        const total = Number(size.rentQuantity)
        return {
            errCode: 0,
            data: {
                rentQuantity: total,
                bufferDays: bufferDays(),
                pricePerDay: Number(detail.rentPricePerDay),
                deposit: Number(detail.rentDeposit) || 0,
                lateFeePerDay: Number(detail.lateFeePerDay) || 0,
                minRentDays: Number(detail.minRentDays) || DEFAULT_MIN_DAYS,
                maxRentDays: Number(detail.maxRentDays) || DEFAULT_MAX_DAYS,
                days: counts.map((c, i) => ({ date: addDays(from, i), available: Math.max(0, total - c) })),
            }
        }
    } catch (error) {
        return toErrorResponse(error)
    }
}

let quoteRental = async (userId, data) => {
    try {
        const q = await buildRentalQuote(userId, pickRentalInput(data))
        return { errCode: 0, data: q }
    } catch (error) {
        return toErrorResponse(error)
    }
}

// Đặt thuê, trả tiền khi nhận đồ
let createRental = async (userId, data) => {
    try {
        const r = await placeRental(userId, pickRentalInput(data), { isPaymentOnline: 0 })
        return { errCode: 0, errMessage: 'ok', ...r }
    } catch (error) {
        return toErrorResponse(error)
    }
}

// Đặt thuê + thanh toán VNPay (trả trước tiền thuê + cọc + ship)
let createRentalVnpay = async (req) => {
    try {
        const userId = req.user.id
        const input = pickRentalInput(req.body)
        const q = await buildRentalQuote(userId, input)
        const txnRef = 'R' + uuidv4().replace(/-/g, '')
        const link = orderService.buildVnpayLink(req, { amount: q.total, txnRef, orderInfo: `Thue vay ${txnRef}` })
        return {
            errCode: 200,
            link,
            amount: q.total,
            checkoutToken: signCheckoutToken({ method: 'vnpay-rental', userId, input, txnRef, totalVND: q.total })
        }
    } catch (error) {
        return toErrorResponse(error)
    }
}

let confirmRentalVnpay = async (userId, data) => {
    try {
        const r = orderService.verifyVnpayReturn(data.vnpParams || {})
        if (!r.ok) return { errCode: r.errCode, errMessage: r.errMessage }
        const session = verifyCheckoutToken(data.checkoutToken, userId)
        if (session.method !== 'vnpay-rental' || session.txnRef !== r.txnRef) {
            return { errCode: 9, errMessage: 'Phiên thanh toán không khớp giao dịch' }
        }
        if (Math.round(r.amount) !== Math.round(session.totalVND)) {
            return { errCode: 8, errMessage: 'Số tiền thanh toán không khớp' }
        }
        const result = await placeRental(userId, session.input, {
            isPaymentOnline: 1, paymentRef: r.txnRef, expectedTotal: r.amount
        })
        return { errCode: 0, errMessage: 'ok', ...result }
    } catch (error) {
        return toErrorResponse(error)
    }
}

let attachInfo = async (rows) => {
    for (const b of rows) {
        b.statusLabel = STATUS_LABEL[b.statusId] || b.statusId
        const size = await db.ProductDetailSize.findOne({
            where: { id: b.productDetailSizeId },
            include: [{ model: db.Allcode, as: 'sizeData' }],
            raw: true, nest: true
        })
        b.sizeLabel = size && size.sizeData ? size.sizeData.value : ''
        const detail = size ? await db.ProductDetail.findOne({ where: { id: size.productdetailId }, raw: true }) : null
        const product = detail ? await db.Product.findOne({ where: { id: detail.productId }, raw: true }) : null
        b.productName = product ? `${product.name} | ${detail.nameDetail}` : ''
        b.productId = product ? product.id : null
        const img = detail ? await db.ProductImage.findOne({ where: { productdetailId: detail.id }, raw: true }) : null
        b.image = img && img.image ? Buffer.from(img.image, 'base64').toString('binary') : null
        b.addressUser = b.addressUserId ? await db.AddressUser.findOne({ where: { id: b.addressUserId }, raw: true }) : null
    }
    return rows
}

let getMyRentals = async (userId) => {
    const rows = await db.RentalBooking.findAll({ where: { userId }, order: [['createdAt', 'DESC']], raw: true })
    return { errCode: 0, data: await attachInfo(rows) }
}

let cancelMyRental = async (userId, data) => {
    const b = await db.RentalBooking.findOne({ where: { id: data.id, userId }, raw: false })
    if (!b) return { errCode: 2, errMessage: 'Không tìm thấy đơn thuê' }
    if (b.statusId !== RENTAL_STATUS.PENDING) return { errCode: 3, errMessage: 'Chỉ huỷ được đơn đang chờ xác nhận. Đơn đã xác nhận vui lòng liên hệ shop.' }
    b.statusId = RENTAL_STATUS.CANCELLED
    Object.assign(b, refundOnCancel(b))
    await b.save()
    return {
        errCode: 0, errMessage: 'ok',
        refundNote: b.isPaymentOnline ? 'Đơn đã thanh toán online, shop sẽ hoàn tiền cho bạn trong vài ngày làm việc.' : undefined
    }
}

// ===================== API cho admin / saler =====================
let getAllRentals = async (query) => {
    let where = {}
    if (query.statusId && query.statusId !== 'ALL') where.statusId = query.statusId
    if (query.refund === 'PENDING') where.refundStatus = 'PENDING'
    if (query.date && isDateStr(query.date)) {
        // đơn có nhận hoặc trả đồ trong ngày này
        where[Op.or] = [{ startDate: query.date }, { endDate: query.date }]
    }
    let options = { where, order: [['startDate', 'ASC'], ['id', 'DESC']], raw: true }
    if (query.limit) {
        options.limit = Math.min(parseInt(query.limit, 10) || 20, 100)
        options.offset = parseInt(query.offset, 10) || 0
    }
    const res = await db.RentalBooking.findAndCountAll(options)
    const rows = await attachInfo(res.rows)
    for (const b of rows) {
        b.userData = await db.User.findOne({ where: { id: b.userId }, attributes: ['id', 'email', 'firstName', 'lastName', 'phonenumber'], raw: true })
    }
    return { errCode: 0, data: rows, count: res.count }
}

const ADMIN_TRANSITIONS = {
    B1: ['B2', 'B5'],
    B2: ['B3', 'B5'],
    B3: ['B4'],
}

/**
 * Admin đổi trạng thái. Khi trả đồ (B3 -> B4) truyền thêm:
 *   returnedAt (YYYY-MM-DD, mặc định hôm nay), damageFee (phí hư hỏng), adminNote
 * Server tự tính số ngày trễ, phí trễ, cọc hoàn lại hoặc tiền khách phải trả thêm.
 */
let updateRentalStatus = async (data) => {
    if (!data.id || !data.statusId) return { errCode: 1, errMessage: 'Missing required parameter !' }
    const b = await db.RentalBooking.findOne({ where: { id: data.id }, raw: false })
    if (!b) return { errCode: 2, errMessage: 'Không tìm thấy đơn thuê' }
    const allowed = ADMIN_TRANSITIONS[b.statusId] || []
    if (!allowed.includes(data.statusId)) return { errCode: 3, errMessage: 'Không thể chuyển đơn thuê sang trạng thái này' }

    if (data.statusId === RENTAL_STATUS.RETURNED) {
        const returnedAt = isDateStr(data.returnedAt) ? data.returnedAt : todayVN()
        if (returnedAt < b.startDate) return { errCode: 2, errMessage: 'Ngày trả không thể trước ngày nhận' }
        const damageFee = Math.max(0, Math.round(Number(data.damageFee) || 0))
        const s = settleRental(b, returnedAt, damageFee)
        Object.assign(b, s, { returnedAt, damageFee })
        // Cọc đã thu (online hoặc khi nhận đồ) -> chờ hoàn phần còn lại
        Object.assign(b, s.depositRefund > 0
            ? { refundStatus: 'PENDING', refundAmount: s.depositRefund }
            : { refundStatus: 'NONE', refundAmount: 0 })
    }
    if (data.statusId === RENTAL_STATUS.CANCELLED) {
        Object.assign(b, refundOnCancel(b))
    }
    if (data.adminNote !== undefined) b.adminNote = String(data.adminNote).slice(0, 255)
    b.statusId = data.statusId
    await b.save()
    return { errCode: 0, errMessage: 'ok', data: b.get({ plain: true }) }
}

/**
 * Thống kê cho thuê N tháng gần nhất (theo tháng của ngày nhận đồ).
 * - Doanh thu thuê: tiền thuê của đơn đã giao đồ (B3) hoặc đã trả (B4)
 * - Phí phát sinh: phí trễ + phí hư hỏng của đơn đã trả
 * - Cọc đang giữ: cọc của đơn đang thuê + đơn đã thanh toán online chưa giao
 * - Chờ hoàn: tổng các khoản refundStatus = PENDING
 */
let getRentalStats = async (query = {}) => {
    const months = Math.min(Math.max(parseInt(query.months, 10) || 6, 1), 24)
    const today = todayVN()
    const firstMonth = (() => {
        const d = new Date(today + 'T00:00:00Z')
        d.setUTCDate(1)
        d.setUTCMonth(d.getUTCMonth() - (months - 1))
        return d.toISOString().slice(0, 10)
    })()
    const rows = await db.RentalBooking.findAll({ raw: true })
    const monthKeys = []
    {
        const d = new Date(firstMonth + 'T00:00:00Z')
        for (let i = 0; i < months; i++) {
            monthKeys.push(d.toISOString().slice(0, 7))
            d.setUTCMonth(d.getUTCMonth() + 1)
        }
    }
    const byMonth = Object.fromEntries(monthKeys.map(k => [k, { month: k, bookings: 0, rentRevenue: 0, fees: 0, cancelled: 0 }]))
    const byStatus = { B1: 0, B2: 0, B3: 0, B4: 0, B5: 0 }
    let depositHeld = 0, pendingRefund = 0, overdue = 0
    const bySize = {}

    rows.forEach(b => {
        byStatus[b.statusId] = (byStatus[b.statusId] || 0) + 1
        if (b.refundStatus === 'PENDING') pendingRefund += Number(b.refundAmount) || 0
        if (b.statusId === RENTAL_STATUS.RENTING || (b.statusId === RENTAL_STATUS.CONFIRMED && Number(b.isPaymentOnline) === 1)
            || (b.statusId === RENTAL_STATUS.PENDING && Number(b.isPaymentOnline) === 1)) {
            depositHeld += Number(b.deposit) || 0
        }
        if (b.statusId === RENTAL_STATUS.RENTING && b.endDate < today) overdue++
        const key = String(b.startDate).slice(0, 7)
        const m = byMonth[key]
        if (!m) return
        if (b.statusId === RENTAL_STATUS.CANCELLED) { m.cancelled++; return }
        m.bookings++
        if (b.statusId === RENTAL_STATUS.RENTING || b.statusId === RENTAL_STATUS.RETURNED) {
            m.rentRevenue += Number(b.rentTotal) || 0
            bySize[b.productDetailSizeId] = bySize[b.productDetailSizeId] || { count: 0, revenue: 0 }
            bySize[b.productDetailSizeId].count++
            bySize[b.productDetailSizeId].revenue += Number(b.rentTotal) || 0
        }
        if (b.statusId === RENTAL_STATUS.RETURNED) m.fees += (Number(b.lateFee) || 0) + (Number(b.damageFee) || 0)
    })

    // Top mẫu được thuê nhiều nhất (gộp theo loại sản phẩm)
    const byDetail = {}
    for (const [sizeId, v] of Object.entries(bySize)) {
        const size = await db.ProductDetailSize.findOne({ where: { id: sizeId }, raw: true })
        if (!size) continue
        const k = size.productdetailId
        byDetail[k] = byDetail[k] || { productDetailId: k, count: 0, revenue: 0 }
        byDetail[k].count += v.count
        byDetail[k].revenue += v.revenue
    }
    const top = Object.values(byDetail).sort((a, b) => b.count - a.count || b.revenue - a.revenue).slice(0, 5)
    for (const t of top) {
        const detail = await db.ProductDetail.findOne({ where: { id: t.productDetailId }, raw: true })
        const product = detail ? await db.Product.findOne({ where: { id: detail.productId }, raw: true }) : null
        t.name = product ? `${product.name} | ${detail.nameDetail}` : `#${t.productDetailId}`
    }

    const series = monthKeys.map(k => byMonth[k])
    return {
        errCode: 0,
        data: {
            months: series,
            totals: {
                rentRevenue: series.reduce((a, m) => a + m.rentRevenue, 0),
                fees: series.reduce((a, m) => a + m.fees, 0),
                bookings: series.reduce((a, m) => a + m.bookings, 0),
                cancelled: series.reduce((a, m) => a + m.cancelled, 0),
            },
            byStatus, depositHeld, pendingRefund, overdue, top,
        }
    }
}

// Huỷ đơn: đã trả online thì phải hoàn toàn bộ, trả sau thì không có gì để hoàn
let refundOnCancel = (b) => (Number(b.isPaymentOnline) === 1
    ? { refundStatus: 'PENDING', refundAmount: Number(b.total) || 0 }
    : { refundStatus: 'NONE', refundAmount: 0 })

/**
 * Admin xác nhận đã hoàn tiền / hoàn cọc cho khách (chuyển khoản, tiền mặt…).
 * amount: số tiền thực hoàn (mặc định = refundAmount), note: ghi chú (mã giao dịch…)
 */
let markRefunded = async (data) => {
    if (!data.id) return { errCode: 1, errMessage: 'Missing required parameter !' }
    const b = await db.RentalBooking.findOne({ where: { id: data.id }, raw: false })
    if (!b) return { errCode: 2, errMessage: 'Không tìm thấy đơn thuê' }
    if (b.refundStatus !== 'PENDING') return { errCode: 3, errMessage: 'Đơn này không có khoản chờ hoàn' }
    let amount = data.amount === undefined || data.amount === '' ? Number(b.refundAmount) : Math.round(Number(data.amount))
    if (!Number.isFinite(amount) || amount < 0) return { errCode: 2, errMessage: 'Số tiền hoàn không hợp lệ' }
    // Không cho hoàn quá số khách đã trả
    if (amount > Number(b.total || 0)) return { errCode: 2, errMessage: 'Số tiền hoàn lớn hơn số khách đã trả' }
    b.refundStatus = 'DONE'
    b.refundAmount = amount
    b.refundedAt = todayVN()
    if (data.note !== undefined) b.refundNote = String(data.note).slice(0, 255)
    await b.save()
    return { errCode: 0, errMessage: 'ok', data: b.get({ plain: true }) }
}

// Tính phí trễ + hoàn cọc
let settleRental = (b, returnedAt, damageFee) => {
    const lateDays = Math.max(0, diffDays(b.endDate, returnedAt))
    const lateFee = lateDays * (Number(b.lateFeePerDay) || 0) * (Number(b.quantity) || 1)
    const charges = lateFee + damageFee
    const deposit = Number(b.deposit) || 0
    return {
        lateDays,
        lateFee,
        depositRefund: Math.max(0, deposit - charges),
        extraCharge: Math.max(0, charges - deposit),
    }
}

module.exports = {
    RENTAL_STATUS,
    STATUS_LABEL,
    getReservedByDay,
    buildRentalQuote,
    settleRental,
    getAvailability,
    quoteRental,
    createRental,
    createRentalVnpay,
    confirmRentalVnpay,
    getMyRentals,
    cancelMyRental,
    getAllRentals,
    updateRentalStatus,
    markRefunded,
    refundOnCancel,
    getRentalStats,
    getRentalPolicy,
    _date: { addDays, diffDays, todayVN },
}
