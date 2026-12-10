require('dotenv').config()
const nodemailer = require("nodemailer");

const SHOP_NAME = process.env.SHOP_NAME || 'LoliKun'
const fromAddress = () => `"${SHOP_NAME} ♡" <${process.env.EMAIL_APP}>`
const escapeHtml = (v) => String(v === undefined || v === null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

let createTransporter = () => nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    auth: {
        user: process.env.EMAIL_APP,
        pass: process.env.EMAIL_APP_PASSWORD,
    },
})

let sendSimpleEmail = async (dataSend) => {
    let transporter = nodemailer.createTransport({
        host: "smtp.gmail.com",
        port: 587,
        secure: false, // true for 465, false for other ports
        auth: {
            user: process.env.EMAIL_APP,
            pass: process.env.EMAIL_APP_PASSWORD,
        },
    });
    if (dataSend.type === 'verifyEmail') {
        let info = await transporter.sendMail({
            from: fromAddress(),
            to: dataSend.email,
            subject: `Xác thực email | ${SHOP_NAME}`,
            html: getBodyHTMLEmailVerify(dataSend)
        });
    }
    if (dataSend.type === 'forgotpassword') {
        let info = await transporter.sendMail({
            from: fromAddress(),
            to: dataSend.email,
            subject: `Xác nhận quên mật khẩu | ${SHOP_NAME}`,
            html: getBodyHTMLEmailForgotPassword(dataSend)
        });
    }
}
let getBodyHTMLEmailVerify = (dataSend) => {
    let fullname = escapeHtml(`${dataSend.firstName || ''} ${dataSend.lastName || ''}`.trim())
    let result = `<h3>Xin chào ${fullname}!</h3>
        <p>Bạn nhận được email này vì đã thực hiện lệnh xác thực email!</p>
        <p>Vui lòng click vào đường link bên dưới để xác nhận và hoàn tất thủ tục xác minh email của bạn</p>
        <div>
            <a href="${dataSend.redirectLink}" target=""_blank>Click here</a>
        </div>
        <div>Xin cảm ơn !</div>
    `

    return result;
}
let getBodyHTMLEmailForgotPassword = (dataSend) => {
    let fullname = escapeHtml(`${dataSend.firstName || ''} ${dataSend.lastName || ''}`.trim())
    let result = `<h3>Xin chào ${fullname}!</h3>
        <p>Bạn nhận được email này vì đã thực hiện lệnh quên mật khẩu!</p>
        <p>Vui lòng click vào đường link bên dưới để xác nhận quên mật khẩu và lấy lại mật khẩu của bạn</p>
        <div>
            <a href="${dataSend.redirectLink}" target=""_blank>Click here</a>
        </div>
        <div>Xin cảm ơn !</div>
    `

    return result;
}
// let sendAttachment = async (dataSend) => {
//     return new Promise(async (resolve, reject) => {
//         try {
//             let transporter = nodemailer.createTransport({
//                 host: "smtp.gmail.com",
//                 port: 587,
//                 secure: false, // true for 465, false for other ports
//                 auth: {
//                     user: process.env.EMAIL_APP,
//                     pass: process.env.EMAIL_APP_PASSWORD,
//                 },
//             });

//             let info = await transporter.sendMail({
//                 from: '"BiNgo2706 👻" <dotanthanhvlog@gmail.com>', // sender address
//                 to: dataSend.email, // list of receivers
//                 subject: "Thông tin đặt lịch khám bệnh", // Subject line
//                 html: getBodyHTMLEmailRemedy(dataSend),
//                 attachments: [
//                     {
//                         filename: `remedy-${dataSend.patientId}-${new Date().getTime()}.${dataSend.filename}`,
//                         content: dataSend.imgBase64.split("base64,")[1],
//                         encoding: 'base64'
//                     }
//                 ]
//             });
//             resolve()
//         } catch (error) {
//             reject(error)
//         }
//     })
// }
// ---------------- Email đơn thuê ----------------
const fmtMoney = (v) => new Intl.NumberFormat('vi-VN').format(Number(v) || 0) + 'đ'
const fmtDate = (s) => (s ? String(s).slice(0, 10).split('-').reverse().join('/') : '')

let rentalEmailLayout = (title, bodyHtml) => `
<div style="font-family:Arial,Helvetica,sans-serif;background:#fff0f6;padding:24px">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:16px;border:1px solid #ffd6e7;overflow:hidden">
    <div style="background:linear-gradient(120deg,#ffd6e7,#e85d9a,#b79ce8);padding:18px 24px;color:#fff">
      <div style="font-size:22px;font-weight:bold">${escapeHtml(SHOP_NAME)} ♡</div>
      <div style="font-size:15px;margin-top:4px">${escapeHtml(title)}</div>
    </div>
    <div style="padding:20px 24px;color:#5b3b4c;font-size:14px;line-height:1.6">${bodyHtml}</div>
    <div style="padding:12px 24px;background:#fffaf7;color:#8a6b7b;font-size:12px">Email tự động từ ${escapeHtml(SHOP_NAME)}. Cần hỗ trợ, hãy trả lời email này hoặc nhắn tin cho shop trên website.</div>
  </div>
</div>`

