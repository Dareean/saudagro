-- Pembayaran transfer tercatat manual.
-- Peternak mencatat bukti transfer, admin memverifikasi atau menolaknya.
-- Dana baru DITAHAN setelah verifikasi admin. Tidak ada payment gateway:
-- uang berpindah di luar web, web hanya mencatat status dan auditnya.
-- Migrasi ini BELUM diterapkan; terapkan hanya setelah ditinjau dan
-- Gerbang A / verifikasi regulasi selesai.

alter table public.dana
  add column if not exists bukti_nama text,
  add column if not exists bukti_url text,
  add column if not exists bank_asal text,
  add column if not exists nama_pengirim text,
  add column if not exists tanggal_transfer date,
  add column if not exists bukti_dicatat_pada timestamptz,
  add column if not exists bukti_dicatat_oleh uuid references public.mitra(id),
  add column if not exists diverifikasi_oleh uuid references public.mitra(id),
  add column if not exists diverifikasi_pada timestamptz,
  add column if not exists catatan_verifikasi text;

alter table public.dana drop constraint if exists dana_status_check;
alter table public.dana
  add constraint dana_status_check
  check (status in ('DITERIMA', 'MENUNGGU_VERIFIKASI', 'BUKTI_DITOLAK',
                    'DITAHAN', 'DILEPAS', 'DIKEMBALIKAN'));

create table if not exists public.pembayaran_audit (
  id uuid primary key default gen_random_uuid(),
  pesanan_id uuid not null references public.pesanan(id) on delete cascade,
  dana_id uuid references public.dana(id) on delete set null,
  aksi text not null check (aksi in ('BUKTI_DICATAT', 'BUKTI_TERVERIFIKASI', 'BUKTI_DITOLAK')),
  oleh_id uuid not null references public.mitra(id),
  oleh_nama text not null,
  catatan text,
  dibuat_pada timestamptz not null default now()
);

alter table public.pembayaran_audit enable row level security;

create policy "pembayaran_audit_select_parties_or_admin"
  on public.pembayaran_audit for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.pesanan p
      where p.id = pembayaran_audit.pesanan_id
        and (p.peternak_id = public.current_mitra_id()
             or p.kelompok_tani_id = public.current_mitra_id())
    )
  );

create policy "pembayaran_audit_insert_self"
  on public.pembayaran_audit for insert
  with check (oleh_id = public.current_mitra_id());

-- Tanpa policy update/delete: catatan audit tidak bisa diubah dari aplikasi.

create or replace function public.enforce_dana_transition()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_system boolean := current_user = 'postgres';
begin
  if tg_op = 'INSERT' then
    -- Bukti pertama: hanya peternak pemilik pesanan baru, jumlah persis total.
    if new.status <> 'MENUNGGU_VERIFIKASI' or (not v_system and not exists (
      select 1 from public.pesanan p
      where p.id = new.pesanan_id
        and p.status = 'DIBUAT'
        and p.peternak_id = public.current_mitra_id()
        and public.current_mitra_jenis() = 'peternak'
        and new.jumlah = p.harga_total
    )) then
      raise exception 'Bukti transfer hanya dapat dicatat peternak untuk pesanan baru dengan jumlah persis total.';
    end if;
    return new;
  end if;

  if new.status is not distinct from old.status then
    return new;
  end if;

  -- Admin memverifikasi atau menolak bukti.
  if old.status = 'MENUNGGU_VERIFIKASI' and new.status in ('DITAHAN', 'BUKTI_DITOLAK') then
    if not v_system and not public.is_admin() then
      raise exception 'Hanya admin yang dapat memverifikasi atau menolak bukti transfer.';
    end if;
    if new.status = 'BUKTI_DITOLAK'
       and nullif(trim(coalesce(new.catatan_verifikasi, '')), '') is null then
      raise exception 'Penolakan bukti wajib disertai catatan untuk peternak.';
    end if;
    return new;
  end if;

  -- Bukti ditolak: peternak mengunggah ulang.
  if old.status = 'BUKTI_DITOLAK' and new.status = 'MENUNGGU_VERIFIKASI' then
    if not v_system and not exists (
      select 1 from public.pesanan p
      where p.id = new.pesanan_id
        and p.status = 'DIBUAT'
        and p.peternak_id = public.current_mitra_id()
        and new.jumlah = p.harga_total
    ) then
      raise exception 'Unggah ulang bukti hanya oleh peternak pemilik pesanan.';
    end if;
    return new;
  end if;

  if old.status = 'DITAHAN' and new.status in ('DILEPAS', 'DIKEMBALIKAN') then
    if new.status = 'DILEPAS'
      and exists (
        select 1 from public.pesanan p
        where p.id = new.pesanan_id and p.status = 'DITERIMA'
      )
      and (v_system or public.current_mitra_jenis() in ('peternak', 'admin'))
    then
      return new;
    end if;

    if exists (
      select 1 from public.sengketa s
      where s.pesanan_id = new.pesanan_id and s.status = 'DIPUTUS'
    ) and (v_system or public.is_admin()) then
      return new;
    end if;
  end if;

  raise exception 'Transisi status dana tidak diizinkan: % -> %.', old.status, new.status;
end;
$$;

