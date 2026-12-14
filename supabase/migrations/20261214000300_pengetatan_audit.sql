-- Pengetatan dari audit keamanan 14 Des 2026.
-- C3: status verifikasi ditegakkan untuk tulis transaksional.
-- C2: harga pesanan konsisten, lot aktif dan stok cukup, dana = harga total.
-- H2: tanggal kirim tidak bisa dimundurkan jauh atau dimajukan.
-- H3: sengketa tidak bisa dipalsukan, satu sengketa aktif per pesanan.
-- M1: harga referensi append-only, penyetuju bukan penetap.

create or replace function public.is_verified_mitra()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.mitra
    where (user_id = auth.uid() or id = auth.uid())
      and status_verifikasi = 'terverifikasi'
  );
$$;
grant execute on function public.is_verified_mitra() to authenticated, service_role;

create or replace function public.enforce_verified_writer()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user = 'postgres' or public.is_admin() or public.is_verified_mitra() then
    return new;
  end if;
  raise exception 'Mitra belum terverifikasi. Tunggu verifikasi admin sebelum bertransaksi.';
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['lot','komitmen','pesanan','dana','pengiriman','sengketa','serah_terima']
  loop
    execute format('drop trigger if exists verified_writer_guard on public.%I', t);
    execute format(
      'create trigger verified_writer_guard before insert on public.%I
       for each row execute function public.enforce_verified_writer()', t);
  end loop;
end $$;

-- C2: konsistensi harga dan stok saat pesanan dibuat
create or replace function public.enforce_pesanan_insert()
returns trigger language plpgsql set search_path = public as $$
declare v_lot public.lot%rowtype;
begin
  if new.harga_total <> new.harga_petani + new.margin then
    raise exception 'Harga total harus sama dengan harga petani ditambah margin.';
  end if;
  if new.margin > round(new.harga_petani * 0.05) + 1 then
    raise exception 'Margin melewati batas 5 persen.';
  end if;
  select * into v_lot from public.lot where id = new.lot_id;
  if not found then
    raise exception 'Lot tidak ditemukan.';
  end if;
  if current_user <> 'postgres' and not public.is_admin() then
    if v_lot.status <> 'aktif' then
      raise exception 'Lot sudah tidak aktif.';
    end if;
    if v_lot.sisa_kg < new.kuantitas_kg then
      raise exception 'Sisa stok lot tidak cukup.';
    end if;
    if v_lot.mitra_id <> new.kelompok_tani_id then
      raise exception 'Kelompok tani tidak sesuai pemilik lot.';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists pesanan_insert_guard on public.pesanan;
create trigger pesanan_insert_guard
  before insert on public.pesanan
  for each row execute function public.enforce_pesanan_insert();

-- C2: jumlah dana selalu sama dengan harga total pesanan
create or replace function public.enforce_dana_jumlah()
returns trigger language plpgsql set search_path = public as $$
declare v_total numeric;
begin
  select harga_total into v_total from public.pesanan where id = new.pesanan_id;
  if v_total is null or new.jumlah <> v_total then
    raise exception 'Jumlah dana harus sama dengan harga total pesanan.';
  end if;
  if tg_op = 'UPDATE' and new.pesanan_id is distinct from old.pesanan_id
     and current_user <> 'postgres' and not public.is_admin() then
    raise exception 'Dana tidak dapat dipindah ke pesanan lain.';
  end if;
  return new;
end;
$$;
drop trigger if exists dana_jumlah_guard on public.dana;
create trigger dana_jumlah_guard
  before insert or update on public.dana
  for each row execute function public.enforce_dana_jumlah();

-- H2: tanggal kirim wajar, tidak memicu auto-rilis dini
create or replace function public.enforce_pengiriman_tanggal()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user = 'postgres' or public.is_admin() then
    return new;
  end if;
  if new.tanggal_kirim > current_date or new.tanggal_kirim < current_date - 1 then
    raise exception 'Tanggal kirim harus hari ini atau kemarin.';
  end if;
  return new;
end;
$$;
drop trigger if exists pengiriman_tanggal_guard on public.pengiriman;
create trigger pengiriman_tanggal_guard
  before insert or update on public.pengiriman
  for each row execute function public.enforce_pengiriman_tanggal();

-- H3: sengketa tidak bisa dipalsukan
create or replace function public.enforce_sengketa_insert()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user = 'postgres' or public.is_admin() then
    return new;
  end if;
  new.diajukan_oleh := public.current_mitra_id();
  new.status := 'DIAJUKAN';
  new.putusan := null;
  new.diputus_oleh := null;
  new.tanggal_putusan := null;
  return new;
end;
$$;
drop trigger if exists sengketa_insert_guard on public.sengketa;
create trigger sengketa_insert_guard
  before insert on public.sengketa
  for each row execute function public.enforce_sengketa_insert();

create unique index if not exists sengketa_satu_aktif_per_pesanan
  on public.sengketa (pesanan_id)
  where status in ('DIAJUKAN', 'DIPROSES');

-- M1: harga referensi append-only, penyetuju bukan penetap
create or replace function public.enforce_harga_referensi()
returns trigger language plpgsql set search_path = public as $$
begin
  if tg_op = 'UPDATE' and current_user <> 'postgres' then
    raise exception 'Riwayat harga referensi tidak dapat diubah. Tetapkan harga baru.';
  end if;
  if new.disetujui_oleh is not null and new.disetujui_oleh = new.ditetapkan_oleh
     and current_user <> 'postgres' then
    raise exception 'Penyetuju harga harus berbeda dari penetap.';
  end if;
  return new;
end;
$$;
drop trigger if exists harga_referensi_guard on public.harga_referensi;
create trigger harga_referensi_guard
  before insert or update on public.harga_referensi
  for each row execute function public.enforce_harga_referensi();

revoke all on function public.enforce_verified_writer() from public, anon, authenticated;
revoke all on function public.enforce_pesanan_insert() from public, anon, authenticated;
revoke all on function public.enforce_dana_jumlah() from public, anon, authenticated;
revoke all on function public.enforce_pengiriman_tanggal() from public, anon, authenticated;
revoke all on function public.enforce_sengketa_insert() from public, anon, authenticated;
revoke all on function public.enforce_harga_referensi() from public, anon, authenticated;
