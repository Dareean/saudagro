alter table public.pesanan
  add column if not exists tani_konfirmasi_pada timestamptz;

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
    ) or (not v_system and (
      public.current_mitra_jenis() is distinct from 'peternak'
      or public.current_mitra_id() is distinct from new.peternak_id
    )) then
      raise exception 'Pesanan hanya dapat ditahan setelah transfer dicatat peternak.';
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

create trigger pesanan_insert_initial_status
  before insert on public.pesanan
  for each row execute function public.enforce_pesanan_transition();

create trigger pesanan_validate_status_transition
  before update of status, tani_konfirmasi_pada on public.pesanan
  for each row execute function public.enforce_pesanan_transition();

create or replace function public.enforce_dana_transition()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_system boolean := current_user = 'postgres';
begin
  if tg_op = 'INSERT' then
    if new.status <> 'DITAHAN' or (not v_system and not exists (
      select 1 from public.pesanan p
      where p.id = new.pesanan_id
        and p.status = 'DIBUAT'
        and p.peternak_id = public.current_mitra_id()
        and public.current_mitra_jenis() = 'peternak'
    )) then
      raise exception 'Dana hanya dapat ditahan saat peternak mencatat transfer pesanan baru.';
    end if;
    return new;
  end if;

  if new.status is not distinct from old.status then
    return new;
  end if;

  if old.status = 'DITERIMA' and new.status = 'DITAHAN' then
    if not exists (
      select 1 from public.pesanan p
      where p.id = new.pesanan_id and p.status = 'DIBUAT'
    ) or (not v_system and (
      public.current_mitra_jenis() is distinct from 'peternak'
      or not exists (
        select 1 from public.pesanan p
        where p.id = new.pesanan_id
          and p.peternak_id = public.current_mitra_id()
      )
    )) then
      raise exception 'Dana hanya dapat ditahan saat mencatat transfer pesanan baru.';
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

    if v_system and new.status = 'DILEPAS' then
      return new;
    end if;
  end if;

  raise exception 'Transisi status dana tidak diizinkan: % -> %.', old.status, new.status;
end;
$$;

create trigger dana_insert_status
  before insert on public.dana
  for each row execute function public.enforce_dana_transition();

create trigger dana_update_status
  before update of status on public.dana
  for each row execute function public.enforce_dana_transition();

revoke all on function public.enforce_pesanan_transition() from public, anon, authenticated;
revoke all on function public.enforce_dana_transition() from public, anon, authenticated;
