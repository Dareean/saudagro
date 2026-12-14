-- Saudagro Tahap 1 — Seed Data Fiktif (Pengujian Lokal)
-- Semua nama, email, nomor HP, lokasi, dan angka adalah FIKTIF.

-- Akun Auth uji fiktif. PERINGATAN: seed ini HANYA untuk lokal.
-- Jangan pernah jalankan ke proyek hosted.
insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  phone,
  encrypted_password,
  email_confirmed_at,
  phone_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  email_change,
  email_change_token_new,
  recovery_token
) values
  (
    '00000000-0000-0000-0000-000000000000',
    '11111111-1111-1111-1111-111111111101',
    'authenticated',
    'authenticated',
    'tani1.uji@example.test',
    null,
    crypt('TestSaudagro123!', gen_salt('bf')),
    now(),
    null,
    '{"provider":"email","providers":["email"]}',
    '{"nama":"Poktan Uji Lembah Sigi"}',
    now(),
    now(),
    '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '11111111-1111-1111-1111-111111111102',
    'authenticated',
    'authenticated',
    'tani2.uji@example.test',
    null,
    crypt('TestSaudagro123!', gen_salt('bf')),
    now(),
    null,
    '{"provider":"email","providers":["email"]}',
    '{"nama":"Poktan Uji Bukit Palolo"}',
    now(),
    now(),
    '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '22222222-2222-2222-2222-222222222201',
    'authenticated',
    'authenticated',
    'peternak1.uji@example.test',
    null,
    crypt('TestSaudagro123!', gen_salt('bf')),
    now(),
    null,
    '{"provider":"email","providers":["email"]}',
    '{"nama":"Kandang Uji Mamboro"}',
    now(),
    now(),
    '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '22222222-2222-2222-2222-222222222202',
    'authenticated',
    'authenticated',
    'peternak2.uji@example.test',
    null,
    crypt('TestSaudagro123!', gen_salt('bf')),
    now(),
    null,
    '{"provider":"email","providers":["email"]}',
    '{"nama":"Kandang Uji Tondo"}',
    now(),
    now(),
    '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '99999999-9999-9999-9999-999999999901',
    'authenticated',
    'authenticated',
    'admin.uji@example.test',
    null,
    crypt('TestSaudagro123!', gen_salt('bf')),
    now(),
    null,
    '{"provider":"email","providers":["email"]}',
    '{"nama":"Admin Uji Saudagro"}',
    now(),
    now(),
    '', '', '', ''
  )
on conflict (id) do nothing;

-- 1. Mitra fiktif (2 kelompok tani, 2 peternak, 1 admin)
insert into public.mitra (
  id, user_id, jenis, nama, email, hp, kabupaten, kecamatan, desa, status_verifikasi, kapasitas, catatan
) values
  (
    '11111111-1111-1111-1111-111111111101',
    '11111111-1111-1111-1111-111111111101',
    'kelompok_tani',
    'Poktan Uji Lembah Sigi',
    'tani1.uji@example.test',
    '081100000101',
    'Kabupaten Sigi',
    'Sigi Biromaru',
    'Lolu',
    'terverifikasi',
    '3 ha / 6000 kg per musim',
    'Data fiktif kelompok tani 1'
  ),
  (
    '11111111-1111-1111-1111-111111111102',
    '11111111-1111-1111-1111-111111111102',
    'kelompok_tani',
    'Poktan Uji Bukit Palolo',
    'tani2.uji@example.test',
    '081100000102',
    'Kabupaten Sigi',
    'Palolo',
    'Makmur',
    'terverifikasi',
    '2 ha / 4000 kg per musim',
    'Data fiktif kelompok tani 2'
  ),
  (
    '22222222-2222-2222-2222-222222222201',
    '22222222-2222-2222-2222-222222222201',
    'peternak',
    'Kandang Uji Mamboro',
    'peternak1.uji@example.test',
    '081100000201',
    'Kota Palu',
    'Palu Utara',
    'Mamboro',
    'terverifikasi',
    '1200 ekor / 1800 kg per bulan',
    'Data fiktif peternak 1'
  ),
  (
    '22222222-2222-2222-2222-222222222202',
    '22222222-2222-2222-2222-222222222202',
    'peternak',
    'Kandang Uji Tondo',
    'peternak2.uji@example.test',
    '081100000202',
    'Kota Palu',
    'Mantikulore',
    'Tondo',
    'terverifikasi',
    '800 ekor / 1200 kg per bulan',
    'Data fiktif peternak 2'
  ),
  (
    '99999999-9999-9999-9999-999999999901',
    '99999999-9999-9999-9999-999999999901',
    'admin',
    'Admin Uji Saudagro',
    'admin.uji@example.test',
    '081100000901',
    'Kota Palu',
    'Palu Selatan',
    'Birobuli',
    'terverifikasi',
    null,
    'Akun admin uji fiktif'
  )
