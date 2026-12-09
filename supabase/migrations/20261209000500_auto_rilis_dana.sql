-- P7: Auto-rilis dana 3 hari setelah pengiriman tanpa Konfirmasi Terima
alter table public.dana
  add column if not exists auto_rilis_pada timestamptz;

create or replace function public.run_auto_rilis_dana()
returns table (
  pesanan_id uuid,
  kode text,
  dana_id uuid,
  auto_rilis_pada timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_cutoff date := current_date - 3;
begin
  return query
  with eligible as (
    select
      p.id as p_id,
      p.kode as p_kode,
      d.id as d_id
    from public.pesanan p
    join public.dana d on d.pesanan_id = p.id
    where p.status = 'DIKIRIM'
      and d.status in ('DITERIMA', 'DITAHAN')
      and (
        select max(pg.tanggal_kirim)
        from public.pengiriman pg
        where pg.pesanan_id = p.id
      ) <= v_cutoff
      and not exists (
        select 1 from public.serah_terima st where st.pesanan_id = p.id
      )
      and not exists (
        select 1 from public.sengketa sq
        where sq.pesanan_id = p.id
          and sq.status in ('DIAJUKAN', 'DIPROSES')
      )
    for update of p, d
  ),
  upd_pesanan as (
    update public.pesanan p
    set status = 'DITERIMA'
    from eligible e
    where p.id = e.p_id
      and p.status = 'DIKIRIM'
    returning p.id
  ),
  upd_dana as (
    update public.dana d
    set status = 'DILEPAS',
        auto_rilis_pada = v_now
    from eligible e
    join upd_pesanan p on p.id = e.p_id
    where d.id = e.d_id
      and d.status in ('DITERIMA', 'DITAHAN')
    returning d.pesanan_id, e.p_kode, d.id as dana_id, d.auto_rilis_pada
  )
  select ud.pesanan_id, ud.p_kode, ud.dana_id, ud.auto_rilis_pada
  from upd_dana ud;
end;
$$;

revoke all on function public.run_auto_rilis_dana() from public, anon, authenticated;
grant execute on function public.run_auto_rilis_dana() to service_role;

create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'auto-rilis-dana-harian',
  '0 1 * * *',
  'select public.run_auto_rilis_dana();'
);
