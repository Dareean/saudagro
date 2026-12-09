-- Saudagro Tahap 1 — Fondasi Skema 9 Tabel (ERD §4) + RLS
-- Tidak ada tabel telur, UMKM, kontrak B2B, atau kolom komisi.

create extension if not exists pgcrypto;

-- 1. Tabel mitra
create table public.mitra (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  jenis text not null check (jenis in ('kelompok_tani', 'peternak', 'admin')),
  nama text not null,
  hp text not null,
  kabupaten text not null,
  kecamatan text not null,
  desa text,
  status_verifikasi text not null default 'menunggu'
    check (status_verifikasi in ('menunggu', 'terverifikasi', 'ditolak')),
  kapasitas text,
  catatan text,
  alasan_penolakan text,
  diverifikasi_oleh uuid references public.mitra(id),
  diverifikasi_pada timestamptz,
  dibuat_pada timestamptz not null default now()
);

-- 2. Tabel lot
create table public.lot (
  id uuid primary key default gen_random_uuid(),
  mitra_id uuid not null references public.mitra(id) on delete cascade,
  kode text not null unique,
  asal text not null,
  tanggal_panen date not null,
  kadar_air numeric(5, 2) not null check (kadar_air >= 0 and kadar_air <= 100),
  kuantitas_kg numeric(12, 2) not null check (kuantitas_kg > 0),
  sisa_kg numeric(12, 2) not null check (sisa_kg >= 0),
  lokasi_gudang text not null,
  jadwal_tersedia text not null,
  status text not null default 'aktif' check (status in ('aktif', 'habis')),
  dibuat_pada timestamptz not null default now()
);

-- 3. Tabel komitmen
create table public.komitmen (
  id uuid primary key default gen_random_uuid(),
  peternak_id uuid not null references public.mitra(id) on delete cascade,
  volume_kg numeric(12, 2) not null check (volume_kg > 0),
  jadwal text not null,
  spesifikasi_mutu text not null,
  status text not null default 'aktif' check (status in ('aktif', 'terpenuhi', 'batal')),
  dibuat_pada timestamptz not null default now()
);

-- 4. Tabel harga_referensi
create table public.harga_referensi (
  id uuid primary key default gen_random_uuid(),
  harga_per_kg numeric(12, 2) not null check (harga_per_kg > 0),
  berlaku_dari date not null,
  ditetapkan_oleh uuid not null references public.mitra(id),
  disetujui_oleh uuid references public.mitra(id),
  dibuat_pada timestamptz not null default now()
);

-- 5. Tabel pesanan
create table public.pesanan (
  id uuid primary key default gen_random_uuid(),
  kode text not null unique,
  komitmen_id uuid references public.komitmen(id) on delete set null,
  lot_id uuid not null references public.lot(id),
  peternak_id uuid not null references public.mitra(id),
  kelompok_tani_id uuid not null references public.mitra(id),
  harga_referensi_id uuid references public.harga_referensi(id),
  kuantitas_kg numeric(12, 2) not null check (kuantitas_kg > 0),
  harga_petani numeric(14, 2) not null check (harga_petani >= 0),
  margin numeric(14, 2) not null check (margin >= 0),
  harga_total numeric(14, 2) not null check (harga_total >= 0),
  status text not null default 'DIBUAT'
    check (status in ('DIBUAT', 'DITAHAN', 'DIKIRIM', 'DITERIMA', 'DILEPAS', 'SENGKETA', 'BATAL')),
  dibuat_pada timestamptz not null default now()
);

-- 6. Tabel pengiriman
create table public.pengiriman (
  id uuid primary key default gen_random_uuid(),
  pesanan_id uuid not null references public.pesanan(id) on delete cascade,
  tanggal_kirim date not null,
  pengangkut text not null,
  foto_url text,
  status text not null default 'DIJADWALKAN',
  dibuat_pada timestamptz not null default now()
);

-- 7. Tabel serah_terima
create table public.serah_terima (
  id uuid primary key default gen_random_uuid(),
  pesanan_id uuid not null unique references public.pesanan(id) on delete cascade,
  tanggal timestamptz not null default now(),
  berat_timbang_kg numeric(12, 2) not null check (berat_timbang_kg > 0),
  berita_acara_url text,
  foto_url text,
  kadar_air_periksa numeric(5, 2),
  kebersihan_periksa text
);

-- 8. Tabel dana (portabel: tidak mengasumsikan rekening SAUDAGRO)
create table public.dana (
  id uuid primary key default gen_random_uuid(),
  pesanan_id uuid not null unique references public.pesanan(id) on delete cascade,
  jumlah numeric(14, 2) not null check (jumlah >= 0),
  status text not null default 'DITERIMA'
    check (status in ('DITERIMA', 'DITAHAN', 'DILEPAS', 'DIKEMBALIKAN')),
  tanggal timestamptz not null default now()
);

