import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  hitungHarga, hitungTotalPesanan, statusAutoRilis, batasPutusanSengketa,
  sengketaLewatBatas, komposisiPakan, isValidIndonesianPhone, isPositiveNumber,
  kadarAirWajar,
} from '../src/lib/core.ts';
import {
  frasaHari, labelStatus, langkahAdmin, langkahPetani, langkahPeternak,
  rilisDanaPada, tanggalDanJarak,
} from '../src/lib/dashflow.ts';
import {
  statusPembayaran, transisiDanaSah, validasiBuktiTransfer,
} from '../src/lib/pembayaran.ts';

test('harga tiga angka: margin 5% terpisah', () => {
  const h = hitungHarga(5500);
  assert.equal(h.hargaPetaniPerKg, 5500);
  assert.equal(h.marginPerKg, 275);
  assert.equal(h.hargaJualPerKg, 5775);
});

test('margin tidak pernah lewat 5%', () => {
  assert.equal(hitungHarga(5500, 20).marginPersen, 5);
  assert.equal(hitungHarga(5500, -3).marginPersen, 0);
});

test('total pesanan konsisten petani + margin = total', () => {
  const t = hitungTotalPesanan(5500, 3000);
  assert.equal(t.hargaPetani + t.margin, t.hargaTotal);
  assert.equal(t.hargaTotal, 17325000);
});

test('kuantitas nol ditolak', () => {
  assert.throws(() => hitungTotalPesanan(5500, 0));
});

const serah = '2026-12-10T08:00:00.000Z';
test('auto-rilis: hari ke-1 menunggu', () => {
  const r = statusAutoRilis({ serahTerimaPada: serah, statusPesanan: 'DIKIRIM', adaSengketaAktif: false, sekarang: new Date('2026-12-11T08:00:00Z') });
  assert.equal(r.status, 'menunggu');
});
test('auto-rilis: hari ke-2 pengingat', () => {
  const r = statusAutoRilis({ serahTerimaPada: serah, statusPesanan: 'DIKIRIM', adaSengketaAktif: false, sekarang: new Date('2026-12-12T09:00:00Z') });
  assert.equal(r.status, 'pengingat_hari_ke_2');
});
test('auto-rilis: hari ke-3 siap rilis', () => {
  const r = statusAutoRilis({ serahTerimaPada: serah, statusPesanan: 'DIKIRIM', adaSengketaAktif: false, sekarang: new Date('2026-12-13T08:00:00Z') });
  assert.equal(r.status, 'siap_rilis');
});
test('sengketa aktif menahan dana melewati jadwal rilis', () => {
  const r = statusAutoRilis({ serahTerimaPada: serah, statusPesanan: 'SENGKETA', adaSengketaAktif: true, sekarang: new Date('2026-12-20T08:00:00Z') });
  assert.equal(r.status, 'ditahan_sengketa');
});
test('belum serah terima tidak rilis', () => {
  const r = statusAutoRilis({ serahTerimaPada: null, statusPesanan: 'DIKIRIM', adaSengketaAktif: false });
  assert.equal(r.status, 'belum_serah_terima');
});

test('batas putusan sengketa 7 hari', () => {
  assert.equal(batasPutusanSengketa('2026-12-01T00:00:00.000Z'), '2026-12-08T00:00:00.000Z');
  assert.equal(sengketaLewatBatas('2026-12-01T00:00:00Z', 'DIPROSES', new Date('2026-12-09T00:00:00Z')), true);
  assert.equal(sengketaLewatBatas('2026-12-01T00:00:00Z', 'DIPUTUS', new Date('2026-12-09T00:00:00Z')), false);
});

test('komposisi pakan 15:35:50 jumlahnya pas', () => {
  const k = komposisiPakan(1000);
  assert.deepEqual(k, { dedakKg: 150, konsentratKg: 350, jagungKg: 500 });
  const ganjil = komposisiPakan(777);
  assert.equal(ganjil.dedakKg + ganjil.konsentratKg + ganjil.jagungKg, 777);
});

