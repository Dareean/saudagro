-- Audit penyusunan jadwal pengiriman di papan konsolidasi (/admin/konsolidasi)
alter table public.pengiriman
  add column if not exists diputuskan_oleh uuid references public.mitra(id),
  add column if not exists diputuskan_pada timestamptz;
