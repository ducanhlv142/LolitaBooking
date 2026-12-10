import { v4 as uuidv4 } from 'uuid';
import db from "../models/index";
import paypal from 'paypal-rest-sdk'
import moment from 'moment';
import checkoutService from './checkoutService';
var querystring = require('qs');
var crypto = require("crypto");
require('dotenv').config()

const { ORDER_STATUS, placeOrder, buildCheckout, signCheckoutToken, verifyCheckoutToken, toErrorResponse, CheckoutError } = checkoutService
const SAFE_USER_ATTRS = { exclude: ['password', 'usertoken', 'image'] }
const STAFF_ROLES = ['R1', 'R4']
const USD_RATE = Number(process.env.USD_RATE) || 24300

// Key PayPal lấy từ .env (bản cũ hardcode client_secret trong code)
paypal.configure({
    'mode': process.env.PAYPAL_MODE || 'sandbox',
    'client_id': process.env.PAYPAL_CLIENT_ID || '',
    'client_secret': process.env.PAYPAL_CLIENT_SECRET || ''
});

let pickOrderInput = (data) => ({
    addressUserId: data.addressUserId,
    typeShipId: data.typeShipId,
    voucherId: data.voucherId || null,
    note: data.note || '',
})

// ===================== Đặt hàng COD =====================
let createNewOrder = async (userId, data) => {
    try {
        let result = await placeOrder(userId, pickOrderInput(data), { isPaymentOnlien: 0 })
        return { errCode: 0, errMessage: 'ok', orderId: result.orderId, total: result.total }
    } catch (error) {
        return toErrorResponse(error)
    }
}

// Xem trước đơn: tổng tiền do server tính, frontend chỉ hiển thị
let previewOrder = async (userId, data) => {
    try {
        let checkout = await buildCheckout(userId, pickOrderInput(data))
        return {
            errCode: 0,
            data: {
                subtotal: checkout.subtotal, discount: checkout.discount,
                shipFee: checkout.shipFee, total: checkout.total, items: checkout.items
            }
        }
    } catch (error) {
        return toErrorResponse(error)
    }
}

