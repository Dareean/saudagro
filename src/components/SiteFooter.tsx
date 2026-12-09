import React from 'react';
import { ArrowRight } from 'lucide-react';

interface SiteFooterProps {
  onNavigate: (to: string) => void;
}

export const SiteFooter: React.FC<SiteFooterProps> = ({ onNavigate }) => {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div>
          <p className="footer-brand">Saudagro Palu</p>
          <p className="footer-location">Palu, Sulawesi Tengah</p>
        </div>

        <a
          href="/daftar"
          className="footer-link"
          data-scroll-reveal
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/daftar');
          }}
        >
          Daftar sebagai Mitra
          <ArrowRight size={16} aria-hidden="true" />
        </a>
      </div>
    </footer>
  );
};
