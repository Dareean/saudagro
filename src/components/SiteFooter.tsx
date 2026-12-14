import React from 'react';
import { ArrowRight } from 'lucide-react';

interface SiteFooterProps {
  onNavigate: (to: string) => void;
}

export const SiteFooter: React.FC<SiteFooterProps> = ({ onNavigate }) => {
  const go = (to: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    onNavigate(to);
  };

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-inner">
          <div>
            <span className="footer-logo-chip">
              <img src="/logo/02-secondary-horizontal.png" alt="Saudagro Palu" />
            </span>
            <p className="footer-location">
              Rantai pasok jagung dari petani Sigi ke peternak ayam petelur di
              Palu, Sulawesi Tengah.
            </p>
          </div>

          <nav className="footer-nav" aria-label="Navigasi bawah">
            <a href="/" onClick={go('/')}>
              Beranda
            </a>
            <a href="/#cara-kerja" onClick={go('/#cara-kerja')}>
              Cara Kerja
            </a>
            <a href="/kelas" onClick={go('/kelas')}>
              Kelas Gratis
            </a>
            <a href="/masuk" onClick={go('/masuk')}>
              Masuk
            </a>
          </nav>

          <a href="/daftar" className="footer-link" onClick={go('/daftar')}>
            Daftar sebagai Mitra
            <ArrowRight size={17} aria-hidden="true" />
          </a>
        </div>

        <div className="footer-bottom">
          <span>Saudagro Palu</span>
          <span>Harga petani, margin, dan harga peternak tampil terbuka.</span>
        </div>
      </div>
    </footer>
  );
};
