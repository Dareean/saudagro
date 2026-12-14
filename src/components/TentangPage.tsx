import React from 'react';
import {
  ArrowRight,
  Check,
  Egg,
  GraduationCap,
  HandCoins,
  ReceiptText,
  Scale,
} from 'lucide-react';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';

interface TentangPageProps {
  onNavigate: (to: string) => void;
}

// Foto stok Pexels yang sama dengan landing, berlabel ilustrasi di caption.
// Akan diganti foto petani dan kandang mitra asli.
const PHOTO = {
  field:
    'https://images.pexels.com/photos/8411350/pexels-photo-8411350.jpeg?auto=compress&cs=tinysrgb&w=1600',
  cob: 'https://images.pexels.com/photos/37924359/pexels-photo-37924359.jpeg?auto=compress&cs=tinysrgb&w=900',
  hen: 'https://images.pexels.com/photos/2255459/pexels-photo-2255459.jpeg?auto=compress&cs=tinysrgb&w=900',
};

const PILAR = [
  {
    icon: ReceiptText,
    judul: 'Harga Terbuka',
    isi: 'Harga petani, margin, dan harga peternak tampil terpisah di setiap pesanan.',
  },
  {
    icon: HandCoins,
    judul: 'Dana Tercatat',
    isi: 'Dana peternak tercatat sejak pesanan dibuat dan rilis ke petani 3 hari setelah serah terima.',
  },
  {
    icon: Egg,
    judul: 'Mutu Telur',
    isi: 'Perputaran stok telur mitra maksimal 7 hari sejak produksi, dicatat apa adanya.',
  },
  {
    icon: GraduationCap,
    judul: 'Kelas Gratis',
    isi: 'Kelas teknis dan konsultasi bulanan untuk petani dan peternak, tanpa biaya.',
  },
  {
    icon: Scale,
    judul: 'Kemitraan Adil',
    isi: 'Margin kami dibatasi maksimal 5 persen, dan sengketa diputuskan ketua maksimal 7 hari.',
  },
];

const Wave: React.FC<{ flip?: boolean; className?: string }> = ({
  flip,
  className,
}) => (
  <svg
    className={className}
    viewBox="0 0 1440 90"
    preserveAspectRatio="none"
    aria-hidden="true"
    style={flip ? { transform: 'scaleY(-1)' } : undefined}
  >
    <path d="M0,90 L0,58 Q180,6 360,44 T720,52 T1080,34 T1440,56 L1440,90 Z" />
  </svg>
);

const LeafAccent: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    className={className}
    viewBox="0 0 220 160"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.4"
    aria-hidden="true"
  >
    <path d="M14 146 C60 96 128 44 206 14" />
    <path d="M52 108 C34 104 22 90 20 72 C38 76 50 90 52 108 Z" />
    <path d="M92 76 C76 66 70 48 74 30 C90 40 96 58 92 76 Z" />
    <path d="M134 48 C122 34 120 16 128 2 C140 16 142 34 134 48 Z" />
    <path d="M66 122 C58 140 42 150 24 150 C32 134 48 124 66 122 Z" />
    <path d="M110 90 C104 108 90 120 72 122 C78 104 92 92 110 90 Z" />
  </svg>
);