// ===================== Xem đơn =====================
let getAllOrders = (data) => {
    return new Promise(async (resolve, reject) => {
        try {

            let objectFilter = {
                include: [
                    { model: db.TypeShip, as: 'typeShipData' },
                    { model: db.Voucher, as: 'voucherData' },
                    { model: db.Allcode, as: 'statusOrderData' },

                ],
                order: [['createdAt', 'DESC']],
                raw: true,
                nest: true
            }
            if (data.limit && data.offset) {
                objectFilter.limit = +data.limit
                objectFilter.offset = +data.offset
            }
            if (data.statusId && data.statusId !== 'ALL') objectFilter.where = { statusId: data.statusId }
            let res = await db.OrderProduct.findAndCountAll(objectFilter)
            for (let i = 0; i < res.rows.length; i++) {
                let addressUser = await db.AddressUser.findOne({ where: { id: res.rows[i].addressUserId } })
                let shipper = res.rows[i].shipperId ? await db.User.findOne({ where: { id: res.rows[i].shipperId }, attributes: SAFE_USER_ATTRS }) : null

                if (addressUser) {
                    let user = await db.User.findOne({
                        where: {
                            id: addressUser.userId
                        },
                        attributes: SAFE_USER_ATTRS
                    })

                    res.rows[i].userData = user
                    res.rows[i].addressUser = addressUser
                    res.rows[i].shipperData = shipper
                }

            }
            resolve({
                errCode: 0,
                data: res.rows,
                count: res.count
            })


        } catch (error) {
            reject(error)
        }
    })
}
let getDetailOrderById = (id) => {
    return new Promise(async (resolve, reject) => {
        try {
            if (!id) {
                resolve({
                    errCode: 1,
                    errMessage: 'Missing required parameter !'
                })
            } else {
                let order = await db.OrderProduct.findOne({
                    where: { id: id },
                    include: [
                        { model: db.TypeShip, as: 'typeShipData' },
                        { model: db.Voucher, as: 'voucherData' },
                        { model: db.Allcode, as: 'statusOrderData' },

                    ],
                    raw: true,
                    nest: true
                })
                if (order.image) {
                    order.image = new Buffer(order.image, 'base64').toString('binary')
                }
                if (order.voucherData && order.voucherData.typeVoucherId) {
                    order.voucherData.typeVoucherOfVoucherData = await db.TypeVoucher.findOne({
                        where: { id: order.voucherData.typeVoucherId }
                    })
                }
                let orderDetail = await db.OrderDetail.findAll({
                    where: { orderId: id }
                })
                let addressUser = await db.AddressUser.findOne({
                    where: { id: order.addressUserId }
                })
                order.addressUser = addressUser
                let user = await db.User.findOne({
                    where: { id: addressUser.userId },
                    attributes: {
                        exclude: ['password', 'image']
                    },
                    raw: true,
                    nest: true
                })
                order.userData = user
                for (let i = 0; i < orderDetail.length; i++) {
                    orderDetail[i].productDetailSize = await db.ProductDetailSize.findOne({
                        where: { id: orderDetail[i].productId },
                        include: [
                            { model: db.Allcode, as: 'sizeData' },
                        ],
                        raw: true,
                        nest: true
                    })
                    orderDetail[i].productDetail = await db.ProductDetail.findOne({
                        where: { id: orderDetail[i].productDetailSize.productdetailId }
                    })
                    orderDetail[i].product = await db.Product.findOne({
                        where: { id: orderDetail[i].productDetail.productId }
                    })
                    orderDetail[i].productImage = await db.ProductImage.findAll({
                        where: { productdetailId: orderDetail[i].productDetail.id }
                    })
                    for (let j = 0; j < orderDetail[i].productImage.length; j++) {
                        orderDetail[i].productImage[j].image = new Buffer(orderDetail[i].productImage[j].image, 'base64').toString('binary')
                    }
                }

                order.orderDetail = orderDetail;

                resolve({
                    errCode: 0,
                    data: order
                })
            }

        } catch (error) {
            reject(error)
        }
    })
}
let getAllOrdersByUser = (userId) => {
    return new Promise(async (resolve, reject) => {
        try {
            if (!userId) {
                resolve({
                    errCode: 1,
                    errMessage: 'Missing required parameter !'
                })
            } else {
                let addressUser = await db.AddressUser.findAll({
                    where: { userId: userId }
                })
                for (let i = 0; i < addressUser.length; i++) {
                    addressUser[i].order = await db.OrderProduct.findAll({
                        where: { addressUserId: addressUser[i].id },
                        include: [
                            { model: db.TypeShip, as: 'typeShipData' },
                            { model: db.Voucher, as: 'voucherData' },
                            { model: db.Allcode, as: 'statusOrderData' },

                        ],
                        raw: true,
                        nest: true
                    })
                    for (let j = 0; j < addressUser[i].order.length; j++) {
                        if (addressUser[i].order[j].voucherData && addressUser[i].order[j].voucherData.typeVoucherId) {
                            addressUser[i].order[j].voucherData.typeVoucherOfVoucherData = await db.TypeVoucher.findOne({
                                where: { id: addressUser[i].order[j].voucherData.typeVoucherId }
                            })
                        }
                        let orderDetail = await db.OrderDetail.findAll({
                            where: { orderId: addressUser[i].order[j].id }
                        })
                        for (let k = 0; k < orderDetail.length; k++) {
                            orderDetail[k].productDetailSize = await db.ProductDetailSize.findOne({
                                where: { id: orderDetail[k].productId },
                                include: [
                                    { model: db.Allcode, as: 'sizeData' },
                                ],
                                raw: true,
                                nest: true
                            })
                            orderDetail[k].productDetail = await db.ProductDetail.findOne({
                                where: { id: orderDetail[k].productDetailSize.productdetailId }
                            })
                            orderDetail[k].product = await db.Product.findOne({
                                where: { id: orderDetail[k].productDetail.productId }
                            })
                            orderDetail[k].productImage = await db.ProductImage.findAll({
                                where: { productdetailId: orderDetail[k].productDetail.id }
                            })
                            for (let f = 0; f < orderDetail[k].productImage.length; f++) {
                                orderDetail[k].productImage[f].image = new Buffer(orderDetail[k].productImage[f].image, 'base64').toString('binary')
                            }
                        }


                        addressUser[i].order[j].orderDetail = orderDetail
                    }



                }


                resolve({
                    errCode: 0,
                    data: addressUser

                })
            }

        } catch (error) {
            reject(error)
        }
    })
}

