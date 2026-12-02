-- =========================================================
-- MIGRASI: SISTEM DISKON / VOUCHER + RINCIAN CHECKOUT
-- Database: MySQL (loveccok)
--
-- Jalankan sekali pada database yang dipakai project:
--   mysql -u root -p loveccok < database-discounts.sql
--
-- Script ini hanya MENAMBAH tabel/kolom baru. Data lama tidak
-- diubah dan halaman lama tetap berjalan seperti sebelumnya.
-- =========================================================

-- ---------------------------------------------------------
-- 1. Tabel diskon / voucher
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS `discounts` (
  `id` char(36) NOT NULL,
  `name` varchar(150) NOT NULL,
  `code` varchar(50) DEFAULT NULL,
  `type` enum('percentage','nominal') NOT NULL DEFAULT 'percentage',
  `value` decimal(12,2) NOT NULL DEFAULT '0.00',
  `min_purchase` decimal(12,2) NOT NULL DEFAULT '0.00',
  `max_discount` decimal(12,2) DEFAULT NULL,
  `start_at` datetime NOT NULL,
  `end_at` datetime NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_discounts_code` (`code`),
  KEY `idx_discounts_active` (`is_active`),
  KEY `idx_discounts_period` (`start_at`, `end_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ---------------------------------------------------------
-- 2. Tabel pengaturan biaya checkout (ongkir, admin, pajak)
--    Hanya berisi 1 baris konfigurasi toko.
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS `store_settings` (
  `id` tinyint NOT NULL DEFAULT '1',
  `regular_shipping_cost` decimal(12,2) NOT NULL DEFAULT '25000.00',
  `same_day_shipping_cost` decimal(12,2) NOT NULL DEFAULT '35000.00',
  `instant_shipping_cost` decimal(12,2) NOT NULL DEFAULT '50000.00',
  `admin_fee_type` enum('fixed','percentage') NOT NULL DEFAULT 'fixed',
  `admin_fee_value` decimal(12,2) NOT NULL DEFAULT '0.00',
  `tax_percentage` decimal(5,2) NOT NULL DEFAULT '0.00',
  `wrapping_price` decimal(12,2) NOT NULL DEFAULT '0.00',
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT IGNORE INTO `store_settings` (`id`) VALUES (1);

-- ---------------------------------------------------------
-- 3. Kolom tambahan pada orders (rincian biaya checkout)
-- ---------------------------------------------------------
ALTER TABLE `orders`
  ADD COLUMN `wrapping_total` decimal(12,2) NOT NULL DEFAULT '0.00' AFTER `card_total`,
  ADD COLUMN `admin_fee` decimal(12,2) NOT NULL DEFAULT '0.00' AFTER `shipping_cost`,
  ADD COLUMN `tax` decimal(12,2) NOT NULL DEFAULT '0.00' AFTER `admin_fee`,
  ADD COLUMN `shipping_method` varchar(20) NOT NULL DEFAULT 'reguler' AFTER `tax`,
  ADD COLUMN `discount_id` char(36) DEFAULT NULL AFTER `discount`,
  ADD COLUMN `voucher_code` varchar(50) DEFAULT NULL AFTER `discount_id`,
  ADD KEY `idx_orders_discount` (`discount_id`),
  ADD CONSTRAINT `fk_orders_discount` FOREIGN KEY (`discount_id`) REFERENCES `discounts` (`id`) ON DELETE SET NULL;