test('validasi HP Indonesia', () => {
  assert.equal(isValidIndonesianPhone('081234567890'), true);
  assert.equal(isValidIndonesianPhone('+6281234567890'), true);
  assert.equal(isValidIndonesianPhone('0215551234'), false);
  assert.equal(isValidIndonesianPhone('abc'), false);
});

test('angka positif dan kadar air', () => {
  assert.equal(isPositiveNumber('12.5'), true);
  assert.equal(isPositiveNumber('0'), false);
  assert.equal(isPositiveNumber(''), false);
  assert.equal(kadarAirWajar(14.5), true);
  assert.equal(kadarAirWajar(25), false);
});

// ---- Dashboard: langkah berikutnya dari data nyata ----
const SEKARANG = new Date('2026-12-14T09:00:00');

test('label status manusiawi, bukan kode database', () => {
  assert.equal(labelStatus('DITAHAN'), 'Dana ditahan');
  assert.equal(labelStatus('DIKIRIM'), 'Sedang dikirim');
  assert.equal(labelStatus('menunggu'), 'Menunggu verifikasi');
  assert.equal(labelStatus(null), '-');
});

test('frasa tanggal dan jarak hari', () => {
  assert.equal(frasaHari('2026-12-14T20:00:00', SEKARANG), 'hari ini');
  assert.equal(frasaHari('2026-12-15T08:00:00', SEKARANG), 'besok');
  assert.equal(frasaHari('2026-12-16T08:00:00', SEKARANG), '2 hari lagi');
  assert.equal(frasaHari('2026-12-12T08:00:00', SEKARANG), '2 hari lalu');
  assert.match(tanggalDanJarak('2026-12-17T08:00:00', SEKARANG), /17 Des, 3 hari lagi/);
  assert.equal(rilisDanaPada('2026-12-12T08:00:00.000Z'), '2026-12-15T08:00:00.000Z');
});

test('petani: pesanan belum konfirmasi jadi langkah pertama', () => {
  const l = langkahPetani(
    [{ kode: 'PSN-1', status: 'DITAHAN', kuantitasKg: 3000, hargaPetani: 16500000, taniKonfirmasiPada: null, danaStatus: 'DITAHAN', serahTerimaPada: null }],
    [{ kode: 'LOT-1', status: 'aktif', sisaKg: 5000 }],
    SEKARANG
  );
  assert.equal(l.nada, 'mendesak');
  assert.match(l.judul, /Konfirmasi pesanan PSN-1/);
  assert.equal(l.tujuan, '/tani/pesanan');
});

test('petani: sengketa mendahului info rilis, rilis tetap disebut', () => {
  const l = langkahPetani(
    [
      { kode: 'PSN-2', status: 'DIKIRIM', kuantitasKg: 3000, hargaPetani: 16500000, taniKonfirmasiPada: '2026-12-10', danaStatus: 'DITAHAN', serahTerimaPada: '2026-12-12T08:00:00' },
      { kode: 'PSN-3', status: 'SENGKETA', kuantitasKg: 2000, hargaPetani: 11000000, taniKonfirmasiPada: '2026-12-05', danaStatus: 'DITAHAN', serahTerimaPada: null },
    ],
    [{ kode: 'LOT-1', status: 'aktif', sisaKg: 5000 }, { kode: 'LOT-0', status: 'habis', sisaKg: 0 }],
    SEKARANG
  );
  assert.match(l.judul, /ditahan sengketa/);
  assert.ok(l.juga.some((j) => /rilis 15 Des, besok/.test(j)), l.juga.join(' | '));
  assert.ok(l.juga.some((j) => /LOT-0 sudah habis/.test(j)));
});

test('petani: tenang bila tidak ada yang mendesak, kosong bila lot habis semua', () => {
  const tenang = langkahPetani([], [{ kode: 'LOT-1', status: 'aktif', sisaKg: 5000 }], SEKARANG);
  assert.equal(tenang.nada, 'tenang');
  assert.match(tenang.isi, /5\.000 kg/);
  const kosong = langkahPetani([], [{ kode: 'LOT-0', status: 'habis', sisaKg: 0 }], SEKARANG);
  assert.match(kosong.judul, /Stok lot sedang kosong/);
  assert.equal(kosong.tujuan, '/tani/lot');
});

