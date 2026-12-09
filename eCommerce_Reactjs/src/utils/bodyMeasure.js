// Ước lượng số đo cơ thể từ các điểm khớp (pose landmarks) của MediaPipe, chụp chính diện.
// Đầu vào: landmarks chuẩn hoá (x, y trong 0..1), kích thước khung hình, chiều cao thật (cm).
// Đây là ƯỚC LƯỢNG (thường lệch vài cm): ảnh 2D không đo được độ dày cơ thể, nên độ dày
// được suy ra theo tỉ lệ trung bình. Người dùng luôn được sửa lại số trước khi dùng.

export const LM = {
    NOSE: 0, L_SHOULDER: 11, R_SHOULDER: 12, L_HIP: 23, R_HIP: 24,
    L_ANKLE: 27, R_ANKLE: 28, L_HEEL: 29, R_HEEL: 30, L_FOOT: 31, R_FOOT: 32,
}
const REQUIRED = [LM.NOSE, LM.L_SHOULDER, LM.R_SHOULDER, LM.L_HIP, LM.R_HIP, LM.L_ANKLE, LM.R_ANKLE]

// Hệ số nhân trắc (trung bình người trưởng thành), có thể tinh chỉnh dần theo dữ liệu thật của shop
export const ANTHRO = {
    NOSE_TO_ANKLE_RATIO: 0.885,   // khoảng mũi → mắt cá ≈ 88.5% chiều cao
    SHOULDER_BREADTH: 1.12,       // bề ngang vai thật / khoảng cách 2 khớp vai
    CHEST_FROM_SHOULDER: 0.9,     // bề ngang ngực / bề ngang vai
    HIP_BREADTH: 1.95,            // bề ngang hông thật / khoảng cách 2 khớp hông
    CHEST_DEPTH: 0.72,            // độ dày ngực / bề ngang ngực
    WAIST_DEPTH: 0.74,
    HIP_DEPTH: 0.66,
}

const dist = (a, b, w, h) => Math.hypot((a.x - b.x) * w, (a.y - b.y) * h)

// Chu vi elip (công thức Ramanujan), a, b là bán trục
export const ellipsePerimeter = (width, depth) => {
    const a = width / 2, b = depth / 2
    return Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)))
}

/**
 * Kiểm tra 1 khung hình: đủ cả người trong khung, đứng thẳng chính diện chưa.
 * Trả về { ok, reason }.
 */
export const checkPose = (lm, minVisibility = 0.6) => {
    if (!lm || lm.length < 33) return { ok: false, reason: 'Chưa thấy người trong khung hình' }
    for (const i of REQUIRED) {
        const p = lm[i]
        if (!p || (p.visibility !== undefined && p.visibility < minVisibility)) {
            return { ok: false, reason: i >= LM.L_ANKLE ? 'Lùi ra xa để thấy cả bàn chân' : 'Đứng vào giữa khung hình' }
        }
        if (p.x < 0.02 || p.x > 0.98 || p.y < 0.02 || p.y > 0.98) {
            return { ok: false, reason: 'Lùi ra xa một chút, cả người phải nằm trong khung' }
        }
    }
    const shoulderDy = Math.abs(lm[LM.L_SHOULDER].y - lm[LM.R_SHOULDER].y)
    const shoulderDx = Math.abs(lm[LM.L_SHOULDER].x - lm[LM.R_SHOULDER].x)
    if (shoulderDx < 0.04) return { ok: false, reason: 'Quay chính diện về phía camera' }
    if (shoulderDy / shoulderDx > 0.2) return { ok: false, reason: 'Đứng thẳng, hai vai ngang nhau' }
    return { ok: true }
}

/**
 * Tính số đo từ 1 khung hình.
 * @returns null nếu khung hình không dùng được, ngược lại { bust, waist, hip, shoulder } (cm)
 */
export const measureFrame = (lm, width, height, heightCm) => {
    if (!checkPose(lm).ok || !(heightCm > 100 && heightCm < 230)) return null
    const ankleMid = { x: (lm[LM.L_ANKLE].x + lm[LM.R_ANKLE].x) / 2, y: (lm[LM.L_ANKLE].y + lm[LM.R_ANKLE].y) / 2 }
    const noseToAnklePx = Math.abs(ankleMid.y - lm[LM.NOSE].y) * height
    if (noseToAnklePx < 50) return null
    const cmPerPx = (heightCm * ANTHRO.NOSE_TO_ANKLE_RATIO) / noseToAnklePx

    const shoulderJointCm = dist(lm[LM.L_SHOULDER], lm[LM.R_SHOULDER], width, height) * cmPerPx
    const hipJointCm = dist(lm[LM.L_HIP], lm[LM.R_HIP], width, height) * cmPerPx

    const shoulder = shoulderJointCm * ANTHRO.SHOULDER_BREADTH
    const chestWidth = shoulder * ANTHRO.CHEST_FROM_SHOULDER
    const hipWidth = hipJointCm * ANTHRO.HIP_BREADTH
    // Eo không có điểm khớp riêng: lấy hẹp hơn trung bình ngực và hông
    const waistWidth = (chestWidth * 0.45 + hipWidth * 0.55) * 0.78

    return {
        shoulder,
        bust: ellipsePerimeter(chestWidth, chestWidth * ANTHRO.CHEST_DEPTH),
        waist: ellipsePerimeter(waistWidth, waistWidth * ANTHRO.WAIST_DEPTH),
        hip: ellipsePerimeter(hipWidth, hipWidth * ANTHRO.HIP_DEPTH),
    }
}

// Gộp nhiều khung hình: lấy trung vị để loại khung nhiễu
export const combineMeasurements = (list) => {
    const valid = list.filter(Boolean)
    if (valid.length === 0) return null
    const median = (arr) => {
        const s = [...arr].sort((a, b) => a - b)
        const m = Math.floor(s.length / 2)
        return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
    }
    const out = {}
    ;['shoulder', 'bust', 'waist', 'hip'].forEach(k => { out[k] = Math.round(median(valid.map(v => v[k]))) })
    // Độ ổn định: độ lệch giữa các khung (cm) để báo cho người dùng
    const spread = Math.max(...['bust', 'waist', 'hip'].map(k => {
        const vals = valid.map(v => v[k])
        return Math.max(...vals) - Math.min(...vals)
    }))
    out.frames = valid.length
    out.spread = Math.round(spread)
    return out
}
