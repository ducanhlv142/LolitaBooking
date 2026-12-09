const jwt = require('jsonwebtoken')
import db from "../models/index";
require('dotenv').config();
const secretString = process.env.JWT_SECRET

if (!secretString || secretString.length < 16) {
    console.warn('[security] JWT_SECRET chưa đặt hoặc quá ngắn. Hãy đặt trong .env (>= 32 ký tự).')
}

// R1 admin, R2 user, R3 shipper, R4 saler
const ROLES = { ADMIN: 'R1', USER: 'R2', SHIPPER: 'R3', SALER: 'R4' }
const STAFF_ROLES = [ROLES.ADMIN, ROLES.SALER]
const isStaff = (user) => !!user && STAFF_ROLES.includes(user.roleId)

let getUserFromRequest = (req) => {
    const header = req.headers.authorization
    if (!header) return Promise.resolve({ status: 401, errMessage: "You're not authenticated!" })
    return getUserFromToken(header.split(' ')[1])
}

let getUserFromToken = (accessToken) => {
    return new Promise((resolve) => {
        if (!accessToken) return resolve({ status: 401, errMessage: "You're not authenticated!" })
        jwt.verify(accessToken, secretString, async (err, payload) => {
            if (err) return resolve({ status: 403, errMessage: 'Token is not valid!' })
            try {
                const user = await db.User.findOne({
                    where: { id: payload.sub, statusId: 'S1' },
                    attributes: { exclude: ['password', 'image', 'usertoken'] },
                    raw: true
                })
                if (!user) return resolve({ status: 404, errMessage: 'User is not exits' })
                resolve({ user })
            } catch (e) {
                resolve({ status: 500, errMessage: 'Error from server' })
            }
        })
    })
}

let requireRoles = (roles) => async (req, res, next) => {
    const result = await getUserFromRequest(req)
    if (!result.user) {
        return res.status(result.status).json({ status: false, errCode: -1, errMessage: result.errMessage, refresh: true })
    }
    if (roles && !roles.includes(result.user.roleId)) {
        return res.status(403).json({ status: false, errCode: -1, errMessage: 'Bạn không có đủ quyền' })
    }
    req.user = result.user
    next()
}

const middlewareControllers = {
    verifyTokenUser: requireRoles(null),
    verifyTokenAdmin: requireRoles(STAFF_ROLES),
    verifyTokenSuperAdmin: requireRoles([ROLES.ADMIN]),
    verifyTokenShipper: requireRoles([ROLES.SHIPPER]),
    verifyTokenShipperOrStaff: requireRoles([ROLES.SHIPPER, ...STAFF_ROLES]),
    // Không bắt buộc đăng nhập, nhưng nếu có token hợp lệ thì gắn req.user
    optionalUser: async (req, res, next) => {
        if (req.headers.authorization) {
            const result = await getUserFromRequest(req)
            if (result.user) req.user = result.user
        }
        next()
    },
    // User thường chỉ được thao tác trên dữ liệu của chính mình:
    // ghi đè userId (body/query) bằng id trong token. Staff thì giữ nguyên.
    bindSelf: (req, res, next) => {
        if (req.user && !isStaff(req.user)) {
            if (req.body && typeof req.body === 'object') req.body.userId = req.user.id
            if (req.query) req.query.userId = String(req.user.id)
        }
        next()
    },
}

module.exports = middlewareControllers
module.exports.ROLES = ROLES
module.exports.STAFF_ROLES = STAFF_ROLES
module.exports.isStaff = isStaff
module.exports.getUserFromToken = getUserFromToken
