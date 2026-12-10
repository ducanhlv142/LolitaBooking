import React from 'react';
import { Link } from 'react-router-dom';
import Mascot from '../../component/Lolita/Mascot';

function Footer(props) {
  const year = new Date().getFullYear()
  return (
    <footer className="lo-footer">
      <div className="container">
        <div className="row">
          <div className="col-lg-4 col-md-6 mb-4">
            <h4>LoliKun</h4>
            <p>Tiệm váy lolita &amp; cosplay nhỏ xinh. Mua hoặc thuê theo ngày, để bạn được làm nàng công chúa trong mọi buổi hẹn, chụp ảnh hay lễ hội ✿</p>
            <div className="lo-social">
              <Link to="/user/messenger" aria-label="Nhắn tin cho shop"><i className="fa-brands fa-facebook-messenger" /></Link>
              <a href="mailto:uyenthanhhouse@gmail.com" aria-label="Email"><i className="fa-solid fa-envelope" /></a>
              <a href="tel:0792322310" aria-label="Gọi điện"><i className="fa-solid fa-phone" /></a>
            </div>
          </div>
          <div className="col-lg-2 col-md-6 mb-4">
            <h4>Mua sắm</h4>
            <ul>
              <li><Link to="/shop">Cửa hàng</Link></li>
              <li><Link to="/voucher">Ưu đãi</Link></li>
              <li><Link to="/blog">Tin tức</Link></li>
            </ul>
          </div>
          <div className="col-lg-3 col-md-6 mb-4">
            <h4>Thuê váy</h4>
            <ul>
              <li><Link to="/shop?mode=rent">Váy cho thuê</Link></li>
              <li><Link to="/rules">Nội quy cho thuê</Link></li>
              <li><Link to="/wishlist">Váy yêu thích</Link></li>
              <li><Link to="/shopcart">Giỏ hàng</Link></li>
              <li><Link to="/login">Tài khoản của tôi</Link></li>
            </ul>
          </div>
          <div className="col-lg-3 col-md-6 mb-4 text-center">
            <Mascot className="lo-footer-mascot" />
            <p className="mt-2 mb-0">0792 322 310<br />uyenthanhhouse@gmail.com</p>
          </div>
        </div>
        <div className="lo-footer-bottom">
          <span>Bản quyền ©{year} LoliKun ♡</span>
          {/* Template gốc của Colorlib dùng giấy phép CC BY 3.0: giữ dòng ghi công này */}
          <span>Template gốc bởi <a href="https://colorlib.com" target="_blank" rel="noopener noreferrer">Colorlib</a></span>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