export const TentangPage: React.FC<TentangPageProps> = ({ onNavigate }) => (
  <div className="page-shell tt-page">
    <SiteHeader currentPath="/tentang" onNavigate={onNavigate} showLogin />
    <main>
      {/* Band foto lebar, tepi gelombang atas dan bawah */}
      <section className="tt-band" aria-label="Ladang jagung">
        <Wave flip className="tt-wave tt-wave-top" />
        <img src={PHOTO.field} alt="Ladang jagung" />
        <Wave className="tt-wave tt-wave-bottom" />
      </section>
      <p className="tt-caption tt-caption-band">
        Foto ilustrasi ladang jagung, akan diganti foto lahan mitra.
      </p>

      {/* Misi dan nilai: pilar berikon garis */}
      <section className="tt-section tt-misi">
        <p className="tt-eyebrow">Misi dan Nilai</p>
        <h1 className="tt-title">Pilar kemitraan Saudagro</h1>
        <div className="tt-pilar">
          {PILAR.map((p) => (
            <article key={p.judul} className="tt-pilar-item">
              <p.icon size={40} strokeWidth={1.3} aria-hidden="true" />
              <h2>{p.judul}</h2>
              <p>{p.isi}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Tentang kami: teks kiri, foto blob kanan */}
      <section className="tt-section tt-split">
        <div className="tt-split-text">
          <p className="tt-eyebrow tt-eyebrow-left">Tentang Kami</p>
          <h2 className="tt-heading">
            Jagung dari ladang petani, sampai ke kandang peternak
          </h2>
          <p>
            Saudagro mempertemukan petani jagung dan peternak ayam petelur
            dari berbagai wilayah dalam satu kemitraan rantai pasok. Petani
            mendaftarkan lot jagung yang siap panen, peternak mengajukan
            kebutuhan pakannya, dan tim Saudagro mengoordinasikan pengiriman
            serta serah terimanya dengan catatan timbang dan foto.
          </p>
          <p>
            Kami membatasi margin maksimal 5 persen dan menampilkannya
            terpisah di setiap pesanan, supaya kedua pihak bisa memeriksa
            sendiri keadilan harganya. Saat ini Saudagro berjalan sebagai
            uji coba terbatas Tahap 1 yang dimulai di Sigi dan Palu.
            Sigi dan Palu adalah wilayah awal, bukan batas kemitraan:
            petani dan peternak dari wilayah lain dapat mendaftar, dan
            pengaktifannya mengikuti verifikasi serta kesiapan rute.
          </p>
        </div>
        <figure className="tt-blob-wrap">
          <LeafAccent className="tt-leaf tt-leaf-right" />
          <img
            className="tt-blob tt-blob-a"
            src={PHOTO.cob}
            alt="Tongkol jagung"
            loading="lazy"
          />
          <figcaption>Foto ilustrasi, akan diganti foto panen mitra.</figcaption>
        </figure>
      </section>

      {/* Kemitraan: foto blob kiri, teks kanan dengan daftar centang */}
      <section className="tt-section tt-split tt-split-reverse">
        <figure className="tt-blob-wrap">
          <LeafAccent className="tt-leaf tt-leaf-left" />
          <img
            className="tt-blob tt-blob-b"
            src={PHOTO.hen}
            alt="Ayam petelur"
            loading="lazy"
          />
          <figcaption>Foto ilustrasi, akan diganti foto kandang mitra.</figcaption>
        </figure>
        <div className="tt-split-text">
          <p className="tt-eyebrow tt-eyebrow-left">Kemitraan</p>
          <h2 className="tt-heading">Aturan main yang bisa diperiksa</h2>
          <p>
            Setiap kemitraan di Saudagro berjalan dengan aturan yang sama
            untuk petani dan peternak:
          </p>
          <ul className="tt-checks">
            <li>
              <span>
                <Check size={14} aria-hidden="true" />
              </span>
              Transparansi harga tiga angka: harga petani, margin maksimal 5
              persen, dan harga yang dibayar peternak.
            </li>
            <li>
              <span>
                <Check size={14} aria-hidden="true" />
              </span>
              Dana rilis ke petani 3 hari setelah serah terima tercatat,
              dengan pengingat di hari kedua.
            </li>
            <li>
              <span>
                <Check size={14} aria-hidden="true" />
              </span>
              Sengketa diputuskan ketua maksimal 7 hari, berdasarkan bukti
              timbang, foto, dan catatan serah terima.
            </li>
          </ul>
          <p>
            Di luar transaksi, anggota juga mengikuti pembelian pakan kolektif
            dan kelas gratis bulanan, supaya mutu jagung dan mutu telur
            sama-sama naik.
          </p>
          <button
            type="button"
            className="btn-primary tt-cta"
            onClick={() => onNavigate('/daftar')}
          >
            Daftar sebagai Mitra
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        </div>
      </section>
    </main>
    <SiteFooter onNavigate={onNavigate} />
  </div>
);
