import React from 'react';
import { ArrowRight, MessageCircle, Scale, ShieldCheck } from 'lucide-react';
import { ADMIN_WA_NUMBER } from '../lib/core';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';

/**
 * Dokumen legal Saudagro: Syarat dan Ketentuan serta Kebijakan Privasi.
 *
 * Disusun mengikuti standar layanan profesional di Indonesia:
 * penomoran pasal, definisi istilah, daftar isi, versi dan tanggal
 * berlaku. Kebijakan Privasi mengikuti Undang-Undang Nomor 27 Tahun
 * 2022 tentang Pelindungan Data Pribadi (UU PDP) dan unsur pemberitahuan
 * pemrosesan pada Peraturan Pemerintah Nomor 33 Tahun 2026: identitas
 * pengendali, dasar pemrosesan, tujuan, jenis data, penerima, retensi,
 * keamanan, hak subjek data, dan kontak.
 *
 * Bahasa formal yang tetap terbaca petani dan peternak. Tidak ada izin
 * atau badan hukum yang dikarang; catatan tinjauan penasihat hukum ada
 * di catatan kaki.
 */

interface LegalPasal {
  judul: string;
  /** Ayat-ayat pasal; awalan "• " dirender sebagai butir daftar. */
  ayat: string[];
}

interface LegalPageProps {
  kind: 'syarat' | 'privasi';
  onNavigate: (to: string) => void;
}

const VERSI = 'Versi 1.1';
const TANGGAL_BERLAKU = '15 Desember 2026';