// ===================== Đổi trạng thái đơn =====================
// Luồng hợp lệ. Đơn đã giao (S6) hoặc đã huỷ (S7) là trạng thái cuối, không đổi nữa.
const STAFF_TRANSITIONS = {
    S3: ['S4', 'S7'],
    S4: ['S5', 'S7'],
    S5: ['S6', 'S7'],
}
const USER_TRANSITIONS = {
    S3: ['S7'], // khách chỉ được huỷ khi đơn còn "Chờ xác nhận"
}
let updateStatusOrder = async (actor, data) => {
    if (!data.id || !data.statusId) {
        return { errCode: 1, errMessage: 'Missing required parameter !' }
    }
    let order = await db.OrderProduct.findOne({ where: { id: data.id }, raw: false })
    if (!order) return { errCode: 2, errMessage: 'Không tìm thấy đơn hàng' }

    let isStaff = STAFF_ROLES.includes(actor.roleId)
    if (!isStaff) {
        let address = await db.AddressUser.findOne({ where: { id: order.addressUserId }, raw: true })
        if (!address || String(address.userId) !== String(actor.id)) {
            return { errCode: 403, errMessage: 'Bạn không có quyền với đơn hàng này' }
        }
    }
    let allowed = (isStaff ? STAFF_TRANSITIONS : USER_TRANSITIONS)[order.statusId] || []
    if (!allowed.includes(data.statusId)) {
        return { errCode: 3, errMessage: 'Không thể chuyển đơn sang trạng thái này' }
    }
    // Tồn kho được tính động (nhập - đơn chưa huỷ) nên đổi sang S7 là tự trả hàng về kho, không cần cộng tay.
    order.statusId = data.statusId
    if (data.statusId === ORDER_STATUS.CANCELLED) {
        // Đơn đã trả online (VNPay/PayPal) bị huỷ -> chờ shop hoàn tiền
        if (Number(order.isPaymentOnlien) === 1) {
            order.refundStatus = 'PENDING'
            order.refundAmount = await computeOrderTotal(order)
        } else {
            order.refundStatus = 'NONE'
            order.refundAmount = 0
        }
    }
    await order.save()
    return {
        errCode: 0, errMessage: 'ok',
        refundNote: order.refundStatus === 'PENDING' ? 'Đơn đã thanh toán online, shop sẽ hoàn tiền cho bạn trong vài ngày làm việc.' : undefined
    }
}

// Tổng tiền khách đã trả cho 1 đơn: tiền hàng (giá lúc đặt) - voucher + phí ship
let computeOrderTotal = async (order) => {
    const details = await db.OrderDetail.findAll({ where: { orderId: order.id }, raw: true })
    const subtotal = details.reduce((a, d) => a + (Number(d.realPrice) || 0) * (Number(d.quantity) || 0), 0)
    const ship = order.typeShipId ? await db.TypeShip.findOne({ where: { id: order.typeShipId }, raw: true }) : null
    let discount = 0
    if (order.voucherId) {
        const voucher = await db.Voucher.findOne({ where: { id: order.voucherId }, raw: true })
        const typeVoucher = voucher ? await db.TypeVoucher.findOne({ where: { id: voucher.typeVoucherId }, raw: true }) : null
        discount = checkoutService.calcDiscount(subtotal, typeVoucher)
    }
    return Math.max(0, Math.round(subtotal - discount + (ship ? Number(ship.price) || 0 : 0)))
}

