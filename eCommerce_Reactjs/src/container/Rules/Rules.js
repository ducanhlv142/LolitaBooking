import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import './Rules.scss';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
    faCheckCircle, faExclamationCircle, faTruck, faUser, faClock, faTag, faHandHolding, faArrowRight,
    faCalendarDays, faCoins, faRotateLeft, faRuler, faEnvelope, faShirt,
} from '@fortawesome/free-solid-svg-icons';
import { getRentalPolicyService } from '../../services/userService';

// Giá trị mặc định nếu chưa gọi được API (khớp với backend rentalService)
const DEFAULT_POLICY = { bufferDays: 1, defaultMinDays: 1, defaultMaxDays: 14, maxAdvanceDays: 180, overdueReminderDays: 7, freeShipMinQty: 2 }

const STEPS = [
    { icon: faShirt, title: 'Chọn váy & size', text: 'Bấm "Thuê" ở cửa hàng, chọn mẫu và size. Chưa chắc size? Nhập số đo hoặc bấm "Đo bằng camera".' },
    { icon: faCalendarDays, title: 'Chọn ngày', text: 'Lịch trên trang sản phẩm hiện ngày còn đồ. Bấm ngày nhận rồi ngày trả, giá hiện ngay.' },
    { icon: faCoins, title: 'Thanh toán', text: 'Trả khi nhận đồ hoặc trả trước qua VNPay (tiền thuê + cọc + ship).' },
    { icon: faRotateLeft, title: 'Trả đồ & nhận cọc', text: 'Trả đúng hạn để nhận lại đủ cọc. Shop sẽ nhắn email nhắc trước 1 ngày.' },
]

