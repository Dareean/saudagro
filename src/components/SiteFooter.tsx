import React from 'react';
import { ArrowRight, Egg, GraduationCap, HandCoins, MapPin, MessageCircle, ReceiptText, Sprout } from 'lucide-react';
import { ADMIN_WA_NUMBER } from '../lib/core';
import { ScaleDial } from './ScaleDial';

interface SiteFooterProps {
  onNavigate: (to: string) => void;
  // Varian landing "Jarum Terbuka": tepi atas busur lingkaran timbangan,
  // jarum kembali ke nol, harga acuan bertanggal. Halaman lain tetap
  // footer yang sama seperti sebelumnya.
  variant?: 'jarum';
  hargaAcuan?: { label: string } | null;
}

export const SiteFooter: React.FC<SiteFooterProps> = ({ onNavigate, variant, hargaAcuan = null }) => {
  const go = (to: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    onNavigate(to);
  };
  const waLink = `https://wa.me/${ADMIN_WA_NUMBER}?text=${encodeURIComponent('Halo Admin Saudagro, saya mau bertanya soal kemitraan.')}`;

  if (variant === 'jarum') {
    return (
      <footer className="site-footer sg-footer jarum-footer">
        <div className="container">
          <div className="jarum-footer-top">
            <figure className="jarum-footer-dial">
              <ScaleDial
                mini farmerShare={0} marginShare={0}
                label="Muka timbangan dengan jarum kembali ke nol, seperti timbangan dikosongkan setelah transaksi."
              />
              <figcaption>Jarum kembali ke nol setelah transaksi.</figcaption>
            </figure>
            <div className="jarum-footer-main">
              <span className="footer-logo-chip">
                <img src="/logo/02-secondary-horizontal.png" alt="Saudagro" />
              </span>
              <p>
                Kemitraan petani jagung dan peternak ayam petelur dari
                berbagai wilayah. Harga tiga angka terbuka, margin maksimal
                5 persen dari harga petani tampil terpisah di setiap pesanan.
              </p>
              <p className="jarum-footer-price">
                {hargaAcuan
                  ? <>Harga acuan: <strong>{hargaAcuan.label}</strong></>
                  : 'Harga acuan minggu ini belum diumumkan.'}
              </p>
              <p>
                Uji coba Tahap 1 dimulai di Sigi dan Palu sebagai wilayah
                awal, bukan batas kemitraan. Mitra dapat berasal dari
                wilayah lain.
              </p>
            </div>
            <nav className="sg-footer-col" aria-label="Jelajahi Saudagro">
              <h3>Jelajahi</h3>
              <a href="/" onClick={go('/')}>Beranda</a>
              <a href="/#cara-kerja" onClick={go('/#cara-kerja')}>Cara Kerja</a>
              <a href="/kelas" onClick={go('/kelas')}>Kelas Gratis</a>
              <a href="/tentang" onClick={go('/tentang')}>Tentang</a>
              <a href="/syarat-ketentuan" onClick={go('/syarat-ketentuan')}>Syarat dan Ketentuan</a>
              <a href="/privasi" onClick={go('/privasi')}>Kebijakan Privasi</a>
              <a href="/daftar" onClick={go('/daftar')}>Daftar</a>
              <a href="/masuk" onClick={go('/masuk')}>Masuk</a>
            </nav>
            <div className="sg-footer-col">
              <h3>Kontak</h3>
              <a href={waLink} target="_blank" rel="noreferrer">
                <MessageCircle size={16} aria-hidden="true" /> WhatsApp admin
                <span>+62 853-4072-5481</span>
              </a>
              <a href="/daftar" className="sg-footer-cta" onClick={go('/daftar')}>
                Daftar sebagai Mitra <ArrowRight size={17} aria-hidden="true" />
              </a>
            </div>
          </div>
          <div className="sg-footer-bottom">
            <span>© 2026 Saudagro</span>
            <span>
              <a href="/syarat-ketentuan" onClick={go('/syarat-ketentuan')}>Syarat dan Ketentuan</a>
              {' · '}
              <a href="/privasi" onClick={go('/privasi')}>Kebijakan Privasi</a>
            </span>
            <span>Harga petani, margin, dan harga peternak tampil terbuka.</span>
            <span>Foto ilustrasi, akan diganti foto mitra.</span>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="site-footer sg-footer">
      <svg className="sg-footer-wave" viewBox="0 0 1440 110" preserveAspectRatio="none" aria-hidden="true">
        <path className="sg-footer-wave-back" d="M0,110 L0,72 Q90,4 180,72 T360,72 T540,72 T720,72 T900,72 T1080,72 T1260,72 T1440,72 L1440,110 Z" />
        <path d="M0,110 L0,86 Q60,14 120,86 T240,86 T360,86 T480,86 T600,86 T720,86 T840,86 T960,86 T1080,86 T1200,86 T1320,86 T1440,86 L1440,110 Z" />
      </svg>
      <div className="container">
        <div className="sg-footer-top">
          <div className="sg-footer-brand">
            <span className="footer-logo-chip">
              <img src="/logo/02-secondary-horizontal.png" alt="Saudagro" />
            </span>
            <p>
              Kemitraan rantai pasok jagung antara petani jagung dan
              peternak ayam petelur dari berbagai wilayah. Harga tiga angka
              terbuka, margin maksimal
              5 persen tampil terpisah di setiap pesanan.
            </p>
            <a href="/daftar" className="sg-footer-cta" onClick={go('/daftar')}>
              Daftar sebagai Mitra <ArrowRight size={17} aria-hidden="true" />
            </a>
          </div>

          <nav className="sg-footer-col" aria-label="Jelajahi Saudagro">
            <h3>Jelajahi</h3>
            <a href="/" onClick={go('/')}>Beranda</a>
            <a href="/#cara-kerja" onClick={go('/#cara-kerja')}>Cara Kerja</a>
            <a href="/kelas" onClick={go('/kelas')}>Kelas Gratis</a>
            <a href="/tentang" onClick={go('/tentang')}>Tentang</a>
            <a href="/syarat-ketentuan" onClick={go('/syarat-ketentuan')}>Syarat dan Ketentuan</a>
            <a href="/privasi" onClick={go('/privasi')}>Kebijakan Privasi</a>
            <a href="/daftar" onClick={go('/daftar')}>Daftar</a>
            <a href="/masuk" onClick={go('/masuk')}>Masuk</a>
          </nav>

          <nav className="sg-footer-col" aria-label="Layanan kemitraan Saudagro">
            <h3>Layanan</h3>
            <a href="/#layanan" onClick={go('/#layanan')}><ReceiptText size={16} aria-hidden="true" /> Harga Tiga Angka</a>
            <a href="/#layanan" onClick={go('/#layanan')}><HandCoins size={16} aria-hidden="true" /> Dana Rilis 3 Hari</a>
            <a href="/#layanan" onClick={go('/#layanan')}><Egg size={16} aria-hidden="true" /> Mutu Telur 7 Hari</a>
            <a href="/kelas" onClick={go('/kelas')}><GraduationCap size={16} aria-hidden="true" /> Kelas Gratis Bulanan</a>
          </nav>

          <div className="sg-footer-col">
            <h3>Kontak</h3>
            <a href={waLink} target="_blank" rel="noreferrer">
              <MessageCircle size={16} aria-hidden="true" /> WhatsApp admin
              <span>+62 853-4072-5481</span>
            </a>
            <p><MapPin size={16} aria-hidden="true" /> Dimulai di Sigi dan Palu, Sulawesi Tengah. Mitra dapat berasal dari wilayah lain.</p>
            <p><Sprout size={16} aria-hidden="true" /> Uji coba terbatas Tahap 1, dimulai di Sigi dan Palu untuk petani jagung dan peternak ayam petelur.</p>
          </div>
        </div>

        <div className="sg-footer-bottom">
          <span>© 2026 Saudagro</span>
          <span>
            <a href="/syarat-ketentuan" onClick={go('/syarat-ketentuan')}>Syarat dan Ketentuan</a>
            {' · '}
            <a href="/privasi" onClick={go('/privasi')}>Kebijakan Privasi</a>
          </span>
          <span>Harga petani, margin, dan harga peternak tampil terbuka.</span>
          <span>Foto ilustrasi, akan diganti foto mitra.</span>
        </div>
      </div>
    </footer>
  );
};
