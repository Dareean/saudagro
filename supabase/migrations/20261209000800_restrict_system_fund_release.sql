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
  end if;

  raise exception 'Transisi status dana tidak diizinkan: % -> %.', old.status, new.status;
end;
$$;

revoke all on function public.enforce_dana_transition() from public, anon, authenticated;
