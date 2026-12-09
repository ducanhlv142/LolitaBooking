-- Thuê váy: chạy file này nếu DB đã import ecom.sql bản cũ
ALTER TABLE `productdetails`
  ADD COLUMN `saleEnabled` tinyint(1) NOT NULL DEFAULT 1,
  ADD COLUMN `rentEnabled` tinyint(1) NOT NULL DEFAULT 0,
  ADD COLUMN `rentPricePerDay` bigint(20) DEFAULT NULL,
  ADD COLUMN `rentDeposit` bigint(20) DEFAULT NULL,
  ADD COLUMN `lateFeePerDay` bigint(20) DEFAULT NULL,
  ADD COLUMN `minRentDays` int(11) DEFAULT NULL,
  ADD COLUMN `maxRentDays` int(11) DEFAULT NULL;

ALTER TABLE `productdetailsizes`
  ADD COLUMN `rentQuantity` int(11) NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS `rentalbookings` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `code` varchar(255) DEFAULT NULL,
  `userId` int(11) DEFAULT NULL,
  `addressUserId` int(11) DEFAULT NULL,
  `typeShipId` int(11) DEFAULT NULL,
  `productDetailSizeId` int(11) DEFAULT NULL,
  `quantity` int(11) DEFAULT NULL,
  `startDate` date DEFAULT NULL,
  `endDate` date DEFAULT NULL,
  `days` int(11) DEFAULT NULL,
  `pricePerDay` bigint(20) DEFAULT NULL,
  `rentTotal` bigint(20) DEFAULT NULL,
  `deposit` bigint(20) DEFAULT NULL,
  `shipFee` bigint(20) DEFAULT NULL,
  `total` bigint(20) DEFAULT NULL,
  `lateFeePerDay` bigint(20) DEFAULT NULL,
  `statusId` varchar(255) DEFAULT NULL,
  `isPaymentOnline` int(11) DEFAULT NULL,
  `paymentRef` varchar(255) DEFAULT NULL,
  `returnedAt` date DEFAULT NULL,
  `lateDays` int(11) DEFAULT NULL,
  `lateFee` bigint(20) DEFAULT NULL,
  `damageFee` bigint(20) DEFAULT NULL,
  `depositRefund` bigint(20) DEFAULT NULL,
  `extraCharge` bigint(20) DEFAULT NULL,
  `note` varchar(255) DEFAULT NULL,
  `adminNote` varchar(255) DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `rentalbookings_code_unique` (`code`),
  UNIQUE KEY `rentalbookings_paymentRef_unique` (`paymentRef`),
  KEY `rentalbookings_size_dates` (`productDetailSizeId`, `startDate`, `endDate`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