revoke all on function public.enforce_dana_transition() from public, anon, authenticated;

-- Pesanan DIBUAT -> DITAHAN kini hanya oleh admin setelah verifikasi bukti
-- (sebelumnya peternak saat mencatat transfer). Fungsi disalin utuh dari
-- migrasi 20261209000700 dengan satu perubahan aktor itu.
create or replace function public.enforce_pesanan_transition()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_system boolean := current_user = 'postgres';
begin
  if tg_op = 'INSERT' then
    if new.status <> 'DIBUAT' or new.tani_konfirmasi_pada is not null then
      raise exception 'Pesanan baru harus berstatus DIBUAT tanpa konfirmasi ketersediaan.';
    end if;
    return new;
  end if;

  if new.tani_konfirmasi_pada is distinct from old.tani_konfirmasi_pada then
    if old.tani_konfirmasi_pada is not null
      or new.tani_konfirmasi_pada is null
      or new.status not in ('DIBUAT', 'DITAHAN')
      or (not v_system and (
        public.current_mitra_jenis() is distinct from 'kelompok_tani'
        or public.current_mitra_id() is distinct from new.kelompok_tani_id
      ))
    then
      raise exception 'Konfirmasi ketersediaan hanya dapat dicatat kelompok tani sebelum pengiriman.';
    end if;
  end if;

  if new.status is not distinct from old.status then
    return new;
  end if;

  if old.status = 'DIBUAT' and new.status = 'DITAHAN' then
    if not exists (
      select 1 from public.dana d
      where d.pesanan_id = new.id and d.status = 'DITAHAN'
    ) or (not v_system and not public.is_admin()) then
      raise exception 'Pesanan hanya dapat ditahan setelah admin memverifikasi bukti transfer.';
    end if;
    return new;
  end if;

  if old.status = 'DITAHAN' and new.status = 'DIKIRIM' then
    if new.tani_konfirmasi_pada is null
      or not exists (
        select 1 from public.pengiriman pg
        where pg.pesanan_id = new.id and pg.status = 'DIKIRIM'
      )
      or not exists (
        select 1 from public.dana d
        where d.pesanan_id = new.id and d.status = 'DITAHAN'
      )
      or (not v_system and (
        public.current_mitra_jenis() is distinct from 'kelompok_tani'
        or public.current_mitra_id() is distinct from new.kelompok_tani_id
      ))
    then
      raise exception 'Pesanan hanya dapat dikirim setelah dana ditahan dan ketersediaan dikonfirmasi.';
    end if;
    return new;
  end if;

  if old.status in ('DITAHAN', 'DIKIRIM') and new.status = 'DITERIMA' then
    if not exists (
      select 1 from public.serah_terima st
      where st.pesanan_id = new.id
        and st.berat_timbang_kg > 0
        and nullif(trim(st.foto_url), '') is not null
        and nullif(trim(st.berita_acara_url), '') is not null
    ) and not (v_system and old.status = 'DIKIRIM') then
      raise exception 'Pesanan hanya dapat diterima lewat serah terima atau auto-rilis.';
    end if;
    if not v_system and (
      public.current_mitra_jenis() is distinct from 'peternak'
      or public.current_mitra_id() is distinct from new.peternak_id
    ) then
      raise exception 'Hanya peternak terkait yang dapat mengonfirmasi penerimaan.';
    end if;
    return new;
  end if;

  if old.status in ('DITAHAN', 'DIKIRIM') and new.status = 'SENGKETA' then
    if not exists (
      select 1 from public.sengketa s
      where s.pesanan_id = new.id and s.status in ('DIAJUKAN', 'DIPROSES')
    ) or not exists (
      select 1 from public.dana d
      where d.pesanan_id = new.id and d.status = 'DITAHAN'
    ) or (not v_system and (
      public.current_mitra_jenis() is distinct from 'peternak'
      or public.current_mitra_id() is distinct from new.peternak_id
    )) then
      raise exception 'Sengketa aktif harus menahan dana pesanan terkait.';
    end if;
    return new;
  end if;

  if old.status = 'DITERIMA' and new.status = 'DILEPAS' then
    if not exists (
      select 1 from public.dana d
      where d.pesanan_id = new.id and d.status = 'DILEPAS'
    ) or (not v_system and not public.is_admin()) then
      raise exception 'Pesanan hanya dapat dilepas setelah dananya dilepas.';
    end if;
    return new;
  end if;

  if old.status = 'SENGKETA' and new.status in ('DILEPAS', 'BATAL') then
    if not exists (
      select 1
      from public.sengketa s
      join public.dana d on d.pesanan_id = s.pesanan_id
      where s.pesanan_id = new.id
        and s.status = 'DIPUTUS'
        and (
          (new.status = 'DILEPAS' and d.status = 'DILEPAS')
          or (new.status = 'BATAL' and d.status = 'DIKEMBALIKAN')
        )
    ) or (not v_system and not public.is_admin()) then
      raise exception 'Putusan sengketa dan status dana harus sesuai sebelum penutupan pesanan.';
    end if;
    return new;
  end if;

  raise exception 'Transisi status pesanan tidak diizinkan: % -> %.', old.status, new.status;
end;
$$;


revoke all on function public.enforce_pesanan_transition() from public, anon, authenticated;
