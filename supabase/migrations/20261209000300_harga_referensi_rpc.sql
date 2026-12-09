-- RPC agar semua peran login dapat melihat riwayat harga referensi beserta nama penetap & penyetuju
create or replace function public.list_harga_referensi()
returns table (
  id uuid,
  harga_per_kg numeric,
  berlaku_dari date,
  ditetapkan_oleh uuid,
  ditetapkan_nama text,
  disetujui_oleh uuid,
  disetujui_nama text,
  dibuat_pada timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    h.id,
    h.harga_per_kg,
    h.berlaku_dari,
    h.ditetapkan_oleh,
    coalesce(m1.nama, 'Admin') as ditetapkan_nama,
    h.disetujui_oleh,
    coalesce(m2.nama, '-') as disetujui_nama,
    h.dibuat_pada
  from public.harga_referensi h
  left join public.mitra m1 on m1.id = h.ditetapkan_oleh
  left join public.mitra m2 on m2.id = h.disetujui_oleh
  where auth.uid() is not null
  order by h.berlaku_dari desc, h.dibuat_pada desc;
$$;

grant execute on function public.list_harga_referensi() to authenticated, service_role;