test('peternak: kiriman perlu konfirmasi terima dengan tenggat', () => {
  const l = langkahPeternak(
    [{ id: 'p2', kode: 'PSN-2', status: 'DIKIRIM', kuantitasKg: 3000, hargaTotal: 17325000, danaStatus: 'DITAHAN', tanggalKirimTerakhir: '2026-12-12' }],
    { jumlah: 1, totalKg: 6000 },
    SEKARANG
  );
  assert.equal(l.nada, 'mendesak');
  assert.match(l.judul, /Konfirmasi terima PSN-2/);
  assert.match(l.isi, /15 Des, besok/);
  assert.equal(l.tujuan, '/peternak/pesanan/p2');
});

test('peternak: belum transfer, lalu komitmen kosong, lalu tenang', () => {
  const transfer = langkahPeternak(
    [{ id: 'p4', kode: 'PSN-4', status: 'DIBUAT', kuantitasKg: 1500, hargaTotal: 8662500, danaStatus: null, tanggalKirimTerakhir: null }],
    { jumlah: 1, totalKg: 3600 },
    SEKARANG
  );
  assert.match(transfer.judul, /Selesaikan pembayaran PSN-4/);
  const komitmen = langkahPeternak([], { jumlah: 0, totalKg: 0 }, SEKARANG);
  assert.match(komitmen.judul, /Buat komitmen/);
  const tenang = langkahPeternak([], { jumlah: 1, totalKg: 6000 }, SEKARANG);
  assert.equal(tenang.nada, 'tenang');
  assert.equal(tenang.tujuan, '/peternak/katalog');
});

test('admin: sengketa dekat tenggat mendahului verifikasi mitra', () => {
  const l = langkahAdmin({
    mitraMenunggu: [{ nama: 'Kandang Contoh Tondo', dibuatPada: '2026-12-12T08:00:00' }],
    sengketaTerbuka: [{ id: 's1', kodePesanan: 'PSN-3', jenis: 'mutu', dibuatPada: '2026-12-09T08:00:00', hargaTotal: 11550000 }],
    danaRilis: [{ kode: 'PSN-2', jumlah: 16500000, serahTerimaPada: '2026-12-12T08:00:00' }],
    kebutuhanKg: 9600,
    stokKg: 11000,
  }, SEKARANG);
  assert.equal(l.nada, 'mendesak');
  assert.match(l.judul, /Putus sengketa PSN-3/);
  assert.match(l.isi, /Batas putusan Ketua 16 Des, 2 hari lagi/);
  assert.equal(l.tujuan, '/sengketa/s1');
  assert.ok(l.juga.some((j) => /menunggu verifikasi/.test(j)));
  assert.ok(l.juga.some((j) => /rilis otomatis 15 Des, besok/.test(j)));
});

test('admin: verifikasi dulu bila sengketa masih jauh, tenang bila antrean kosong', () => {
  const verif = langkahAdmin({
    mitraMenunggu: [{ nama: 'Poktan Baru', dibuatPada: '2026-12-13T08:00:00' }],
    sengketaTerbuka: [{ id: 's2', kodePesanan: 'PSN-9', jenis: 'jumlah', dibuatPada: '2026-12-13T08:00:00', hargaTotal: 1000000 }],
    danaRilis: [],
    kebutuhanKg: 1000,
    stokKg: 5000,
  }, SEKARANG);
  assert.match(verif.judul, /Verifikasi Poktan Baru/);
  const tenang = langkahAdmin(
    { mitraMenunggu: [], sengketaTerbuka: [], danaRilis: [], kebutuhanKg: 1000, stokKg: 5000 },
    SEKARANG
  );
  assert.equal(tenang.nada, 'tenang');
  const kurang = langkahAdmin(
    { mitraMenunggu: [], sengketaTerbuka: [], danaRilis: [], kebutuhanKg: 9000, stokKg: 5000 },
    SEKARANG
  );
  assert.match(kurang.judul, /Stok belum menutup kebutuhan/);
  assert.match(kurang.isi, /Kekurangan 4\.000 kg/);
});

