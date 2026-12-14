# Saudagro — Web Tahap 1

Kemitraan petani jagung dan peternak ayam petelur dari berbagai wilayah. Uji coba Tahap 1 dimulai di Sigi dan Palu sebagai wilayah awal, bukan batas kemitraan.
Harga transparan tiga angka: harga petani, margin Saudagro maks 5 persen,
harga yang dibayar peternak.

## Menjalankan lokal (mode demo)

```bash
npm install
npm run dev
```

Tanpa env Supabase, mode dev otomatis memakai data contoh berlabel demo.
Akun contoh dan kode OTP demo tampil di halaman masuk.

## Produksi

Isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` dari project Supabase
hosted, jalankan migrasi di `supabase/migrations/`, lalu build:

```bash
npm run build
```

Di produksi tanpa Supabase dan tanpa `VITE_ALLOW_DEMO=1`, mode demo ditolak:
halaman publik tetap tampil, masuk dan daftar diarahkan ke WhatsApp admin.
Flag demo hanya untuk peninjauan, jangan dipasang di situs mitra nyata.

## Tes

```bash
npm test        # unit test logika inti (harga, auto-rilis, sengketa)
npm run lint
npm run build
```

## Aturan yang dikunci pengurus

- Auto-rilis dana 3 hari setelah serah terima tercatat, pengingat hari ke-2.
- Sengketa diputus Ketua maks 7 hari kalender, dana ditahan selama sengketa.
- Harga referensi mingguan dari harga petani mitra dan harga pasar wilayah kemitraan; acuan awal Tahap 1 dari petani Sigi dan pasar Palu.
- Login OTP email. Nomor HP untuk kontak WhatsApp.
- Gerbang A belum lolos: jangan sentuh uang mitra nyata sebelum regulasi
  perantara dana jelas.
