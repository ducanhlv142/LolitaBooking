-- Hoàn tiền đơn mua đã thanh toán online bị huỷ (server cũng tự thêm khi khởi động)
ALTER TABLE `orderproducts`
  ADD COLUMN `refundStatus` varchar(255) DEFAULT NULL,
  ADD COLUMN `refundAmount` bigint(20) DEFAULT NULL,
  ADD COLUMN `refundedAt` date DEFAULT NULL,
  ADD COLUMN `refundNote` varchar(255) DEFAULT NULL;
