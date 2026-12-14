import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';

interface SiteHeaderProps {
  currentPath: string;
  onNavigate: (to: string) => void;
  showLogin?: boolean;
}

export const SiteHeader: React.FC<SiteHeaderProps> = ({
  currentPath,
  onNavigate,
  showLogin = false,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, to: string) => {
    e.preventDefault();
    setMenuOpen(false);
    onNavigate(to);
  };

  return (
    <header className="site-header">
      <div className="container header-inner">
        <a
          href="/"
          className="brand-link"
          onClick={(e) => handleNavClick(e, '/')}
          aria-label="Beranda Saudagro Palu"
        >
          {/* TODO: salin file logo Brand Kit v1 ke public/logo/ */}
          <img
            src="/logo/02-secondary-horizontal.png"
            alt="Saudagro Palu"
            className="brand-logo"
          />
        </a>

        <nav className="header-nav" aria-label="Navigasi utama">
          <a
            href="/"
            className={`nav-link${currentPath === '/' ? ' active' : ''}`}
            aria-current={currentPath === '/' ? 'page' : undefined}
            onClick={(e) => handleNavClick(e, '/')}
          >
            Beranda
          </a>
          <a
            href="/#cara-kerja"
            className="nav-link"
            onClick={(e) => handleNavClick(e, '/#cara-kerja')}
          >
            Cara Kerja
          </a>
          <a
            href="/kelas"
            className={`nav-link${currentPath === '/kelas' ? ' active' : ''}`}
            aria-current={currentPath === '/kelas' ? 'page' : undefined}
            onClick={(e) => handleNavClick(e, '/kelas')}
          >
            Kelas Gratis
          </a>
          <a
            href="/daftar"
            className={`nav-link${currentPath === '/daftar' ? ' active' : ''}`}
            aria-current={currentPath === '/daftar' ? 'page' : undefined}
            onClick={(e) => handleNavClick(e, '/daftar')}
          >
            Daftar
          </a>
        </nav>

        <div className="header-actions">
          {showLogin && (
            <a
              href="/masuk"
              className="btn-header-login"
              onClick={(e) => handleNavClick(e, '/masuk')}
            >
              Masuk
            </a>
          )}
          <button
            type="button"
            className="btn-primary btn-header"
            onClick={() => {
              setMenuOpen(false);
              onNavigate('/daftar');
            }}
          >
            Daftar sebagai Mitra
          </button>

          <button
            type="button"
            className="mobile-menu-btn"
            aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="mobile-drawer" aria-label="Navigasi seluler">
          <a
            href="/"
            className="nav-link"
            onClick={(e) => handleNavClick(e, '/')}
          >
            Beranda
          </a>
          <a
            href="/#cara-kerja"
            className="nav-link"
            onClick={(e) => handleNavClick(e, '/#cara-kerja')}
          >
            Cara Kerja
          </a>
          <a
            href="/kelas"
            className="nav-link"
            onClick={(e) => handleNavClick(e, '/kelas')}
          >
            Kelas Gratis
          </a>
          <a
            href="/daftar"
            className="nav-link"
            onClick={(e) => handleNavClick(e, '/daftar')}
          >
            Daftar
          </a>
          {showLogin && (
            <a
              href="/masuk"
              className="nav-link"
              onClick={(e) => handleNavClick(e, '/masuk')}
            >
              Masuk
            </a>
          )}
        </nav>
      )}
    </header>
  );
};
