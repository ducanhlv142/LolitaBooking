// Bảo mật cơ bản không cần thêm thư viện:
//  - rateLimit: giới hạn số request trong một khoảng thời gian (theo IP, có thể thêm theo email)
//  - securityHeaders: các header chống nhúng trang, đoán kiểu file, lộ referrer
// Bộ đếm lưu trong RAM: đủ cho 1 server. Chạy nhiều instance thì nên chuyển sang Redis.

const getIp = (req) => {
    // Chỉ tin X-Forwarded-For khi chạy sau reverse proxy (đặt TRUST_PROXY=true)
    if (String(process.env.TRUST_PROXY).toLowerCase() === 'true') {
        const xff = req.headers['x-forwarded-for']
        if (xff) return String(xff).split(',')[0].trim()
    }
    return (req.socket && req.socket.remoteAddress) || req.ip || 'unknown'
}

/**
 * @param name     tên nhóm (để tách bộ đếm giữa các API)
 * @param windowMs độ dài cửa sổ (ms)
 * @param max      số request tối đa trong cửa sổ, theo IP
 * @param maxPerKey (tuỳ chọn) số request tối đa theo khoá phụ, ví dụ email đăng nhập
 * @param keyFrom  (tuỳ chọn) hàm lấy khoá phụ từ req
 */
const rateLimit = ({ name, windowMs, max, maxPerKey, keyFrom, message }) => {
    const hits = new Map()
    const sweep = setInterval(() => {
        const now = Date.now()
        for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k)
    }, Math.max(windowMs, 60 * 1000))
    if (sweep.unref) sweep.unref()

    const hit = (key, limit) => {
        const now = Date.now()
        let entry = hits.get(key)
        if (!entry || entry.resetAt <= now) {
            entry = { count: 0, resetAt: now + windowMs }
            hits.set(key, entry)
        }
        entry.count += 1
        return { blocked: entry.count > limit, retryAfter: Math.ceil((entry.resetAt - now) / 1000) }
    }

    const middleware = (req, res, next) => {
        if (String(process.env.RATE_LIMIT).toLowerCase() === 'false') return next()
        const checks = [hit(`${name}:ip:${getIp(req)}`, max)]
        if (maxPerKey && keyFrom) {
            const k = keyFrom(req)
            if (k) checks.push(hit(`${name}:key:${String(k).toLowerCase().slice(0, 200)}`, maxPerKey))
        }
        const blocked = checks.find(c => c.blocked)
        if (blocked) {
            res.setHeader('Retry-After', String(blocked.retryAfter))
            return res.status(429).json({
                errCode: 429,
                errMessage: message || `Bạn thao tác quá nhiều lần, thử lại sau ${Math.ceil(blocked.retryAfter / 60)} phút`,
            })
        }
        next()
    }
    middleware._reset = () => hits.clear()
    return middleware
}

const MIN = 60 * 1000
const bodyEmail = (req) => req.body && req.body.email

const limits = {
    // Đăng nhập: 10 lần / 15 phút / IP, 5 lần / 15 phút / email (chống dò mật khẩu)
    login: rateLimit({ name: 'login', windowMs: 15 * MIN, max: 10, maxPerKey: 5, keyFrom: bodyEmail, message: 'Đăng nhập sai quá nhiều lần, thử lại sau 15 phút' }),
    loginSocial: rateLimit({ name: 'login-social', windowMs: 15 * MIN, max: 20 }),
    // Đăng ký: 5 tài khoản / giờ / IP
    register: rateLimit({ name: 'register', windowMs: 60 * MIN, max: 5 }),
    // Gửi email (quên mật khẩu, xác thực): 3 lần / 15 phút / email, 10 lần / giờ / IP
    sendMail: rateLimit({ name: 'send-mail', windowMs: 15 * MIN, max: 10, maxPerKey: 3, keyFrom: (req) => bodyEmail(req) || (req.user && req.user.id) }),
    // Đặt lại mật khẩu bằng token: 10 lần / 15 phút / IP
    resetPassword: rateLimit({ name: 'reset-password', windowMs: 15 * MIN, max: 10 }),
    // Tạo đơn / thanh toán: 30 lần / 10 phút / IP
    checkout: rateLimit({ name: 'checkout', windowMs: 10 * MIN, max: 30 }),
}

const securityHeaders = (req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('X-Frame-Options', 'DENY')
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
    res.setHeader('Cross-Origin-Resource-Policy', 'same-site')
    res.removeHeader('X-Powered-By')
    if (String(process.env.HTTPS).toLowerCase() === 'true') {
        res.setHeader('Strict-Transport-Security', 'max-age=15552000; includeSubDomains')
    }
    next()
}

module.exports = { rateLimit, limits, securityHeaders, getIp }
