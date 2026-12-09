// Gợi ý size từ số đo người dùng nhập (chiều cao, cân nặng, vòng ngực, vòng eo).
// Mỗi size có khoảng số đo "mặc vừa" do admin nhập (bustMin/bustMax, waistMin/waistMax,
// fitHeightMin/fitHeightMax, fitWeightMin/fitWeightMax). Size chưa nhập thì dùng bảng size chung.
// Sau này phần đo bằng webcam chỉ cần đổ số đo vào hàm suggestSize là dùng lại được.

// Bảng size chung (ước lượng) cho váy lolita, dùng khi sản phẩm chưa có bảng size riêng
export const GENERIC_SIZE_CHART = {
    S: { bustMin: 78, bustMax: 84, waistMin: 60, waistMax: 66, fitHeightMin: 145, fitHeightMax: 158, fitWeightMin: 38, fitWeightMax: 48 },
    M: { bustMin: 84, bustMax: 90, waistMin: 66, waistMax: 72, fitHeightMin: 155, fitHeightMax: 163, fitWeightMin: 46, fitWeightMax: 55 },
    L: { bustMin: 90, bustMax: 96, waistMin: 72, waistMax: 78, fitHeightMin: 160, fitHeightMax: 168, fitWeightMin: 53, fitWeightMax: 61 },
    XL: { bustMin: 96, bustMax: 102, waistMin: 78, waistMax: 84, fitHeightMin: 165, fitHeightMax: 173, fitWeightMin: 59, fitWeightMax: 67 },
    XXL: { bustMin: 102, bustMax: 108, waistMin: 84, waistMax: 90, fitHeightMin: 170, fitHeightMax: 180, fitWeightMin: 65, fitWeightMax: 80 },
}

// Vòng ngực / eo quyết định vừa hay không nên nặng ký hơn chiều cao / cân nặng.
// tolerance: lệch bao nhiêu đơn vị thì tính là 1 "điểm phạt".
const MEASURES = [
    { key: 'bust', min: 'bustMin', max: 'bustMax', weight: 1.0, tolerance: 4 },
    { key: 'waist', min: 'waistMin', max: 'waistMax', weight: 1.0, tolerance: 4 },
    { key: 'height', min: 'fitHeightMin', max: 'fitHeightMax', weight: 0.5, tolerance: 5 },
    { key: 'weight', min: 'fitWeightMin', max: 'fitWeightMax', weight: 0.5, tolerance: 4 },
]

const toNum = (v) => {
    if (v === null || v === undefined || v === '') return null
    const n = Number(v)
    return Number.isFinite(n) && n > 0 ? n : null
}

// Lấy khoảng số đo của 1 size: ưu tiên dữ liệu admin nhập, thiếu thì lấy bảng chung theo tên size
export const getFitRange = (size) => {
    const label = size && size.sizeData && size.sizeData.value ? String(size.sizeData.value).toUpperCase() : ''
    const generic = GENERIC_SIZE_CHART[label] || {}
    let range = {}
    let usesGeneric = false
    MEASURES.forEach(m => {
        const min = toNum(size[m.min]), max = toNum(size[m.max])
        if (min !== null || max !== null) {
            range[m.min] = min
            range[m.max] = max
        } else if (generic[m.min] !== undefined) {
            range[m.min] = generic[m.min]
            range[m.max] = generic[m.max]
            usesGeneric = true
        }
    })
    return { range, usesGeneric }
}

// Điểm phạt của 1 size: 0 = mọi số đo đã nhập đều nằm trong khoảng
export const scoreSize = (size, body) => {
    const { range, usesGeneric } = getFitRange(size)
    let penalty = 0, compared = 0, misses = []
    MEASURES.forEach(m => {
        const v = toNum(body[m.key])
        const min = toNum(range[m.min]), max = toNum(range[m.max])
        if (v === null || (min === null && max === null)) return
        compared += m.weight
        let diff = 0
        if (min !== null && v < min) diff = min - v
        if (max !== null && v > max) diff = v - max
        if (diff > 0) {
            penalty += (diff / m.tolerance) * m.weight
            misses.push({ key: m.key, direction: min !== null && v < min ? 'small' : 'large', diff })
        }
    })
    return { penalty, compared, misses, usesGeneric }
}

const LABELS = { bust: 'vòng ngực', waist: 'vòng eo', height: 'chiều cao', weight: 'cân nặng' }

/**
 * @param sizes  mảng productDetailSize của sản phẩm (có sizeData.value, stock, và các cột fit)
 * @param body   { height, weight, bust, waist } (cm, kg)
 * @returns null nếu chưa đủ số đo, ngược lại { size, level: 'fit'|'close'|'none', note, usesGeneric }
 */
export const suggestSize = (sizes, body) => {
    if (!Array.isArray(sizes) || sizes.length === 0) return null
    const hasAny = ['height', 'weight', 'bust', 'waist'].some(k => toNum(body[k]) !== null)
    if (!hasAny) return null

    let best = null
    sizes.forEach((size, idx) => {
        const s = scoreSize(size, body)
        if (s.compared === 0) return
        // Bằng điểm thì ưu tiên size còn hàng, rồi size nhỏ hơn (đứng trước trong danh sách)
        const inStock = size.stock === undefined || size.stock > 0 ? 0 : 1
        const key = [s.penalty, inStock, idx]
        if (!best || key[0] < best.key[0] || (key[0] === best.key[0] && (key[1] < best.key[1] || (key[1] === best.key[1] && key[2] < best.key[2])))) {
            best = { size, key, score: s }
        }
    })
    if (!best) return null

    const { penalty, misses, usesGeneric } = best.score
    let level = penalty === 0 ? 'fit' : penalty <= 1.5 ? 'close' : 'none'
    let note = ''
    if (level === 'fit') note = 'Số đo của bạn nằm trong khoảng của size này.'
    else {
        note = misses.map(m => `${LABELS[m.key]} ${m.direction === 'small' ? 'nhỏ' : 'lớn'} hơn khoảng ${Math.round(m.diff)}${m.key === 'weight' ? 'kg' : 'cm'}`).join(', ')
        note = (level === 'close' ? 'Gần vừa: ' : 'Chưa có size thật sự vừa: ') + note + '.'
    }
    if (usesGeneric) note += ' (Ước lượng theo bảng size chung, nên hỏi shop để chắc chắn.)'
    return { size: best.size, level, note, usesGeneric }
}
