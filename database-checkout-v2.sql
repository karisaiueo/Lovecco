-- =========================================================
-- MIGRASI: CHECKOUT V2 — ALAMAT TERSIMPAN, KOORDINAT, SNAPSHOT PENGIRIMAN
-- Database: MySQL (loveccok)
--
-- Jalankan pada database yang dipakai project:
--   mysql -u root -p loveccok < database-checkout-v2.sql
--
-- Script idempotent: kolom yang sudah ada dilewati. Data lama
-- tidak dihapus dan halaman lain tetap berjalan.
-- =========================================================

-- ---------------------------------------------------------
-- user_addresses: koordinat & catatan alamat tersimpan
-- ---------------------------------------------------------
SET @has_col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'user_addresses'
    AND COLUMN_NAME = 'latitude'
);
SET @sql := IF(@has_col = 0,
  'ALTER TABLE `user_addresses` ADD COLUMN `latitude` decimal(10,7) NULL AFTER `address`',
  'SELECT ''Kolom user_addresses.latitude sudah ada''');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @has_col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'user_addresses'
    AND COLUMN_NAME = 'longitude'
);
SET @sql := IF(@has_col = 0,
  'ALTER TABLE `user_addresses` ADD COLUMN `longitude` decimal(10,7) NULL AFTER `latitude`',
  'SELECT ''Kolom user_addresses.longitude sudah ada''');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @has_col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'user_addresses'
    AND COLUMN_NAME = 'notes'
);
SET @sql := IF(@has_col = 0,
  'ALTER TABLE `user_addresses` ADD COLUMN `notes` text NULL AFTER `postal_code`',
  'SELECT ''Kolom user_addresses.notes sudah ada''');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ---------------------------------------------------------
-- orders: snapshot alamat & pengiriman saat checkout
-- ---------------------------------------------------------
SET @has_col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders'
    AND COLUMN_NAME = 'latitude'
);
SET @sql := IF(@has_col = 0,
  'ALTER TABLE `orders` ADD COLUMN `latitude` decimal(10,7) NULL AFTER `postal_code`',
  'SELECT ''Kolom orders.latitude sudah ada''');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @has_col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders'
    AND COLUMN_NAME = 'longitude'
);
SET @sql := IF(@has_col = 0,
  'ALTER TABLE `orders` ADD COLUMN `longitude` decimal(10,7) NULL AFTER `latitude`',
  'SELECT ''Kolom orders.longitude sudah ada''');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @has_col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders'
    AND COLUMN_NAME = 'shipping_service_label'
);
SET @sql := IF(@has_col = 0,
  'ALTER TABLE `orders` ADD COLUMN `shipping_service_label` varchar(50) NULL AFTER `shipping_method`',
  'SELECT ''Kolom orders.shipping_service_label sudah ada''');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @has_col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders'
    AND COLUMN_NAME = 'shipping_distance_meters'
);
SET @sql := IF(@has_col = 0,
  'ALTER TABLE `orders` ADD COLUMN `shipping_distance_meters` int NULL AFTER `shipping_service_label`',
  'SELECT ''Kolom orders.shipping_distance_meters sudah ada''');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @has_col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders'
    AND COLUMN_NAME = 'shipping_duration_seconds'
);
SET @sql := IF(@has_col = 0,
  'ALTER TABLE `orders` ADD COLUMN `shipping_duration_seconds` int NULL AFTER `shipping_distance_meters`',
  'SELECT ''Kolom orders.shipping_duration_seconds sudah ada''');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @has_col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders'
    AND COLUMN_NAME = 'shipping_eta_label'
);
SET @sql := IF(@has_col = 0,
  'ALTER TABLE `orders` ADD COLUMN `shipping_eta_label` varchar(100) NULL AFTER `shipping_duration_seconds`',
  'SELECT ''Kolom orders.shipping_eta_label sudah ada''');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @has_col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders'
    AND COLUMN_NAME = 'shipping_eta_date'
);
SET @sql := IF(@has_col = 0,
  'ALTER TABLE `orders` ADD COLUMN `shipping_eta_date` datetime NULL AFTER `shipping_eta_label`',
  'SELECT ''Kolom orders.shipping_eta_date sudah ada''');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @has_col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders'
    AND COLUMN_NAME = 'shipping_zone_label'
);
SET @sql := IF(@has_col = 0,
  'ALTER TABLE `orders` ADD COLUMN `shipping_zone_label` varchar(50) NULL AFTER `shipping_eta_date`',
  'SELECT ''Kolom orders.shipping_zone_label sudah ada''');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @has_col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders'
    AND COLUMN_NAME = 'shipping_weight_grams'
);
SET @sql := IF(@has_col = 0,
  'ALTER TABLE `orders` ADD COLUMN `shipping_weight_grams` int NULL AFTER `shipping_zone_label`',
  'SELECT ''Kolom orders.shipping_weight_grams sudah ada''');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
