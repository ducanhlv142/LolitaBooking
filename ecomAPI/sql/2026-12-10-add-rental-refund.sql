-- Hoàn tiền / hoàn cọc đơn thuê (server cũng tự thêm các cột này khi khởi động)
ALTER TABLE `rentalbookings`
  ADD COLUMN `refundStatus` varchar(255) DEFAULT NULL,
  ADD COLUMN `refundAmount` bigint(20) DEFAULT NULL,
  ADD COLUMN `refundedAt` date DEFAULT NULL,
  ADD COLUMN `refundNote` varchar(255) DEFAULT NULL;
