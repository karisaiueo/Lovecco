-- =========================================================
-- MIGRASI: MEDIA VIDEO PADA ULASAN
-- Database: MySQL (loveccok)
--
-- Jalankan sekali pada database yang dipakai project:
--   mysql -u root -p loveccok < database-review-video.sql
--
-- Batas ukuran video (maksimal 10 MB) divalidasi di aplikasi.
-- Script ini hanya MENAMBAH kolom, data lama tetap aman.
-- =========================================================

ALTER TABLE `reviews`
  ADD COLUMN `video_url` varchar(255) DEFAULT NULL AFTER `verified_purchase`;
