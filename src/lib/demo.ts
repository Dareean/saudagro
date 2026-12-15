// Mode demo lokal Saudagro.
//
// Dipakai bila Supabase hosted belum terhubung (env kosong) DAN salah satu:
// - berjalan di dev (vite dev), atau
// - VITE_ALLOW_DEMO=1 dipasang eksplisit saat build.
// Di produksi tanpa flag itu, demo DITOLAK: halaman publik tetap tampil,
// halaman masuk menampilkan pemberitahuan jujur. Pola sama seperti BanuaManu.
//
// Semua data di sini FIKTIF dan berlabel contoh di UI. Tidak ada uang nyata,
// tidak ada mitra nyata. Data tersimpan di localStorage peramban ini saja.

type Row = Record<string, unknown>;

export const DEMO_OTP = '123456';

const STORAGE_KEY = 'saudagro-demo-db-v1';
const SESSION_KEY = 'saudagro-demo-session-v1';

function daysAgo(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}
function dateOnly(iso: string): string {
  return iso.slice(0, 10);
}

const TANI1 = 'demo-tani-1';
const TANI2 = 'demo-tani-2';
const TERNAK1 = 'demo-ternak-1';
const TERNAK2 = 'demo-ternak-2';
const ADMIN = 'demo-admin';

function seedDb(): Record<string, Row[]> {
  return {
    mitra: [
      { id: TANI1, user_id: TANI1, jenis: 'kelompok_tani', nama: 'Poktan Contoh Lembah Sigi', email: 'petani@contoh.saudagro.id', hp: '081100000101', kabupaten: 'Kabupaten Sigi', kecamatan: 'Sigi Biromaru', desa: 'Lolu', status_verifikasi: 'terverifikasi', kapasitas: '12 ha / 30000 kg per musim', catatan: 'Data contoh', dibuat_pada: daysAgo(40) },
      { id: TANI2, user_id: TANI2, jenis: 'kelompok_tani', nama: 'Poktan Contoh Bukit Palolo', email: 'petani2@contoh.saudagro.id', hp: '081100000102', kabupaten: 'Kabupaten Sigi', kecamatan: 'Palolo', desa: 'Bunga', status_verifikasi: 'terverifikasi', kapasitas: '8 ha / 18000 kg per musim', catatan: 'Data contoh', dibuat_pada: daysAgo(38) },
      { id: TERNAK1, user_id: TERNAK1, jenis: 'peternak', nama: 'Kandang Contoh Mamboro', email: 'peternak@contoh.saudagro.id', hp: '081100000201', kabupaten: 'Kota Palu', kecamatan: 'Palu Utara', desa: 'Mamboro', status_verifikasi: 'terverifikasi', kapasitas: '2000 ekor / 6000 kg per bulan', catatan: 'Data contoh', dibuat_pada: daysAgo(35) },
      { id: TERNAK2, user_id: TERNAK2, jenis: 'peternak', nama: 'Kandang Contoh Tondo', email: 'peternak2@contoh.saudagro.id', hp: '081100000202', kabupaten: 'Kota Palu', kecamatan: 'Mantikulore', desa: 'Tondo', status_verifikasi: 'menunggu', kapasitas: '1200 ekor / 3600 kg per bulan', catatan: 'Data contoh', dibuat_pada: daysAgo(2) },
      { id: ADMIN, user_id: ADMIN, jenis: 'admin', nama: 'Admin Contoh Saudagro', email: 'admin@contoh.saudagro.id', hp: '081100000901', kabupaten: 'Kota Palu', kecamatan: 'Palu Selatan', desa: null, status_verifikasi: 'terverifikasi', kapasitas: null, catatan: 'Data contoh', dibuat_pada: daysAgo(60) },
      // Admin kedua contoh: penyetuju harga referensi harus pengurus lain.
      { id: 'demo-admin-2', user_id: 'demo-admin-2', jenis: 'admin', nama: 'Ketua Contoh Saudagro', email: 'ketua@contoh.saudagro.id', hp: '081100000902', kabupaten: 'Kota Palu', kecamatan: 'Palu Selatan', desa: null, status_verifikasi: 'terverifikasi', kapasitas: null, catatan: 'Data contoh', dibuat_pada: daysAgo(60) },
    ],
    lot: [
      { id: 'demo-lot-1', mitra_id: TANI1, kode: 'LOT-CONTOH-001', asal: 'Lolu, Sigi Biromaru', tanggal_panen: dateOnly(daysAgo(6)), kadar_air: 14.5, kuantitas_kg: 8000, sisa_kg: 5000, lokasi_gudang: 'Gudang kelompok, Lolu', jadwal_tersedia: 'Siap kirim minggu ini', status: 'aktif', dibuat_pada: daysAgo(5) },
      { id: 'demo-lot-2', mitra_id: TANI2, kode: 'LOT-CONTOH-002', asal: 'Bunga, Palolo', tanggal_panen: dateOnly(daysAgo(3)), kadar_air: 15.2, kuantitas_kg: 6000, sisa_kg: 6000, lokasi_gudang: 'Gudang kelompok, Bunga', jadwal_tersedia: 'Siap kirim minggu depan', status: 'aktif', dibuat_pada: daysAgo(2) },
      { id: 'demo-lot-3', mitra_id: TANI1, kode: 'LOT-CONTOH-003', asal: 'Lolu, Sigi Biromaru', tanggal_panen: dateOnly(daysAgo(20)), kadar_air: 13.8, kuantitas_kg: 4000, sisa_kg: 0, lokasi_gudang: 'Gudang kelompok, Lolu', jadwal_tersedia: 'Sudah habis', status: 'habis', dibuat_pada: daysAgo(19) },
    ],
    komitmen: [
      { id: 'demo-komitmen-1', peternak_id: TERNAK1, volume_kg: 6000, jadwal: 'Tiap bulan, minggu pertama', spesifikasi_mutu: 'Kadar air maks 15%, bersih dari kotoran', status: 'aktif', dibuat_pada: daysAgo(12) },
      { id: 'demo-komitmen-2', peternak_id: TERNAK2, volume_kg: 3600, jadwal: 'Tiap bulan, minggu ketiga', spesifikasi_mutu: 'Kadar air maks 15%', status: 'aktif', dibuat_pada: daysAgo(4) },
    ],
    harga_referensi: [
      { id: 'demo-harga-0a', harga_per_kg: 5050, berlaku_dari: dateOnly(daysAgo(42)), ditetapkan_oleh: ADMIN, disetujui_oleh: ADMIN, dibuat_pada: daysAgo(42) },
      { id: 'demo-harga-0b', harga_per_kg: 5150, berlaku_dari: dateOnly(daysAgo(35)), ditetapkan_oleh: ADMIN, disetujui_oleh: ADMIN, dibuat_pada: daysAgo(35) },
      { id: 'demo-harga-0c', harga_per_kg: 5100, berlaku_dari: dateOnly(daysAgo(28)), ditetapkan_oleh: ADMIN, disetujui_oleh: ADMIN, dibuat_pada: daysAgo(28) },
      { id: 'demo-harga-1', harga_per_kg: 5200, berlaku_dari: dateOnly(daysAgo(21)), ditetapkan_oleh: ADMIN, disetujui_oleh: ADMIN, dibuat_pada: daysAgo(21) },
      { id: 'demo-harga-2', harga_per_kg: 5400, berlaku_dari: dateOnly(daysAgo(14)), ditetapkan_oleh: ADMIN, disetujui_oleh: ADMIN, dibuat_pada: daysAgo(14) },
      { id: 'demo-harga-3', harga_per_kg: 5500, berlaku_dari: dateOnly(daysAgo(7)), ditetapkan_oleh: ADMIN, disetujui_oleh: ADMIN, dibuat_pada: daysAgo(7) },
    ],
    pesanan: [
      { id: 'demo-pesanan-1', kode: 'PSN-CONTOH-001', komitmen_id: 'demo-komitmen-1', lot_id: 'demo-lot-3', peternak_id: TERNAK1, kelompok_tani_id: TANI1, harga_referensi_id: 'demo-harga-1', kuantitas_kg: 4000, harga_petani: 20800000, margin: 1040000, harga_total: 21840000, status: 'DILEPAS', dibuat_pada: daysAgo(18) },
      { id: 'demo-pesanan-2', kode: 'PSN-CONTOH-002', komitmen_id: 'demo-komitmen-1', lot_id: 'demo-lot-1', peternak_id: TERNAK1, kelompok_tani_id: TANI1, harga_referensi_id: 'demo-harga-3', kuantitas_kg: 3000, harga_petani: 16500000, margin: 825000, harga_total: 17325000, status: 'DIKIRIM', dibuat_pada: daysAgo(4) },
      { id: 'demo-pesanan-3', kode: 'PSN-CONTOH-003', komitmen_id: 'demo-komitmen-1', lot_id: 'demo-lot-1', peternak_id: TERNAK1, kelompok_tani_id: TANI1, harga_referensi_id: 'demo-harga-3', kuantitas_kg: 2000, harga_petani: 11000000, margin: 550000, harga_total: 11550000, status: 'SENGKETA', dibuat_pada: daysAgo(9) },
      { id: 'demo-pesanan-4', kode: 'PSN-CONTOH-004', komitmen_id: 'demo-komitmen-2', lot_id: 'demo-lot-2', peternak_id: TERNAK2, kelompok_tani_id: TANI2, harga_referensi_id: 'demo-harga-3', kuantitas_kg: 1500, harga_petani: 8250000, margin: 412500, harga_total: 8662500, status: 'DIBUAT', dibuat_pada: daysAgo(1) },
      { id: 'demo-pesanan-5', kode: 'PSN-CONTOH-005', komitmen_id: 'demo-komitmen-1', lot_id: 'demo-lot-2', peternak_id: TERNAK1, kelompok_tani_id: TANI2, harga_referensi_id: 'demo-harga-3', kuantitas_kg: 1000, harga_petani: 5500000, margin: 275000, harga_total: 5775000, status: 'DIBUAT', dibuat_pada: daysAgo(0) },
    ],
    pengiriman: [
      { id: 'demo-kirim-1', pesanan_id: 'demo-pesanan-1', tanggal_kirim: dateOnly(daysAgo(15)), pengangkut: 'Truk kelompok tani (contoh)', foto_url: null, status: 'TERKIRIM', dibuat_pada: daysAgo(15) },
      { id: 'demo-kirim-2', pesanan_id: 'demo-pesanan-2', tanggal_kirim: dateOnly(daysAgo(2)), pengangkut: 'Truk kelompok tani (contoh)', foto_url: null, status: 'TERKIRIM', dibuat_pada: daysAgo(2) },
      { id: 'demo-kirim-3', pesanan_id: 'demo-pesanan-3', tanggal_kirim: dateOnly(daysAgo(6)), pengangkut: 'Truk kelompok tani (contoh)', foto_url: null, status: 'TERKIRIM', dibuat_pada: daysAgo(6) },
    ],
    serah_terima: [
      { id: 'demo-serah-1', pesanan_id: 'demo-pesanan-1', tanggal: daysAgo(14), berat_timbang_kg: 3980, berita_acara_url: null, foto_url: null, kadar_air_periksa: 14.1, kebersihan_periksa: 'Bersih' },
      { id: 'demo-serah-2', pesanan_id: 'demo-pesanan-2', tanggal: daysAgo(2), berat_timbang_kg: 2990, berita_acara_url: null, foto_url: null, kadar_air_periksa: 14.6, kebersihan_periksa: 'Bersih' },
    ],
    dana: [
      { id: 'demo-dana-1', pesanan_id: 'demo-pesanan-1', jumlah: 21840000, status: 'DILEPAS', tanggal: daysAgo(11) },
      { id: 'demo-dana-2', pesanan_id: 'demo-pesanan-2', jumlah: 17325000, status: 'DITAHAN', tanggal: daysAgo(3) },
      { id: 'demo-dana-3', pesanan_id: 'demo-pesanan-3', jumlah: 11550000, status: 'DITAHAN', tanggal: daysAgo(7), bukti_nama: 'bukti-transfer-psn-contoh-003.jpg', bukti_url: null, bank_asal: 'BRI', nama_pengirim: 'Kandang Contoh Mamboro', tanggal_transfer: dateOnly(daysAgo(7)), bukti_dicatat_pada: daysAgo(7), bukti_dicatat_oleh: TERNAK1, diverifikasi_oleh: ADMIN, diverifikasi_pada: daysAgo(7), catatan_verifikasi: null },
      { id: 'demo-dana-4', pesanan_id: 'demo-pesanan-4', jumlah: 8662500, status: 'MENUNGGU_VERIFIKASI', tanggal: daysAgo(0), bukti_nama: 'bukti-transfer-psn-contoh-004.jpg', bukti_url: null, bank_asal: 'BSI', nama_pengirim: 'Kandang Contoh Tondo', tanggal_transfer: dateOnly(daysAgo(0)), bukti_dicatat_pada: daysAgo(0), bukti_dicatat_oleh: TERNAK2, diverifikasi_oleh: null, diverifikasi_pada: null, catatan_verifikasi: null },
    ],
    pembayaran_audit: [
      { id: 'demo-audit-1', pesanan_id: 'demo-pesanan-3', dana_id: 'demo-dana-3', aksi: 'BUKTI_DICATAT', oleh_id: TERNAK1, oleh_nama: 'Kandang Contoh Mamboro', catatan: 'Bukti transfer dicatat peternak.', dibuat_pada: daysAgo(7) },
      { id: 'demo-audit-2', pesanan_id: 'demo-pesanan-3', dana_id: 'demo-dana-3', aksi: 'BUKTI_TERVERIFIKASI', oleh_id: ADMIN, oleh_nama: 'Admin Contoh Saudagro', catatan: 'Nominal dan pengirim cocok, dana ditahan.', dibuat_pada: daysAgo(7) },
      { id: 'demo-audit-3', pesanan_id: 'demo-pesanan-4', dana_id: 'demo-dana-4', aksi: 'BUKTI_DICATAT', oleh_id: TERNAK2, oleh_nama: 'Kandang Contoh Tondo', catatan: 'Bukti transfer dicatat peternak.', dibuat_pada: daysAgo(0) },
    ],
    sengketa: [
      { id: 'demo-sengketa-1', pesanan_id: 'demo-pesanan-3', diajukan_oleh: TERNAK1, jenis: 'mutu', keterangan: 'Contoh sengketa: kadar air hasil periksa di atas spesifikasi komitmen.', bukti_foto_url: null, status: 'DIPROSES', putusan: null, diputus_oleh: null, tanggal_putusan: null, dibuat_pada: daysAgo(5) },
    ],
  };
}