-- 9. Tabel sengketa
create table public.sengketa (
  id uuid primary key default gen_random_uuid(),
  pesanan_id uuid not null references public.pesanan(id) on delete cascade,
  diajukan_oleh uuid not null references public.mitra(id),
  jenis text not null check (jenis in ('mutu', 'jumlah', 'keterlambatan')),
  keterangan text,
  bukti_foto_url text,
  status text not null default 'DIAJUKAN'
    check (status in ('DIAJUKAN', 'DIPROSES', 'DIPUTUS')),
  putusan text,
  diputus_oleh uuid references public.mitra(id),
  tanggal_putusan timestamptz,
  dibuat_pada timestamptz not null default now()
);

-- Indeks untuk query utama
create index idx_lot_mitra on public.lot(mitra_id);
create index idx_komitmen_peternak on public.komitmen(peternak_id);
create index idx_pesanan_peternak on public.pesanan(peternak_id);
create index idx_pesanan_tani on public.pesanan(kelompok_tani_id);
create index idx_pengiriman_pesanan on public.pengiriman(pesanan_id);
create index idx_sengketa_pesanan on public.sengketa(pesanan_id);

-- Helper RLS functions
create or replace function public.current_mitra_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id
  from public.mitra
  where user_id = auth.uid() or id = auth.uid()
  limit 1;
$$;

create or replace function public.current_mitra_jenis()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select jenis
  from public.mitra
  where user_id = auth.uid() or id = auth.uid()
  limit 1;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.mitra
    where (user_id = auth.uid() or id = auth.uid())
      and jenis = 'admin'
  );
$$;

-- Aktifkan RLS di semua 9 tabel
alter table public.mitra enable row level security;
alter table public.lot enable row level security;
alter table public.komitmen enable row level security;
alter table public.harga_referensi enable row level security;
alter table public.pesanan enable row level security;
alter table public.pengiriman enable row level security;
alter table public.serah_terima enable row level security;
alter table public.dana enable row level security;
alter table public.sengketa enable row level security;

-- Policy: mitra
create policy "mitra_select_own_or_admin"
  on public.mitra for select
  using (id = public.current_mitra_id() or public.is_admin());

create policy "mitra_insert_public_register_or_admin"
  on public.mitra for insert
  with check (
    (jenis in ('kelompok_tani', 'peternak') and status_verifikasi = 'menunggu')
    or public.is_admin()
  );

create policy "mitra_update_own_or_admin"
  on public.mitra for update
  using (id = public.current_mitra_id() or public.is_admin())
  with check (id = public.current_mitra_id() or public.is_admin());

-- Policy: lot (petani hanya melihat/mengubah lot miliknya; peternak melihat lot aktif untuk katalog; admin melihat semua)
create policy "lot_select_own_active_peternak_or_admin"
  on public.lot for select
  using (
    mitra_id = public.current_mitra_id()
    or public.is_admin()
    or (status = 'aktif' and public.current_mitra_jenis() = 'peternak')
  );

create policy "lot_insert_own_or_admin"
  on public.lot for insert
  with check (mitra_id = public.current_mitra_id() or public.is_admin());

create policy "lot_update_own_or_admin"
  on public.lot for update
  using (mitra_id = public.current_mitra_id() or public.is_admin())
  with check (mitra_id = public.current_mitra_id() or public.is_admin());

create policy "lot_delete_own_or_admin"
  on public.lot for delete
  using (mitra_id = public.current_mitra_id() or public.is_admin());

-- Policy: komitmen (peternak hanya melihat/mengubah komitmen miliknya; admin melihat semua)
create policy "komitmen_select_own_or_admin"
  on public.komitmen for select
  using (peternak_id = public.current_mitra_id() or public.is_admin());

create policy "komitmen_insert_own_or_admin"
  on public.komitmen for insert
  with check (peternak_id = public.current_mitra_id() or public.is_admin());

create policy "komitmen_update_own_or_admin"
  on public.komitmen for update
  using (peternak_id = public.current_mitra_id() or public.is_admin())
  with check (peternak_id = public.current_mitra_id() or public.is_admin());

create policy "komitmen_delete_own_or_admin"
  on public.komitmen for delete
  using (peternak_id = public.current_mitra_id() or public.is_admin());