// Admin xác nhận đã hoàn tiền cho đơn mua
let markOrderRefunded = async (data) => {
    if (!data.id) return { errCode: 1, errMessage: 'Missing required parameter !' }
    const order = await db.OrderProduct.findOne({ where: { id: data.id }, raw: false })
    if (!order) return { errCode: 2, errMessage: 'Không tìm thấy đơn hàng' }
    if (order.refundStatus !== 'PENDING') return { errCode: 3, errMessage: 'Đơn này không có khoản chờ hoàn' }
    const paid = await computeOrderTotal(order)
    const amount = data.amount === undefined || data.amount === '' ? Number(order.refundAmount) : Math.round(Number(data.amount))
    if (!Number.isFinite(amount) || amount < 0 || amount > paid) return { errCode: 2, errMessage: 'Số tiền hoàn không hợp lệ' }
    order.refundStatus = 'DONE'
    order.refundAmount = amount
    order.refundedAt = moment().utcOffset(7 * 60).format('YYYY-MM-DD')
    if (data.note !== undefined) order.refundNote = String(data.note).slice(0, 255)
    await order.save()
    return { errCode: 0, errMessage: 'ok' }
}

let isOrderOwner = async (orderId, userId) => {
    let order = await db.OrderProduct.findOne({ where: { id: orderId }, raw: true })
    if (!order) return false
    let address = await db.AddressUser.findOne({ where: { id: order.addressUserId }, raw: true })
    return !!address && String(address.userId) === String(userId)
}
let isOrderShipper = async (orderId, shipperId) => {
    let order = await db.OrderProduct.findOne({ where: { id: orderId }, raw: true })
    return !!order && String(order.shipperId) === String(shipperId)
}


// ===================== Shipper =====================
let getAllOrdersByShipper = async (shipperId, data) => {
    let where = { shipperId: shipperId }
    if (data.status === 'working') where.statusId = ORDER_STATUS.SHIPPING
    if (data.status === 'done') where.statusId = ORDER_STATUS.DELIVERED
    let res = await db.OrderProduct.findAll({
        include: [
            { model: db.TypeShip, as: 'typeShipData' },
            { model: db.Voucher, as: 'voucherData' },
            { model: db.Allcode, as: 'statusOrderData' },
        ],
        order: [['createdAt', 'DESC']],
        raw: true,
        nest: true,
        where
    })
    for (let i = 0; i < res.length; i++) {
        let addressUser = await db.AddressUser.findOne({ where: { id: res[i].addressUserId } })
        if (addressUser) {
            res[i].userData = await db.User.findOne({ where: { id: addressUser.userId }, attributes: SAFE_USER_ATTRS })
            res[i].addressUser = addressUser
        }
    }
    return { errCode: 0, data: res }
}

// Shipper nhận đơn (S4 -> S5) hoặc báo đã giao (S5 -> S6). shipperId lấy từ token, không lấy từ client.
let confirmOrder = async (shipperId, data) => {
    if (!data.orderId || !data.statusId) {
        return { errCode: 1, errMessage: 'Missing required parameter !' }
    }
    let order = await db.OrderProduct.findOne({ where: { id: data.orderId }, raw: false })
    if (!order) return { errCode: 2, errMessage: 'Không tìm thấy đơn hàng' }
    let ok =
        (order.statusId === ORDER_STATUS.WAIT_PICKUP && data.statusId === ORDER_STATUS.SHIPPING && !order.shipperId) ||
        (order.statusId === ORDER_STATUS.SHIPPING && data.statusId === ORDER_STATUS.DELIVERED && String(order.shipperId) === String(shipperId))
    if (!ok) return { errCode: 3, errMessage: 'Không thể cập nhật đơn này' }
    order.shipperId = shipperId
    order.statusId = data.statusId
    await order.save()
    return { errCode: 0, errMessage: 'ok' }
}

