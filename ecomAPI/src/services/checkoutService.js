// Toàn bộ tiền và tồn kho của một đơn đều được tính ở đây, từ dữ liệu trong DB.
// Client chỉ gửi lên: addressUserId, typeShipId, voucherId, note. Không tin giá / tổng tiền từ client.
import db from "../models/index";
const { Op } = require("sequelize");
const jwt = require('jsonwebtoken');
require('dotenv').config();

const ORDER_STATUS = {
    WAIT_CONFIRM: 'S3', // Chờ xác nhận
    WAIT_PICKUP: 'S4',  // Chờ lấy hàng
    SHIPPING: 'S5',     // Đang giao
    DELIVERED: 'S6',    // Đã giao
    CANCELLED: 'S7',    // Huỷ
}

class CheckoutError extends Error {
    constructor(errCode, errMessage, extra) {
        super(errMessage)
        this.errCode = errCode
        this.errMessage = errMessage
        this.extra = extra || {}
    }
}

// Tồn kho = tổng nhập (ReceiptDetails) - tổng đã đặt ở các đơn chưa huỷ
let getStock = async (productDetailSizeId, transaction) => {
    let received = await db.ReceiptDetail.sum('quantity', {
        where: { productDetailSizeId },
        transaction
    })
    const odTable = db.OrderDetail.getTableName()
    const opTable = db.OrderProduct.getTableName()
    let [rows] = await db.sequelize.query(
        `SELECT COALESCE(SUM(od.quantity), 0) AS ordered
         FROM \`${odTable}\` od
         JOIN \`${opTable}\` op ON op.id = od.orderId
         WHERE od.productId = :sizeId AND (op.statusId IS NULL OR op.statusId <> :cancelled)`,
        { replacements: { sizeId: productDetailSizeId, cancelled: ORDER_STATUS.CANCELLED }, transaction }
    )
    let ordered = rows && rows[0] ? Number(rows[0].ordered) : 0
    return (Number(received) || 0) - ordered
}

let calcDiscount = (subtotal, typeVoucher) => {
    if (!typeVoucher) return 0
    let discount
    if (typeVoucher.typeVoucher === 'percent') {
        discount = (subtotal * Number(typeVoucher.value)) / 100
        if (typeVoucher.maxValue && discount > Number(typeVoucher.maxValue)) discount = Number(typeVoucher.maxValue)
    } else {
        // Giữ đúng quy ước của frontend: voucher loại "money" giảm đúng maxValue
        discount = Number(typeVoucher.maxValue) || 0
    }
    return Math.max(0, Math.min(Math.round(discount), subtotal))
}

/**
 * Tính đơn hàng từ giỏ hàng trong DB.
 * Khi có `transaction` + `lock: true`: khoá dòng size sản phẩm và voucher (SELECT ... FOR UPDATE)
 * để 2 người đặt cùng lúc không vượt tồn kho / số lượt voucher.
 */
