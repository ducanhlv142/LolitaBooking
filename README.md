# LolitaBooking
EXE201 project

## Chạy local

Cần Node 18 trở lên và MySQL/MariaDB (vd. XAMPP). Chạy được trên Windows, macOS, Linux.

### Backend (`ecomAPI`, cổng 8003)
1. `cp .env.example .env` rồi điền giá trị (tối thiểu `JWT_SECRET`; Gmail, VNPay, PayPal khi cần). **Không commit `.env`.**
2. Tạo DB `ecom` (utf8mb4) rồi import `ecom.sql`: `mysql -u root ecom < ecom.sql` (file ~75 MB, nên import bằng dòng lệnh thay vì phpMyAdmin). DB đã import bản cũ thì **không cần làm gì**: khi khởi động, server tự thêm cột/bảng mới (`src/config/schemaUpgrade.js`, tắt bằng `AUTO_SCHEMA_UPGRADE=false`; file tay trong `ecomAPI/sql/`). MySQL có mật khẩu thì đặt `DB_PASSWORD` trong `.env`.
3. `npm i` rồi `npm start`.

### Frontend (`eCommerce_Reactjs`, cổng 5000)
`npm i` rồi `npm start`, mở http://localhost:5000. Script tự thêm `--openssl-legacy-provider` khi Node >= 17, không cần đặt `NODE_OPTIONS`.

### Chạy bằng Docker (không cần cài Node, MySQL)
Cần Docker Desktop. Tạo `ecomAPI/.env` từ `.env.example` (điền ít nhất `JWT_SECRET`), rồi ở thư mục gốc:
```
docker compose -f docker-compose.local.yml up -d --build
```
Mở http://localhost:8080. Lần đầu build + import dữ liệu mẫu mất 5–10 phút. DB mở ở `127.0.0.1:3307` (user `root`, mật khẩu `root-local`). Tắt: `docker compose -f docker-compose.local.yml down` (thêm `-v` để xoá luôn dữ liệu).

## Luồng đặt hàng / thanh toán
- Client chỉ gửi `addressUserId`, `typeShipId`, `voucherId`, `note`. Giá, voucher, phí ship và tồn kho đều do server tính lại (`ecomAPI/src/services/checkoutService.js`), tạo đơn trong 1 transaction.
- `POST /api/preview-order`: xem trước tổng tiền do server tính.
- VNPay / PayPal: server tính tiền và trả về `checkoutToken` (JWT 30 phút). Khi cổng thanh toán trả về, server kiểm tra chữ ký, kết quả giao dịch, số tiền và mã giao dịch (`paymentRef` UNIQUE, chống tạo đơn 2 lần từ 1 giao dịch).
- Khi deploy có domain public: nên thêm VNPay IPN để xác nhận thanh toán kể cả khi khách đóng trình duyệt.

## Gợi ý size
- Admin nhập "số đo người mặc vừa" (vòng ngực, vòng eo, chiều cao, cân nặng: từ/đến) cho từng size trong trang quản lý size.
- Trang sản phẩm: khách nhập số đo, hệ thống gợi ý size (`eCommerce_Reactjs/src/utils/sizeSuggest.js`). Size chưa có số đo thì dùng bảng size chung. Số đo chỉ lưu trên máy khách.

## Đăng nhập Google/Facebook
Server xác thực Firebase ID token (`POST /api/login-social`), cần `FIREBASE_PROJECT_ID` trong `.env`.

