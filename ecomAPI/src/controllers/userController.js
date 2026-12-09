import userService from '../services/userService';
import { isStaff, ROLES } from '../middlewares/jwtVerify';

let handleCreateNewUser = async (req, res) => {
    try {
        // Chỉ admin mới được tạo tài khoản với role khác "user".
        // Bản cũ cho phép tự đăng ký với roleId = 'R1' là thành admin.
        let body = { ...req.body }
        if (!req.user || req.user.roleId !== ROLES.ADMIN) body.roleId = ROLES.USER
        let data = await userService.handleCreateNewUser(body);
        return res.status(200).json(data);
    } catch (error) {
        console.log(error)
        return res.status(200).json({
            errCode: -1,
            errMessage: 'Error from server'
        })
    }
}
let handleUpdateUser = async (req, res) => {
    try {
        let body = { ...req.body }
        if (!isStaff(req.user)) {
            // User thường chỉ sửa được hồ sơ của mình
            body.id = req.user.id
        }
        if (req.user.roleId !== ROLES.ADMIN || !body.roleId) {
            // Chỉ admin được đổi role; còn lại giữ nguyên role hiện tại
            let current = await userService.getRoleOfUser(body.id)
            body.roleId = current
        }
        let data = await userService.updateUserData(body);
        return res.status(200).json(data);
    } catch (error) {
        console.log(error)
        return res.status(200).json({
            errCode: -1,
            errMessage: 'Error from server'
        })
    }
}
let handleDeleteUser = async (req, res) => {
    try {
        let data = await userService.deleteUser(req.body.id);
        return res.status(200).json(data);
    } catch (error) {
        console.log(error)
        return res.status(200).json({
            errCode: -1,
            errMessage: 'Error from server'
        })
    }
}
let handleLogin = async (req, res) => {
    try {
        let data = await userService.handleLogin(req.body);
        return res.status(200).json(data);
    } catch (error) {
        console.log(error)
        return res.status(200).json({
            errCode: -1,
            errMessage: 'Error from server'
        })
    }
}
let handleChangePassword = async (req, res) => {
    try {
        let data = await userService.handleChangePassword({ ...req.body, id: req.user.id });
        return res.status(200).json(data);
    } catch (error) {
        console.log(error)
        return res.status(200).json({
            errCode: -1,
            errMessage: 'Error from server'
        })
    }
}
let getAllUser = async (req, res) => {
    try {
        let data = await userService.getAllUser(req.query);
        return res.status(200).json(data);
    } catch (error) {
        console.log(error)
        return res.status(200).json({
            errCode: -1,
            errMessage: 'Error from server'
        })
    }
}
let getDetailUserById = async (req, res) => {
    try {
        let id = req.query.id
        if (!isStaff(req.user) && String(id) !== String(req.user.id)) {
            return res.status(403).json({ errCode: -1, errMessage: 'Bạn không có đủ quyền' })
        }
        let data = await userService.getDetailUserById(id);
        return res.status(200).json(data);
    } catch (error) {
        console.log(error)
        return res.status(200).json({
            errCode: -1,
            errMessage: 'Error from server'
        })
    }
}
let getDetailUserByEmail = async (req, res) => {
    try {
        let data = await userService.getDetailUserByEmail(req.query.email);
        return res.status(200).json(data);
    } catch (error) {
        console.log(error)
        return res.status(200).json({
            errCode: -1,
            errMessage: 'Error from server'
        })
    }
}
let handleSendVerifyEmailUser = async (req, res) => {
    try {
        let data = await userService.handleSendVerifyEmailUser({ ...req.body, id: req.user.id });
        return res.status(200).json(data);
    } catch (error) {
        console.log(error)
        return res.status(200).json({
            errCode: -1,
            errMessage: 'Error from server'
        })
    }
}
let handleVerifyEmailUser = async (req, res) => {
    try {
        let data = await userService.handleVerifyEmailUser(req.body);
        return res.status(200).json(data);
    } catch (error) {
        console.log(error)
        return res.status(200).json({
            errCode: -1,
            errMessage: 'Error from server'
        })
    }
}
let handleSendEmailForgotPassword = async (req, res) => {
    try {
        let data = await userService.handleSendEmailForgotPassword(req.body.email);
        return res.status(200).json(data);
    } catch (error) {
        console.log(error)
        return res.status(200).json({
            errCode: -1,
            errMessage: 'Error from server'
        })
    }
}
let handleForgotPassword = async (req, res) => {
    try {
        let data = await userService.handleForgotPassword(req.body);
        return res.status(200).json(data);
    } catch (error) {
        console.log(error)
        return res.status(200).json({
            errCode: -1,
            errMessage: 'Error from server'
        })
    }
}
let checkPhonenumberEmail = async (req, res) => {
    try {
        let data = await userService.checkPhonenumberEmail(req.query);
        return res.status(200).json(data);
    } catch (error) {
        console.log(error)
        return res.status(200).json({
            errCode: -1,
            errMessage: 'Error from server'
        })
    }
}
let handleLoginSocial = async (req, res) => {
    try {
        let data = await userService.handleLoginSocial(req.body);
        return res.status(200).json(data);
    } catch (error) {
        console.log(error)
        return res.status(200).json({
            errCode: -1,
            errMessage: 'Error from server'
        })
    }
}
module.exports = {
    handleLoginSocial: handleLoginSocial,
    handleCreateNewUser: handleCreateNewUser,
    handleUpdateUser: handleUpdateUser,
    handleDeleteUser: handleDeleteUser,
    handleLogin: handleLogin,
    handleChangePassword: handleChangePassword,
    getAllUser: getAllUser,
    getDetailUserById: getDetailUserById,
    handleSendVerifyEmailUser: handleSendVerifyEmailUser,
    handleVerifyEmailUser: handleVerifyEmailUser,
    handleSendEmailForgotPassword: handleSendEmailForgotPassword,
    handleForgotPassword: handleForgotPassword,
    checkPhonenumberEmail: checkPhonenumberEmail,
    getDetailUserByEmail: getDetailUserByEmail
}