const Rules = () => {
    const [policy, setPolicy] = useState(DEFAULT_POLICY)
    useEffect(() => {
        getRentalPolicyService().then(res => {
            if (res && res.errCode === 0 && res.data) setPolicy({ ...DEFAULT_POLICY, ...res.data })
        })
    }, [])

    return (
        <div className="rules-container">
            <h1>Thuê váy ở LoliKun</h1>
            <div className="lo-rule-steps">
                {STEPS.map((s, i) => (
                    <div className="lo-rule-step" key={s.title}>
                        <span className="lo-rule-num">{i + 1}</span>
                        <FontAwesomeIcon icon={s.icon} />
                        <b>{s.title}</b>
                        <small>{s.text}</small>
                    </div>
                ))}
            </div>
            <p className="text-center"><Link className="main_btn" to="/shop?mode=rent">Xem váy cho thuê</Link></p>

            <h1>Quy định cho thuê</h1>
            <p><FontAwesomeIcon icon={faUser} />  Điều kiện để thuê: CCCD/Bằng Lái/Cà Vẹt Xe và cọc tiền tùy theo giá trị trang phục (do giá trị đồ cao nên các nàng thông cảm cho shop nhé, có thể trao đổi trực tiếp với shop về vấn đề cọc). Tiền cọc của từng mẫu ghi ở trang sản phẩm.</p>
            <p><FontAwesomeIcon icon={faClock} />  Thời gian:</p>
            <ul>
                <li> Giá thuê tính theo ngày: số ngày = ngày trả − ngày nhận, nhận và trả trong cùng ngày tính là 1 ngày. Giá cụ thể cập nhật trong từng mẫu.</li>
                <li> Mỗi mẫu thuê từ {policy.defaultMinDays} đến {policy.defaultMaxDays} ngày (một số mẫu có giới hạn riêng, ghi ở trang sản phẩm). Đặt trước tối đa {policy.maxAdvanceDays} ngày.</li>
                <li> Sau mỗi lượt thuê, shop giữ đồ thêm {policy.bufferDays} ngày để giặt và kiểm tra, nên lịch có thể kín thêm {policy.bufferDays} ngày sau ngày trả của khách trước.</li>
            </ul>
            <p><FontAwesomeIcon icon={faTag} />  Giá sinh viên:</p>
            <ul>
                <li> Từ 80k – 300k đối với Lolita.</li>
                <li> Từ 50k – 350k đối với các loại trang phục khác.</li>
                <li> Từ 10k – 50k đối với phụ kiện: giày, ô, giỏ trái cây, phụ kiện tóc, khăn, mũ , túi…. (một vài phụ kiện nhỏ có thể miễn phí).</li>
            </ul>
            <p><FontAwesomeIcon icon={faHandHolding} />  Hình thức thuê:</p>
            <ul>
                <li> Thuê trực tiếp: Shop khuyến khích nàng nên tới shop để lựa và thử để chọn được trang phục yêu thích nhất và phù hợp nhất với cơ thể của mình nhé! Thuê xong nàng tới tiệm trả đồ cho shop nha.</li>
                <li> Thuê Online: Nàng đặt ngay trên web (chọn ngày, nhận tại shop hoặc giao tận nơi) hoặc trao đổi với shop qua tin nhắn nhé.</li>
            </ul>
            <p><FontAwesomeIcon icon={faTruck} />  Ship: Shop miễn phí ship trong nội thành Đà Nẵng (3 km tính từ địa chỉ shop) khi nàng thuê từ {policy.freeShipMinQty} bộ (web tự trừ phí ship khi đặt). Nàng thuê chỉ 1 bộ thu 30k (cho 2 chiều giao nhận).</p>
            <p> <strong><span style={{ textTransform: 'uppercase' }}>ĐẶC BIỆT:</span></strong> Khi thuê xong nàng gửi feedback ảnh đẹp cho shop sẽ được hưởng ưu đãi nha!</p>
            <p><FontAwesomeIcon icon={faArrowRight} />  Thuê xong bạn trả luôn giúp shop nhé, shop sẽ tự giặt đồ ạ!</p>

            <h1>Cọc, trả trễ và hoàn tiền</h1>
            <ul>
                <li> <b>Trả trễ:</b> mỗi ngày trễ tính phí trễ của mẫu đó (ghi ở trang sản phẩm) × số bộ, trừ vào tiền cọc. Shop gửi email nhắc trước hạn trả 1 ngày và mỗi ngày khi quá hạn (tối đa {policy.overdueReminderDays} ngày).</li>
                <li> <b>Hoàn cọc:</b> cọc hoàn lại = tiền cọc − phí trễ − phí hư hỏng (nếu có). Nếu phí lớn hơn cọc, nàng trả thêm phần chênh lệch.</li>
                <li> <b>Huỷ đơn:</b> nàng tự huỷ được khi đơn còn "Chờ xác nhận". Đơn đã thanh toán VNPay sẽ được hoàn toàn bộ; shop báo qua email khi đã hoàn. Đơn đã xác nhận muốn huỷ thì nhắn shop nhé.</li>
                <li> Theo dõi trạng thái đơn, tiền cọc và tiền hoàn trong mục <Link to="/login">Tài khoản → Đơn thuê</Link>.</li>
            </ul>

            <h1>Quy định đền bù</h1>
            <p><FontAwesomeIcon icon={faCheckCircle} />  Kiểm tra đồ trước khi nhận, đảm bảo khi trả phải nguyên vẹn.</p>
            <p><FontAwesomeIcon icon={faExclamationCircle} />  Nếu đồ bị rách, lem màu hoặc mất phụ kiện kèm theo, bạn phải đền bù bằng cách mua nguyên trang phục ấy.</p>

            <h1>Size & thông tin cá nhân</h1>
            <p><FontAwesomeIcon icon={faRuler} />  Gợi ý size và "Đo bằng camera" chỉ là ước lượng (có thể lệch vài cm). Hình ảnh camera được xử lý ngay trên máy của nàng, không gửi lên shop; số đo chỉ lưu trên trình duyệt của nàng.</p>
            <p><FontAwesomeIcon icon={faEnvelope} />  Email chỉ dùng để gửi xác nhận đơn, nhắc trả đồ và thông báo hoàn tiền.</p>
        </div>
    );
};

export default Rules;
