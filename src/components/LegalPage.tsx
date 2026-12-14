import React from 'react';
import { ArrowRight, MessageCircle, Scale, ShieldCheck } from 'lucide-react';
import { ADMIN_WA_NUMBER } from '../lib/core';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';

interface LegalSection {
  judul: string;
  isi: string[];
}

interface LegalPageProps {
  kind: 'syarat' | 'privasi';
  onNavigate: (to: string) => void;
}

const SYARAT: LegalSection[] = [
  {
    judul: 'Tentang uji coba Tahap 1',
    isi: [
      'Saudagro mempertemukan petani jagung dan peternak ayam petelur dari berbagai wilayah dalam satu kemitraan rantai pasok.',
      'Uji coba Tahap 1 dimulai di Sigi dan Palu sebagai wilayah awal, bukan batas kemitraan. Petani dan peternak dari wilayah lain dapat mendaftar; pengaktifan kemitraan mengikuti verifikasi data dan kesiapan rute pengiriman.',
      'Saat ini Saudagro berjalan sebagai uji coba terbatas Tahap 1. Layanan, jadwal, dan aturan dapat disesuaikan selama masa uji coba. Perubahan penting akan diumumkan kepada mitra.',
    ],
  },
  {
    judul: 'Pendaftaran dan verifikasi data',
    isi: [
      'Calon mitra mendaftar sebagai kelompok tani atau peternak ayam petelur dengan data yang benar dan lengkap.',
      'Tim Saudagro memeriksa kelengkapan data sebelum kemitraan aktif. Pendaftaran belum berarti kemitraan langsung aktif.',
      'Mitra wajib memberi tahu admin bila ada perubahan data, misalnya nomor WhatsApp, lokasi, atau kapasitas usaha.',
    ],
  },
  {
    judul: 'Harga tiga angka dan harga referensi',
    isi: [
      'Setiap pesanan menampilkan tiga angka secara terpisah: harga yang diterima petani, margin Saudagro, dan harga yang dibayar peternak.',
      'Margin Saudagro maksimal 5 persen dan tidak ditambahkan secara tersembunyi di luar angka yang tampil.',
      'Harga referensi jagung diperbarui mingguan dan menjadi acuan pembahasan harga. Harga akhir pesanan adalah harga yang disepakati kedua pihak sebelum pesanan berjalan.',
    ],
  },
  {
    judul: 'Pembelian pakan kolektif',
    isi: [
      'Mitra dapat mengikuti pembelian pakan kolektif dengan komposisi acuan 15 dedak : 35 konsentrat : 50 jagung.',
      'Komposisi, jumlah, dan harga pembelian kolektif dikonfirmasi sebelum pembelian dilakukan. Mitra hanya wajib membayar bagian yang sudah disepakatinya.',
    ],
  },
  {
    judul: 'Serah terima jagung',
    isi: [
      'Petani mendaftarkan lot jagung yang siap dikirim sesuai jumlah dan mutu yang dinyatakan. Peternak mengajukan kebutuhan jagungnya.',
      'Serah terima dicatat dengan hasil timbang dan foto. Catatan ini menjadi bukti bersama bila ada perbedaan jumlah atau mutu.',
      'Bila ada selisih saat serah terima, kedua pihak wajib menyampaikannya saat itu juga atau segera melalui admin, dengan bukti yang ada.',
    ],
  },
  {
    judul: 'Dana dan rilis 3 hari',
    isi: [
      'Dana pesanan dicatat sejak pesanan dibuat. Dana dirilis kepada petani 3 hari setelah serah terima tercatat, dengan pengingat pada hari kedua.',
      'Selama uji coba Tahap 1, dana dikelola sesuai kesepakatan kemitraan. Saudagro tidak menjanjikan layanan keuangan berizin, simpanan, pinjaman, atau imbal hasil.',
      'Bila ada sengketa aktif atas suatu pesanan, rilis dana pesanan tersebut dapat ditahan sampai sengketa diputuskan.',
    ],
  },
  {
    judul: 'Mutu telur 7 hari',
    isi: [
      'Peternak mitra menjaga perputaran stok telur maksimal 7 hari sejak produksi dan mencatatnya apa adanya.',
      'Aturan ini adalah aturan mutu kemitraan. Telur yang melewati batas tersebut tidak dinyatakan sebagai stok segar kemitraan.',
    ],
  },
  {
    judul: 'Kelas gratis bulanan',
    isi: [
      'Saudagro menyediakan kelas teknis dan konsultasi gratis bulanan untuk petani dan peternak mitra.',
      'Jadwal dan tema kelas diumumkan sebelumnya. Kelas bersifat pembinaan dan tidak menjamin hasil panen, produksi telur, atau pendapatan tertentu.',
    ],
  },
  {
    judul: 'Kewajiban mitra',
    isi: [
      'Mitra wajib memberikan data yang benar, menyediakan lot jagung sesuai jumlah dan mutu yang dinyatakan, serta memenuhi kesepakatan pesanan yang sudah dibuat.',
      'Mitra wajib menjaga komunikasi yang baik, memberi kabar bila ada kendala pengiriman atau pembayaran, dan menyimpan bukti transaksi yang dimilikinya.',
    ],
  },
  {
    judul: 'Larangan penyalahgunaan',
    isi: [
      'Mitra dilarang memalsukan data, timbang, foto, atau bukti lain; memakai akun atau data mitra lain tanpa izin; dan memakai Saudagro untuk penipuan atau perbuatan melanggar hukum.',
      'Pelanggaran dapat membuat pendaftaran, pesanan, atau kemitraan dihentikan setelah diperiksa berdasarkan bukti yang ada.',
    ],
  },
  {
    judul: 'Sengketa',
    isi: [
      'Perselisihan diselesaikan lebih dulu dengan musyawarah berdasarkan catatan pesanan, hasil timbang, foto, dan bukti serah terima.',
      'Bila belum selesai, sengketa diputuskan oleh ketua Saudagro maksimal 7 hari sejak sengketa diterima lengkap dengan buktinya.',
    ],
  },
  {
    judul: 'Perubahan syarat',
    isi: [
      'Syarat dan Ketentuan ini dapat berubah selama uji coba. Perubahan akan diumumkan melalui situs ini atau WhatsApp admin sebelum berlaku untuk pesanan baru.',
      'Pesanan yang sudah disepakati mengikuti kesepakatan pada saat pesanan tersebut dibuat, kecuali kedua pihak menyetujui perubahan.',
    ],
  },
];

