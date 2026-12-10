import db from "../models/index";
import bcrypt from "bcryptjs";
import emailService from "./emailService";
import { v4 as uuidv4 } from 'uuid';
import CommonUtils from '../utils/CommonUtils';
import { verifyFirebaseIdToken } from '../utils/firebaseAuth';
const crypto = require('crypto');
const { Op } = require("sequelize");
require('dotenv').config();
const salt = bcrypt.genSaltSync(10);

let buildUrlEmail = (token, userId) => {

    let result = `${process.env.URL_REACT}/verify-email?token=${token}&userId=${userId}`;
    return result;
}

let hashUserPasswordFromBcrypt = (password) => {
    return new Promise(async (resolve, reject) => {
        try {
            let hashPassword = await bcrypt.hashSync(password, salt);
            resolve(hashPassword);
        } catch (error) {
            reject(error)
        }
    })
}
let checkUserEmail = (userEmail) => {
    return new Promise(async (resolve, reject) => {
        try {
            let user = await db.User.findOne({
                where: { email: userEmail }
            })
            if (user) {
                resolve(true)
            } else {
                resolve(false)
            }
        } catch (error) {
            reject(error)
        }
    })
}
let handleCreateNewUser = (data) => {
    return new Promise(async (resolve, reject) => {
        try {
            if (!data.email || !data.lastName) {
                resolve({
                    errCode: 2,
                    errMessage: 'Missing required parameters !'
                })
            } else {
                let check = await checkUserEmail(data.email);
                if (check === true) {
                    resolve({
                        errCode: 1,
                        errMessage: 'Your email is already in used, Plz try another email!'
                    })
                } else {
                    let hashPassword = await hashUserPasswordFromBcrypt(data.password);
                    await db.User.create({
                        email: data.email,
                        password: hashPassword,
                        firstName: data.firstName,
                        lastName: data.lastName,
                        address: data.address,
                        roleId: data.roleId,
                        genderId: data.genderId,
                        phonenumber: data.phonenumber,
                        image: data.avatar,
                        dob: data.dob,
                        isActiveEmail: 0,
                        statusId: 'S1',
                        usertoken: '',
                    })
                    resolve({
                        errCode: 0,
                        message: 'OK'
                    })
                }

            }

        } catch (error) {
            reject(error)
        }
    })
}