function loadDb(): Record<string, Row[]> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Record<string, Row[]>;
  } catch {
    // abaikan, pakai seed
  }
  const db = seedDb();
  saveDb(db);
  return db;
}
function saveDb(db: Record<string, Row[]>): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // penyimpanan penuh/ditolak: demo tetap jalan di memori sesi ini
  }
}

let dbCache: Record<string, Row[]> | null = null;
function db(): Record<string, Row[]> {
  if (!dbCache) dbCache = loadDb();
  return dbCache;
}
function persist(): void {
  if (dbCache) saveDb(dbCache);
}

export function resetDemoDb(): void {
  dbCache = seedDb();
  persist();
}

interface Filter {
  kind: 'eq' | 'neq' | 'in' | 'or' | 'gt' | 'gte' | 'lt' | 'lte' | 'is' | 'notis';
  column?: string;
  value?: unknown;
  values?: unknown[];
  orExpr?: string;
}

function matchOr(row: Row, expr: string): boolean {
  return expr.split(',').some((part) => {
    const m = part.trim().match(/^([a-z_]+)\.eq\.(.+)$/);
    if (!m) return false;
    return String(row[m[1]] ?? '') === m[2];
  });
}

class DemoQuery implements PromiseLike<{ data: unknown; error: { message: string } | null }> {
  private filters: Filter[] = [];
  private orderCol: string | null = null;
  private orderAsc = true;
  private limitN: number | null = null;
  private mode: 'select' | 'insert' | 'update' | 'delete' = 'select';
  private payload: Row | null = null;
  private singleMode: 'none' | 'single' | 'maybe' = 'none';