let updateImageOrder = async (data) => {
    if (!data.id || !data.image) {
        return { errCode: 1, errMessage: 'Missing required parameter !' }
    }
    let order = await db.OrderProduct.findOne({ where: { id: data.id }, raw: false })
    if (!order) return { errCode: 2, errMessage: 'Không tìm thấy đơn hàng' }
    order.image = data.image
    await order.save()
    return { errCode: 0, errMessage: 'ok' }
}


// ===================== PayPal =====================
let toUSD = (vnd) => Math.round((vnd / USD_RATE) * 100) / 100

let paymentOrder = async (userId, data) => {
    try {
        let input = pickOrderInput(data)
        let checkout = await buildCheckout(userId, input)
        let totalUSD = toUSD(checkout.total).toFixed(2)
        let returnBase = (process.env.URL_REACT || 'http://localhost:5000').split(',')[0].trim()
        let create_payment_json = {
            intent: "sale",
            payer: { payment_method: "paypal" },
            redirect_urls: {
                return_url: `${returnBase}/payment/success`,
                cancel_url: `${returnBase}/payment/cancel`
            },
            transactions: [{
                item_list: {
                    items: [{ name: "Don hang LolitaBooking", sku: "order", price: totalUSD, currency: "USD", quantity: 1 }]
                },
                amount: { currency: "USD", total: totalUSD },
                description: "LolitaBooking order"
            }]
        };
        let payment = await new Promise((resolve, reject) => {
            paypal.payment.create(create_payment_json, (error, p) => error ? reject(error) : resolve(p))
        })
        let approval = (payment.links || []).find(l => l.rel === 'approval_url')
        return {
            errCode: 0,
            errMessage: 'ok',
            link: approval ? approval.href : null,
            checkoutToken: signCheckoutToken({
                method: 'paypal', userId, input, paymentId: payment.id,
                totalVND: checkout.total, totalUSD
            })
        }
    } catch (error) {
        if (error instanceof CheckoutError) return toErrorResponse(error)
        console.log('paypal create error', error && error.response ? error.response : error)
        return { errCode: -1, errMessage: 'Không tạo được thanh toán PayPal' }
    }
}

let paymentOrderSuccess = async (userId, data) => {
    try {
        if (!data.checkoutToken || !data.paymentId || !data.PayerID) {
            return { errCode: 1, errMessage: 'Missing required parameter !' }
        }
        let session = verifyCheckoutToken(data.checkoutToken, userId)
        if (session.method !== 'paypal' || session.paymentId !== data.paymentId) {
            return { errCode: 9, errMessage: 'Phiên thanh toán không hợp lệ' }
        }
        let existed = await db.OrderProduct.findOne({ where: { paymentRef: data.paymentId }, raw: true })
        if (existed) return { errCode: 7, errMessage: 'Giao dịch này đã được dùng để tạo đơn' }

        let payment = await new Promise((resolve, reject) => {
            paypal.payment.execute(data.paymentId, {
                payer_id: data.PayerID,
                transactions: [{ amount: { currency: "USD", total: session.totalUSD } }]
            }, (error, p) => error ? reject(error) : resolve(p))
        })
        if (!payment || payment.state !== 'approved') {
            return { errCode: 10, errMessage: 'Thanh toán PayPal chưa thành công' }
        }
        let result = await placeOrder(userId, session.input, {
            isPaymentOnlien: 1, paymentRef: data.paymentId, expectedTotal: session.totalVND
        })
        return { errCode: 0, errMessage: 'ok', orderId: result.orderId }
    } catch (error) {
        if (error instanceof CheckoutError || (error && error.name === 'SequelizeUniqueConstraintError')) return toErrorResponse(error)
        console.log('paypal execute error', error && error.response ? error.response : error)
        return { errCode: -1, errMessage: 'Không xác nhận được thanh toán PayPal' }
    }
}


