-- =========================================================
-- MIGRASI: STATUS PESANAN, KONFIRMASI PENERIMAAN, REVIEW TERVERIFIKASI
-- Database: MySQL (loveccok)
--
-- Jalankan sekali pada database yang dipakai project:
--   mysql -u root -p loveccok < database-orders-review.sql
--
-- Script ini hanya MENAMBAH / MEMPERLUAS struktur. Data lama tidak
-- dihapus dan halaman lama tetap berjalan seperti sebelumnya.
-- =========================================================

-- ---------------------------------------------------------
-- 1. Perluas status pesanan.
--    Alur admin:
--      pending -> paid -> processing -> packing -> shipped -> arrived
--    Alur pembeli:
--      arrived -> delivered (konfirmasi "Pesanan Sudah Diterima")
-- ---------------------------------------------------------
ALTER TABLE `orders`
  MODIFY COLUMN `status`
    ENUM('pending','paid','processing','packing','shipped','arrived','delivered','cancelled')
    NOT NULL DEFAULT 'pending';

ALTER TABLE `order_status_history`
  MODIFY COLUMN `status`
    ENUM('pending','paid','processing','packing','shipped','arrived','delivered','cancelled')
    NOT NULL;

-- ---------------------------------------------------------
-- 2. Nomor resi + jejak konfirmasi penerimaan oleh pembeli.
-- ---------------------------------------------------------
ALTER TABLE `orders`
  ADD COLUMN `tracking_number` varchar(150) DEFAULT NULL AFTER `status`,
  ADD COLUMN `confirmed_at` datetime DEFAULT NULL AFTER `tracking_number`,
  ADD COLUMN `confirmed_by` char(36) DEFAULT NULL AFTER `confirmed_at`,
  ADD KEY `idx_orders_tracking` (`tracking_number`),
  ADD KEY `idx_orders_confirmed_by` (`confirmed_by`),
  ADD CONSTRAINT `fk_orders_confirmed_by`
    FOREIGN KEY (`confirmed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

-- ---------------------------------------------------------
-- 3. Tandai review yang berasal dari transaksi valid (pesanan selesai).
-- ---------------------------------------------------------
ALTER TABLE `reviews`
  ADD COLUMN `verified_purchase` tinyint(1) NOT NULL DEFAULT '0' AFTER `status`;

UPDATE `reviews` r
JOIN `orders` o ON o.id = r.order_id
SET r.verified_purchase = 1
WHERE o.status = 'delivered';
