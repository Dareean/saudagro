// Logika inti Saudagro Tahap 1 — fungsi murni, diuji di tests/core.test.mjs.
// Keputusan terkunci pengurus 9 Des 2026:
// - Margin Saudagro maks 5%, tampil tiga angka (harga petani + margin + harga jual).
// - Auto-rilis dana 3 hari setelah serah terima tercatat, pengingat hari ke-2.
// - Sengketa diputus Ketua maks 7 hari kalender sejak diajukan.

export const MARGIN_MAKS_PERSEN = 5;
export const AUTO_RILIS_HARI = 3;
export const PENGINGAT_HARI = 2;
export const SENGKETA_MAKS_HARI = 7;
export const ADMIN_WA_NUMBER = '6285340725481';

export interface HargaTigaAngka {
  hargaPetaniPerKg: number;
  marginPerKg: number;
  hargaJualPerKg: number;
  marginPersen: number;
}

/** Hitung tiga angka harga. Margin dibatasi maks 5% dari harga petani. */
export function hitungHarga(
  hargaPetaniPerKg: number,
  marginPersen: number = MARGIN_MAKS_PERSEN
): HargaTigaAngka {
  if (!Number.isFinite(hargaPetaniPerKg) || hargaPetaniPerKg < 0) {
    throw new Error('Harga petani tidak valid.');
  }
  const persen = Math.min(Math.max(marginPersen, 0), MARGIN_MAKS_PERSEN);
  const marginPerKg = Math.round((hargaPetaniPerKg * persen) / 100);
  return {
    hargaPetaniPerKg,
    marginPerKg,
    hargaJualPerKg: hargaPetaniPerKg + marginPerKg,
    marginPersen: persen,
  };
}

export interface TotalPesanan {
  kuantitasKg: number;
  hargaPetani: number;
  margin: number;
  hargaTotal: number;
}

export function hitungTotalPesanan(
  hargaPetaniPerKg: number,
  kuantitasKg: number,
  marginPersen: number = MARGIN_MAKS_PERSEN
): TotalPesanan {
  if (!Number.isFinite(kuantitasKg) || kuantitasKg <= 0) {
    throw new Error('Kuantitas harus lebih dari 0 kg.');
  }
  const harga = hitungHarga(hargaPetaniPerKg, marginPersen);
  return {
    kuantitasKg,
    hargaPetani: Math.round(harga.hargaPetaniPerKg * kuantitasKg),
    margin: Math.round(harga.marginPerKg * kuantitasKg),
    hargaTotal: Math.round(harga.hargaJualPerKg * kuantitasKg),
  };
}

const MS_PER_HARI = 24 * 60 * 60 * 1000;

export type StatusAutoRilis =
  | 'belum_serah_terima'
  | 'menunggu'
  | 'pengingat_hari_ke_2'
  | 'siap_rilis'
  | 'ditahan_sengketa'
  | 'sudah_rilis';

/**
 * Status auto-rilis dana berdasarkan waktu serah terima tercatat.
 * Sengketa aktif selalu menahan dana, melewati jadwal auto-rilis sekalipun.
 */
export function statusAutoRilis(input: {
  serahTerimaPada: string | null;
  statusPesanan: string;
  adaSengketaAktif: boolean;
  sekarang?: Date;
}): { status: StatusAutoRilis; sisaHari: number | null; rilisPada: string | null } {
  const sekarang = input.sekarang ?? new Date();
  if (input.statusPesanan === 'DILEPAS') {
    return { status: 'sudah_rilis', sisaHari: null, rilisPada: null };
  }
  if (input.adaSengketaAktif || input.statusPesanan === 'SENGKETA') {
    return { status: 'ditahan_sengketa', sisaHari: null, rilisPada: null };
  }
  if (!input.serahTerimaPada) {
    return { status: 'belum_serah_terima', sisaHari: null, rilisPada: null };
  }
  const serah = new Date(input.serahTerimaPada).getTime();
  if (Number.isNaN(serah)) {
    return { status: 'belum_serah_terima', sisaHari: null, rilisPada: null };
  }
  const rilisPadaMs = serah + AUTO_RILIS_HARI * MS_PER_HARI;
  const pengingatMs = serah + PENGINGAT_HARI * MS_PER_HARI;
  const sisaHari = Math.ceil((rilisPadaMs - sekarang.getTime()) / MS_PER_HARI);
  const rilisPada = new Date(rilisPadaMs).toISOString();
  if (sekarang.getTime() >= rilisPadaMs) {
    return { status: 'siap_rilis', sisaHari: 0, rilisPada };
  }
  if (sekarang.getTime() >= pengingatMs) {
    return { status: 'pengingat_hari_ke_2', sisaHari, rilisPada };
  }
  return { status: 'menunggu', sisaHari, rilisPada };
}

/** Batas putusan sengketa: maks 7 hari kalender sejak diajukan. */
export function batasPutusanSengketa(diajukanPada: string): string {
  const t = new Date(diajukanPada).getTime();
  if (Number.isNaN(t)) throw new Error('Tanggal pengajuan sengketa tidak valid.');
  return new Date(t + SENGKETA_MAKS_HARI * MS_PER_HARI).toISOString();
}

export function sengketaLewatBatas(
  diajukanPada: string,
  status: string,
  sekarang: Date = new Date()
): boolean {
  if (status === 'DIPUTUS') return false;
  return sekarang.getTime() > new Date(batasPutusanSengketa(diajukanPada)).getTime();
}

/** Komposisi acuan pakan kolektif 15 dedak : 35 konsentrat : 50 jagung. */
export function komposisiPakan(totalKg: number): {
  dedakKg: number;
  konsentratKg: number;
  jagungKg: number;
} {
  if (!Number.isFinite(totalKg) || totalKg <= 0) {
    throw new Error('Total pakan harus lebih dari 0 kg.');
  }
  const dedakKg = Math.round(totalKg * 0.15);
  const konsentratKg = Math.round(totalKg * 0.35);
  return { dedakKg, konsentratKg, jagungKg: totalKg - dedakKg - konsentratKg };
}

export function isValidIndonesianPhone(raw: string): boolean {
  const cleaned = raw.replace(/[\s-]/g, '');
  return /^(08|\+628)[0-9]{7,12}$/.test(cleaned);
}

export function isPositiveNumber(raw: string): boolean {
  if (!raw.trim()) return false;
  const num = Number(raw);
  return Number.isFinite(num) && num > 0;
}

/** Kadar air jagung pakan: 0-100, wajar di bawah 20%. Di atas itu ditandai. */
export function kadarAirWajar(kadarAir: number): boolean {
  return Number.isFinite(kadarAir) && kadarAir >= 0 && kadarAir <= 20;
}
