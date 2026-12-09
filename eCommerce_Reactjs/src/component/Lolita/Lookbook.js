import React from 'react';
import { Link } from 'react-router-dom';
import HeaderContent from '../Content/HeaderContent';
import { LOOKBOOK, photoUrl, LOLITA_PHOTOS } from '../../utils/lolitaImages';

// Lưới ảnh "Lookbook" kiểu tạp chí, ảnh phóng to + chú thích trượt lên khi rê chuột
function Lookbook() {
    return (
        <section className="lo-lookbook section_gap_bottom_custom">
            <div className="container">
                <HeaderContent mainContent="Lookbook mùa này" infoContent="Cảm hứng phối đồ cho từng buổi hẹn" />
                <div className="lo-lookbook-grid">
                    {LOOKBOOK.map((item, i) => (
                        <Link to="/shop" key={item.key} className={`lo-lookbook-item lo-lb-${i}`}>
                            <img src={photoUrl(item.key, 800)} alt={LOLITA_PHOTOS[item.key].alt} loading="lazy" />
                            <div className="lo-lookbook-cap">
                                <em>{item.tag}</em>
                                <b>{item.title}</b>
                                <span>Xem váy tương tự →</span>
                            </div>
                        </Link>
                    ))}
                </div>
                <p className="lo-credit">Ảnh minh hoạ: <a href="https://unsplash.com" target="_blank" rel="noopener noreferrer">Unsplash</a></p>
            </div>
        </section>
    )
}

export default Lookbook;