  constructor(private table: string) {}

  select(): this {
    return this;
  }
  insert(payload: Row): this {
    this.mode = 'insert';
    this.payload = payload;
    return this;
  }
  update(payload: Row): this {
    this.mode = 'update';
    this.payload = payload;
    return this;
  }
  delete(): this {
    this.mode = 'delete';
    return this;
  }
  eq(column: string, value: unknown): this {
    this.filters.push({ kind: 'eq', column, value });
    return this;
  }
  neq(column: string, value: unknown): this {
    this.filters.push({ kind: 'neq', column, value });
    return this;
  }
  in(column: string, values: unknown[]): this {
    this.filters.push({ kind: 'in', column, values });
    return this;
  }
  gt(column: string, value: unknown): this {
    this.filters.push({ kind: 'gt', column, value });
    return this;
  }
  gte(column: string, value: unknown): this {
    this.filters.push({ kind: 'gte', column, value });
    return this;
  }
  lt(column: string, value: unknown): this {
    this.filters.push({ kind: 'lt', column, value });
    return this;
  }
  lte(column: string, value: unknown): this {
    this.filters.push({ kind: 'lte', column, value });
    return this;
  }
  is(column: string, value: unknown): this {
    this.filters.push({ kind: 'is', column, value });
    return this;
  }
  not(column: string, _op: string, value: unknown): this {
    this.filters.push({ kind: 'notis', column, value });
    return this;
  }
  or(expr: string): this {
    this.filters.push({ kind: 'or', orExpr: expr });
    return this;
  }
  order(column: string, opts?: { ascending?: boolean }): this {
    this.orderCol = column;
    this.orderAsc = opts?.ascending ?? true;
    return this;
  }
  limit(n: number): this {
    this.limitN = n;
    return this;
  }
  single(): this {
    this.singleMode = 'single';
    return this;
  }
  maybeSingle(): this {
    this.singleMode = 'maybe';
    return this;
  }

