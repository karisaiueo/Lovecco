# LOVECCO — Checkpoint jujur (dibuat: 21 Sep 2026)

> Baca SELURUH file ini sebelum menyentuh kode. Sesuai "AGENTS.md" versi sesi ini:
> **Tool buffer rusak** — laporan "edit applied"/"tsc exit 0"/baca file selama sesi ini TIDAK DIPERCAYA.
> Kebenaran = hanya `git status` + `git diff` + read file UTC (bukan potongan campur-baur).

## Baseline DISK (diverifikasi via git status, 21 Sep 2026)
File tracked yang berubah (`M`):
- app/layout.tsx
- app/page.tsx
- app/globals.css
- package.json
- package-lock.json

Untracked (`??`, belum pernah di-commit — TIDAK punya baseline, jangan dipercaya/bedakan):
- app/admin/, app/api/, app/collection/, app/components/, app/lib/, app/product/
- database-auth.sql, proxy.ts, public/collection/ ...

Artinya: seluruh pekerjaan API/admin/components/lib berada di file **baru & belum di-commit**.
`git diff` pada file untracked = KOSONG tapi mendukung-bacaan keliru => jangan pernah pakai git diff untuk membuktikan perubahannya.

## Satu-satunya fakta kode yang terverifikasi di disk sesi ini
- `app/lib/lang.ts` MENGEKSPOR `useLang(): { lang, toggle, setLang }` (terverifikasi via Select-String, baris asli).
- (footer/collection/contact/products rata-rata hanya "keliatan" — TIDAK terverifikasi; anggap belum berubah.)

## Yang HANYA "direncanakan" / belum dipegang kebenarannya (JANGAN diklaim selesai)
- Kolom DB `products.short_description` — dilaporkan ada oleh riset, tapi riset kena korupsi; perlu verify ulang:
  `mysql -uroot -e "SHOW COLUMNS FROM loveccok.products LIKE 'short_description'"` (nama db cek dulu).
- Wire `short_description` ke GET /api/products (SELECT + DTO) + card Collection.
- Field "Short Description" di form create/edit produk (create-full API) — BELUM DIKERJAKAN (inilah pertanyaan user).

## Prioritas berikut (URUT, aman, verify tiap langkah)
1. `git status` + `git diff app/layout.tsx app/page.tsx` => tentukan baseline nyata.
2. Verify DB: SHOW COLUMNS products (short_description, description) + NAMA DB benar (loveccok?).
3. Read penuh satu file TUNGGAL dalam satu read; edit satu file per operasi; verify dengan read ulang file itu SEKARANG.
4. Setelah 1-3 jelas: buat field short_description (form create) + simpan di create-full + SELECT/DTO di products/route.ts + pakai di card collection.
5. `npx tsc --noEmit` => cek exit code (target 0), lalu `next build`.

## Larangan pribadi utk sesi berikutnya (dari kerusakan kemarin)
- JANGAN kirim banyak read/edit paralel (hasilnya tercampur & membuat klaim palsu).
- JANGAN percaya teks "Edit applied successfully" — selalu re-read file itu sendiri.
- JANGAN mul :-??/feature write/ banyak klaim di satu kiriman. Satu langkah kecil -> verifikasi -> lanjut.
