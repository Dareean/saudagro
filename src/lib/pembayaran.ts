// Alur pembayaran transfer tercatat manual Saudagro.
// Peternak mentransfer sendiri ke rekening yang diumumkan admin, lalu
// mengunggah bukti. Dana baru berstatus ditahan setelah admin memverifikasi
// bukti itu. Tidak ada payment gateway dan tidak ada uang yang bergerak
// lewat web ini; web hanya mencatat dan mengaudit.
// Fungsi murni, diuji di tests/core.test.mjs.

export type StatusDana =
  | 'MENUNGGU_VERIFIKASI'
  | 'BUKTI_DITOLAK'
  | 'DITAHAN'
  | 'DILEPAS'
  | 'DIKEMBALIKAN';

/** Status dana yang ditampilkan, termasuk keadaan belum ada bukti. */
export function statusPembayaran(
  statusPesanan: string,
  statusDana: string | null | undefined
): string {
  if (statusPesanan === 'SENGKETA') return 'SENGKETA';
  if (!statusDana) return 'BELUM_ADA';
  return statusDana;
}

const TRANSISI_DANA: Record<string, string[]> = {
  // Bukti pertama dicatat peternak.
  BELUM_ADA: ['MENUNGGU_VERIFIKASI'],
  // Admin memverifikasi atau menolak bukti.
  MENUNGGU_VERIFIKASI: ['DITAHAN', 'BUKTI_DITOLAK'],
  // Bukti ditolak: peternak mengunggah ulang.
  BUKTI_DITOLAK: ['MENUNGGU_VERIFIKASI'],
  // Dana ditahan rilis hari ke-3 setelah serah terima, atau kembali
  // mengikuti putusan sengketa.
  DITAHAN: ['DILEPAS', 'DIKEMBALIKAN'],
  DILEPAS: [],
  DIKEMBALIKAN: [],
};

export function transisiDanaSah(dari: string, ke: string): boolean {
  return (TRANSISI_DANA[dari] ?? []).includes(ke);
}

export interface BuktiTransferInput {
  jumlahTransfer: number;
  jumlahSeharusnya: number;
  bankAsal: string;
  namaPengirim: string;
  tanggalTransfer: string;
  buktiNama: string;
  buktiUrl: string;
}

/** Validasi bukti transfer. Jumlah wajib persis sama dengan total pesanan. */
export function validasiBuktiTransfer(
  input: BuktiTransferInput,
  sekarang: Date = new Date()
): string | null {
  if (!Number.isFinite(input.jumlahTransfer) || input.jumlahTransfer <= 0) {
    return 'Jumlah transfer wajib diisi.';
  }
  if (Math.round(input.jumlahTransfer) !== Math.round(input.jumlahSeharusnya)) {
    return 'Jumlah transfer harus persis sama dengan total pesanan. Periksa kembali nominalnya.';
  }
  if (!input.bankAsal.trim()) return 'Bank atau e-wallet asal wajib diisi.';
  if (!input.namaPengirim.trim()) return 'Nama pengirim wajib diisi.';
  if (!input.tanggalTransfer) return 'Tanggal transfer wajib diisi.';
  const tanggal = new Date(`${input.tanggalTransfer}T23:59:59`);
  if (Number.isNaN(tanggal.getTime())) return 'Tanggal transfer tidak valid.';
  if (tanggal.getTime() > sekarang.getTime() + 24 * 60 * 60 * 1000) {
    return 'Tanggal transfer tidak boleh di masa depan.';
  }
  if (!input.buktiNama.trim() && !input.buktiUrl.trim()) {
    return 'Unggah berkas bukti transfer, atau isi tautan/nomor referensinya.';
  }
  return null;
}

/** Berita transfer yang diminta ditulis peternak: kode pesanan. */
export function beritaTransfer(kodePesanan: string): string {
  return kodePesanan;
}