  private applyFilters(rows: Row[]): Row[] {
    return rows.filter((row) =>
      this.filters.every((f) => {
        if (f.kind === 'eq') return String(row[f.column!] ?? '') === String(f.value ?? '');
        if (f.kind === 'neq') return String(row[f.column!] ?? '') !== String(f.value ?? '');
        if (f.kind === 'in') return (f.values ?? []).some((v) => String(v) === String(row[f.column!] ?? ''));
        if (f.kind === 'or') return matchOr(row, f.orExpr ?? '');
        if (f.kind === 'gt') return Number(row[f.column!]) > Number(f.value);
        if (f.kind === 'gte') return Number(row[f.column!]) >= Number(f.value);
        if (f.kind === 'lt') return Number(row[f.column!]) < Number(f.value);
        if (f.kind === 'lte') return Number(row[f.column!]) <= Number(f.value);
        if (f.kind === 'is') return (row[f.column!] ?? null) === f.value;
        if (f.kind === 'notis') return (row[f.column!] ?? null) !== f.value;
        return true;
      })
    );
  }

  private run(): { data: unknown; error: { message: string } | null } {
    const store = db();
    if (!store[this.table]) store[this.table] = [];
    const rows = store[this.table];

    if (this.mode === 'insert') {
      const row: Row = {
        id: `demo-${this.table}-${Date.now()}-${Math.floor(Math.random() * 1e6)}`,
        dibuat_pada: new Date().toISOString(),
        ...this.payload,
      };
      // Cegah peran admin dari pendaftaran publik, sama seperti RLS produksi.
      if (this.table === 'mitra' && row.jenis === 'admin' && !currentDemoUser()) {
        return { data: null, error: { message: 'Peran admin tidak bisa didaftarkan dari formulir publik.' } };
      }
      rows.push(row);
      persist();
      return { data: this.singleMode !== 'none' ? row : [row], error: null };
    }
    if (this.mode === 'update') {
      const targets = this.applyFilters(rows);
      targets.forEach((r) => Object.assign(r, this.payload));
      persist();
      return { data: targets, error: null };
    }
    if (this.mode === 'delete') {
      const targets = new Set(this.applyFilters(rows));
      store[this.table] = rows.filter((r) => !targets.has(r));
      persist();
      return { data: null, error: null };
    }
    let result = this.applyFilters([...rows]);
    if (this.table === 'sengketa') {
      const store3 = db();
      result = result.map((row) => {
        const pesanan = store3.pesanan.find((x) => x.id === row.pesanan_id) ?? null;
        return {
          ...row,
          pesanan: pesanan
            ? { ...pesanan, dana: store3.dana.filter((d) => d.pesanan_id === pesanan.id) }
            : null,
        };
      });
    }
    if (this.table === 'pesanan') {
      const store2 = db();
      result = result.map((row) => ({
        ...row,
        lot: store2.lot.find((l) => l.id === row.lot_id) ?? null,
        pengiriman: store2.pengiriman.filter((x) => x.pesanan_id === row.id),
        serah_terima: store2.serah_terima.filter((x) => x.pesanan_id === row.id),
        dana: store2.dana.filter((x) => x.pesanan_id === row.id),
      }));
    }
    if (this.orderCol) {
      const col = this.orderCol;
      result.sort((a, b) => {
        const av = String(a[col] ?? '');
        const bv = String(b[col] ?? '');
        return this.orderAsc ? av.localeCompare(bv) : bv.localeCompare(av);
      });
    }
    if (this.limitN !== null) result = result.slice(0, this.limitN);
    if (this.singleMode === 'single') {
      return result.length
        ? { data: result[0], error: null }
        : { data: null, error: { message: 'Data tidak ditemukan.' } };
    }
    if (this.singleMode === 'maybe') {
      return { data: result[0] ?? null, error: null };
    }
    return { data: result, error: null };
  }

