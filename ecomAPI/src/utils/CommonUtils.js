import JWT from 'jsonwebtoken'
require('dotenv').config();

// jsonwebtoken tính exp/iat theo GIÂY. Bản cũ dùng mili-giây nên token gần như không bao giờ hết hạn.
let encodeToken = (userId) => {
    return JWT.sign(
        { iss: 'LolitaBooking', sub: userId },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '3d' }
    )
}
module.exports = {
    encodeToken: encodeToken
}
