-- Chạy file này nếu DB đã import ecom.sql bản cũ (trước khi có cột paymentRef)
ALTER TABLE `orderproducts`
  ADD COLUMN `paymentRef` varchar(255) DEFAULT NULL,
  ADD UNIQUE KEY `orderproducts_paymentRef_unique` (`paymentRef`);