const PRIVASI: LegalSection[] = [
  {
    judul: 'Data yang kami kumpulkan',
    isi: [
      'Data pendaftaran: nama atau nama kelompok, peran mitra, email, nomor HP/WhatsApp, kabupaten/kota, dan kecamatan.',
      'Data usaha: perkiraan luas lahan dan panen bagi petani, atau jumlah ayam petelur dan kebutuhan jagung bagi peternak, serta catatan yang mitra tulis sendiri.',
      'Data kemitraan: lot jagung, pesanan, harga yang disepakati, catatan serah terima, hasil timbang, foto bukti, status dana, dan bukti sengketa bila ada.',
    ],
  },
  {
    judul: 'Untuk apa data dipakai',
    isi: [
      'Data dipakai untuk verifikasi pendaftaran, login dengan kode OTP ke email, koordinasi pesanan dan serah terima, pencatatan harga dan dana, kelas gratis, serta penyelesaian sengketa.',
      'Nomor WhatsApp dipakai untuk menghubungi mitra soal pendaftaran, pesanan, pengingat, dan pengumuman kemitraan.',
    ],
  },
  {
    judul: 'Siapa yang dapat melihat data',
    isi: [
      'Data mitra hanya dilihat tim Saudagro yang memerlukannya untuk menjalankan kemitraan. Mitra lawan transaksi hanya menerima data yang perlu untuk pesanan bersama, misalnya nama, lokasi umum, jumlah lot, dan catatan serah terima.',
      'Bukti sengketa dilihat pihak yang bersengketa dan ketua yang memutuskan. Kami tidak menjual data mitra.',
      'Data hanya dibagikan ke pihak lain bila mitra menyetujui, bila perlu untuk menjalankan kesepakatan kemitraan, atau bila diwajibkan hukum.',
    ],
  },
  {
    judul: 'Koreksi dan pertanyaan data',
    isi: [
      'Mitra dapat meminta perbaikan data yang salah, menanyakan data apa yang tercatat, atau meminta penjelasan pemakaian datanya melalui WhatsApp admin.',
      'Sebagian catatan transaksi perlu tetap disimpan selama kemitraan dan penyelesaian kewajiban masih berjalan, supaya harga, dana, dan sengketa dapat diperiksa kembali.',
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
              : 'Data apa yang Saudagro kumpulkan, untuk apa dipakai, dan siapa yang dapat melihatnya.'}
          </p>
          <p className="legal-updated">
            Terakhir diperbarui: 14 Desember 2026 · Uji coba terbatas Tahap 1
            dimulai di Sigi dan Palu
          </p>
        </section>

        <div className="legal-layout">
          <nav className="legal-toc" aria-label="Isi halaman">
            <strong>Isi halaman</strong>
            {sections.map((section, index) => (
              <a key={section.judul} href={`#bagian-${index + 1}`}>
                {index + 1}. {section.judul}
              </a>
            ))}
            <a href="#kontak-admin">{sections.length + 1}. Kontak admin</a>
          </nav>

          <div className="legal-sections">
            {sections.map((section, index) => (
              <section
                key={section.judul}
                id={`bagian-${index + 1}`}
                className="legal-section"
              >
                <span className="legal-number" aria-hidden="true">
                  {index + 1}
                </span>
                <div>
                  <h2>{section.judul}</h2>
                  {section.isi.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              </section>
            ))}

            <section id="kontak-admin" className="legal-section legal-contact">
              <span className="legal-number" aria-hidden="true">
                {sections.length + 1}
              </span>
              <div>
                <h2>Kontak admin</h2>
                <p>
                  Pertanyaan soal {isSyarat ? 'aturan kemitraan' : 'data dan privasi'}{' '}
                  dapat disampaikan ke WhatsApp admin Saudagro di{' '}
                  <strong>+62 853-4072-5481</strong>.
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
                    {isSyarat ? <ShieldCheck size={18} aria-hidden="true" /> : <Scale size={18} aria-hidden="true" />}
                    Baca {isSyarat ? 'Kebijakan Privasi' : 'Syarat dan Ketentuan'}
                    <ArrowRight size={17} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </section>

            <p className="legal-footnote">
              Catatan: halaman ini adalah draf operasional untuk uji coba
              Tahap 1 dan perlu ditinjau penasihat hukum sebelum transaksi
              nyata dijalankan.
            </p>
          </div>
        </div>
      </main>
      <SiteFooter onNavigate={onNavigate} />
    </div>
  );
};
