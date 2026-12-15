// Judul tab browser per halaman Saudagro.

const JUDUL: Record<string, string> = {
  '/': 'Saudagro — Kemitraan Petani Jagung dan Peternak Ayam Petelur',
  '/tentang': 'Tentang Kami | Saudagro',
  '/kelas': 'Kelas Gratis | Saudagro',
  '/daftar': 'Daftar sebagai Mitra | Saudagro',
  '/masuk': 'Masuk | Saudagro',
  '/verifikasi': 'Verifikasi Kode | Saudagro',
  '/syarat-ketentuan': 'Syarat dan Ketentuan | Saudagro',
  '/privasi': 'Kebijakan Privasi | Saudagro',
  '/harga': 'Harga Referensi | Saudagro',
  '/sengketa': 'Sengketa | Saudagro',
  '/profil': 'Profil | Saudagro',
  '/admin': 'Ringkasan Admin | Saudagro',
  '/admin/konsolidasi': 'Papan Konsolidasi | Saudagro',
  '/admin/verifikasi': 'Verifikasi Mitra | Saudagro',
  '/admin/dana': 'Monitor Dana | Saudagro',
  '/admin/harga': 'Harga Referensi | Saudagro',
  '/admin/indikator': 'Indikator Kemitraan | Saudagro',
  '/tani': 'Ringkasan Petani | Saudagro',
  '/tani/lot': 'Kelola Lot | Saudagro',
  '/tani/pesanan': 'Pesanan Masuk | Saudagro',
  '/tani/dana': 'Dana dan Margin | Saudagro',
  '/peternak': 'Ringkasan Peternak | Saudagro',
  '/peternak/komitmen': 'Komitmen | Saudagro',
  '/peternak/katalog': 'Katalog Lot | Saudagro',
};

export function judulTab(pathname: string): string {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (JUDUL[clean]) return JUDUL[clean];
  if (clean.startsWith('/peternak/pesanan/')) return 'Detail Pesanan | Saudagro';
  if (clean.startsWith('/sengketa/')) return 'Detail Sengketa | Saudagro';
  if (clean.startsWith('/admin/')) return 'Admin | Saudagro';
  if (clean.startsWith('/tani/')) return 'Petani | Saudagro';
  if (clean.startsWith('/peternak/')) return 'Peternak | Saudagro';
  return 'Saudagro — Kemitraan Petani Jagung dan Peternak Ayam Petelur';
}
