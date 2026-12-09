# LolitaBooking
EXE201 project

## Chạy local

### Backend (`ecomAPI`)
1. `cp .env.example .env` rồi điền giá trị (JWT_SECRET, Gmail App Password, VNPay, PayPal...). **Không commit `.env`.**
2. Import `ecom.sql` vào MySQL (DB `ecom`). Nếu DB đã import bản cũ, chạy thêm các file trong `ecomAPI/sql/` (`2026-12-09-add-paymentRef.sql`, `2026-12-09-add-size-fit.sql`).
3. `npm i` rồi `npm start`.

### Frontend (`eCommerce_Reactjs`)
`npm i` rồi `npm start`.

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