// ===================== VNPay =====================
function sortObject(obj) {
    var sorted = {};
    var str = [];
    var key;
    for (key in obj) {
        if (Object.prototype.hasOwnProperty.call(obj, key)) {
            str.push(encodeURIComponent(key));
        }
    }
    str.sort();
    for (key = 0; key < str.length; key++) {
        sorted[str[key]] = encodeURIComponent(obj[str[key]]).replace(/%20/g, "+");
    }
    return sorted;
}
let signVnpParams = (params) => {
    let signData = querystring.stringify(params, { encode: false });
    return crypto.createHmac("sha512", process.env.VNP_HASHSECRET || '').update(Buffer.from(signData, 'utf-8')).digest("hex");
}
let vnpNow = () => moment().utcOffset(7 * 60)

// Tạo link thanh toán VNPay. Dùng chung cho đơn mua và đơn thuê.
let buildVnpayLink = (req, { amount, txnRef, orderInfo }) => {
    var ipAddr = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
        (req.socket && req.socket.remoteAddress) || '127.0.0.1';
    var locale = req.body.language === 'en' ? 'en' : 'vn';
    var bankCode = req.body.bankCode;
    var info = String(orderInfo || `Thanh toan ${txnRef}`)
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
        .replace(/[^a-zA-Z0-9 ]/g, ' ').slice(0, 255);

    var vnp_Params = {};
    vnp_Params['vnp_Version'] = '2.1.0';
    vnp_Params['vnp_Command'] = 'pay';
    vnp_Params['vnp_TmnCode'] = process.env.VNP_TMNCODE;
    vnp_Params['vnp_Locale'] = locale;
    vnp_Params['vnp_CurrCode'] = 'VND';
    vnp_Params['vnp_TxnRef'] = txnRef;
    vnp_Params['vnp_OrderInfo'] = info;
    vnp_Params['vnp_OrderType'] = req.body.orderType || 'billpayment';
    vnp_Params['vnp_Amount'] = Math.round(amount) * 100;
    vnp_Params['vnp_ReturnUrl'] = process.env.VNP_RETURNURL;
    vnp_Params['vnp_IpAddr'] = ipAddr;
    // Bản cũ lấy CreateDate cố định từ .env nên link sẽ bị VNPay báo hết hạn
    vnp_Params['vnp_CreateDate'] = vnpNow().format('YYYYMMDDHHmmss');
    vnp_Params['vnp_ExpireDate'] = vnpNow().add(15, 'minutes').format('YYYYMMDDHHmmss');
    if (bankCode) vnp_Params['vnp_BankCode'] = bankCode;

    vnp_Params = sortObject(vnp_Params);
    vnp_Params['vnp_SecureHash'] = signVnpParams(vnp_Params);
    return process.env.VNP_URL + '?' + querystring.stringify(vnp_Params, { encode: false });
}

let paymentOrderVnpay = async (req) => {
    try {
        let userId = req.user.id
        let input = pickOrderInput(req.body)
        // Số tiền do server tính, bỏ qua req.body.amount
        let checkout = await buildCheckout(userId, input)
        let amount = Math.round(checkout.total)

        var txnRef = uuidv4().replace(/-/g, '');
        let link = buildVnpayLink(req, { amount, txnRef, orderInfo: req.body.orderDescription || `Thanh toan don hang ${txnRef}` })

        return {
            errCode: 200,
            link,
            amount,
            checkoutToken: signCheckoutToken({ method: 'vnpay', userId, input, txnRef, totalVND: amount })
        }
    } catch (error) {
        return toErrorResponse(error)
    }
}

