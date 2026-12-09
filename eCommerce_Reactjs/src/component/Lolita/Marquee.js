import React from 'react';

const ITEMS = ['Thuê váy từ 1 ngày', 'Giặt sấy thơm tho', 'Tư vấn size miễn phí', 'Sweet · Classic · Gothic', 'Cosplay cho mọi lễ hội', 'Thanh toán VNPay an toàn']

// Dải ruy băng chạy chữ
function Marquee() {
    const row = ITEMS.map((t, i) => <span key={i}>{t}<i aria-hidden="true">{i % 2 ? '✿' : '♡'}</i></span>)
    return (
        <div className="lo-marquee" aria-label={ITEMS.join(', ')}>
            <div className="lo-marquee-track" aria-hidden="true">
                {row}{row}
            </div>
        </div>
    )
}

export default Marquee;
