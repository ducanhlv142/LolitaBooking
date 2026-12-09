// Ảnh minh hoạ lấy từ Unsplash (giấy phép Unsplash: dùng miễn phí, kể cả thương mại).
// Trước khi deploy thật nên thay bằng ảnh chụp váy của chính shop.
const u = (id, w = 1200) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=75`

export const LOLITA_PHOTOS = {
    walkway: { id: '1741479819301-4517749f54ea', alt: 'Hai cô gái mặc lolita dạo bước', page: 'https://unsplash.com/photos/PY2rn6qq19o' },
    duo: { id: '1741479819303-66993683d761', alt: 'Hai cô gái tạo dáng với váy lolita', page: 'https://unsplash.com/photos/elFxK7N2uwA' },
    strawberry: { id: '1778779063770-6e00613bc85f', alt: 'Váy lolita dâu tây bèo nhún trên ma-nơ-canh', page: 'https://unsplash.com/photos/SBNUsNk-Zfo' },
    whiteLace: { id: '1624372536109-feefa1212222', alt: 'Váy ren trắng', page: 'https://unsplash.com/photos/1LQYUE-ZwIo' },
    teddy: { id: '1783481952038-344067260aae', alt: 'Cô gái váy bèo ôm gấu bông trắng', page: 'https://unsplash.com/photos/Mifl83E-Fjw' },
    gothic: { id: '1784047350539-02b5a320b9cb', alt: 'Trang phục gothic đen thắt nơ', page: 'https://unsplash.com/photos/9C8KOUoV_os' },
    blueHat: { id: '1783963526290-05afbdaf62c9', alt: 'Váy xanh và mũ trong công viên', page: 'https://unsplash.com/photos/PiUKSDwPCq0' },
    floral: { id: '1780509236692-f4284fa76eb0', alt: 'Trang điểm và phụ kiện hoa cài tóc', page: 'https://unsplash.com/photos/QleTJ4Bty9I' },
}

export const photoUrl = (key, w) => u(LOLITA_PHOTOS[key].id, w)

// Banner mặc định khi admin chưa tạo banner nào
export const DEFAULT_BANNERS = [
    { image: photoUrl('walkway', 1800), name: 'Bộ sưu tập Sakura' },
    { image: photoUrl('strawberry', 1800), name: 'Strawberry Sweet Lolita' },
    { image: photoUrl('gothic', 1800), name: 'Gothic Night' },
]

export const LOOKBOOK = [
    { key: 'duo', title: 'Hẹn hò tiệc trà', tag: 'Sweet' },
    { key: 'teddy', title: 'Ngọt ngào bên gấu bông', tag: 'Classic' },
    { key: 'gothic', title: 'Đêm gothic huyền bí', tag: 'Gothic' },
    { key: 'whiteLace', title: 'Ren trắng tinh khôi', tag: 'Shiro' },
    { key: 'blueHat', title: 'Dạo công viên mùa xuân', tag: 'Classic' },
    { key: 'floral', title: 'Phụ kiện hoa cài tóc', tag: 'Accessory' },
]