let rentalInfoTable = (b) => `
<table style="width:100%;border-collapse:collapse;margin:10px 0">
  <tr><td style="padding:4px 0;color:#8a6b7b">Mã đơn</td><td style="text-align:right"><b>${escapeHtml(b.code)}</b></td></tr>
  <tr><td style="padding:4px 0;color:#8a6b7b">Sản phẩm</td><td style="text-align:right">${escapeHtml(b.productName)}${b.sizeLabel ? ' · Size ' + escapeHtml(b.sizeLabel) : ''} × ${escapeHtml(b.quantity)}</td></tr>
  <tr><td style="padding:4px 0;color:#8a6b7b">Nhận đồ</td><td style="text-align:right">${fmtDate(b.startDate)}</td></tr>
  <tr><td style="padding:4px 0;color:#8a6b7b">Hạn trả</td><td style="text-align:right"><b>${fmtDate(b.endDate)}</b></td></tr>
  <tr><td style="padding:4px 0;color:#8a6b7b">Tiền cọc</td><td style="text-align:right">${fmtMoney(b.deposit)}</td></tr>
</table>`

/**
 * type: 'rental-created' | 'rental-due' (nhắc trả ngày mai) | 'rental-overdue' (quá hạn)
 */
let sendRentalEmail = async (type, { to, name, booking, lateDays, lateFeeSoFar }) => {
    if (!process.env.EMAIL_APP || !process.env.EMAIL_APP_PASSWORD || !to) return false
    const hello = `<p>Chào ${escapeHtml(name || 'bạn')},</p>`
    let subject, title, body
    if (type === 'rental-created') {
        subject = `Đã nhận đơn thuê ${booking.code} | ${SHOP_NAME}`
        title = 'Tụi mình đã nhận đơn thuê của bạn'
        body = `${hello}<p>Cảm ơn bạn đã thuê đồ ở ${escapeHtml(SHOP_NAME)}! Shop sẽ xác nhận đơn sớm nhất.</p>${rentalInfoTable(booking)}
            <p>Tổng trả trước: <b>${fmtMoney(booking.total)}</b>${booking.isPaymentOnline ? ' (đã thanh toán online)' : ' (thanh toán khi nhận đồ)'}.</p>`
    } else if (type === 'rental-due') {
        subject = `Nhắc trả váy ngày ${fmtDate(booking.endDate)} | ${SHOP_NAME}`
        title = 'Ngày mai là hạn trả đồ rồi nè ♡'
        body = `${hello}<p>Hy vọng bạn đã có những bức ảnh thật xinh! Nhắc nhẹ: hạn trả đồ là <b>ngày mai ${fmtDate(booking.endDate)}</b>.</p>${rentalInfoTable(booking)}
            <p>Trả đúng hạn để nhận lại đủ tiền cọc nhé. Trả trễ sẽ tính phí ${fmtMoney(booking.lateFeePerDay)}/ngày/bộ, trừ vào cọc.</p>`
    } else if (type === 'rental-overdue') {
        subject = `Đơn thuê ${booking.code} đã quá hạn trả | ${SHOP_NAME}`
        title = `Đơn thuê đã quá hạn ${lateDays} ngày`
        body = `${hello}<p>Đơn thuê của bạn đã quá hạn trả <b>${escapeHtml(lateDays)} ngày</b>. Phí trễ tạm tính tới hôm nay: <b>${fmtMoney(lateFeeSoFar)}</b> (trừ vào tiền cọc).</p>${rentalInfoTable(booking)}
            <p>Bạn sắp xếp trả đồ sớm giúp shop nhé. Nếu có việc gấp, hãy nhắn cho shop để được hỗ trợ.</p>`
    } else if (type === 'rental-refunded') {
        subject = `Đã hoàn ${fmtMoney(booking.refundAmount)} cho đơn ${booking.code} | ${SHOP_NAME}`
        title = 'Shop đã hoàn tiền cho bạn ♡'
        body = `${hello}<p>${escapeHtml(SHOP_NAME)} đã hoàn <b>${fmtMoney(booking.refundAmount)}</b> cho đơn thuê <b>${escapeHtml(booking.code)}</b> ngày ${fmtDate(booking.refundedAt)}.</p>
            ${booking.refundNote ? `<p>Ghi chú: ${escapeHtml(booking.refundNote)}</p>` : ''}
            <p>Tuỳ ngân hàng, tiền có thể về tài khoản sau 1–3 ngày làm việc.</p>`
    } else {
        return false
    }
    await createTransporter().sendMail({ from: fromAddress(), to, subject, html: rentalEmailLayout(title, body) })
    return true
}

module.exports = {
    sendSimpleEmail: sendSimpleEmail,
    sendRentalEmail: sendRentalEmail,
    escapeHtml: escapeHtml,

}