let buildCheckout = async (userId, input, { transaction, lock } = {}) => {
    const { addressUserId, typeShipId } = input || {}
    const voucherId = input && input.voucherId ? input.voucherId : null
    if (!userId || !addressUserId || !typeShipId) {
        throw new CheckoutError(1, 'Missing required parameter !')
    }
    const lockOpt = lock && transaction ? { lock: transaction.LOCK.UPDATE } : {}

    let address = await db.AddressUser.findOne({ where: { id: addressUserId, userId }, raw: true, transaction })
    if (!address) throw new CheckoutError(2, 'Địa chỉ giao hàng không hợp lệ')

    let typeShip = await db.TypeShip.findOne({ where: { id: typeShipId }, raw: true, transaction })
    if (!typeShip) throw new CheckoutError(2, 'Đơn vị vận chuyển không hợp lệ')

    let cart = await db.ShopCart.findAll({ where: { userId, statusId: 0 }, raw: true, transaction })
    if (!cart || cart.length === 0) throw new CheckoutError(3, 'Giỏ hàng trống')

    // Gộp theo size và sắp xếp id để khoá theo thứ tự cố định (tránh deadlock)
    let qtyBySize = {}
    for (let item of cart) {
        let q = parseInt(item.quantity, 10)
        if (!(q > 0)) continue
        qtyBySize[item.productdetailsizeId] = (qtyBySize[item.productdetailsizeId] || 0) + q
    }
    let sizeIds = Object.keys(qtyBySize).map(Number).sort((a, b) => a - b)
    if (sizeIds.length === 0) throw new CheckoutError(3, 'Giỏ hàng trống')

    let items = []
    let subtotal = 0
    for (let sizeId of sizeIds) {
        let size = await db.ProductDetailSize.findOne({ where: { id: sizeId }, raw: true, transaction, ...lockOpt })
        if (!size) throw new CheckoutError(4, 'Sản phẩm trong giỏ không còn tồn tại')
        let detail = await db.ProductDetail.findOne({ where: { id: size.productdetailId }, raw: true, transaction })
        let product = detail ? await db.Product.findOne({ where: { id: detail.productId }, raw: true, transaction }) : null
        if (!detail || !product || product.statusId !== 'S1') {
            throw new CheckoutError(4, 'Có sản phẩm trong giỏ đã ngừng bán')
        }
        if (detail.saleEnabled === false || detail.saleEnabled === 0) {
            throw new CheckoutError(4, `"${product.name} | ${detail.nameDetail}" chỉ cho thuê, không bán`)
        }
        let quantity = qtyBySize[sizeId]
        let stock = await getStock(sizeId, transaction)
        if (quantity > stock) {
            throw new CheckoutError(5, `"${product.name}" chỉ còn ${Math.max(stock, 0)} sản phẩm`, { productDetailSizeId: sizeId, stock })
        }
        let unitPrice = Number(detail.discountPrice)
        items.push({
            productId: sizeId, // OrderDetails.productId thực chất là id của ProductDetailSize
            quantity,
            realPrice: unitPrice,
            name: `${product.name} | ${detail.nameDetail}`,
        })
        subtotal += unitPrice * quantity
    }

    let discount = 0
    let voucherUsedRow = null
    if (voucherId) {
        voucherUsedRow = await db.VoucherUsed.findOne({
            where: { voucherId, userId, status: { [Op.or]: [0, null] } },
            raw: true, transaction
        })
        if (!voucherUsedRow) throw new CheckoutError(6, 'Bạn chưa lưu voucher này hoặc đã dùng rồi')
        let voucher = await db.Voucher.findOne({ where: { id: voucherId }, raw: true, transaction, ...lockOpt })
        if (!voucher) throw new CheckoutError(6, 'Voucher không tồn tại')
        let now = Date.now()
        if (now < Number(voucher.fromDate) || now > Number(voucher.toDate)) {
            throw new CheckoutError(6, 'Voucher chưa đến hạn hoặc đã hết hạn')
        }
        let used = await db.VoucherUsed.count({ where: { voucherId, status: 1 }, transaction })
        if (voucher.amount && used >= Number(voucher.amount)) throw new CheckoutError(6, 'Voucher đã hết lượt sử dụng')
        let typeVoucher = await db.TypeVoucher.findOne({ where: { id: voucher.typeVoucherId }, raw: true, transaction })
        if (!typeVoucher) throw new CheckoutError(6, 'Voucher không hợp lệ')
        if (typeVoucher.minValue && subtotal < Number(typeVoucher.minValue)) {
            throw new CheckoutError(6, 'Đơn hàng chưa đạt giá trị tối thiểu để dùng voucher')
        }
        discount = calcDiscount(subtotal, typeVoucher)
    }

    let shipFee = Number(typeShip.price) || 0
    let total = subtotal - discount + shipFee

    return {
        userId,
        addressUserId: address.id,
        typeShipId: typeShip.id,
        voucherId: voucherId || null,
        voucherUsedId: voucherUsedRow ? voucherUsedRow.id : null,
        note: input.note ? String(input.note).slice(0, 255) : '',
        items, subtotal, discount, shipFee, total,
    }
}

