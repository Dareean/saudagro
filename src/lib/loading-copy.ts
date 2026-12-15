/**
 * Isi personal loading "Rantai yang tersambung".
 *
 * Teks yang tampil saat halaman dimuat bukan sekadar "Memuat halaman":
 * pengunjung baru dikenalkan aturan main Saudagro, mitra yang sudah masuk
 * disapa sesuai waktu WITA dan perannya. Tidak ada angka karangan di sini;
 * kalimat persiapan hanya menyebut hal yang memang sedang disiapkan.
 */

export type LoadingRole = 'kelompok_tani' | 'peternak' | 'admin';

export interface LoadingContext {
  /** Nama mitra dari sesi, bila sudah masuk. */
  nama?: string | null;
  jenis?: LoadingRole | null;
  /** Halaman tujuan, untuk kalimat persiapan yang relevan. */
  pathname?: string;
  /** Waktu sekarang; sapaan dihitung dalam zona Asia/Makassar (WITA). */
  now?: Date;
}

/** Sapaan berdasarkan jam WITA, di mana pun perangkat pengguna berada. */
export function sapaanWita(now: Date = new Date()): string {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', {
      hour: 'numeric',
      hour12: false,
      timeZone: 'Asia/Makassar',
    }).format(now)
  );
  if (hour >= 4 && hour < 11) return 'Selamat pagi';
  if (hour >= 11 && hour < 15) return 'Selamat siang';
  if (hour >= 15 && hour < 19) return 'Selamat sore';
  return 'Selamat malam';
}

const ATURAN_MAIN = [
  'Harga tiga angka, terbuka untuk dua pihak.',
  'Margin Saudagro maksimal 5 persen dari harga petani.',
  'Dana rilis 3 hari setelah serah terima tercatat.',
  'Sengketa diputuskan ketua maksimal 7 hari.',
  'Kelas gratis bulanan untuk petani dan peternak.',
];

function persiapanTujuan(pathname: string): string {
  if (pathname.startsWith('/tani')) return 'Menyiapkan lot, pesanan, dan dana kelompok Anda…';
  if (pathname.startsWith('/peternak')) return 'Menyiapkan komitmen, pesanan, dan harga untuk kandang Anda…';
  if (pathname.startsWith('/admin')) return 'Menyiapkan verifikasi, dana, dan sengketa yang menunggu…';
  if (pathname.startsWith('/sengketa')) return 'Menyiapkan catatan sengketa dan buktinya…';
  if (pathname === '/kelas') return 'Menyiapkan jadwal kelas gratis berikutnya…';
  if (pathname === '/daftar') return 'Menyiapkan formulir pendaftaran mitra…';
  if (pathname === '/masuk' || pathname === '/verifikasi') return 'Menyiapkan pintu masuk mitra…';
  if (pathname === '/tentang') return 'Menyiapkan cerita kemitraan Saudagro…';
  return 'Menyiapkan harga acuan dan kemitraan minggu ini…';
}

function persiapanPeran(jenis: LoadingRole): string {
  if (jenis === 'kelompok_tani') return 'Memeriksa pesanan yang menunggu kelompok Anda…';
  if (jenis === 'peternak') return 'Memeriksa kiriman dan pesanan kandang Anda…';
  return 'Memeriksa hal yang menunggu keputusan tim…';
}

/**
 * Daftar kalimat loading, urut dari yang paling personal.
 * Komponen menampilkannya bergantian mengikuti titik rantai tersambung.
 */
export function pesanLoading(ctx: LoadingContext = {}): string[] {
  const pathname = ctx.pathname ?? '/';
  const now = ctx.now ?? new Date();
  const nama = ctx.nama?.trim();

  if (nama && ctx.jenis) {
    return [
      `${sapaanWita(now)}, ${nama}.`,
      persiapanPeran(ctx.jenis),
      persiapanTujuan(pathname),
    ];
  }

  // Pengunjung belum masuk: aturan main bergiliran, dipilih dari menit
  // sekarang supaya tidak selalu kalimat yang sama tiap reload.
  const start = now.getMinutes() % ATURAN_MAIN.length;
  const aturan = [0, 1].map((i) => ATURAN_MAIN[(start + i) % ATURAN_MAIN.length]);
  return [persiapanTujuan(pathname), ...aturan];
}