const SYARAT: LegalPasal[] = [
  {
    judul: 'Definisi',
    ayat: [
      'Dalam Syarat dan Ketentuan ini, istilah berikut mempunyai arti sebagaimana dimaksud di bawah ini:',
      '• Saudagro adalah kemitraan rantai pasok yang mempertemukan petani jagung dan peternak ayam petelur, dimulai di Sigi dan Palu, Sulawesi Tengah, dengan mitra yang dapat berasal dari wilayah mana saja.',
      '• Mitra adalah kelompok tani jagung atau peternak ayam petelur yang telah mendaftar dan terverifikasi.',
      '• Lot adalah sejumlah jagung yang didaftarkan petani untuk ditawarkan kepada peternak.',
      '• Pesanan adalah kesepakatan jual beli jagung antara petani dan peternak yang tercatat melalui Saudagro.',
      '• Harga Tiga Angka adalah harga yang diterima petani, margin Saudagro, dan harga yang dibayar peternak, yang ditampilkan terpisah pada setiap Pesanan.',
      '• Serah Terima adalah penyerahan jagung dari petani kepada peternak yang dicatat dengan hasil timbang dan foto.',
      '• Dana adalah uang pembayaran Pesanan yang dicatat dan dikelola sesuai kesepakatan kemitraan sampai dirilis kepada petani.',
      '• Sengketa adalah perselisihan mengenai Pesanan, jumlah, mutu, atau Dana yang diajukan salah satu pihak.',
    ],
  },
  {
    judul: 'Ruang Lingkup dan Persetujuan',
    ayat: [
      '(1) Syarat dan Ketentuan ini mengatur pendaftaran, verifikasi, Pesanan, Serah Terima, Dana, pembelian pakan kolektif, kelas gratis, dan penyelesaian Sengketa dalam kemitraan Saudagro.',
      '(2) Dengan mendaftar dan mencentang persetujuan pada formulir pendaftaran, calon Mitra menyatakan telah membaca, memahami, dan menyetujui Syarat dan Ketentuan ini serta Kebijakan Privasi Saudagro.',
      '(3) Pengaktifan kemitraan mengikuti verifikasi data dan kesiapan rute pengiriman. Pendaftaran belum berarti kemitraan langsung aktif.',
    ],
  },
  {
    judul: 'Pendaftaran dan Verifikasi',
    ayat: [
      '(1) Calon Mitra mendaftar sebagai kelompok tani atau peternak ayam petelur dengan data yang benar, lengkap, dan dapat dipertanggungjawabkan.',
      '(2) Tim Saudagro memeriksa kelengkapan data sebelum kemitraan aktif, dan dapat meminta keterangan tambahan yang wajar untuk verifikasi.',
      '(3) Mitra wajib memberi tahu admin apabila terdapat perubahan data, antara lain nomor WhatsApp, lokasi usaha, atau kapasitas usaha.',
      '(4) Akun dan akses Mitra bersifat pribadi. Mitra bertanggung jawab atas penggunaan akunnya dan wajib menjaga kerahasiaan kode masuk yang diterimanya.',
    ],
  },
  {
    judul: 'Harga Tiga Angka dan Harga Referensi',
    ayat: [
      '(1) Setiap Pesanan menampilkan Harga Tiga Angka secara terpisah sebelum Pesanan disepakati.',
      '(2) Margin Saudagro dibatasi maksimal 5% (lima persen) dari harga petani dan tidak ditambahkan secara tersembunyi di luar angka yang tampil.',
      '(3) Harga referensi jagung diperbarui secara mingguan berdasarkan harga petani mitra dan harga pasar di wilayah kemitraan, dan menjadi acuan pembahasan harga.',
      '(4) Harga akhir Pesanan adalah harga yang disepakati petani dan peternak sebelum Pesanan berjalan. Pesanan yang telah disepakati tidak diubah sepihak.',
    ],
  },
  {
    judul: 'Pesanan dan Pembelian Pakan Kolektif',
    ayat: [
      '(1) Petani mendaftarkan Lot sesuai jumlah dan mutu yang dinyatakan. Peternak mengajukan kebutuhan jagungnya melalui Saudagro.',
      '(2) Pesanan berjalan setelah jumlah, harga, dan jadwal Serah Terima disepakati kedua pihak dan tercatat.',
      '(3) Mitra dapat mengikuti pembelian pakan kolektif dengan komposisi acuan 15 dedak : 35 konsentrat : 50 jagung. Komposisi, jumlah, dan harga pembelian kolektif dikonfirmasi sebelum pembelian dilakukan.',
      '(4) Mitra hanya wajib membayar bagian pembelian kolektif yang telah disepakatinya.',
    ],
  },
  {
    judul: 'Serah Terima',
    ayat: [
      '(1) Serah Terima dicatat dengan hasil timbang dan foto, dan catatan tersebut menjadi bukti bersama bagi kedua pihak.',
      '(2) Apabila terdapat selisih jumlah atau mutu pada saat Serah Terima, pihak yang mengetahui wajib menyampaikannya pada saat itu juga atau segera melalui admin, disertai bukti yang ada.',
      '(3) Konfirmasi penerimaan oleh peternak menandai Serah Terima tercatat dan menjadi dasar perhitungan rilis Dana.',
    ],
  },
  {
    judul: 'Dana dan Rilis Tiga Hari',
    ayat: [
      '(1) Dana Pesanan dicatat sejak Pesanan dibuat dan dikelola sesuai kesepakatan kemitraan sampai dirilis kepada petani.',
      '(2) Dana dirilis kepada petani 3 (tiga) hari setelah Serah Terima tercatat, dengan pengingat pada hari kedua.',
      '(3) Saudagro bukan lembaga keuangan dan tidak menjanjikan layanan keuangan berizin, simpanan, pinjaman, atau imbal hasil.',
      '(4) Apabila terdapat Sengketa aktif atas suatu Pesanan, rilis Dana Pesanan tersebut ditahan sampai Sengketa diputuskan.',
    ],
  },
  {
    judul: 'Mutu Telur',
    ayat: [
      '(1) Peternak Mitra wajib menjaga perputaran stok telur maksimal 7 (tujuh) hari sejak produksi dan mencatatnya apa adanya.',
      '(2) Ketentuan ini adalah aturan mutu kemitraan. Telur yang melewati batas tersebut tidak dinyatakan sebagai stok segar kemitraan.',
      '(3) Saudagro tidak membeli atau menjual telur Mitra; aturan ini mengatur mutu stok peternak dalam kemitraan.',
    ],
  },
  {
    judul: 'Kelas Gratis',
    ayat: [
      '(1) Saudagro menyediakan kelas teknis dan konsultasi gratis bulanan bagi petani dan peternak Mitra.',
      '(2) Jadwal dan tema kelas diumumkan sebelumnya melalui situs ini atau WhatsApp admin.',
      '(3) Kelas bersifat pembinaan dan tidak menjamin hasil panen, produksi telur, atau pendapatan tertentu.',
    ],
  },
  {
    judul: 'Kewajiban Mitra',
    ayat: [
      '(1) Mitra wajib memberikan data yang benar, menyediakan Lot sesuai jumlah dan mutu yang dinyatakan, dan memenuhi kesepakatan Pesanan yang telah dibuat.',
      '(2) Mitra wajib menjaga komunikasi yang baik, memberi kabar apabila terdapat kendala pengiriman atau pembayaran, dan menyimpan bukti transaksi yang dimilikinya.',
      '(3) Mitra wajib mematuhi peraturan perundang-undangan yang berlaku dalam menjalankan usahanya.',
    ],
  },
  {
    judul: 'Larangan dan Penghentian Kemitraan',
    ayat: [
      '(1) Mitra dilarang memalsukan data, hasil timbang, foto, atau bukti lain; menggunakan akun atau data Mitra lain tanpa izin; serta menggunakan Saudagro untuk penipuan atau perbuatan yang melanggar hukum.',
      '(2) Pelanggaran terhadap Syarat dan Ketentuan ini dapat mengakibatkan pendaftaran, Pesanan, atau kemitraan dihentikan setelah diperiksa berdasarkan bukti yang ada.',
      '(3) Penghentian kemitraan tidak menghapus kewajiban yang telah timbul dari Pesanan yang sudah disepakati, termasuk penyelesaian Dana dan Sengketa yang sedang berjalan.',
    ],
  },
  {
    judul: 'Penyelesaian Sengketa',
    ayat: [
      '(1) Perselisihan diselesaikan terlebih dahulu secara musyawarah berdasarkan catatan Pesanan, hasil timbang, foto, dan bukti Serah Terima.',
      '(2) Apabila musyawarah tidak mencapai kesepakatan, Sengketa diputuskan oleh Ketua Saudagro maksimal 7 (tujuh) hari sejak Sengketa diterima lengkap dengan buktinya.',
      '(3) Selama Sengketa berjalan, Dana Pesanan yang disengketakan ditahan dan mengikuti putusan Sengketa.',
      '(4) Syarat dan Ketentuan ini tunduk pada hukum Republik Indonesia.',
    ],
  },
  {
    judul: 'Perubahan Syarat dan Ketentuan',
    ayat: [
      '(1) Saudagro dapat mengubah Syarat dan Ketentuan ini dari waktu ke waktu. Perubahan diumumkan melalui situs ini atau WhatsApp admin sebelum berlaku untuk Pesanan baru, disertai tanggal berlaku dan nomor versi.',
      '(2) Pesanan yang telah disepakati mengikuti kesepakatan pada saat Pesanan tersebut dibuat, kecuali kedua pihak menyetujui perubahan.',
    ],
  },
];