  then<TResult1 = { data: unknown; error: { message: string } | null }, TResult2 = never>(
    onfulfilled?: ((value: { data: unknown; error: { message: string } | null }) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    return Promise.resolve(this.run()).then(onfulfilled, onrejected);
  }
}

interface DemoUser {
  id: string;
  email: string;
}

function currentDemoUser(): DemoUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as DemoUser) : null;
  } catch {
    return null;
  }
}

const listeners = new Set<(event: string, session: unknown) => void>();
function emitAuth(event: string): void {
  const user = currentDemoUser();
  const session = user ? { user, access_token: 'demo-token' } : null;
  listeners.forEach((cb) => cb(event, session));
}

export const demoClient = {
  from(table: string): DemoQuery {
    return new DemoQuery(table);
  },
  async rpc(name: string): Promise<{ data: unknown; error: null }> {
    if (name === 'list_harga_referensi') {
      const store = db();
      const nama = (id: unknown) =>
        store.mitra.find((m) => m.id === id)?.nama ?? null;
      const data = [...store.harga_referensi]
        .sort((a, b) => String(b.berlaku_dari).localeCompare(String(a.berlaku_dari)))
        .map((h) => ({
          ...h,
          ditetapkan_nama: nama(h.ditetapkan_oleh),
          disetujui_nama: nama(h.disetujui_oleh),
        }));
      return { data, error: null };
    }
    return { data: null, error: null };
  },
  auth: {
    async getSession(): Promise<{ data: { session: { user: DemoUser; access_token: string } | null } }> {
      const user = currentDemoUser();
      return { data: { session: user ? { user, access_token: 'demo-token' } : null } };
    },
    onAuthStateChange(cb: (event: string, session: unknown) => void) {
      listeners.add(cb);
      return { data: { subscription: { unsubscribe: () => listeners.delete(cb) } } };
    },
    async signInWithOtp({ email }: { email: string }): Promise<{ error: { message: string } | null }> {
      const mitra = db().mitra.find(
        (m) => String(m.email ?? '').toLowerCase() === email.trim().toLowerCase()
      );
      if (!mitra) {
        return { error: { message: 'Email belum terdaftar sebagai mitra. Daftar dulu lewat formulir pendaftaran.' } };
      }
      return { error: null };
    },
    async verifyOtp({ email, token }: { email: string; token: string }): Promise<{
      data: { user: DemoUser | null };
      error: { message: string } | null;
    }> {
      if (token !== DEMO_OTP) {
        return { data: { user: null }, error: { message: `Kode demo salah. Di mode demo, kodenya ${DEMO_OTP}.` } };
      }
      const mitra = db().mitra.find(
        (m) => String(m.email ?? '').toLowerCase() === email.trim().toLowerCase()
      );
      if (!mitra) {
        return { data: { user: null }, error: { message: 'Email belum terdaftar sebagai mitra.' } };
      }
      const user: DemoUser = { id: String(mitra.id), email: String(mitra.email) };
      mitra.user_id = user.id;
      persist();
      try {
        localStorage.setItem(SESSION_KEY, JSON.stringify(user));
      } catch {
        // abaikan
      }
      emitAuth('SIGNED_IN');
      return { data: { user }, error: null };
    },
    async signOut(): Promise<{ error: null }> {
      try {
        localStorage.removeItem(SESSION_KEY);
      } catch {
        // abaikan
      }
      emitAuth('SIGNED_OUT');
      return { error: null };
    },
  },
};

export const DEMO_ACCOUNTS = [
  { peran: 'Admin', email: 'admin@contoh.saudagro.id' },
  { peran: 'Petani jagung', email: 'petani@contoh.saudagro.id' },
  { peran: 'Peternak', email: 'peternak@contoh.saudagro.id' },
];