/**
 * Tạo đơn trong 1 transaction: tính lại giá + khoá tồn kho, tạo OrderProduct + OrderDetail,
 * xoá giỏ, đánh dấu voucher đã dùng. Lỗi ở bất kỳ bước nào thì rollback hết.
 * `expectedTotal` (nếu có): tổng tiền đã thanh toán qua cổng, phải khớp với tổng tính lại.
 */
let placeOrder = async (userId, input, { isPaymentOnlien = 0, paymentRef = null, expectedTotal = null } = {}) => {
    return db.sequelize.transaction(async (transaction) => {
        if (paymentRef) {
            let existed = await db.OrderProduct.findOne({ where: { paymentRef }, raw: true, transaction })
            if (existed) throw new CheckoutError(7, 'Giao dịch này đã được dùng để tạo đơn', { orderId: existed.id })
        }
        let checkout = await buildCheckout(userId, input, { transaction, lock: true })
        if (expectedTotal !== null && Math.round(checkout.total) !== Math.round(expectedTotal)) {
            throw new CheckoutError(8, 'Số tiền đã thanh toán không khớp với đơn hàng hiện tại. Vui lòng liên hệ shop để được hỗ trợ.', {
                paid: expectedTotal, total: checkout.total
            })
        }
        let order = await db.OrderProduct.create({
            addressUserId: checkout.addressUserId,
            isPaymentOnlien: isPaymentOnlien ? 1 : 0,
            statusId: ORDER_STATUS.WAIT_CONFIRM,
            typeShipId: checkout.typeShipId,
            voucherId: checkout.voucherId,
            note: checkout.note,
            paymentRef: paymentRef,
        }, { transaction })

        await db.OrderDetail.bulkCreate(checkout.items.map(i => ({
            orderId: order.id,
            productId: i.productId,
            quantity: i.quantity,
            realPrice: i.realPrice,
        })), { transaction })

        await db.ShopCart.destroy({ where: { userId, statusId: 0 }, transaction })

        if (checkout.voucherUsedId) {
            await db.VoucherUsed.update({ status: 1 }, { where: { id: checkout.voucherUsedId }, transaction })
        }
        return { orderId: order.id, total: checkout.total }
    })
}

// ---- Checkout token: "đóng dấu" thông tin đơn + số tiền phải trả trước khi chuyển sang cổng thanh toán ----
let signCheckoutToken = (payload) => {
    return jwt.sign({ ...payload, typ: 'checkout' }, process.env.JWT_SECRET, { expiresIn: '30m' })
}
let verifyCheckoutToken = (token, userId) => {
    let payload
    try {
        payload = jwt.verify(token, process.env.JWT_SECRET)
    } catch (e) {
        throw new CheckoutError(9, 'Phiên thanh toán không hợp lệ hoặc đã hết hạn')
    }
    if (payload.typ !== 'checkout' || String(payload.userId) !== String(userId)) {
        throw new CheckoutError(9, 'Phiên thanh toán không hợp lệ')
    }
    return payload
}

let toErrorResponse = (error) => {
    if (error instanceof CheckoutError) {
        return { errCode: error.errCode, errMessage: error.errMessage, ...error.extra }
    }
    if (error && error.name === 'SequelizeUniqueConstraintError') {
        return { errCode: 7, errMessage: 'Giao dịch này đã được dùng để tạo đơn' }
    }
    throw error
}

module.exports = {
    ORDER_STATUS,
    CheckoutError,
    getStock,
    calcDiscount,
    buildCheckout,
    placeOrder,
    signCheckoutToken,
    verifyCheckoutToken,
    toErrorResponse,
}
