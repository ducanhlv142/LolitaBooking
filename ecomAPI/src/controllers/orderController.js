import orderService from '../services/orderService';
import { isStaff } from '../middlewares/jwtVerify';

const serverError = (res, error) => {
    console.log(error)
    return res.status(200).json({
        errCode: -1,
        errMessage: 'Error from server'
    })
}
const forbidden = (res) => res.status(403).json({ errCode: 403, errMessage: 'Bạn không có quyền với đơn hàng này' })

// userId luôn lấy từ token (req.user), không lấy từ body/query
let createNewOrder = async (req, res) => {
    try {
        return res.status(200).json(await orderService.createNewOrder(req.user.id, req.body));
    } catch (error) { return serverError(res, error) }
}
let previewOrder = async (req, res) => {
    try {
        return res.status(200).json(await orderService.previewOrder(req.user.id, req.body));
    } catch (error) { return serverError(res, error) }
}
let getAllOrders = async (req, res) => {
    try {
        return res.status(200).json(await orderService.getAllOrders(req.query));
    } catch (error) { return serverError(res, error) }
}
let getDetailOrderById = async (req, res) => {
    try {
        let id = req.query.id
        if (!isStaff(req.user)) {
            let allowed = await orderService.isOrderOwner(id, req.user.id) ||
                (req.user.roleId === 'R3' && await orderService.isOrderShipper(id, req.user.id))
            if (!allowed) return forbidden(res)
        }
        return res.status(200).json(await orderService.getDetailOrderById(id));
    } catch (error) { return serverError(res, error) }
}
let updateStatusOrder = async (req, res) => {
    try {
        return res.status(200).json(await orderService.updateStatusOrder(req.user, req.body));
    } catch (error) { return serverError(res, error) }
}
let getAllOrdersByUser = async (req, res) => {
    try {
        let userId = isStaff(req.user) && req.query.userId ? req.query.userId : req.user.id
        return res.status(200).json(await orderService.getAllOrdersByUser(userId));
    } catch (error) { return serverError(res, error) }
}
let paymentOrder = async (req, res) => {
    try {
        return res.status(200).json(await orderService.paymentOrder(req.user.id, req.body));
    } catch (error) { return serverError(res, error) }
}
let paymentOrderSuccess = async (req, res) => {
    try {
        return res.status(200).json(await orderService.paymentOrderSuccess(req.user.id, req.body));
    } catch (error) { return serverError(res, error) }
}
let paymentOrderVnpaySuccess = async (req, res) => {
    try {
        return res.status(200).json(await orderService.paymentOrderVnpaySuccess(req.user.id, req.body));
    } catch (error) { return serverError(res, error) }
}
let confirmOrder = async (req, res) => {
    try {
        return res.status(200).json(await orderService.confirmOrder(req.user.id, req.body));
    } catch (error) { return serverError(res, error) }
}
let getAllOrdersByShipper = async (req, res) => {
    try {
        return res.status(200).json(await orderService.getAllOrdersByShipper(req.user.id, req.query));
    } catch (error) { return serverError(res, error) }
}
let paymentOrderVnpay = async (req, res) => {
    try {
        return res.status(200).json(await orderService.paymentOrderVnpay(req));
    } catch (error) { return serverError(res, error) }
}
let confirmOrderVnpay = async (req, res) => {
    try {
        return res.status(200).json(await orderService.confirmOrderVnpay(req.body));
    } catch (error) { return serverError(res, error) }
}
let updateImageOrder = async (req, res) => {
    try {
        if (!isStaff(req.user) && !(await orderService.isOrderShipper(req.body.id, req.user.id))) {
            return forbidden(res)
        }
        return res.status(200).json(await orderService.updateImageOrder(req.body));
    } catch (error) { return serverError(res, error) }
}
let markOrderRefunded = async (req, res) => {
    try {
        return res.status(200).json(await orderService.markOrderRefunded(req.body));
    } catch (error) { return serverError(res, error) }
}
module.exports = {
    markOrderRefunded: markOrderRefunded,
    createNewOrder: createNewOrder,
    previewOrder: previewOrder,
    getAllOrders: getAllOrders,
    getDetailOrderById: getDetailOrderById,
    updateStatusOrder: updateStatusOrder,
    getAllOrdersByUser: getAllOrdersByUser,
    paymentOrder: paymentOrder,
    paymentOrderSuccess: paymentOrderSuccess,
    paymentOrderVnpaySuccess: paymentOrderVnpaySuccess,
    confirmOrder: confirmOrder,
    getAllOrdersByShipper: getAllOrdersByShipper,
    paymentOrderVnpay: paymentOrderVnpay,
    confirmOrderVnpay: confirmOrderVnpay,
    updateImageOrder: updateImageOrder
}
