<div align="center">

# 🎀 LoliKun

**Lolita · Cosplay · Rental**

Web bán và cho thuê váy Lolita, cosplay: đặt lịch thuê theo ngày, gợi ý size từ số đo, đo size bằng camera ngay trên trình duyệt.

![React](https://img.shields.io/badge/React-17-61DAFB?logo=react&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-18+-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL%20%2F%20MariaDB-4479A1?logo=mysql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-ready-2496ED?logo=docker&logoColor=white)

<img src="docs/screenshots/trang-chu.jpg" alt="Trang chủ LoliKun" width="860">

</div>

---

## Mục lục

- [Tính năng](#tính-năng)
- [Ảnh giao diện](#ảnh-giao-diện)
- [Chạy nhanh bằng Docker](#chạy-nhanh-bằng-docker)
- [Chạy bằng Node (để code)](#chạy-bằng-node-để-code)
- [Tài khoản admin](#tài-khoản-admin)
- [Cấu hình `.env`](#cấu-hình-env)
- [Cấu trúc thư mục](#cấu-trúc-thư-mục)
- [Cách hệ thống hoạt động](#cách-hệ-thống-hoạt-động)
- [Deploy](#deploy)
- [Lỗi hay gặp](#lỗi-hay-gặp)

## Tính năng

**Khách hàng**

- 🛍️ **Mua và thuê** trên cùng một trang sản phẩm. Lọc cửa hàng theo *Tất cả / Mua / Thuê*.
- 📅 **Đặt thuê theo ngày:** lịch còn trống 6 tuần, chọn ngày nhận và trả, nhận tại shop hoặc giao tận nơi. Thuê từ 2 bộ được miễn phí ship.
- 📏 **Gợi ý size:** nhập chiều cao, cân nặng, vòng ngực, vòng eo, web chọn size hợp nhất.
- 📷 **Đo size bằng camera:** MediaPipe Pose chạy ngay trên trình duyệt, ảnh không rời máy khách.
- 💳 Thanh toán khi nhận hàng, **VNPay**, **PayPal**. Áp voucher giảm giá.
- 🔐 Đăng nhập email hoặc Google/Facebook. Quên mật khẩu qua link email (30 phút, dùng 1 lần).
- ♡ Danh sách yêu thích, theo dõi đơn mua, đơn thuê, trạng thái hoàn tiền. Chat với shop.
- 📧 Email xác nhận đặt thuê, nhắc trước hạn trả 1 ngày, nhắc khi quá hạn.

**Quản trị**

- Quản lý sản phẩm, size, số đo từng size, nhập kho, banner, voucher, phí ship, bài viết, người dùng.
- Duyệt đơn mua và đơn thuê. Khi khách trả đồ, nhập phí trễ và phí hư hỏng, web tự trừ vào cọc.
- Theo dõi khoản **chờ hoàn tiền** cho đơn đã thanh toán online bị huỷ và tiền cọc dư.
- **Thống kê cho thuê:** doanh thu theo tháng, cọc đang giữ, đơn quá hạn, top mẫu được thuê.

**Kỹ thuật**

- Giá, voucher, phí ship và tồn kho đều do server tính lại. Đơn được tạo trong transaction có khoá dòng.
- Kiểm tra chữ ký và số tiền của VNPay và PayPal. Mỗi giao dịch chỉ tạo được 1 đơn.
- JWT có hạn dùng và phân quyền theo vai trò. Chống truy cập dữ liệu của người khác (IDOR).
- Giới hạn tần suất cho đăng nhập, đăng ký, gửi email và thanh toán. Có header bảo mật.
- Tự nâng cấp schema database khi khởi động. Chạy local hoặc deploy đều bằng Docker, có HTTPS tự động.

## Ảnh giao diện

| Cửa hàng | Chi tiết sản phẩm |
| --- | --- |
| <img src="docs/screenshots/cua-hang.jpg" alt="Cửa hàng"> | <img src="docs/screenshots/chi-tiet-san-pham.jpg" alt="Chi tiết sản phẩm"> |

| Đặt thuê theo ngày | Đo size bằng camera |
| --- | --- |
| <img src="docs/screenshots/dat-thue.jpg" alt="Đặt thuê" width="420"> | <img src="docs/screenshots/do-size-camera.jpg" alt="Đo size bằng camera"> |

<p align="center">
  <img src="docs/screenshots/thong-ke-cho-thue.jpg" alt="Thống kê cho thuê" width="860"><br>
  <sub>Trang Thống kê cho thuê (số liệu demo)</sub>
</p>

## Chạy nhanh bằng Docker

Không cần cài Node hay MySQL, chỉ cần [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
git clone https://github.com/ducanhlv142/LolitaBooking.git
cd LolitaBooking
cp ecomAPI/.env.example ecomAPI/.env   # mở file, điền JWT_SECRET (xem phần Cấu hình)
docker compose -f docker-compose.local.yml up -d --build
```

Mở **http://localhost:8080**. Lần đầu mất 5–10 phút vì phải build code và import dữ liệu mẫu.

| Việc | Lệnh (`docker compose -f docker-compose.local.yml …`) |
| --- | --- |
| Xem log backend | `logs -f api` |
| Cập nhật sau `git pull` | `up -d --build` |
| Tắt, giữ dữ liệu | `down` |
| Tắt và xoá sạch dữ liệu | `down -v` |

Database mở ở `127.0.0.1:3307`, user `root`, mật khẩu `root-local`, dùng được với HeidiSQL, DBeaver hoặc Workbench.

## Chạy bằng Node (để code)

Cách này sửa code là thấy ngay, không cần build lại. Cần **Node 18+** và **MySQL/MariaDB** (ví dụ XAMPP).

**1. Database**: tăng `max_allowed_packet=64M` trong `my.ini` của MySQL rồi khởi động lại MySQL. Sau đó tạo DB và import:

```bash
mysql -u root -e "CREATE DATABASE ecom CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
mysql -u root ecom < ecom.sql
```

Trên Windows chạy 2 lệnh này trong **cmd**, vì PowerShell không hiểu dấu `<`. Với XAMPP thì `mysql` nằm ở `C:\xampp\mysql\bin\mysql`. File nặng khoảng 75 MB, nên dùng dòng lệnh thay vì phpMyAdmin.

**2. Backend** (cổng 8003):

```bash
cd ecomAPI
cp .env.example .env    # điền JWT_SECRET
npm i
npm start
```

**3. Frontend** (cổng 5000), mở ở terminal thứ hai:

```bash
cd eCommerce_Reactjs
npm i
npm start
```

Mở **http://localhost:5000**. Script tự thêm `--openssl-legacy-provider` khi chạy trên Node 17 trở lên.

## Tài khoản admin

Tài khoản trong dữ liệu mẫu đã được ẩn danh và không đăng nhập được. Tự đăng ký một tài khoản trên web, rồi nâng quyền:

```bash
# Chạy bằng Node / XAMPP
mysql -u root ecom -e "UPDATE users SET roleId='R1' WHERE email='email-cua-ban@gmail.com'"

# Chạy bằng Docker
docker compose -f docker-compose.local.yml exec db mariadb -u root -proot-local ecom -e "UPDATE users SET roleId='R1' WHERE email='email-cua-ban@gmail.com'"
```

Đăng xuất, đăng nhập lại rồi vào `/admin`. Vai trò: `R1` admin, `R4` nhân viên bán hàng, `R3` shipper, `R2` khách.

**Bật cho thuê một mẫu váy:** admin → sản phẩm → sửa loại sản phẩm, tick **Cho thuê**, nhập giá thuê/ngày và tiền cọc. Sau đó sửa từng size, nhập **số bộ cho thuê** lớn hơn 0.

## Cấu hình `.env`

Tất cả nằm trong `ecomAPI/.env` (copy từ `.env.example`). **Không commit file này.**

| Biến | Bắt buộc | Ghi chú |
| --- | :---: | --- |
| `JWT_SECRET` | ✅ | Chuỗi ngẫu nhiên ≥ 32 ký tự: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `PORT` | | Mặc định `8003`; frontend gọi đúng cổng này |
| `EMAIL_APP`, `EMAIL_APP_PASSWORD` | | Gmail + [App Password](https://myaccount.google.com/apppasswords), dùng để gửi mọi loại email |
| `VNP_TMNCODE`, `VNP_HASHSECRET`, `VNP_URL` | | VNPay ([sandbox](https://sandbox.vnpayment.vn)) |
| `PAYPAL_MODE`, `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET` | | PayPal REST; `USD_RATE` là tỷ giá VND→USD |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | | Ghi đè `src/config/config.json` (mặc định `root`@`127.0.0.1`, DB `ecom`) |
| `RENTAL_BUFFER_DAYS` | | Số ngày giặt và kiểm tra giữa 2 lượt thuê, mặc định `1` |
| `RENTAL_FREE_SHIP_MIN_QTY` | | Thuê từ bao nhiêu bộ thì free ship, mặc định `2` |
| `RENTAL_REMINDER` | | `false` để tắt email nhắc trả váy |
| `RATE_LIMIT` | | `false` để tắt chống spam khi test |
| `AUTO_SCHEMA_UPGRADE` | | `false` để tự chạy SQL trong `ecomAPI/sql/` |

Trang **Nội quy cho thuê** tự cập nhật theo các số trên.

## Cấu trúc thư mục

```
LolitaBooking/
├── ecomAPI/                  Backend Express + Sequelize
│   ├── src/services/         Logic: checkoutService, orderService, rentalService, …
│   ├── src/middlewares/      JWT, phân quyền, rate limit, header bảo mật
│   ├── src/config/           Kết nối DB, tự nâng cấp schema
│   └── sql/                  File SQL nâng cấp chạy tay
├── eCommerce_Reactjs/        Frontend React
│   ├── src/container/        Các trang (shop, chi tiết, giỏ hàng, admin, …)
│   ├── src/component/        Lolita/ (giao diện, hiệu ứng), Rental/, Product/
│   ├── src/utils/            sizeSuggest, bodyMeasure, poseLoader, wishlist
│   └── src/css/lolita-theme.scss
├── ecom.sql                  Dữ liệu mẫu (đã ẩn danh)
├── docker-compose.local.yml  Chạy trên máy cá nhân
├── docker-compose.yml        Deploy lên VPS (+ Caddyfile, DEPLOY.md)
└── docs/screenshots/
```

## Cách hệ thống hoạt động

<details>
<summary><b>Đặt hàng và thanh toán</b></summary>

- Client chỉ gửi `addressUserId`, `typeShipId`, `voucherId`, `note`. Server tự tính giá, voucher, phí ship và kiểm tra tồn kho (`checkoutService.js`), rồi tạo đơn trong một transaction.
- `POST /api/preview-order` trả tổng tiền do server tính để hiển thị trước.
- VNPay / PayPal: server tạo `checkoutToken` (JWT 30 phút). Khi cổng thanh toán trả về, server kiểm tra chữ ký, mã kết quả, số tiền và `paymentRef` (UNIQUE, chống tạo 2 đơn cho 1 giao dịch).
- Đơn đã trả online bị huỷ chuyển sang *chờ hoàn tiền*. Admin bấm "Đã hoàn tiền" trong chi tiết đơn.
- Tồn kho bán = tổng nhập hàng − các đơn chưa huỷ.

</details>

<details>
<summary><b>Cho thuê</b></summary>

- Mỗi loại sản phẩm bật riêng **Bán** và **Cho thuê**. Phần cho thuê có giá/ngày, cọc, phí trả trễ/ngày, số ngày thuê tối thiểu và tối đa. Mỗi size có `rentQuantity` riêng, tách với tồn kho bán.
- Một đơn thuê giữ đồ từ ngày nhận tới ngày trả, cộng thêm `RENTAL_BUFFER_DAYS`. Đơn quá hạn vẫn giữ đồ tới khi trả.
- Luồng trạng thái: Chờ xác nhận → Đã xác nhận → Đang thuê → Đã trả, hoặc Huỷ. Khi trả, phí trễ và phí hư hỏng được trừ vào cọc. Phần cọc còn dư chờ hoàn cho khách.
- Toàn bộ logic nằm trong `ecomAPI/src/services/rentalService.js`. Email nhắc nằm trong `rentalReminderService.js` (chạy mỗi giờ).

</details>

<details>
<summary><b>Gợi ý size và đo bằng camera</b></summary>

- Admin nhập khoảng số đo người mặc vừa cho từng size. Size chưa có số đo thì dùng bảng size chung (`utils/sizeSuggest.js`).
- Camera dùng MediaPipe Pose Landmarker, tải từ CDN. Từ chiều cao do khách nhập, web ước lượng vòng ngực, eo, hông theo tỷ lệ cơ thể (hệ số `ANTHRO` trong `utils/bodyMeasure.js`). Camera chỉ chạy trên `https` hoặc `localhost`.
- Số đo chỉ lưu ở trình duyệt của khách.

</details>

## Deploy

Một VPS, một tên miền, Docker và HTTPS tự động qua Caddy. Hướng dẫn từng bước nằm ở **[DEPLOY.md](DEPLOY.md)**.

```bash
cp .env.deploy.example .env && cp ecomAPI/.env.example ecomAPI/.env   # điền DOMAIN, mật khẩu DB, key thật
docker compose up -d --build
```

> ⚠️ Key cũ (Gmail, VNPay, PayPal, JWT) từng bị đẩy lên GitHub. Khi deploy luôn dùng key mới.

## Lỗi hay gặp

| Hiện tượng | Cách xử lý |
| --- | --- |
| `ECONNREFUSED 127.0.0.1:3306` | MySQL chưa chạy: bật MySQL trong XAMPP |
| Import báo `MySQL server has gone away` | Đặt `max_allowed_packet=64M`, khởi động lại MySQL, import lại |
| Backend chạy ở cổng 6969, web lỗi mạng | Thiếu `ecomAPI/.env`: `cp .env.example .env` |
| Web báo "Error from server" khi chạy bằng Docker | Bản cũ thiếu `lower-case-table-names`: `git pull`, `down -v`, rồi `up -d --build` |
| "Thao tác quá nhiều lần" | Đợi 15 phút, hoặc đặt `RATE_LIMIT=false` khi test |
| Camera không mở | Mở bằng `localhost` hoặc `https` thay vì IP, rồi cho phép quyền camera |
| Mẫu váy không có nút đặt thuê | Bật "Cho thuê" và nhập số bộ cho thuê lớn hơn 0 cho size |

---

<div align="center">
<sub>Dự án EXE201 · Giao diện dựa trên template Colorlib (CC BY 3.0) · Ảnh minh hoạ từ Unsplash</sub>
</div>
