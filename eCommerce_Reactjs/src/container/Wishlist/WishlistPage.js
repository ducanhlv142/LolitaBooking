import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ItemProduct from '../../component/Product/ItemProduct';
import Mascot from '../../component/Lolita/Mascot';
import { getDetailProductByIdService } from '../../services/userService';
import { getWishlist, onWishlistChange } from '../../utils/wishlist';

// Trang váy yêu thích: lấy danh sách id đã lưu trên máy, tải lại thông tin mới nhất từ server
function WishlistPage() {
    const [items, setItems] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        let alive = true
        const load = async (list) => {
            setLoading(true)
            const results = await Promise.all(list.map(async (w) => {
                try {
                    const res = await getDetailProductByIdService(w.id)
                    return res && res.errCode === 0 && res.data ? res.data : null
                } catch (e) {
                    return null
                }
            }))
            if (!alive) return
            // Sản phẩm đã bị xoá / ẩn thì bỏ qua
            setItems(results.filter(p => p && p.productDetail && p.productDetail.length > 0))
            setLoading(false)
        }
        load(getWishlist())
        const off = onWishlistChange((list) => {
            // Bỏ tim ngay trên trang: ẩn luôn, không cần tải lại
            setItems(prev => prev.filter(p => list.some(w => String(w.id) === String(p.id))))
        })
        return () => { alive = false; off() }
    }, [])

    return (
        <section className="lo-wishlist section_gap">
            <div className="container">
                <div className="main_title">
                    <h2><span>Váy yêu thích</span></h2>
                    <p>Những bộ bạn đã thả tim, lưu ngay trên máy này</p>
                </div>
                {loading && <p className="text-center">Đang tải…</p>}
                {!loading && items.length === 0 &&
                    <div className="lo-wishlist-empty">
                        <Mascot className="lo-wishlist-mascot" />
                        <p>Chưa có váy nào được thả tim. Bấm ♡ trên ảnh sản phẩm để lưu lại nhé!</p>
                        <Link className="main_btn" to="/shop">Dạo cửa hàng</Link>
                    </div>
                }
                <div className="row">
                    {items.map(item => {
                        const d = item.productDetail[0]
                        const img = d.productImage && d.productImage[0] ? d.productImage[0].image : ''
                        return (
                            <ItemProduct key={item.id} detail={d} id={item.id} type="col-lg-3 col-md-4 col-sm-6"
                                name={item.name} img={img} price={d.originalPrice} discountPrice={d.discountPrice} />
                        )
                    })}
                </div>
            </div>
        </section>
    )
}

export default WishlistPage;