const PRIVASI: LegalPasal[] = [
  {
    judul: 'Definisi dan Pengendali Data Pribadi',
    ayat: [
      '(1) Kebijakan Privasi ini menjelaskan bagaimana Saudagro memproses Data Pribadi sesuai Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP).',
      '(2) Pengendali Data Pribadi adalah Saudagro, kemitraan rantai pasok petani jagung dan peternak ayam petelur yang dimulai di Sigi dan Palu, Sulawesi Tengah. Saudagro menentukan tujuan dan kendali pemrosesan Data Pribadi Mitra.',
      '(3) Subjek Data Pribadi adalah orang perseorangan yang datanya diproses, termasuk petani, pengurus kelompok tani, dan peternak yang mendaftar atau menjadi Mitra.',
      '(4) Pemrosesan meliputi pengumpulan, pencatatan, penyimpanan, penggunaan, pengungkapan, dan penghapusan Data Pribadi.',
    ],
  },
  {
    judul: 'Data Pribadi yang Diproses',
    ayat: [
      '(1) Data pendaftaran: nama atau nama kelompok, peran Mitra, alamat email, nomor HP/WhatsApp, kabupaten/kota, kecamatan, dan desa bila diisi.',
      '(2) Data usaha: perkiraan luas lahan dan panen bagi petani, jumlah ayam petelur dan kebutuhan jagung bagi peternak, serta catatan yang Mitra tulis sendiri.',
      '(3) Data kemitraan: Lot jagung, Pesanan, harga yang disepakati, catatan Serah Terima, hasil timbang, foto bukti, status Dana, dan bukti Sengketa bila ada.',
      '(4) Saudagro tidak meminta data pribadi yang bersifat spesifik, seperti data kesehatan, biometrik, atau data anak, untuk menjalankan kemitraan ini. Mitra diminta tidak mengirim data tersebut melalui formulir atau pesan kemitraan.',
    ],
  },
  {
    judul: 'Tujuan dan Dasar Pemrosesan',
    ayat: [
      '(1) Data Pribadi diproses untuk tujuan yang jelas dan terbatas: verifikasi pendaftaran, masuk akun dengan kode OTP ke email, koordinasi Pesanan dan Serah Terima, pencatatan harga dan Dana, pembelian pakan kolektif, kelas gratis, pengingat dan pengumuman kemitraan, serta penyelesaian Sengketa.',
      '(2) Dasar pemrosesan utama adalah pelaksanaan kesepakatan kemitraan antara Mitra dan Saudagro, termasuk langkah sebelum kesepakatan atas permintaan calon Mitra.',
      '(3) Untuk pemrosesan di luar pelaksanaan kesepakatan, Saudagro meminta persetujuan yang sah dan eksplisit terlebih dahulu, dan persetujuan tersebut dapat ditarik kembali.',
      '(4) Pemrosesan juga dapat dilakukan untuk memenuhi kewajiban hukum atau kepentingan sah yang seimbang dengan hak Subjek Data Pribadi, sesuai UU PDP.',
      '(5) Nomor WhatsApp digunakan untuk menghubungi Mitra mengenai pendaftaran, Pesanan, pengingat, dan pengumuman kemitraan, bukan untuk penawaran pihak ketiga.',
    ],
  },
  {
    judul: 'Penerima dan Pengungkapan Data',
    ayat: [
      '(1) Data Mitra hanya diakses tim Saudagro yang memerlukannya untuk menjalankan kemitraan, sesuai peran masing-masing.',
      '(2) Mitra lawan transaksi hanya menerima data yang perlu untuk Pesanan bersama, misalnya nama, lokasi umum, jumlah Lot, dan catatan Serah Terima.',
      '(3) Bukti Sengketa hanya dilihat pihak yang bersengketa dan Ketua yang memutuskan.',
      '(4) Saudagro menggunakan penyedia layanan teknis untuk menjalankan situs dan penyimpanan data, antara lain penyedia hosting dan basis data, yang memproses data atas nama dan instruksi Saudagro.',
      '(5) Saudagro tidak menjual Data Pribadi Mitra. Data hanya diungkapkan kepada pihak lain apabila Mitra menyetujui, apabila perlu untuk melaksanakan kesepakatan kemitraan, atau apabila diwajibkan oleh hukum.',
    ],
  },
  {
    judul: 'Penyimpanan dan Retensi',
    ayat: [
      '(1) Data Pribadi disimpan selama kemitraan berjalan dan selama masih diperlukan untuk tujuan pemrosesannya.',
      '(2) Catatan transaksi, harga, Dana, dan Sengketa disimpan selama kewajiban kemitraan dan penyelesaian perselisihan masih berjalan, agar dapat diperiksa kembali oleh para pihak.',
      '(3) Apabila tujuan pemrosesan telah tercapai dan tidak ada kewajiban hukum atau penyelesaian kewajiban yang mengharuskan penyimpanan, data dihapus atau dimusnahkan dengan cara yang aman.',
      '(4) Data pendaftaran yang tidak berlanjut menjadi kemitraan aktif dapat dihapus atas permintaan calon Mitra, kecuali terdapat kewajiban hukum untuk menyimpannya.',
    ],
  },
  {
    judul: 'Keamanan Data',
    ayat: [
      '(1) Saudagro menerapkan langkah teknis dan organisatoris yang wajar untuk melindungi Data Pribadi dari akses, pengungkapan, perubahan, atau pemusnahan yang tidak sah, antara lain pembatasan akses berdasarkan peran, verifikasi masuk dengan kode OTP, dan pencatatan aktivitas penting.',
      '(2) Mitra wajib menjaga kerahasiaan kode masuk dan perangkat yang digunakan, serta segera memberi tahu admin apabila mengetahui atau mencurigai akses yang tidak sah atas akunnya.',
      '(3) Apabila terjadi kegagalan pelindungan Data Pribadi, Saudagro memberitahukan Subjek Data Pribadi yang terdampak dan lembaga yang berwenang secara tertulis paling lambat 3 × 24 jam sejak kegagalan diketahui, sesuai UU PDP.',
    ],
  },
  {
    judul: 'Hak Subjek Data Pribadi',
    ayat: [
      '(1) Subjek Data Pribadi berhak memperoleh informasi tentang kejelasan identitas pengendali, dasar kepentingan hukum, tujuan permintaan dan penggunaan data, serta akuntabilitas pihak yang meminta data.',
      '(2) Subjek Data Pribadi berhak mengakses dan memperoleh salinan datanya, serta melengkapi, memperbarui, dan memperbaiki kesalahan atau ketidakakuratan data.',
      '(3) Subjek Data Pribadi berhak mengakhiri pemrosesan, menghapus, dan memusnahkan datanya, serta menarik kembali persetujuan yang pernah diberikan, sepanjang tidak bertentangan dengan kewajiban hukum dan penyelesaian kewajiban kemitraan yang masih berjalan.',
      '(4) Subjek Data Pribadi berhak mengajukan keberatan atas tindakan pengambilan keputusan yang hanya didasarkan pada pemrosesan otomatis yang menimbulkan akibat hukum atau dampak signifikan, serta berhak atas portabilitas data dalam format yang lazim digunakan, sesuai ketentuan UU PDP.',
      '(5) Permintaan pelaksanaan hak disampaikan melalui kontak pada Pasal terakhir kebijakan ini. Saudagro menindaklanjuti permintaan yang terverifikasi paling lambat 3 × 24 jam, atau memberi tahu apabila diperlukan pemeriksaan lebih lanjut sesuai ketentuan yang berlaku.',
    ],
  },
  {
    judul: 'Transfer Data',
    ayat: [
      '(1) Saudagro tidak mentransfer Data Pribadi Mitra ke luar wilayah Indonesia sebagai bagian dari layanan kemitraan ini.',
      '(2) Apabila di kemudian hari transfer data ke luar wilayah Indonesia diperlukan, misalnya karena penyedia layanan teknis, transfer dilakukan sesuai ketentuan UU PDP mengenai tingkat pelindungan yang setara atau memadai, persetujuan, dan perjanjian yang mengikat.',
    ],
  },
  {
    judul: 'Perubahan Kebijakan Privasi',
    ayat: [
      '(1) Kebijakan Privasi ini dapat diperbarui dari waktu ke waktu. Perubahan diumumkan melalui situs ini atau WhatsApp admin, disertai tanggal berlaku dan nomor versi.',
      '(2) Pemrosesan yang telah dilakukan sebelum perubahan tetap tunduk pada kebijakan yang berlaku pada saat pemrosesan tersebut, kecuali ditentukan lain oleh hukum.',
    ],
  },
];

