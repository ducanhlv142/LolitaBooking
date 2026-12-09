// Xác thực Firebase ID token (đăng nhập Google/Facebook) mà không cần service account.
// Theo hướng dẫn của Firebase: token ký RS256, kiểm tra bằng public cert của Google,
// aud = projectId, iss = https://securetoken.google.com/<projectId>.
const jwt = require('jsonwebtoken')
const fetch = require('node-fetch')
require('dotenv').config()

const CERT_URL = 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
let cache = { certs: null, expiresAt: 0 }

let getCerts = async () => {
    if (cache.certs && Date.now() < cache.expiresAt) return cache.certs
    const res = await fetch(CERT_URL)
    if (!res.ok) throw new Error('Không tải được public key của Firebase')
    const certs = await res.json()
    const cc = res.headers.get('cache-control') || ''
    const m = cc.match(/max-age=(\d+)/)
    cache = { certs, expiresAt: Date.now() + (m ? Number(m[1]) * 1000 : 3600 * 1000) }
    return certs
}

let verifyFirebaseIdToken = async (idToken) => {
    // Mặc định là project Firebase đang dùng ở frontend (eCommerce_Reactjs/src/utils/firebase.js)
    const projectId = process.env.FIREBASE_PROJECT_ID || 'ecom-chat-1d35c'
    if (!projectId) throw new Error('Chưa cấu hình FIREBASE_PROJECT_ID')
    const decoded = jwt.decode(idToken, { complete: true })
    if (!decoded || !decoded.header || decoded.header.alg !== 'RS256') throw new Error('Token không hợp lệ')
    const certs = await getCerts()
    const cert = certs[decoded.header.kid]
    if (!cert) throw new Error('Token không hợp lệ')
    const payload = jwt.verify(idToken, cert, {
        algorithms: ['RS256'],
        audience: projectId,
        issuer: `https://securetoken.google.com/${projectId}`,
    })
    if (!payload.sub) throw new Error('Token không hợp lệ')
    return payload
}

module.exports = { verifyFirebaseIdToken }
