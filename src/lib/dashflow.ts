// Alur dashboard Saudagro: label status manusiawi, frasa tanggal/tenggat,
// dan perhitungan "Langkah berikutnya" tiap peran dari data nyata.
// Fungsi murni, diuji di tests/core.test.mjs. Tidak ada angka karangan:
// semua kalimat dirakit dari baris data yang benar-benar ada.

import { formatNumber, formatRupiah } from './format.ts';
import { AUTO_RILIS_HARI, SENGKETA_MAKS_HARI } from './core.ts';

const MS_PER_HARI = 24 * 60 * 60 * 1000;

const LABEL_STATUS: Record<string, string> = {
  DIBUAT: 'Baru dibuat',
  DITAHAN: 'Dana ditahan',
  DIKIRIM: 'Sedang dikirim',
  DIJADWALKAN: 'Terjadwal',
  TERKIRIM: 'Terkirim',
  DITERIMA: 'Sudah diterima',
  DILEPAS: 'Dana dilepas',
  DIKEMBALIKAN: 'Dana dikembalikan',
  SENGKETA: 'Sengketa berjalan',
  BATAL: 'Batal',
  DIAJUKAN: 'Baru diajukan',
  DIPROSES: 'Sedang diproses',
  DIPUTUS: 'Sudah diputus',
  BELUM_ADA: 'Menunggu bukti transfer',
  MENUNGGU_VERIFIKASI: 'Menunggu verifikasi bukti',
  BUKTI_DITOLAK: 'Bukti ditolak, unggah ulang',
  aktif: 'Aktif',
  habis: 'Habis',
  terpenuhi: 'Terpenuhi',
  batal: 'Batal',
  menunggu: 'Menunggu verifikasi',
  terverifikasi: 'Terverifikasi',
  ditolak: 'Ditolak',
  kelompok_tani: 'Kelompok tani',
  peternak: 'Peternak',
  admin: 'Admin',
  mutu: 'Mutu jagung',
  jumlah: 'Jumlah / berat',
  keterlambatan: 'Keterlambatan kirim',
};

/** Status mentah database -> kata yang dipahami pengguna awam. */
export function labelStatus(status: string | null | undefined): string {
  if (!status) return '-';
  return LABEL_STATUS[status] ?? status;
}

/** Kelas warna badge untuk status: kata tetap tampil, warna hanya penegas. */
export function kelasStatus(status: string | null | undefined): string {
  switch (status) {
    case 'DILEPAS':
    case 'DITERIMA':
    case 'DIPUTUS':
    case 'aktif':
    case 'terverifikasi':
    case 'terpenuhi':
      return 'accent';
    case 'SENGKETA':
    case 'BUKTI_DITOLAK':
    case 'BATAL':
    case 'batal':
    case 'ditolak':
    case 'habis':
      return 'danger';
    case 'DIBUAT':
    case 'MENUNGGU_VERIFIKASI':
    case 'DITAHAN':
    case 'DIKIRIM':
    case 'DIAJUKAN':
    case 'DIPROSES':
    case 'menunggu':
      return 'highlight';
    default:
      return '';
  }
}