import { pesanLoading, sapaanWita } from '../src/lib/loading-copy.ts';

test('sapaan loading mengikuti jam WITA', () => {
  // 01:00 UTC = 09:00 WITA
  assert.equal(sapaanWita(new Date('2026-12-15T01:00:00Z')), 'Selamat pagi');
  // 12:00 UTC = 20:00 WITA
  assert.equal(sapaanWita(new Date('2026-12-15T12:00:00Z')), 'Selamat malam');
});

test('loading mitra disapa nama dan perannya', () => {
  const pesan = pesanLoading({
    nama: 'Poktan Lembah Sigi',
    jenis: 'kelompok_tani',
    pathname: '/tani',
    now: new Date('2026-12-15T01:00:00Z'),
  });
  assert.equal(pesan[0], 'Selamat pagi, Poktan Lembah Sigi.');
  assert.match(pesan[1], /pesanan yang menunggu/);
});

test('loading pengunjung berisi aturan main, bukan angka karangan', () => {
  const pesan = pesanLoading({ pathname: '/', now: new Date('2026-12-15T01:00:00Z') });
  assert.equal(pesan.length, 3);
  assert.ok(pesan.every((p) => !/Rp\s?\d/.test(p)));
});

import { cariIsiDashboard } from '../src/lib/search.ts';
import { judulTab } from '../src/lib/title.ts';

const DATA_CARI = {
  menu: [{ path: '/admin', label: 'Ringkasan' }, { path: '/admin/verifikasi', label: 'Verifikasi Mitra' }],
  pesanan: [{ id: 'p1', kode: 'PSN-CONTOH-003', status: 'SENGKETA', kuantitas_kg: 2000 }],
  mitra: [{ id: 'm1', nama: 'Kandang Contoh Tondo', jenis: 'peternak', kecamatan: 'Mantikulore', kabupaten: 'Kota Palu', status_verifikasi: 'menunggu' }],
  lot: [{ id: 'l1', kode: 'LOT-CONTOH-001', asal: 'Lolu, Sigi Biromaru', sisa_kg: 5000, status: 'aktif' }],
  sengketa: [{ id: 's1', jenis: 'mutu', status: 'DIPROSES', pesanan: { kode: 'PSN-CONTOH-003' } }],
};

test('pencarian kata pesanan menampilkan kelompok pesanan di admin', () => {
  const hasil = cariIsiDashboard('pesanan', 'admin', DATA_CARI);
  const grup = hasil.find((g) => g.label === 'Pesanan');
  assert.ok(grup);
  assert.equal(grup.items[0].judul, 'PSN-CONTOH-003');
  assert.match(grup.items[0].keterangan, /Sengketa berjalan/);
  assert.equal(grup.items[0].tujuan, '/admin/dana');
});

test('pencarian nama mitra dan wilayah', () => {
  assert.ok(cariIsiDashboard('tondo', 'admin', DATA_CARI).some((g) => g.label === 'Mitra'));
  assert.ok(cariIsiDashboard('palu', 'admin', DATA_CARI).some((g) => g.label === 'Mitra'));
  assert.equal(cariIsiDashboard('tidakada', 'admin', DATA_CARI).length, 0);
});

test('tujuan pesanan peternak ke detail', () => {
  const hasil = cariIsiDashboard('PSN', 'peternak', DATA_CARI);
  assert.equal(hasil.find((g) => g.label === 'Pesanan').items[0].tujuan, '/peternak/pesanan/p1');
});

