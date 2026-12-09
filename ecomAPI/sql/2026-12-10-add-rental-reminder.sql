-- Email nhắc trả váy (server cũng tự thêm 2 cột này khi khởi động)
ALTER TABLE `rentalbookings`
  ADD COLUMN `dueReminderSentAt` date DEFAULT NULL,
  ADD COLUMN `overdueNotifiedOn` date DEFAULT NULL;