-- Policy: harga_referensi (semua pengguna login bisa baca; hanya admin bisa tulis)
create policy "harga_referensi_select_authenticated"
  on public.harga_referensi for select
  using (auth.uid() is not null);

create policy "harga_referensi_insert_admin"
  on public.harga_referensi for insert
  with check (public.is_admin());

create policy "harga_referensi_update_admin"
  on public.harga_referensi for update
  using (public.is_admin())
  with check (public.is_admin());

-- Policy: pesanan (hanya peternak terkait, kelompok tani terkait, atau admin)
create policy "pesanan_select_parties_or_admin"
  on public.pesanan for select
  using (
    peternak_id = public.current_mitra_id()
    or kelompok_tani_id = public.current_mitra_id()
    or public.is_admin()
  );

create policy "pesanan_insert_peternak_or_admin"
  on public.pesanan for insert
  with check (peternak_id = public.current_mitra_id() or public.is_admin());

create policy "pesanan_update_parties_or_admin"
  on public.pesanan for update
  using (
    peternak_id = public.current_mitra_id()
    or kelompok_tani_id = public.current_mitra_id()
    or public.is_admin()
  )
  with check (
    peternak_id = public.current_mitra_id()
    or kelompok_tani_id = public.current_mitra_id()
    or public.is_admin()
  );

-- Policy: pengiriman
create policy "pengiriman_select_parties_or_admin"
  on public.pengiriman for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.pesanan p
      where p.id = pengiriman.pesanan_id
        and (p.peternak_id = public.current_mitra_id() or p.kelompok_tani_id = public.current_mitra_id())
    )
  );

create policy "pengiriman_insert_tani_or_admin"
  on public.pengiriman for insert
  with check (
    public.is_admin()
    or exists (
      select 1 from public.pesanan p
      where p.id = pengiriman.pesanan_id
        and p.kelompok_tani_id = public.current_mitra_id()
    )
  );

create policy "pengiriman_update_tani_or_admin"
  on public.pengiriman for update
  using (
    public.is_admin()
    or exists (
      select 1 from public.pesanan p
      where p.id = pengiriman.pesanan_id
        and p.kelompok_tani_id = public.current_mitra_id()
    )
  );

-- Policy: serah_terima
create policy "serah_terima_select_parties_or_admin"
  on public.serah_terima for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.pesanan p
      where p.id = serah_terima.pesanan_id
        and (p.peternak_id = public.current_mitra_id() or p.kelompok_tani_id = public.current_mitra_id())
    )
  );

create policy "serah_terima_insert_peternak_or_admin"
  on public.serah_terima for insert
  with check (
    public.is_admin()
    or exists (
      select 1 from public.pesanan p
      where p.id = serah_terima.pesanan_id
        and p.peternak_id = public.current_mitra_id()
    )
  );

-- Policy: dana
create policy "dana_select_parties_or_admin"
  on public.dana for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.pesanan p
      where p.id = dana.pesanan_id
        and (p.peternak_id = public.current_mitra_id() or p.kelompok_tani_id = public.current_mitra_id())
    )
  );

create policy "dana_insert_admin_or_peternak"
  on public.dana for insert
  with check (
    public.is_admin()
    or exists (
      select 1 from public.pesanan p
      where p.id = dana.pesanan_id
        and p.peternak_id = public.current_mitra_id()
    )
  );

create policy "dana_update_admin_or_peternak"
  on public.dana for update
  using (
    public.is_admin()
    or exists (
      select 1 from public.pesanan p
      where p.id = dana.pesanan_id
        and p.peternak_id = public.current_mitra_id()
    )
  );

-- Policy: sengketa
create policy "sengketa_select_parties_or_admin"
  on public.sengketa for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.pesanan p
      where p.id = sengketa.pesanan_id
        and (p.peternak_id = public.current_mitra_id() or p.kelompok_tani_id = public.current_mitra_id())
    )
  );

create policy "sengketa_insert_parties_or_admin"
  on public.sengketa for insert
  with check (
    public.is_admin()
    or exists (
      select 1 from public.pesanan p
      where p.id = sengketa.pesanan_id
        and (p.peternak_id = public.current_mitra_id() or p.kelompok_tani_id = public.current_mitra_id())
    )
  );

create policy "sengketa_update_admin"
  on public.sengketa for update
  using (public.is_admin())
  with check (public.is_admin());

-- Eksplisit GRANT untuk Data API roles (Supabase CLI v2+)
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant insert on public.mitra to anon;
grant execute on function public.current_mitra_id() to anon, authenticated, service_role;
grant execute on function public.current_mitra_jenis() to anon, authenticated, service_role;
grant execute on function public.is_admin() to anon, authenticated, service_role;