test('judul tab per halaman', () => {
  assert.equal(judulTab('/admin'), 'Ringkasan Admin | Saudagro');
  assert.equal(judulTab('/admin/verifikasi'), 'Verifikasi Mitra | Saudagro');
  assert.equal(judulTab('/peternak/pesanan/p1'), 'Detail Pesanan | Saudagro');
  assert.match(judulTab('/'), /^Saudagro — /);
});

import {
  daftarPerubahanProfil, payloadProfil, profilBerubah, profilDariMitra,
  validasiProfil,
} from '../src/lib/profil.ts';

const PROFIL_AWAL = profilDariMitra({
  nama: 'Poktan Contoh Lembah Sigi', hp: '081100000101',
  kabupaten: 'Kabupaten Sigi', kecamatan: 'Sigi Biromaru', desa: 'Lolu',
  kapasitas: '12 ha / 30000 kg per musim',
});

test('profil: data mitra jadi isi awal formulir, null jadi kosong', () => {
  assert.equal(PROFIL_AWAL.nama, 'Poktan Contoh Lembah Sigi');
  const admin = profilDariMitra({
    nama: 'Admin Contoh', hp: '081100000901', kabupaten: 'Kota Palu',
    kecamatan: 'Palu Selatan', desa: null, kapasitas: null,
  });
  assert.equal(admin.desa, '');
  assert.equal(admin.kapasitas, '');
});

test('profil: validasi nama, HP, dan wilayah wajib', () => {
  assert.deepEqual(validasiProfil(PROFIL_AWAL), {});
  const kosong = validasiProfil({ ...PROFIL_AWAL, nama: '  ', kabupaten: '', kecamatan: '' });
  assert.match(kosong.nama, /wajib/);
  assert.match(kosong.kabupaten, /wajib/);
  assert.match(kosong.kecamatan, /wajib/);
  assert.match(validasiProfil({ ...PROFIL_AWAL, hp: '' }).hp, /wajib/);
  assert.match(validasiProfil({ ...PROFIL_AWAL, hp: '0215551234' }).hp, /08 atau \+628/);
  assert.deepEqual(validasiProfil({ ...PROFIL_AWAL, hp: '+62 812-3456-7890' }), {});
  // Desa dan kapasitas boleh kosong.
  assert.deepEqual(validasiProfil({ ...PROFIL_AWAL, desa: '', kapasitas: '' }), {});
});

test('profil: payload hanya enam field milik mitra, tanpa email/peran/status', () => {
  const payload = payloadProfil({
    ...PROFIL_AWAL, nama: '  Poktan Baru  ', desa: ' ', kapasitas: '',
    // Field terkunci yang diselundupkan ke objek formulir tidak boleh lolos.
    email: 'penyerang@contoh.id', jenis: 'admin', status_verifikasi: 'terverifikasi',
  });
  assert.deepEqual(Object.keys(payload).sort(),
    ['desa', 'hp', 'kabupaten', 'kapasitas', 'kecamatan', 'nama']);
  assert.equal(payload.nama, 'Poktan Baru');
  assert.equal(payload.desa, null);
  assert.equal(payload.kapasitas, null);
  assert.equal('email' in payload, false);
  assert.equal('jenis' in payload, false);
  assert.equal('status_verifikasi' in payload, false);
});

test('profil: keadaan berubah mengabaikan spasi tepi', () => {
  assert.equal(profilBerubah(PROFIL_AWAL, PROFIL_AWAL), false);
  assert.equal(profilBerubah({ ...PROFIL_AWAL, nama: ` ${PROFIL_AWAL.nama} ` }, PROFIL_AWAL), false);
  assert.equal(profilBerubah({ ...PROFIL_AWAL, hp: '081200000101' }, PROFIL_AWAL), true);
});

test('profil: daftar perubahan untuk konfirmasi simpan', () => {
  const perubahan = daftarPerubahanProfil(
    { ...PROFIL_AWAL, nama: 'Poktan Lembah Sigi Baru', desa: '' },
    PROFIL_AWAL
  );
  assert.deepEqual(perubahan.map((p) => p.field), ['nama', 'desa']);
  assert.equal(perubahan[0].sebelum, 'Poktan Contoh Lembah Sigi');
  assert.equal(perubahan[0].sesudah, 'Poktan Lembah Sigi Baru');
  assert.equal(perubahan[1].sesudah, '(kosong)');
  assert.equal(judulTab('/profil'), 'Profil | Saudagro');
});