on conflict (id) do nothing;

-- 2. Harga referensi mingguan fiktif
insert into public.harga_referensi (
  id, harga_per_kg, berlaku_dari, ditetapkan_oleh, disetujui_oleh
) values (
  '33333333-3333-3333-3333-333333333301',
  5000,
  '2026-12-07',
  '99999999-9999-9999-9999-999999999901',
  '99999999-9999-9999-9999-999999999901'
)
on conflict (id) do nothing;

-- 3. Lot fiktif (1 per kelompok tani)
insert into public.lot (
  id, mitra_id, kode, asal, tanggal_panen, kadar_air, kuantitas_kg, sisa_kg, lokasi_gudang, jadwal_tersedia, status
) values
  (
    '44444444-4444-4444-4444-444444444401',
    '11111111-1111-1111-1111-111111111101',
    'LOT-UJI-001',
    'Lolu, Sigi Biromaru',
    '2026-12-01',
    13.5,
    2000,
    1500,
    'Gudang Uji Biromaru',
    'Minggu ke-2 Desember 2026',
    'aktif'
  ),
  (
    '44444444-4444-4444-4444-444444444402',
    '11111111-1111-1111-1111-111111111102',
    'LOT-UJI-002',
    'Makmur, Palolo',
    '2026-12-03',
    14.0,
    1500,
    1500,
    'Gudang Uji Palolo',
    'Minggu ke-2 Desember 2026',
    'aktif'
  )
on conflict (id) do nothing;

-- 4. Komitmen fiktif (1 per peternak)
insert into public.komitmen (
  id, peternak_id, volume_kg, jadwal, spesifikasi_mutu, status
) values
  (
    '55555555-5555-5555-5555-555555555501',
    '22222222-2222-2222-2222-222222222201',
    500,
    'Minggu ke-2 Desember 2026',
    'Kadar air maks 14%, pipil kering bersih',
    'aktif'
  ),
  (
    '55555555-5555-5555-5555-555555555502',
    '22222222-2222-2222-2222-222222222202',
    400,
    'Minggu ke-3 Desember 2026',
    'Kadar air maks 14%, bebas jamur',
    'aktif'
  )
on conflict (id) do nothing;

-- 5. Pesanan contoh fiktif (harga petani 2.500.000, margin 5% = 125.000, total 2.625.000)
insert into public.pesanan (
  id, kode, komitmen_id, lot_id, peternak_id, kelompok_tani_id, harga_referensi_id,
  kuantitas_kg, harga_petani, margin, harga_total, status
) values (
  '66666666-6666-6666-6666-666666666601',
  'PSN-UJI-001',
  '55555555-5555-5555-5555-555555555501',
  '44444444-4444-4444-4444-444444444401',
  '22222222-2222-2222-2222-222222222201',
  '11111111-1111-1111-1111-111111111101',
  '33333333-3333-3333-3333-333333333301',
  500,
  2500000,
  125000,
  2625000,
  'DIBUAT'
)
on conflict (id) do nothing;

-- 6. Dana contoh fiktif
insert into public.dana (
  id, pesanan_id, jumlah, status
) select
  '77777777-7777-7777-7777-777777777701',
  p.id,
  2625000,
  'DITAHAN'
from public.pesanan p
where p.id = '66666666-6666-6666-6666-666666666601'
  and p.status = 'DIBUAT'
on conflict (id) do nothing;

update public.pesanan p
set status = 'DITAHAN'
where p.id = '66666666-6666-6666-6666-666666666601'
  and p.status = 'DIBUAT'
  and exists (
    select 1 from public.dana d
    where d.pesanan_id = p.id and d.status = 'DITAHAN'
  );

-- 7. Pengiriman contoh fiktif
insert into public.pengiriman (
  id, pesanan_id, tanggal_kirim, pengangkut, status
) values (
  '88888888-8888-8888-8888-888888888801',
  '66666666-6666-6666-6666-666666666601',
  '2026-12-10',
  'Angkutan Uji Sigi',
  'DIJADWALKAN'
)
on conflict (id) do nothing;
