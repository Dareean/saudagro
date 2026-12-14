import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Menu, X } from 'lucide-react';

export interface TocItem {
  id: string;
  label: string;
}

interface SiteHeaderProps {
  currentPath: string;
  onNavigate: (to: string) => void;
  showLogin?: boolean;
  // Daftar isi landing terintegrasi di navbar yang sama (dropdown
  // "Isi halaman"), bukan bar kedua. Hanya tampil setelah hero terlewati.
  tocItems?: TocItem[];
  tocActiveId?: string;
  tocVisible?: boolean;
}

export const SiteHeader: React.FC<SiteHeaderProps> = ({
  currentPath,
  onNavigate,
  showLogin = false,
  tocItems,
  tocActiveId,
  tocVisible = false,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);
  const tocRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);

  // Morph navbar mengikuti scroll: --nav-p 0 di hero, 1 setelah 260px.
  // CSS menginterpolasi lebar, radius, kepekatan glass, blur, dan bayangan.
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.style.setProperty('--nav-p', '1');
      return;
    }
    let raf = 0;
    const update = () => {
      const p = Math.min(1, Math.max(0, window.scrollY / 260));
      el.style.setProperty('--nav-p', p.toFixed(3));
      raf = 0;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); if (raf) cancelAnimationFrame(raf); };
  }, []);

  useEffect(() => {
    if (!tocVisible) setTocOpen(false);
  }, [tocVisible]);

  useEffect(() => {
    if (!tocOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (tocRef.current && !tocRef.current.contains(e.target as Node)) setTocOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setTocOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [tocOpen]);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, to: string) => {
    e.preventDefault();
    setMenuOpen(false);
    onNavigate(to);
  };

  return (
    <header ref={headerRef} className={`site-header${tocItems ? ' has-toc' : ''}`}>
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
          {tocItems && tocVisible && (
            <div
              className="toc-dropdown"
              ref={tocRef}
              onMouseEnter={() => setTocOpen(true)}
              onMouseLeave={() => setTocOpen(false)}
            >
              <button
                type="button"
                className={`nav-link toc-toggle${tocOpen ? ' open' : ''}`}
                aria-haspopup="true"
                aria-expanded={tocOpen}
                onClick={() => setTocOpen((prev) => !prev)}
              >
                Isi halaman
                <ChevronDown size={15} aria-hidden="true" />
              </button>
              <div
                className={`toc-panel${tocOpen ? ' open' : ''}`}
                role="menu"
                aria-label="Daftar isi halaman"
              >
                {tocItems.map((item) => (
                  <a
                    key={item.id}
                    href={`/#${item.id}`}
                    role="menuitem"
                    className={`toc-item${tocActiveId === item.id ? ' active' : ''}`}
                    aria-current={tocActiveId === item.id ? 'true' : undefined}
                    tabIndex={tocOpen ? 0 : -1}
                    onClick={(e) => {
                      setTocOpen(false);
                      handleNavClick(e, `/#${item.id}`);
                    }}
                  >
                    {item.label}
                  </a>
                ))}
              </div>
            </div>
          )}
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
          {tocItems && (
            <>
              <span className="mobile-toc-label">Isi halaman</span>
              {tocItems.map((item) => (
                <a
                  key={item.id}
                  href={`/#${item.id}`}
                  className={`nav-link mobile-toc-link${tocActiveId === item.id ? ' active' : ''}`}
                  aria-current={tocActiveId === item.id ? 'true' : undefined}
                  onClick={(e) => handleNavClick(e, `/#${item.id}`)}
                >
                  {item.label}
                </a>
              ))}
            </>
          )}
        </nav>
      )}
    </header>
  );
};