// Chỉ kiểm tra chữ ký + kết quả. Dùng chung cho return URL.
let verifyVnpayReturn = (query) => {
    let vnp_Params = {}
    Object.keys(query || {}).forEach(k => {
        if (k.startsWith('vnp_')) vnp_Params[k] = query[k]
    })
    let secureHash = vnp_Params['vnp_SecureHash'];
    delete vnp_Params['vnp_SecureHash'];
    delete vnp_Params['vnp_SecureHashType'];
    if (!secureHash) return { ok: false, errCode: 1, errMessage: 'Thiếu chữ ký VNPay' }
    let signed = signVnpParams(sortObject(vnp_Params))
    let a = Buffer.from(String(secureHash).toLowerCase())
    let b = Buffer.from(signed)
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return { ok: false, errCode: 97, errMessage: 'Sai chữ ký VNPay' }
    }
    if (vnp_Params['vnp_TmnCode'] !== process.env.VNP_TMNCODE) {
        return { ok: false, errCode: 1, errMessage: 'Sai mã merchant' }
    }
    // Bản cũ chỉ check chữ ký nên giao dịch bị huỷ (ResponseCode 24...) vẫn tạo đơn
    if (vnp_Params['vnp_ResponseCode'] !== '00' || (vnp_Params['vnp_TransactionStatus'] && vnp_Params['vnp_TransactionStatus'] !== '00')) {
        return { ok: false, errCode: 24, errMessage: 'Giao dịch VNPay không thành công hoặc đã bị huỷ' }
    }
    return { ok: true, txnRef: vnp_Params['vnp_TxnRef'], amount: Number(vnp_Params['vnp_Amount']) / 100 }
}

let confirmOrderVnpay = async (data) => {
    let r = verifyVnpayReturn(data)
    return r.ok ? { errCode: 0, errMessage: 'Success' } : { errCode: r.errCode, errMessage: r.errMessage }
}

// Frontend gửi: toàn bộ tham số vnp_* nhận được ở return URL + checkoutToken.
let paymentOrderVnpaySuccess = async (userId, data) => {
    try {
        let r = verifyVnpayReturn(data.vnpParams || {})
        if (!r.ok) return { errCode: r.errCode, errMessage: r.errMessage }
        let session = verifyCheckoutToken(data.checkoutToken, userId)
        if (session.method !== 'vnpay' || session.txnRef !== r.txnRef) {
            return { errCode: 9, errMessage: 'Phiên thanh toán không khớp giao dịch' }
        }
        if (Math.round(r.amount) !== Math.round(session.totalVND)) {
            return { errCode: 8, errMessage: 'Số tiền thanh toán không khớp' }
        }
        let result = await placeOrder(userId, session.input, {
            isPaymentOnlien: 1, paymentRef: r.txnRef, expectedTotal: r.amount
        })
        return { errCode: 0, errMessage: 'ok', orderId: result.orderId }
    } catch (error) {
        return toErrorResponse(error)
    }
}

module.exports = {
    createNewOrder: createNewOrder,
    previewOrder: previewOrder,
    getAllOrders: getAllOrders,
    getDetailOrderById: getDetailOrderById,
    updateStatusOrder: updateStatusOrder,
    getAllOrdersByUser: getAllOrdersByUser,
    paymentOrder: paymentOrder,
    paymentOrderSuccess: paymentOrderSuccess,
    confirmOrder: confirmOrder,
    getAllOrdersByShipper: getAllOrdersByShipper,
    paymentOrderVnpay: paymentOrderVnpay,
    confirmOrderVnpay: confirmOrderVnpay,
    paymentOrderVnpaySuccess: paymentOrderVnpaySuccess,
    updateImageOrder: updateImageOrder,
    isOrderOwner: isOrderOwner,
    isOrderShipper: isOrderShipper,
    buildVnpayLink: buildVnpayLink,
    computeOrderTotal: computeOrderTotal,
    markOrderRefunded: markOrderRefunded,
    verifyVnpayReturn: verifyVnpayReturn,
}
