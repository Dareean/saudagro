-- Harga referensi mingguan adalah janji transparansi Saudagro:
-- calon mitra boleh melihatnya sebelum daftar. Tabel ini tidak memuat
-- data pribadi, hanya harga per kg dan tanggal berlaku.
create policy "harga_referensi_select_publik"
  on public.harga_referensi
  for select
  to anon, authenticated
  using (true);
