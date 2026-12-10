# Deploy LoliKun lên VPS (Docker + HTTPS tự động)

Cách này chạy toàn bộ web trên **1 máy chủ, 1 tên miền**:

```
https://ten-mien-cua-ban
 ├── /            → frontend (React build, nginx)
 ├── /api/*       → backend (Express, cổng 8003)
 └── /socket.io/* → chat realtime (backend)
Caddy đứng trước, tự xin/gia hạn chứng chỉ HTTPS. MariaDB chạy trong Docker, dữ liệu lưu ở volume.
```

HTTPS là bắt buộc nếu muốn dùng **Đo size bằng camera** (trình duyệt chỉ cho mở camera trên https hoặc localhost).

## 1. Chuẩn bị

- VPS Ubuntu 22.04/24.04, tối thiểu **2 GB RAM** (build frontend tốn RAM; 1 GB thì thêm swap).
- Tên miền: tạo bản ghi **A** trỏ về IP của VPS (vd. `lolikun.vn` hoặc `shop.lolikun.vn`). Đợi DNS cập nhật (vài phút tới vài giờ).
- Mở cổng 80 và 443 trên firewall của VPS.

Cài Docker:

```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER   # đăng xuất / đăng nhập lại để có hiệu lực
```

## 2. Lấy code và cấu hình

```bash
git clone https://github.com/ducanhlv142/LolitaBooking.git
cd LolitaBooking

# Biến cho docker-compose (tên miền, mật khẩu DB)
cp .env.deploy.example .env
nano .env

# Biến cho backend (JWT, email, VNPay, PayPal...)
cp ecomAPI/.env.example ecomAPI/.env
nano ecomAPI/.env
```

Trong `ecomAPI/.env` cần điền tối thiểu:

| Biến | Ghi chú |
|---|---|
| `JWT_SECRET` | chuỗi ngẫu nhiên dài: `openssl rand -hex 48` |
| `EMAIL_APP`, `EMAIL_APP_PASSWORD` | Gmail + **App Password** (không phải mật khẩu Gmail) |
| `VNP_TMNCODE`, `VNP_HASHSECRET`, `VNP_URL` | lấy trong trang quản trị VNPay (sandbox hoặc thật) |
| `PAYPAL_MODE`, `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET` | nếu dùng PayPal |

`URL_REACT`, `VNP_RETURNURL`, thông tin DB, `TRUST_PROXY`, `HTTPS` **không cần điền**: `docker-compose.yml` tự đặt theo `DOMAIN`.

> Key cũ từng bị đẩy lên GitHub: luôn dùng key **mới**.

## 3. Chạy

```bash
docker compose up -d --build
docker compose logs -f api     # xem log backend, Ctrl+C để thoát
```

Lần đầu:
- MariaDB tự import `ecom.sql` (dữ liệu mẫu).
- Backend tự thêm các cột/bảng mới (log có dòng `[schema] Đã nâng cấp DB`).
- Caddy tự xin chứng chỉ HTTPS (cần DNS đã trỏ đúng, cổng 80/443 mở).

Mở `https://ten-mien-cua-ban` là xong.

## 4. Sau khi chạy

- **Tài khoản admin**: dữ liệu mẫu có sẵn tài khoản của template gốc. Nên đăng ký tài khoản mới rồi nâng quyền admin trong DB, sau đó khoá tài khoản mẫu:
  ```bash
  docker compose exec db mariadb -u root -p ecom \
    -e "UPDATE users SET roleId='R1' WHERE email='email-cua-ban@gmail.com';"
  ```
- **VNPay**: trong trang quản trị VNPay, khai báo URL trả về `https://ten-mien-cua-ban/payment/vnpay_return`.
- **Đăng nhập Google/Facebook**: thêm tên miền vào *Authorized domains* của Firebase (Authentication → Settings).
- **Cho thuê**: vào admin bật "Cho thuê", nhập giá/cọc cho từng mẫu và số bộ cho thuê cho từng size.

## 5. Cập nhật phiên bản mới

```bash
git pull
docker compose up -d --build
```

## 6. Sao lưu và khôi phục DB

```bash
# Sao lưu (nên đặt cron chạy mỗi ngày)
docker compose exec -T db sh -c 'mariadb-dump -u root -p"$MARIADB_ROOT_PASSWORD" ecom' > backup-$(date +%F).sql

# Khôi phục
docker compose exec -T db sh -c 'mariadb -u root -p"$MARIADB_ROOT_PASSWORD" ecom' < backup-2026-12-10.sql
```

## Gỡ lỗi nhanh

| Hiện tượng | Kiểm tra |
|---|---|
| Không vào được https | `docker compose logs caddy`: DNS chưa trỏ đúng hoặc cổng 80/443 bị chặn |
| Trang trắng / lỗi gọi API | `REACT_APP_BACKEND_URL` đóng vào lúc build: đổi `DOMAIN` thì phải `up -d --build` lại |
| Backend không kết nối DB | `docker compose logs db`; DB lần đầu import mất 1–2 phút |
| Không gửi được email | App Password Gmail, và Gmail chặn nếu gửi quá nhiều/ngày |
| Báo "thao tác quá nhiều lần" | giới hạn chống spam (`ecomAPI/src/middlewares/security.js`); tắt tạm bằng `RATE_LIMIT=false` |
