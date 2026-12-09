-- Chạy file này nếu DB đã import ecom.sql bản cũ: thêm số đo người mặc vừa cho từng size
ALTER TABLE `productdetailsizes`
  ADD COLUMN `bustMin` int(11) DEFAULT NULL,
  ADD COLUMN `bustMax` int(11) DEFAULT NULL,
  ADD COLUMN `waistMin` int(11) DEFAULT NULL,
  ADD COLUMN `waistMax` int(11) DEFAULT NULL,
  ADD COLUMN `fitHeightMin` int(11) DEFAULT NULL,
  ADD COLUMN `fitHeightMax` int(11) DEFAULT NULL,
  ADD COLUMN `fitWeightMin` int(11) DEFAULT NULL,
  ADD COLUMN `fitWeightMax` int(11) DEFAULT NULL;