function awalHari(d: Date): number {
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Selisih hari kalender dari hari ini ke tanggal tujuan (negatif = lewat). */
export function selisihHari(iso: string, sekarang: Date = new Date()): number | null {
  const t = new Date(iso);
  if (Number.isNaN(t.getTime())) return null;
  return Math.round((awalHari(t) - awalHari(sekarang)) / MS_PER_HARI);
}

/** "hari ini", "besok", "2 hari lagi", "kemarin", "3 hari lalu". */
export function frasaHari(iso: string, sekarang: Date = new Date()): string {
  const d = selisihHari(iso, sekarang);
  if (d === null) return '';
  if (d === 0) return 'hari ini';
  if (d === 1) return 'besok';
  if (d > 1) return `${d} hari lagi`;
  if (d === -1) return 'kemarin';
  return `${Math.abs(d)} hari lalu`;
}

/** "17 Des" (tahun ditambah bila beda tahun dengan hari ini). */
export function tanggalSingkat(iso: string, sekarang: Date = new Date()): string {
  const t = new Date(iso);
  if (Number.isNaN(t.getTime())) return iso;
  const base = t.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
  return t.getFullYear() === sekarang.getFullYear()
    ? base
    : `${base} ${t.getFullYear()}`;
}

/** "17 Des, besok" — tanggal + jarak hari dalam satu frasa. */
export function tanggalDanJarak(iso: string, sekarang: Date = new Date()): string {
  const jarak = frasaHari(iso, sekarang);
  return jarak ? `${tanggalSingkat(iso, sekarang)}, ${jarak}` : tanggalSingkat(iso, sekarang);
}

function tambahHari(iso: string, hari: number): string | null {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return null;
  return new Date(t + hari * MS_PER_HARI).toISOString();
}

/** Dana rilis otomatis 3 hari setelah serah terima tercatat. */
export function rilisDanaPada(serahTerimaIso: string | null | undefined): string | null {
  return serahTerimaIso ? tambahHari(serahTerimaIso, AUTO_RILIS_HARI) : null;
}

/** Putusan sengketa Ketua maks 7 hari kalender sejak diajukan. */
export function batasPutusanPada(diajukanIso: string): string | null {
  return tambahHari(diajukanIso, SENGKETA_MAKS_HARI);
}

export type NadaLangkah = 'mendesak' | 'info' | 'tenang';

export interface LangkahBerikutnya {
  nada: NadaLangkah;
  judul: string;
  isi: string;
  labelAksi: string;
  tujuan: string;
  /** Fakta lain yang perlu diketahui, di bawah satu fokus utama. */
  juga: string[];
}

// ---------------------------------------------------------------- petani

export interface PesananTaniRingkas {
  kode: string;
  status: string;
  kuantitasKg: number;
  hargaPetani: number;
  taniKonfirmasiPada: string | null;
  danaStatus: string | null;
  serahTerimaPada: string | null;
}

export interface LotRingkas {
  kode: string;
  status: string;
  sisaKg: number;
}

export function langkahPetani(
  pesanan: PesananTaniRingkas[],
  lot: LotRingkas[],
  sekarang: Date = new Date()
): LangkahBerikutnya {
  const juga: string[] = [];

  const rilisTerdekat = pesanan
    .filter(
      (p) =>
        p.danaStatus === 'DITAHAN' &&
        ['DIKIRIM', 'DITERIMA'].includes(p.status) &&
        p.serahTerimaPada
    )
    .map((p) => ({ p, pada: rilisDanaPada(p.serahTerimaPada)! }))
    .sort((a, b) => a.pada.localeCompare(b.pada))[0];
  const sengketa = pesanan.filter((p) => p.status === 'SENGKETA');
  const lotHabis = lot.filter((l) => l.status === 'habis' || Number(l.sisaKg) <= 0);
  const lotAktif = lot.filter((l) => l.status === 'aktif' && Number(l.sisaKg) > 0);
  const stokKg = lotAktif.reduce((a, l) => a + Number(l.sisaKg), 0);

  if (rilisTerdekat) {
    juga.push(
      `Dana ${formatRupiah(rilisTerdekat.p.hargaPetani)} dari ${rilisTerdekat.p.kode} rilis ${tanggalDanJarak(rilisTerdekat.pada, sekarang)}.`
    );
  }
  if (sengketa.length > 0) {
    juga.push(
      `${sengketa.length} pesanan dalam sengketa (${sengketa.map((p) => p.kode).join(', ')}), dananya ditahan sampai ada putusan Ketua.`
    );
  }
  if (lotHabis.length > 0 && lotAktif.length > 0) {
    juga.push(`Lot ${lotHabis.map((l) => l.kode).join(', ')} sudah habis.`);
  }

  const belumKonfirmasi = pesanan.filter(
    (p) => ['DIBUAT', 'DITAHAN'].includes(p.status) && !p.taniKonfirmasiPada
  );
  if (belumKonfirmasi.length > 0) {
    const p = belumKonfirmasi[0];
    return {
      nada: 'mendesak',
      judul: `Konfirmasi pesanan ${p.kode}`,
      isi:
        belumKonfirmasi.length === 1
          ? `Peternak memesan ${formatNumber(p.kuantitasKg)} kg senilai ${formatRupiah(p.hargaPetani)} untuk kelompok Anda. Konfirmasi ketersediaan lot supaya pesanan bisa lanjut ke pengiriman.`
          : `${belumKonfirmasi.length} pesanan menunggu konfirmasi ketersediaan, mulai dari ${p.kode} (${formatNumber(p.kuantitasKg)} kg).`,
      labelAksi: 'Buka pesanan masuk',
      tujuan: '/tani/pesanan',
      juga,
    };
  }

  const siapKirim = pesanan.filter(
    (p) => p.status === 'DITAHAN' && p.taniKonfirmasiPada
  );
  if (siapKirim.length > 0) {
    const p = siapKirim[0];
    return {
      nada: 'mendesak',
      judul: `Kirim pesanan ${p.kode}`,
      isi: `Dana ${formatRupiah(p.hargaPetani)} sudah ditahan dan ketersediaan sudah Anda konfirmasi. Catat pengiriman ${formatNumber(p.kuantitasKg)} kg agar peternak bisa konfirmasi terima.`,
      labelAksi: 'Catat pengiriman',
      tujuan: '/tani/pesanan',
      juga,
    };
  }

  if (sengketa.length > 0) {
    const p = sengketa[0];
    return {
      nada: 'mendesak',
      judul: `Dana ${p.kode} ditahan sengketa`,
      isi: `${formatRupiah(p.hargaPetani)} belum bisa rilis sampai Ketua memutus, maks 7 hari sejak sengketa diajukan. Pantau keterangan dan buktinya di halaman sengketa.`,
      labelAksi: 'Lihat sengketa',
      tujuan: '/sengketa',
      juga: juga.filter((j) => !j.includes('dalam sengketa')),
    };
  }

  if (rilisTerdekat) {
    const lewat = (selisihHari(rilisTerdekat.pada, sekarang) ?? 0) < 0;
    return {
      nada: 'info',
      judul: lewat
        ? `Dana ${formatRupiah(rilisTerdekat.p.hargaPetani)} menunggu rilis`
        : `Dana ${formatRupiah(rilisTerdekat.p.hargaPetani)} rilis ${frasaHari(rilisTerdekat.pada, sekarang)}`,
      isi: lewat
        ? `Jadwal rilis ${rilisTerdekat.p.kode} adalah ${tanggalSingkat(rilisTerdekat.pada, sekarang)} dan sedang menunggu pemrosesan otomatis. Tidak ada yang perlu Anda lakukan.`
        : `Dari pesanan ${rilisTerdekat.p.kode}, rilis otomatis ${tanggalDanJarak(rilisTerdekat.pada, sekarang)} (3 hari setelah serah terima). Tidak ada yang perlu Anda lakukan.`,
      labelAksi: 'Lihat rincian dana',
      tujuan: '/tani/dana',
      juga: juga.filter((j) => !j.startsWith('Dana ')),
    };
  }

  if (lotAktif.length === 0) {
    return {
      nada: 'info',
      judul: lot.length === 0 ? 'Tambahkan lot panen pertama' : 'Stok lot sedang kosong',
      isi:
        lot.length === 0
          ? 'Peternak hanya bisa memesan dari lot yang terdaftar. Daftarkan batch panen Anda lengkap dengan kadar air dan lokasi gudang.'
          : 'Semua lot tercatat sudah habis, jadi peternak belum bisa memesan lagi. Tambahkan lot baru bila panen berikutnya siap.',
      labelAksi: 'Tambah lot panen',
      tujuan: '/tani/lot',
      juga,
    };
  }

  return {
    nada: 'tenang',
    judul: 'Tidak ada yang mendesak',
    isi: `Stok ${formatNumber(stokKg)} kg di ${lotAktif.length} lot aktif siap dipesan peternak. Perbarui lot bila ada panen baru.`,
    labelAksi: 'Kelola lot jagung',
    tujuan: '/tani/lot',
    juga,
  };
}

// -------------------------------------------------------------- peternak

export interface PesananTernakRingkas {
  id: string;
  kode: string;
  status: string;
  kuantitasKg: number;
  hargaTotal: number;
  danaStatus: string | null;
  tanggalKirimTerakhir: string | null;
}

export function langkahPeternak(
  pesanan: PesananTernakRingkas[],
  komitmenAktif: { jumlah: number; totalKg: number },
  sekarang: Date = new Date()
): LangkahBerikutnya {
  const juga: string[] = [];
  const sengketa = pesanan.filter((p) => p.status === 'SENGKETA');
  if (sengketa.length > 0) {
    juga.push(
      `Sengketa ${sengketa.map((p) => p.kode).join(', ')} berjalan; dana ditahan sampai putusan Ketua, maks 7 hari sejak diajukan.`
    );
  }
  if (komitmenAktif.jumlah > 0) {
    juga.push(
      `Komitmen aktif Anda ${formatNumber(komitmenAktif.totalKg)} kg dalam ${komitmenAktif.jumlah} komitmen.`
    );
  }

  const perluTerima = pesanan.filter((p) => p.status === 'DIKIRIM');
  if (perluTerima.length > 0) {
    const p = perluTerima[0];
    const batas = p.tanggalKirimTerakhir
      ? tambahHari(p.tanggalKirimTerakhir, AUTO_RILIS_HARI)
      : null;
    return {
      nada: 'mendesak',
      judul: `Konfirmasi terima ${p.kode}`,
      isi:
        `${formatNumber(p.kuantitasKg)} kg sudah dikirim${p.tanggalKirimTerakhir ? ` ${tanggalDanJarak(p.tanggalKirimTerakhir, sekarang)}` : ''}. ` +
        (batas
          ? `Timbang dan konfirmasi terima sebelum ${tanggalDanJarak(batas, sekarang)}, karena sesudah itu dana rilis otomatis ke petani. Bila mutu tidak sesuai, ajukan sengketa dari halaman pesanan.`
          : 'Timbang dan konfirmasi terima, atau ajukan sengketa bila mutu tidak sesuai.'),
      labelAksi: 'Buka pesanan ini',
      tujuan: `/peternak/pesanan/${p.id}`,
      juga,
    };
  }

  const buktiDitolak = pesanan.filter(
    (p) => p.status === 'DIBUAT' && p.danaStatus === 'BUKTI_DITOLAK'
  );
  if (buktiDitolak.length > 0) {
    const p = buktiDitolak[0];
    return {
      nada: 'mendesak',
      judul: `Unggah ulang bukti transfer ${p.kode}`,
      isi: `Bukti transfer pesanan ${formatNumber(p.kuantitasKg)} kg senilai ${formatRupiah(p.hargaTotal)} ditolak admin. Baca catatan penolakannya di halaman pesanan, lalu unggah bukti yang benar.`,
      labelAksi: 'Buka pesanan ini',
      tujuan: `/peternak/pesanan/${p.id}`,
      juga,
    };
  }

  const belumTransfer = pesanan.filter(
    (p) => p.status === 'DIBUAT' && p.danaStatus !== 'MENUNGGU_VERIFIKASI'
  );
  if (belumTransfer.length > 0) {
    const p = belumTransfer[0];
    return {
      nada: 'mendesak',
      judul: `Selesaikan pembayaran ${p.kode}`,
      isi: `Pesanan ${formatNumber(p.kuantitasKg)} kg senilai ${formatRupiah(p.hargaTotal)} menunggu bukti transfer. Setelah admin memverifikasi bukti, dana ditahan dan kelompok tani bisa mengirim jagungnya.`,
      labelAksi: 'Buka pesanan ini',
      tujuan: `/peternak/pesanan/${p.id}`,
      juga,
    };
  }

  const menungguVerifikasi = pesanan.filter(
    (p) => p.status === 'DIBUAT' && p.danaStatus === 'MENUNGGU_VERIFIKASI'
  );
  if (menungguVerifikasi.length > 0) {
    const p = menungguVerifikasi[0];
    return {
      nada: 'info',
      judul: `Bukti transfer ${p.kode} menunggu verifikasi`,
      isi: `Admin sedang memeriksa bukti transfer ${formatRupiah(p.hargaTotal)}. Dana ditahan begitu bukti terverifikasi, lalu kelompok tani bisa mengirim jagungnya.`,
      labelAksi: 'Lihat pesanan ini',
      tujuan: `/peternak/pesanan/${p.id}`,
      juga,
    };
  }

  if (sengketa.length > 0) {
    return {
      nada: 'mendesak',
      judul: `Pantau sengketa ${sengketa[0].kode}`,
      isi: 'Dana pesanan ini ditahan selama sengketa berjalan. Ketua memutus maks 7 hari sejak sengketa diajukan, lalu dana mengikuti putusan.',
      labelAksi: 'Lihat sengketa',
      tujuan: '/sengketa',
      juga: juga.filter((j) => !j.startsWith('Sengketa ')),
    };
  }

  if (komitmenAktif.jumlah === 0) {
    return {
      nada: 'info',
      judul: 'Buat komitmen kebutuhan dulu',
      isi: 'Komitmen memberi tahu admin dan kelompok tani berapa jagung yang kandang Anda butuhkan dan kapan, supaya pasokan bisa disiapkan.',
      labelAksi: 'Buat komitmen',
      tujuan: '/peternak/komitmen',
      juga,
    };
  }

  const berjalan = pesanan.filter((p) => !['DILEPAS', 'BATAL'].includes(p.status));
  if (berjalan.length === 0) {
    return {
      nada: 'tenang',
      judul: 'Tidak ada yang mendesak',
      isi: `Komitmen ${formatNumber(komitmenAktif.totalKg)} kg Anda tercatat. Lihat katalog lot untuk memesan jagung berikutnya dengan harga tiga angka terbuka.`,
      labelAksi: 'Lihat katalog lot',
      tujuan: '/peternak/katalog',
      juga: juga.filter((j) => !j.startsWith('Komitmen aktif')),
    };
  }

  return {
    nada: 'tenang',
    judul: 'Pesanan Anda sedang berjalan',
    isi: `${berjalan.length} pesanan aktif, terakhir ${berjalan[0].kode} berstatus ${labelStatus(berjalan[0].status).toLowerCase()}. Tidak ada tindakan yang menunggu Anda saat ini.`,
    labelAksi: 'Lihat katalog lot',
    tujuan: '/peternak/katalog',
    juga,
  };
}

// ----------------------------------------------------------------- admin

export interface SengketaRingkas {
  id: string;
  kodePesanan: string;
  jenis: string;
  dibuatPada: string;
  hargaTotal: number;
}

export interface DanaRilisRingkas {
  kode: string;
  jumlah: number;
  serahTerimaPada: string;
}

export function langkahAdmin(input: {
  buktiMenunggu?: { kodePesanan: string; jumlah: number; dicatatPada: string }[];
  mitraMenunggu: { nama: string; dibuatPada: string }[];
  sengketaTerbuka: SengketaRingkas[];
  danaRilis: DanaRilisRingkas[];
  kebutuhanKg: number;
  stokKg: number;
}, sekarang: Date = new Date()): LangkahBerikutnya {
  const juga: string[] = [];
  const sengketaUrut = [...input.sengketaTerbuka].sort((a, b) =>
    a.dibuatPada.localeCompare(b.dibuatPada)
  );
  const sengketaTerdekat = sengketaUrut[0];
  const batasSengketa = sengketaTerdekat
    ? batasPutusanPada(sengketaTerdekat.dibuatPada)
    : null;
  const sisaSengketa = batasSengketa ? selisihHari(batasSengketa, sekarang) : null;

  const rilisUrut = input.danaRilis
    .map((d) => ({ ...d, pada: rilisDanaPada(d.serahTerimaPada)! }))
    .sort((a, b) => a.pada.localeCompare(b.pada));
  const rilisTerdekat = rilisUrut[0];

  const buktiMenunggu = [...(input.buktiMenunggu ?? [])].sort((a, b) =>
    a.dicatatPada.localeCompare(b.dicatatPada)
  );
  if (buktiMenunggu.length > 0) {
    juga.push(
      `${buktiMenunggu.length} bukti transfer menunggu verifikasi, paling lama ${buktiMenunggu[0].kodePesanan} sejak ${tanggalDanJarak(buktiMenunggu[0].dicatatPada, sekarang)}.`
    );
  }
  if (input.mitraMenunggu.length > 0) {
    juga.push(
      `${input.mitraMenunggu.length} mitra menunggu verifikasi, paling lama ${input.mitraMenunggu[0].nama} sejak ${tanggalDanJarak(input.mitraMenunggu[0].dibuatPada, sekarang)}.`
    );
  }
  if (sengketaTerdekat && batasSengketa) {
    juga.push(
      `Sengketa ${sengketaTerdekat.kodePesanan} (${labelStatus(sengketaTerdekat.jenis).toLowerCase()}) menunggu putusan Ketua, batas ${tanggalDanJarak(batasSengketa, sekarang)}.`
    );
  }
  if (rilisTerdekat) {
    juga.push(
      `Dana ${formatRupiah(rilisTerdekat.jumlah)} dari ${rilisTerdekat.kode} rilis otomatis ${tanggalDanJarak(rilisTerdekat.pada, sekarang)}.`
    );
  }

  // Tenggat putusan 7 hari adalah janji ke dua pihak: dahulukan bila dekat/lewat.
  if (sengketaTerdekat && batasSengketa && sisaSengketa !== null && sisaSengketa <= 2) {
    return {
      nada: 'mendesak',
      judul:
        sisaSengketa < 0
          ? `Putusan sengketa ${sengketaTerdekat.kodePesanan} melewati tenggat`
          : `Putus sengketa ${sengketaTerdekat.kodePesanan}`,
      isi: `Sengketa ${labelStatus(sengketaTerdekat.jenis).toLowerCase()} ini diajukan ${tanggalDanJarak(sengketaTerdekat.dibuatPada, sekarang)} dan menahan dana ${formatRupiah(sengketaTerdekat.hargaTotal)}. Batas putusan Ketua ${tanggalDanJarak(batasSengketa, sekarang)} (maks 7 hari).`,
      labelAksi: 'Buka sengketa ini',
      tujuan: `/sengketa/${sengketaTerdekat.id}`,
      juga: juga.filter((j) => !j.startsWith('Sengketa ')),
    };
  }

  if (buktiMenunggu.length > 0) {
    const b = buktiMenunggu[0];
    return {
      nada: 'mendesak',
      judul:
        buktiMenunggu.length === 1
          ? `Verifikasi bukti transfer ${b.kodePesanan}`
          : `Verifikasi ${buktiMenunggu.length} bukti transfer menunggu`,
      isi: `Bukti transfer ${formatRupiah(b.jumlah)} untuk ${b.kodePesanan} dicatat ${tanggalDanJarak(b.dicatatPada, sekarang)}. Periksa nominal dan pengirimnya di monitor dana, lalu verifikasi atau tolak dengan catatan. Dana ditahan dan jagung bisa dikirim begitu bukti terverifikasi.`,
      labelAksi: 'Buka monitor dana',
      tujuan: '/admin/dana',
      juga: juga.filter((j) => !j.includes('bukti transfer menunggu')),
    };
  }

  if (input.mitraMenunggu.length > 0) {
    const m = input.mitraMenunggu[0];
    return {
      nada: 'mendesak',
      judul:
        input.mitraMenunggu.length === 1
          ? `Verifikasi ${m.nama}`
          : `Verifikasi ${input.mitraMenunggu.length} mitra menunggu`,
      isi: `${m.nama} mendaftar ${tanggalDanJarak(m.dibuatPada, sekarang)} dan belum bisa bertransaksi sebelum diverifikasi. Periksa data usaha dan kapasitasnya, lalu setujui atau tolak dengan alasan.`,
      labelAksi: 'Buka verifikasi mitra',
      tujuan: '/admin/verifikasi',
      juga: juga.filter((j) => !j.includes('menunggu verifikasi')),
    };
  }

  if (sengketaTerdekat && batasSengketa) {
    return {
      nada: 'mendesak',
      judul: `Putus sengketa ${sengketaTerdekat.kodePesanan}`,
      isi: `Dana ${formatRupiah(sengketaTerdekat.hargaTotal)} ditahan sengketa ${labelStatus(sengketaTerdekat.jenis).toLowerCase()}. Batas putusan Ketua ${tanggalDanJarak(batasSengketa, sekarang)}.`,
      labelAksi: 'Buka sengketa ini',
      tujuan: `/sengketa/${sengketaTerdekat.id}`,
      juga: juga.filter((j) => !j.startsWith('Sengketa ')),
    };
  }

  if (rilisTerdekat) {
    return {
      nada: 'info',
      judul: `Dana ${formatRupiah(rilisTerdekat.jumlah)} rilis ${frasaHari(rilisTerdekat.pada, sekarang)}`,
      isi: `Dari pesanan ${rilisTerdekat.kode}, rilis otomatis ${tanggalDanJarak(rilisTerdekat.pada, sekarang)}. Pantau di monitor dana, tidak perlu tindakan manual.`,
      labelAksi: 'Buka monitor dana',
      tujuan: '/admin/dana',
      juga: juga.filter((j) => !j.startsWith('Dana ')),
    };
  }

  if (input.kebutuhanKg > 0 && input.stokKg < input.kebutuhanKg) {
    return {
      nada: 'info',
      judul: 'Stok belum menutup kebutuhan',
      isi: `Komitmen peternak ${formatNumber(input.kebutuhanKg)} kg, stok lot aktif ${formatNumber(input.stokKg)} kg. Kekurangan ${formatNumber(input.kebutuhanKg - input.stokKg)} kg perlu dicarikan lot tambahan atau jadwal ulang.`,
      labelAksi: 'Buka papan konsolidasi',
      tujuan: '/admin/konsolidasi',
      juga,
    };
  }

  return {
    nada: 'tenang',
    judul: 'Tidak ada antrean mendesak',
    isi:
      input.kebutuhanKg > 0
        ? `Stok ${formatNumber(input.stokKg)} kg menutup kebutuhan komitmen ${formatNumber(input.kebutuhanKg)} kg. Susun jadwal pengiriman berikutnya di papan konsolidasi.`
        : 'Belum ada komitmen atau antrean yang menunggu. Pantau papan konsolidasi saat mitra mulai bertransaksi.',
    labelAksi: 'Buka papan konsolidasi',
    tujuan: '/admin/konsolidasi',
    juga,
  };
}

/** "Senin, 14 Desember 2026" untuk sapaan dashboard. */
export function sapaanTanggal(sekarang: Date = new Date()): string {
  return sekarang.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
