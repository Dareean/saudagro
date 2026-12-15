// Pencarian isi dashboard Saudagro: menu, pesanan, mitra, lot, sengketa.
// Fungsi murni, diuji di tests/core.test.mjs. Data yang masuk ke sini sudah
// dibatasi peran oleh pemanggil, jadi hasil tidak pernah melewati hak lihat.

import { labelStatus } from './dashflow.ts';
import { formatNumber } from './format.ts';

export interface SearchItem {
  id: string;
  judul: string;
  keterangan: string;
  tujuan: string;
}

export interface SearchGroup {
  label: string;
  items: SearchItem[];
}

export interface SearchData {
  menu: { path: string; label: string }[];
  pesanan: Record<string, unknown>[];
  mitra: Record<string, unknown>[];
  lot: Record<string, unknown>[];
  sengketa: Record<string, unknown>[];
}

const MAKS_PER_GRUP = 5;

function teks(v: unknown): string {
  return v === null || v === undefined ? '' : String(v);
}

function cocok(q: string, kataKategori: string[], ...bidang: unknown[]): boolean {
  if (kataKategori.some((k) => k.includes(q) || q.includes(k))) return true;
  return bidang.some((b) => teks(b).toLowerCase().includes(q));
}

function tujuanPesanan(peran: string, id: string): string {
  if (peran === 'peternak') return `/peternak/pesanan/${id}`;
  if (peran === 'kelompok_tani') return '/tani/pesanan';
  return '/admin/dana';
}

function tujuanLot(peran: string): string {
  if (peran === 'peternak') return '/peternak/katalog';
  if (peran === 'kelompok_tani') return '/tani/lot';
  return '/admin/konsolidasi';
}

/**
 * Kelompokkan hasil pencarian isi dashboard.
 * Kata kategori seperti "pesanan" menampilkan seluruh isi kelompok itu,
 * jadi pengguna awam tidak harus tahu kode persisnya.
 */
export function cariIsiDashboard(
  query: string,
  peran: string,
  data: SearchData,
): SearchGroup[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const groups: SearchGroup[] = [];

  const menu = data.menu
    .filter((m) => cocok(q, ['menu'], m.label))
    .slice(0, MAKS_PER_GRUP)
    .map((m) => ({ id: `menu-${m.path}`, judul: m.label, keterangan: 'Menu dashboard', tujuan: m.path }));
  if (menu.length) groups.push({ label: 'Menu', items: menu });

  const pesanan = data.pesanan
    .filter((p) => cocok(q, ['pesanan', 'order'], p.kode, labelStatus(teks(p.status)), p.status))
    .slice(0, MAKS_PER_GRUP)
    .map((p) => ({
      id: `pesanan-${teks(p.id)}`,
      judul: teks(p.kode),
      keterangan: `${labelStatus(teks(p.status))} · ${formatNumber(Number(p.kuantitas_kg ?? 0))} kg`,
      tujuan: tujuanPesanan(peran, teks(p.id)),
    }));
  if (pesanan.length) groups.push({ label: 'Pesanan', items: pesanan });

  const mitra = data.mitra
    .filter((m) => cocok(q, ['mitra', 'petani', 'peternak'], m.nama, m.kabupaten, m.kecamatan, m.desa, labelStatus(teks(m.jenis))))
    .slice(0, MAKS_PER_GRUP)
    .map((m) => ({
      id: `mitra-${teks(m.id)}`,
      judul: teks(m.nama),
      keterangan: `${labelStatus(teks(m.jenis))} · ${[m.kecamatan, m.kabupaten].filter(Boolean).join(', ')} · ${labelStatus(teks(m.status_verifikasi))}`,
      tujuan: '/admin/verifikasi',
    }));
  if (mitra.length) groups.push({ label: 'Mitra', items: mitra });

  const lot = data.lot
    .filter((l) => cocok(q, ['lot', 'jagung', 'stok'], l.kode, l.asal, l.lokasi_gudang, labelStatus(teks(l.status))))
    .slice(0, MAKS_PER_GRUP)
    .map((l) => ({
      id: `lot-${teks(l.id)}`,
      judul: teks(l.kode),
      keterangan: `${teks(l.asal)} · sisa ${formatNumber(Number(l.sisa_kg ?? 0))} kg · ${labelStatus(teks(l.status))}`,
      tujuan: tujuanLot(peran),
    }));
  if (lot.length) groups.push({ label: 'Lot jagung', items: lot });

  const sengketa = data.sengketa
    .filter((s) => {
      const p = (s.pesanan ?? {}) as Record<string, unknown>;
      return cocok(q, ['sengketa'], p.kode, labelStatus(teks(s.jenis)), labelStatus(teks(s.status)), s.keterangan);
    })
    .slice(0, MAKS_PER_GRUP)
    .map((s) => {
      const p = (s.pesanan ?? {}) as Record<string, unknown>;
      return {
        id: `sengketa-${teks(s.id)}`,
        judul: `Sengketa ${teks(p.kode)}`,
        keterangan: `${labelStatus(teks(s.jenis))} · ${labelStatus(teks(s.status))}`,
        tujuan: '/sengketa',
      };
    });
  if (sengketa.length) groups.push({ label: 'Sengketa', items: sengketa });

  return groups;
}