let deleteUser = (userId) => {
    return new Promise(async (resolve, reject) => {
        try {

            if (!userId) {
                resolve({
                    errCode: 1,
                    errMessage: `Missing required parameters !`
                })
            } else {
                let foundUser = await db.User.findOne({
                    where: { id: userId }
                })
                if (!foundUser) {
                    resolve({
                        errCode: 2,
                        errMessage: `The user isn't exist`
                    })
                }
                await db.User.destroy({
                    where: { id: userId }
                })
                resolve({
                    errCode: 0,
                    message: `The user is deleted`
                })
            }

        } catch (error) {
            reject(error)
        }
    })
}
let updateUserData = (data) => {
    return new Promise(async (resolve, reject) => {
        try {
            if (!data.id || !data.genderId) {
                resolve({
                    errCode: 2,
                    errMessage: `Missing required parameters`
                })
            } else {
                let user = await db.User.findOne({
                    where: { id: data.id },
                    raw: false
                })
                if (user) {
                    user.firstName = data.firstName
                    user.lastName = data.lastName
                    user.address = data.address
                    user.roleId = data.roleId
                    user.genderId = data.genderId
                    user.phonenumber = data.phonenumber
                    user.dob = data.dob
                    if (data.image) {
                        user.image = data.image
                    }
                    await user.save();
                    resolve({
                        errCode: 0,
                        errMessage: 'Update the user succeeds!'
                    })
                } else {
                    resolve({
                        errCode: 1,
                        errMessage: 'User not found!'
                    })
                }
            }

        } catch (error) {
            reject(error)
        }
    })
}
let handleLogin = (data) => {
    return new Promise(async (resolve, reject) => {
        try {

            if (!data.email || !data.password) {
                resolve({
                    errCode: 4,
                    errMessage: 'Missing required parameters!'
                })
            }
            else {
                let userData = {};

                let isExist = await checkUserEmail(data.email);

                if (isExist === true) {
                    let user = await db.User.findOne({
                        attributes: ['email', 'roleId', 'password', 'firstName', 'lastName', 'id'],
                        where: { email: data.email, statusId: 'S1' },
                        raw: true
                    })
                    if (user) {
                        let check = await bcrypt.compareSync(data.password, user.password);
                        if (check && data.password === LEGACY_SOCIAL_PASSWORD) {
                            // Tài khoản tạo bằng Google/Facebook ở bản cũ đều có chung mật khẩu này -> chặn
                            userData.errCode = 3;
                            userData.errMessage = 'Tài khoản này đăng nhập bằng Google/Facebook. Hãy dùng nút đăng nhập mạng xã hội hoặc "Quên mật khẩu".';
                        } else if (check) {
                            userData.errCode = 0;
                            userData.errMessage = 'Ok';

                            delete user.password;

                            userData.user = user;
                            userData.accessToken = CommonUtils.encodeToken(user.id)
                        } else {
                            userData.errCode = 3;

                            userData.errMessage = 'Wrong password';
                        }
                    } else {
                        userData.errCode = 2;
                        userData.errMessage = 'User not found!'
                    }
                } else {
                    userData.errCode = 1;
                    userData.errMessage = `Your's email isn't exist in your system. plz try other email`
                }
                resolve(userData)
            }


        } catch (error) {
            reject(error)
        }
    })
}
let handleChangePassword = (data) => {
    return new Promise(async (resolve, reject) => {
        try {
            if (!data.id || !data.password || !data.oldpassword) {
                resolve({
                    errCode: 1,
                    errMessage: 'Missing required parameter!'
                })
            } else {
                let user = await db.User.findOne({
                    where: { id: data.id },
                    raw: false
                })
                if (await bcrypt.compareSync(data.oldpassword, user.password)) {
                    if (user) {
                        user.password = await hashUserPasswordFromBcrypt(data.password);
                        await user.save();
                    }
                    resolve({
                        errCode: 0,
                        errMessage: 'ok'
                    })
                }
                else {
                    resolve({
                        errCode: 2,
                        errMessage: 'Mật khẩu cũ không chính xác'
                    })
                }

            }
        } catch (error) {
            reject(error)
        }
    })
}
let getAllUser = (data) => {
    return new Promise(async (resolve, reject) => {
        try {
            let objectFilter = {
                where: { statusId: 'S1' },
                attributes: {
                    exclude: ['password', 'image']
                },
                include: [
                    { model: db.Allcode, as: 'roleData', attributes: ['value', 'code'] },
                    { model: db.Allcode, as: 'genderData', attributes: ['value', 'code'] },
                ],
                raw: true,
                nest: true
            }
            if (data.limit && data.offset) {
                objectFilter.limit = +data.limit
                objectFilter.offset = +data.offset
            }
            if (data.keyword !== '') objectFilter.where = { ...objectFilter.where, phonenumber: { [Op.substring]: data.keyword } }
            let res = await db.User.findAndCountAll(objectFilter)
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
let getDetailUserById = (userid) => {
    return new Promise(async (resolve, reject) => {
        try {
            if (!userid) {
                resolve({
                    errCode: 1,
                    errMessage: 'Missing required parameters!'
                })
            } else {
                let res = await db.User.findOne({
                    where: { id: userid, statusId: 'S1' },
                    attributes: {
                        exclude: ['password']
                    },
                    include: [
                        { model: db.Allcode, as: 'roleData', attributes: ['value', 'code'] },
                        { model: db.Allcode, as: 'genderData', attributes: ['value', 'code'] },
                    ],
                    raw: true,
                    nest: true
                })
                if (res.image) {
                    res.image = new Buffer(res.image, 'base64').toString('binary');
                }
                resolve({
                    errCode: 0,
                    data: res
                })
            }
        } catch (error) {
            reject(error)
        }
    })
}
let getDetailUserByEmail = (email) => {
    return new Promise(async (resolve, reject) => {
        try {
            if (!email) {
                resolve({
                    errCode: 1,
                    errMessage: 'Missing required parameters!'
                })
            } else {
                let res = await db.User.findOne({
                    where: { id: userid, statusId: 'S1' },
                    attributes: ['password']

                })
                resolve({
                    errCode: 0,
                    data: res
                })
            }
        } catch (error) {
            reject(error)
        }
    })
}
let handleSendVerifyEmailUser = (data) => {
    return new Promise(async (resolve, reject) => {
        try {

            if (!data.id) {
                resolve({
                    errCode: 1,
                    errMessage: 'Missing required parameter!'
                })
            } else {
                let user = await db.User.findOne({
                    where: { id: data.id },
                    attributes: {
                        exclude: ['password']
                    },
                    raw: false
                })

                if (user) {
                    let token = makeExpiringToken(24 * 60 * 60 * 1000); // link xác thực dùng được 24 giờ
                    user.usertoken = token;
                    await emailService.sendSimpleEmail({
                        firstName: user.firstName,
                        lastName: user.lastName,
                        redirectLink: buildUrlEmail(token, user.id),
                        email: user.email,
                        type: 'verifyEmail'
                    })
                    await user.save();

                }
                resolve({
                    errCode: 0,
                    errMessage: 'ok'
                })
            }
        } catch (error) {
            reject(error)
        }
    })
}
let handleVerifyEmailUser = (data) => {
    return new Promise(async (resolve, reject) => {
        try {
            if (!data.id || !data.token) {
                resolve({
                    errCode: 1,
                    errMessage: 'Missing required parameter!'
                })
            } else {
                let user = await db.User.findOne({
                    where: {
                        id: data.id,
                        usertoken: data.token
                    },
                    attributes: {
                        exclude: ['password']
                    },
                    raw: false
                })

                if (user && isTokenExpired(user.usertoken)) {
                    resolve({ errCode: 3, errMessage: 'Link xác thực đã hết hạn, hãy gửi lại email xác thực' })
                    return
                }
                if (user) {
                    user.isActiveEmail = 1
                    user.usertoken = "";

                    await user.save();
                    resolve({
                        errCode: 0,
                        errMessage: 'ok'
                    })

                } else {
                    resolve({
                        errCode: 2,
                        errMessage: 'User not found!'
                    })
                }

            }
        } catch (error) {
            reject(error)
        }
    })
}
let handleSendEmailForgotPassword = (email) => {
    return new Promise(async (resolve, reject) => {
        try {
            if (!email) {
                resolve({
                    errCode: 1,
                    errMessage: 'Missing required parameter!'
                })
            } else {
                let check = await checkUserEmail(email)
                if (check === true) {
                    let user = await db.User.findOne({
                        where: { email: email },
                        attributes: {
                            exclude: ['password']
                        },
                        raw: false
                    })

                    if (user) {
                        let token = makeExpiringToken(30 * 60 * 1000); // link quên mật khẩu dùng được 30 phút
                        user.usertoken = token;
                        await emailService.sendSimpleEmail({
                            firstName: user.firstName,
                            lastName: user.lastName,
                            redirectLink: `${String(process.env.URL_REACT || '').split(',')[0].trim()}/verify-forgotpassword?token=${encodeURIComponent(token)}&userId=${user.id}`,
                            email: user.email,
                            type: 'forgotpassword'
                        })
                        await user.save();

                    }
                    resolve({
                        errCode: 0,
                        errMessage: 'ok'
                    })
                } else {
                    // Trả lời giống hệt khi email có tồn tại để không bị dò xem email nào đã đăng ký
                    resolve({
                        errCode: 0,
                        errMessage: 'ok'
                    })
                }



            }
        } catch (error) {
            reject(error)
        }
    })
}
let handleForgotPassword = (data) => {
    return new Promise(async (resolve, reject) => {
        try {
            if (!data.id || !data.token || !data.password) {
                resolve({
                    errCode: 1,
                    errMessage: 'Missing required parameter!'
                })
            } else {
                let user = await db.User.findOne({
                    where: {
                        id: data.id,
                        usertoken: data.token
                    },
                    attributes: {
                        exclude: ['password']
                    },
                    raw: false
                })

                // Bản cũ báo "ok" kể cả khi token sai, và token không bao giờ hết hạn
                if (!user || isTokenExpired(user.usertoken)) {
                    resolve({ errCode: 2, errMessage: 'Link đặt lại mật khẩu không hợp lệ hoặc đã hết hạn (30 phút). Hãy yêu cầu lại.' })
                    return
                }
                if (String(data.password).length < 6) {
                    resolve({ errCode: 3, errMessage: 'Mật khẩu mới cần ít nhất 6 ký tự' })
                    return
                }
                user.password = await hashUserPasswordFromBcrypt(data.password);
                user.usertoken = "";
                await user.save();
                resolve({
                    errCode: 0,
                    errMessage: 'ok'
                })
            }
        } catch (error) {
            reject(error)
        }
    })
}
let checkPhonenumberEmail = (data) => {
    return new Promise(async (resolve, reject) => {
        try {
            let phone = await db.User.findOne({
                where: { phonenumber: data.phonenumber }
            })
            let email = await db.User.findOne({
                where: { email: data.email }
            })
            if (phone) {
                resolve({
                    isCheck: true,
                    errMessage: "Số điện thoại đã tồn tại"
                })
            }
            if (email) {
                resolve({
                    isCheck: true,
                    errMessage: "Email đã tồn tại"
                })
            }

            resolve({
                isCheck: false,
                errMessage: "Hợp lệ"
            })

        } catch (error) {
            reject(error)
        }
    })
}
const LEGACY_SOCIAL_PASSWORD = 'passwordsecrect'

// Token gửi qua email: "<uuid>.<thời điểm hết hạn ms>". Token kiểu cũ (không có hạn) coi như hết hạn.
let makeExpiringToken = (ttlMs) => `${uuidv4()}.${Date.now() + ttlMs}`
let isTokenExpired = (token) => {
    const parts = String(token || '').split('.')
    const exp = Number(parts[1])
    return parts.length !== 2 || !Number.isFinite(exp) || Date.now() > exp
}

// Đăng nhập Google/Facebook: server tự xác thực Firebase ID token rồi mới cấp JWT
let handleLoginSocial = async (data) => {
    if (!data || !data.idToken) return { errCode: 1, errMessage: 'Missing required parameters!' }
    let payload
    try {
        payload = await verifyFirebaseIdToken(data.idToken)
    } catch (e) {
        return { errCode: 2, errMessage: 'Đăng nhập mạng xã hội không hợp lệ' }
    }
    const email = payload.email
    if (!email) return { errCode: 3, errMessage: 'Tài khoản mạng xã hội không có email' }

    let user = await db.User.findOne({ where: { email: email }, raw: true })
    if (user) {
        // Chỉ ghép vào tài khoản có sẵn khi provider xác nhận email là thật
        if (!payload.email_verified) {
            return { errCode: 4, errMessage: 'Email này đã có tài khoản. Hãy đăng nhập bằng mật khẩu.' }
        }
        if (user.statusId !== 'S1') return { errCode: 5, errMessage: 'Tài khoản đã bị khoá' }
    } else {
        const randomPassword = crypto.randomBytes(24).toString('hex')
        await db.User.create({
            email: email,
            password: await hashUserPasswordFromBcrypt(randomPassword),
            lastName: payload.name || email.split('@')[0],
            phonenumber: payload.phone_number || null,
            image: typeof data.avatar === 'string' && data.avatar.startsWith('data:image/') && data.avatar.length < 2 * 1024 * 1024 ? data.avatar : null,
            roleId: 'R2',
            statusId: 'S1',
            isActiveEmail: payload.email_verified ? 1 : 0,
            usertoken: '',
        })
        user = await db.User.findOne({ where: { email: email }, raw: true })
    }
    return {
        errCode: 0,
        errMessage: 'Ok',
        user: { email: user.email, roleId: user.roleId, firstName: user.firstName, lastName: user.lastName, id: user.id },
        accessToken: CommonUtils.encodeToken(user.id)
    }
}

let getRoleOfUser = async (id) => {
    if (!id) return undefined
    let user = await db.User.findOne({ where: { id: id }, attributes: ['roleId'], raw: true })
    return user ? user.roleId : undefined
}
module.exports = {
    makeExpiringToken: makeExpiringToken,
    isTokenExpired: isTokenExpired,
    handleLoginSocial: handleLoginSocial,
    getRoleOfUser: getRoleOfUser,
    handleCreateNewUser: handleCreateNewUser,
    deleteUser: deleteUser,
    updateUserData: updateUserData,
    handleLogin: handleLogin,
    handleChangePassword: handleChangePassword,
    getAllUser: getAllUser,
    getDetailUserById: getDetailUserById,
    handleSendVerifyEmailUser: handleSendVerifyEmailUser,
    handleVerifyEmailUser: handleVerifyEmailUser,
    handleSendEmailForgotPassword: handleSendEmailForgotPassword,
    handleForgotPassword: handleForgotPassword,
    checkPhonenumberEmail: checkPhonenumberEmail
}