-- =========================================================
-- Migrasi: tarif ongkir berbasis provinsi
-- Menyimpan provinsi tujuan pada snapshot pesanan.
-- =========================================================

ALTER TABLE orders
  ADD COLUMN shipping_province VARCHAR(100) NULL
  AFTER shipping_zone_label;
