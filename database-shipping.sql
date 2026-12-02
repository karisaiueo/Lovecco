-- =========================================================
-- MIGRASI: BERAT PRODUK UNTUK PENGIRIMAN
-- Database: MySQL (loveccok)
--
-- Jalankan sekali pada database yang dipakai project:
--   mysql -u root -p loveccok < database-shipping.sql
--
-- Script ini hanya MENAMBAH satu kolom baru. Data lama tidak
-- diubah, dan checkout tetap berjalan walau script ini belum
-- dijalankan (kode punya fallback berat bawaan).
-- =========================================================

-- ---------------------------------------------------------
-- products.weight_grams
-- Berat satuan produk dalam gram. Dipakai untuk menampilkan
-- berat paket di rincian checkout.
-- ---------------------------------------------------------
SET @has_weight := (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'products'
    AND COLUMN_NAME = 'weight_grams'
);

SET @sql := IF(
  @has_weight = 0,
  'ALTER TABLE `products` ADD COLUMN `weight_grams` int NOT NULL DEFAULT 500 AFTER `stock`',
  'SELECT ''Kolom products.weight_grams sudah ada'''
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
