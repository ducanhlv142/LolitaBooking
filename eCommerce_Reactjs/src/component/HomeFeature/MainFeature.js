import React from 'react';
function MainFeature(props) {
  return (
      <section className="feature-area section_gap_bottom_custom">
        <div className="container">
          <div className="row">
            <div className="col-lg-3 col-md-6">
              <div className="single-feature">
                <div className="title">
                  <i className="fa-solid fa-calendar-days"></i>
                  <h3>Thuê theo ngày</h3>
                </div>
                <p>Chọn ngày nhận – trả, xem lịch trống ngay</p>
              </div>
            </div>

            <div className="col-lg-3 col-md-6">
              <div className="single-feature">
                <div className="title">
                  <i className="fa-solid fa-ruler-combined"></i>
                  <h3>Gợi ý size</h3>
                </div>
                <p>Nhập số đo, tụi mình chọn size vừa xinh</p>
              </div>
            </div>

            <div className="col-lg-3 col-md-6">
              <div className="single-feature">
                <div className="title">
                  <i className="fa-solid fa-wand-magic-sparkles"></i>
                  <h3>Giặt sấy chu đáo</h3>
                </div>
                <p>Mỗi bộ đều được giặt, ủi trước khi giao</p>
              </div>
            </div>

            <div className="col-lg-3 col-md-6">
              <div className="single-feature">
                <div className="title">
                  <i className="fa-solid fa-shield-halved"></i>
                  <h3>Thanh toán an toàn</h3>
                </div>
                <p>VNPay, PayPal hoặc trả khi nhận đồ</p>
              </div>
            </div>
          </div>
        </div>
      </section>
  );
}

export default MainFeature;