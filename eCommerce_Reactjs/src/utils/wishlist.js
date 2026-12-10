// Danh sách váy yêu thích, lưu trên trình duyệt của khách (không cần đăng nhập).
// Chỉ lưu thông tin nhẹ (không lưu ảnh base64 để khỏi đầy localStorage).
const KEY = 'loliWishlist'
const EVENT = 'lo-wishlist-change'

export const getWishlist = () => {
    try {
        const v = JSON.parse(localStorage.getItem(KEY))
        return Array.isArray(v) ? v : []
    } catch (e) {
        return []
    }
}

const save = (list) => {
    try {
        localStorage.setItem(KEY, JSON.stringify(list.slice(0, 100)))
    } catch (e) { /* hết dung lượng hoặc bị chặn: bỏ qua */ }
    window.dispatchEvent(new Event(EVENT))
}

export const isWished = (id) => getWishlist().some(x => String(x.id) === String(id))

export const toggleWish = (item) => {
    const list = getWishlist()
    const exists = list.some(x => String(x.id) === String(item.id))
    save(exists ? list.filter(x => String(x.id) !== String(item.id)) : [{ ...item, addedAt: Date.now() }, ...list])
    return !exists
}

export const removeWish = (id) => save(getWishlist().filter(x => String(x.id) !== String(id)))

export const onWishlistChange = (cb) => {
    const handler = () => cb(getWishlist())
    window.addEventListener(EVENT, handler)
    window.addEventListener('storage', handler) // đồng bộ giữa các tab
    return () => {
        window.removeEventListener(EVENT, handler)
        window.removeEventListener('storage', handler)
    }
}
