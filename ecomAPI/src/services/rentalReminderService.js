// Gửi email nhắc trả váy:
//  - Trước 1 ngày: đơn đã xác nhận / đang thuê có hạn trả là ngày mai (gửi 1 lần)
//  - Quá hạn: đơn đang thuê đã qua hạn trả (mỗi ngày tối đa 1 mail, dừng sau MAX_OVERDUE_DAYS)
// Chạy định kỳ trong server (xem server.js). Ghi lại ngày đã gửi để không gửi trùng.
import db from "../models/index";
import emailService from './emailService';
import rentalService from './rentalService';
const { Op } = require("sequelize");

const MAX_OVERDUE_DAYS = 7
const { addDays, diffDays, todayVN } = rentalService._date

let loadBookingInfo = async (b) => {
    const user = await db.User.findOne({ where: { id: b.userId }, attributes: ['email', 'firstName', 'lastName'], raw: true })
    const size = await db.ProductDetailSize.findOne({ where: { id: b.productDetailSizeId }, include: [{ model: db.Allcode, as: 'sizeData' }], raw: true, nest: true })
    const detail = size ? await db.ProductDetail.findOne({ where: { id: size.productdetailId }, raw: true }) : null
    const product = detail ? await db.Product.findOne({ where: { id: detail.productId }, raw: true }) : null
    return {
        user,
        booking: {
            ...b,
            productName: product ? `${product.name} | ${detail.nameDetail}` : 'Trang phục',
            sizeLabel: size && size.sizeData ? size.sizeData.value : '',
        }
    }
}

let fullName = (u) => u ? `${u.firstName || ''} ${u.lastName || ''}`.trim() : ''

/**
 * @param today 'YYYY-MM-DD' theo giờ VN (để test truyền vào)
 * @param send  hàm gửi mail (mặc định emailService.sendRentalEmail)
 */
let runRentalReminders = async ({ today = todayVN(), send = emailService.sendRentalEmail, logger = console } = {}) => {
    const result = { due: 0, overdue: 0, failed: 0 }
    const tomorrow = addDays(today, 1)

    const dueList = await db.RentalBooking.findAll({
        where: { statusId: { [Op.in]: ['B2', 'B3'] }, endDate: tomorrow, dueReminderSentAt: null },
        raw: true,
    })
    for (const b of dueList) {
        try {
            const { user, booking } = await loadBookingInfo(b)
            if (user && user.email && await send('rental-due', { to: user.email, name: fullName(user), booking })) result.due++
            // Đánh dấu dù không có email để khỏi thử lại liên tục
            await db.RentalBooking.update({ dueReminderSentAt: today }, { where: { id: b.id } })
        } catch (e) {
            result.failed++
            logger.warn(`[reminder] Gửi nhắc trả đơn ${b.code} lỗi: ${e.message}`)
        }
    }

    const overdueList = await db.RentalBooking.findAll({
        where: {
            statusId: 'B3',
            endDate: { [Op.lt]: today, [Op.gte]: addDays(today, -MAX_OVERDUE_DAYS) },
            [Op.or]: [{ overdueNotifiedOn: null }, { overdueNotifiedOn: { [Op.lt]: today } }],
        },
        raw: true,
    })
    for (const b of overdueList) {
        try {
            const lateDays = diffDays(b.endDate, today)
            const lateFeeSoFar = lateDays * (Number(b.lateFeePerDay) || 0) * (Number(b.quantity) || 1)
            const { user, booking } = await loadBookingInfo(b)
            if (user && user.email && await send('rental-overdue', { to: user.email, name: fullName(user), booking, lateDays, lateFeeSoFar })) result.overdue++
            await db.RentalBooking.update({ overdueNotifiedOn: today }, { where: { id: b.id } })
        } catch (e) {
            result.failed++
            logger.warn(`[reminder] Gửi mail quá hạn đơn ${b.code} lỗi: ${e.message}`)
        }
    }
    if (result.due || result.overdue || result.failed) logger.log(`[reminder] nhắc trả: ${result.due}, quá hạn: ${result.overdue}, lỗi: ${result.failed}`)
    return result
}

// Gửi mail xác nhận đã nhận đơn thuê (không chặn luồng đặt thuê nếu lỗi)
let notifyRentalCreated = async (bookingId, send = emailService.sendRentalEmail) => {
    try {
        const b = await db.RentalBooking.findOne({ where: { id: bookingId }, raw: true })
        if (!b) return false
        const { user, booking } = await loadBookingInfo(b)
        if (!user || !user.email) return false
        return await send('rental-created', { to: user.email, name: fullName(user), booking })
    } catch (e) {
        console.warn(`[reminder] Gửi mail xác nhận đơn thuê lỗi: ${e.message}`)
        return false
    }
}

let notifyRefunded = async (bookingId, send = emailService.sendRentalEmail) => {
    try {
        const b = await db.RentalBooking.findOne({ where: { id: bookingId }, raw: true })
        if (!b || b.refundStatus !== 'DONE') return false
        const { user, booking } = await loadBookingInfo(b)
        if (!user || !user.email) return false
        return await send('rental-refunded', { to: user.email, name: fullName(user), booking })
    } catch (e) {
        console.warn(`[reminder] Gửi mail hoàn tiền lỗi: ${e.message}`)
        return false
    }
}

// Lịch chạy: 1 phút sau khi khởi động rồi mỗi giờ 1 lần. Tắt bằng RENTAL_REMINDER=false
let startRentalReminderSchedule = () => {
    if (String(process.env.RENTAL_REMINDER).toLowerCase() === 'false') return null
    if (!process.env.EMAIL_APP || !process.env.EMAIL_APP_PASSWORD) {
        console.log('[reminder] Chưa cấu hình EMAIL_APP / EMAIL_APP_PASSWORD, tắt email nhắc trả váy')
        return null
    }
    const run = () => runRentalReminders().catch(e => console.warn('[reminder] lỗi:', e.message))
    const first = setTimeout(run, 60 * 1000)
    const timer = setInterval(run, 60 * 60 * 1000)
    if (first.unref) first.unref()
    if (timer.unref) timer.unref()
    return timer
}

module.exports = { runRentalReminders, notifyRentalCreated, notifyRefunded, startRentalReminderSchedule, MAX_OVERDUE_DAYS }