## Bán và cho thuê
- Mỗi loại sản phẩm (ProductDetail) bật/tắt **Cho phép bán** và **Cho thuê**; khi cho thuê nhập giá thuê/ngày, tiền cọc, phí trả trễ/ngày, số ngày thuê tối thiểu/tối đa.
- Mỗi size có **Số bộ cho thuê** (`rentQuantity`), tách riêng với tồn kho bán.
- Trang sản phẩm: khung "Thuê váy" có lịch còn trống 6 tuần, chọn ngày nhận/trả, nhận tại shop hoặc giao tận nơi, trả khi nhận đồ hoặc VNPay. Giá do server tính (`ecomAPI/src/services/rentalService.js`).
- Một đơn thuê giữ đồ từ ngày nhận tới ngày trả + `RENTAL_BUFFER_DAYS` (giặt/kiểm tra). Đơn đang thuê mà quá hạn vẫn giữ đồ tới khi trả.
- Trạng thái: Chờ xác nhận → Đã xác nhận → Đang thuê → Đã trả (tất toán: phí trễ + phí hư hỏng trừ vào cọc, server tính cọc hoàn lại / tiền thu thêm). Khách chỉ huỷ được đơn còn chờ xác nhận.
- Khách: menu "Đơn thuê" (`/user/rental/:id`). Admin: "Danh sách đơn thuê" (`/admin/list-rental`), lọc theo trạng thái và ngày nhận/trả.

## Đo size bằng camera
Nút "📷 Đo bằng camera" ở trang sản phẩm dùng MediaPipe Pose (chạy trên trình duyệt, ảnh không rời máy khách) để ước lượng vòng ngực/eo/hông từ chiều cao. Hệ số chỉnh trong `eCommerce_Reactjs/src/utils/bodyMeasure.js` (`ANTHRO`). Camera cần chạy trên `https` hoặc `localhost`.

## Email nhắc trả váy
Server gửi mail (cần `EMAIL_APP`, `EMAIL_APP_PASSWORD`): xác nhận khi đặt thuê, nhắc trước hạn trả 1 ngày, và mỗi ngày 1 mail khi quá hạn (tối đa 7 ngày). Tắt bằng `RENTAL_REMINDER=false`.

## Hoàn tiền, thống kê, yêu thích
- Đơn thuê đã thanh toán online bị huỷ, hoặc đã trả đồ còn dư cọc, sẽ ở trạng thái **chờ hoàn tiền**. Admin bấm "Đã hoàn …" trong Danh sách đơn thuê (sửa được số tiền, ghi mã giao dịch); khách nhận email và thấy trạng thái trong "Đơn thuê".
- Admin → **Thống kê cho thuê** (`/admin/rental-stats`): doanh thu thuê theo tháng, phí trễ/hư hỏng, cọc đang giữ, khoản chờ hoàn, đơn quá hạn, top mẫu.
- Cửa hàng có bộ lọc **Tất cả / Mua / Thuê** (`/shop?mode=rent`). Nút ♡ trên ảnh sản phẩm lưu váy yêu thích trên trình duyệt, xem ở `/wishlist`.

## Bảo mật & deploy
- Chống spam: giới hạn số lần đăng nhập (theo IP và theo email), đăng ký, gửi email quên mật khẩu/xác thực, tạo đơn/thanh toán; kèm header bảo mật. Tắt tạm bằng `RATE_LIMIT=false`. Chạy sau reverse proxy thì đặt `TRUST_PROXY=true`.
- Kết nối DB đọc được từ biến môi trường `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` (ghi đè `config.json`).
- Build backend production: `npm run build` rồi `npm run start:prod`.
- Deploy lên VPS bằng Docker + HTTPS tự động: xem **[DEPLOY.md](DEPLOY.md)**.

## Ghi chú dữ liệu mẫu
- `ecom.sql` đã được ẩn danh: tài khoản mẫu có email `demoN@example.com` và **không đăng nhập được** (mật khẩu ngẫu nhiên). Đăng ký tài khoản mới rồi nâng quyền admin bằng SQL (xem DEPLOY.md).
- Quên mật khẩu: `/forgot-password`, link trong email dùng được 30 phút và chỉ 1 lần; link xác thực email dùng được 24 giờ.
- Thuê từ `RENTAL_FREE_SHIP_MIN_QTY` bộ (mặc định 2) được miễn phí ship.
- Đơn mua đã trả online bị huỷ sẽ chờ hoàn tiền; admin bấm "Đã hoàn tiền" trong chi tiết đơn.