test('pembayaran manual: status menunggu bukti sampai rilis, sengketa menahan', () => {
  assert.equal(statusPembayaran('DIBUAT', null), 'BELUM_ADA');
  assert.equal(labelStatus('BELUM_ADA'), 'Menunggu bukti transfer');
  assert.equal(labelStatus('MENUNGGU_VERIFIKASI'), 'Menunggu verifikasi bukti');
  assert.equal(statusPembayaran('SENGKETA', 'DITAHAN'), 'SENGKETA');
  assert.equal(transisiDanaSah('BELUM_ADA', 'MENUNGGU_VERIFIKASI'), true);
  assert.equal(transisiDanaSah('MENUNGGU_VERIFIKASI', 'DITAHAN'), true);
  assert.equal(transisiDanaSah('MENUNGGU_VERIFIKASI', 'BUKTI_DITOLAK'), true);
  assert.equal(transisiDanaSah('BUKTI_DITOLAK', 'MENUNGGU_VERIFIKASI'), true);
  assert.equal(transisiDanaSah('DITAHAN', 'DILEPAS'), true);
  // Tanpa verifikasi admin dana tidak boleh langsung ditahan atau rilis.
  assert.equal(transisiDanaSah('BELUM_ADA', 'DITAHAN'), false);
  assert.equal(transisiDanaSah('MENUNGGU_VERIFIKASI', 'DILEPAS'), false);
});

test('pembayaran manual: bukti wajib jumlah persis dan berkas ada', () => {
  const dasar = {
    jumlahTransfer: 5775000, jumlahSeharusnya: 5775000,
    bankAsal: 'BRI', namaPengirim: 'Kandang Contoh',
    tanggalTransfer: '2026-12-15', buktiNama: 'bukti.jpg', buktiUrl: '',
  };
  const kini = new Date('2026-12-15T08:00:00');
  assert.equal(validasiBuktiTransfer(dasar, kini), null);
  assert.match(validasiBuktiTransfer({ ...dasar, jumlahTransfer: 5774000 }, kini), /persis/);
  assert.match(validasiBuktiTransfer({ ...dasar, buktiNama: '', buktiUrl: '' }, kini), /Unggah/);
  assert.match(validasiBuktiTransfer({ ...dasar, tanggalTransfer: '2026-12-20' }, kini), /masa depan/);
});

test('pembayaran manual: langkah peternak dan admin mengikuti antrean bukti', () => {
  const menunggu = langkahPeternak(
    [{ id: 'p5', kode: 'PSN-5', status: 'DIBUAT', kuantitasKg: 1000, hargaTotal: 5775000, danaStatus: 'MENUNGGU_VERIFIKASI', tanggalKirimTerakhir: null }],
    { jumlah: 1, totalKg: 6000 }
  );
  assert.match(menunggu.judul, /menunggu verifikasi/);
  const ditolak = langkahPeternak(
    [{ id: 'p5', kode: 'PSN-5', status: 'DIBUAT', kuantitasKg: 1000, hargaTotal: 5775000, danaStatus: 'BUKTI_DITOLAK', tanggalKirimTerakhir: null }],
    { jumlah: 1, totalKg: 6000 }
  );
  assert.match(ditolak.judul, /Unggah ulang bukti/);
  const admin = langkahAdmin({
    buktiMenunggu: [{ kodePesanan: 'PSN-4', jumlah: 8662500, dicatatPada: '2026-12-15T08:00:00' }],
    mitraMenunggu: [], sengketaTerbuka: [], danaRilis: [], kebutuhanKg: 0, stokKg: 0,
  });
  assert.match(admin.judul, /Verifikasi bukti transfer PSN-4/);
  assert.equal(admin.tujuan, '/admin/dana');
});
