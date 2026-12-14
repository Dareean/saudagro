-- Perbaikan keamanan 14 Des 2026 (audit dua putaran).
-- 1. Mitra tidak boleh menaikkan peran sendiri jadi admin atau
--    memverifikasi dirinya lewat update profil.
-- 2. Harga pesanan tidak boleh diubah pihak terkait setelah pesanan dibuat.

create or replace function public.enforce_mitra_update()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user = 'postgres' or public.is_admin() then
    return new;
  end if;
  if new.jenis is distinct from old.jenis
     or new.status_verifikasi is distinct from old.status_verifikasi
     or new.user_id is distinct from old.user_id
     or new.diverifikasi_oleh is distinct from old.diverifikasi_oleh
     or new.diverifikasi_pada is distinct from old.diverifikasi_pada then
    raise exception 'Peran dan status verifikasi hanya dapat diubah admin.';
  end if;
  return new;
end;
$$;

drop trigger if exists mitra_update_guard on public.mitra;
create trigger mitra_update_guard
  before update on public.mitra
  for each row execute function public.enforce_mitra_update();

create or replace function public.enforce_pesanan_harga_tetap()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user = 'postgres' or public.is_admin() then
    return new;
  end if;
  if new.harga_petani is distinct from old.harga_petani
     or new.margin is distinct from old.margin
     or new.harga_total is distinct from old.harga_total
     or new.kuantitas_kg is distinct from old.kuantitas_kg
     or new.peternak_id is distinct from old.peternak_id
     or new.kelompok_tani_id is distinct from old.kelompok_tani_id
     or new.lot_id is distinct from old.lot_id then
    raise exception 'Harga dan pihak pesanan tidak dapat diubah setelah pesanan dibuat.';
  end if;
  -- Margin tidak pernah melewati 5 persen harga petani.
  if new.margin > round(new.harga_petani * 0.05) + 1 then
    raise exception 'Margin melewati batas 5 persen.';
  end if;
  return new;
end;
$$;

drop trigger if exists pesanan_harga_guard on public.pesanan;
create trigger pesanan_harga_guard
  before insert or update on public.pesanan
  for each row execute function public.enforce_pesanan_harga_tetap();

revoke all on function public.enforce_mitra_update() from public, anon, authenticated;
revoke all on function public.enforce_pesanan_harga_tetap() from public, anon, authenticated;