export const LegalPage: React.FC<LegalPageProps> = ({ kind, onNavigate }) => {
  const isSyarat = kind === 'syarat';
  const sections = isSyarat ? SYARAT : PRIVASI;
  const path = isSyarat ? '/syarat-ketentuan' : '/privasi';
  const waLink = `https://wa.me/${ADMIN_WA_NUMBER}?text=${encodeURIComponent(
    isSyarat
      ? 'Halo Admin Saudagro, saya mau bertanya soal Syarat dan Ketentuan kemitraan.'
      : 'Halo Admin Saudagro, saya mau bertanya soal data dan privasi mitra.'
  )}`;

  return (
    <div className="page-shell tt-page legal-page">
      <SiteHeader currentPath={path} onNavigate={onNavigate} showLogin />
      <main className="legal-main">
        <section className="legal-hero">
          <p className="tt-eyebrow tt-eyebrow-left">
            {isSyarat ? 'Aturan Kemitraan' : 'Data Mitra'}
          </p>
          <h1>{isSyarat ? 'Syarat dan Ketentuan' : 'Kebijakan Privasi'}</h1>
          <p className="legal-intro">
            {isSyarat
              ? 'Aturan main kemitraan Saudagro, ditulis dengan bahasa yang jelas supaya petani dan peternak dapat memeriksanya sebelum mendaftar.'
              : 'Bagaimana Saudagro memproses data pribadi mitra sesuai Undang-Undang Pelindungan Data Pribadi, ditulis dengan bahasa yang jelas.'}
          </p>
          <p className="legal-updated">
            {VERSI} · Berlaku sejak {TANGGAL_BERLAKU}
          </p>
        </section>

        <div className="legal-layout">
          <nav className="legal-toc" aria-label="Daftar isi">
            <strong>Daftar isi</strong>
            {sections.map((section, index) => (
              <a key={section.judul} href={`#pasal-${index + 1}`}>
                Pasal {index + 1} · {section.judul}
              </a>
            ))}
            <a href="#kontak-admin">
              Pasal {sections.length + 1} · Kontak
            </a>
          </nav>

          <div className="legal-sections">
            {sections.map((section, index) => (
              <section
                key={section.judul}
                id={`pasal-${index + 1}`}
                className="legal-section"
              >
                <span className="legal-number" aria-hidden="true">
                  {index + 1}
                </span>
                <div>
                  <h2>
                    Pasal {index + 1}
                    <span className="legal-pasal-title">{section.judul}</span>
                  </h2>
                  {section.ayat.map((paragraph) =>
                    paragraph.startsWith('• ') ? (
                      <p key={paragraph} className="legal-butir">
                        {paragraph}
                      </p>
                    ) : (
                      <p key={paragraph}>{paragraph}</p>
                    )
                  )}
                </div>
              </section>
            ))}

            <section id="kontak-admin" className="legal-section legal-contact">
              <span className="legal-number" aria-hidden="true">
                {sections.length + 1}
              </span>
              <div>
                <h2>
                  Pasal {sections.length + 1}
                  <span className="legal-pasal-title">Kontak</span>
                </h2>
                <p>
                  Pertanyaan, permintaan pelaksanaan hak atas data pribadi,
                  dan pengaduan mengenai{' '}
                  {isSyarat ? 'aturan kemitraan' : 'pemrosesan data pribadi'}{' '}
                  dapat disampaikan kepada admin Saudagro melalui WhatsApp di{' '}
                  <strong>+62 853-4072-5481</strong>. Permintaan yang
                  terverifikasi ditindaklanjuti paling lambat 3 × 24 jam.
                </p>
                <div className="legal-actions">
                  <a
                    className="btn-primary legal-wa"
                    href={waLink}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MessageCircle size={18} aria-hidden="true" />
                    Tanya admin
                  </a>
                  <button
                    type="button"
                    className="legal-other"
                    onClick={() =>
                      onNavigate(isSyarat ? '/privasi' : '/syarat-ketentuan')
                    }
                  >
                    {isSyarat ? (
                      <ShieldCheck size={18} aria-hidden="true" />
                    ) : (
                      <Scale size={18} aria-hidden="true" />
                    )}
                    Baca {isSyarat ? 'Kebijakan Privasi' : 'Syarat dan Ketentuan'}
                    <ArrowRight size={17} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </section>

            <p className="legal-footnote">
              Catatan: dokumen ini adalah draf operasional {VERSI.toLowerCase()}{' '}
              dan perlu ditinjau penasihat hukum sebelum transaksi nyata
              dijalankan.
            </p>
          </div>
        </div>
      </main>
      <SiteFooter onNavigate={onNavigate} />
    </div>
  );
};
