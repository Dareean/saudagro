import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Menu, X } from 'lucide-react';
import { ScaleDial } from './ScaleDial';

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
  // Varian landing "Jarum Terbuka": bilah glass menempel di tepi atas,
  // logo + Masuk + Menu; setelah hero lewat, tengahnya timbangan mini
  // dan harga acuan, plus tombol Daftar hijau tua. Wadah .header-inner
  // tetap sama persis dengan halaman lain.
  variant?: 'jarum';
  pastHero?: boolean;
  hargaAcuan?: { label: string; farmerShare: number; marginShare: number } | null;
}

export const SiteHeader: React.FC<SiteHeaderProps> = ({
  currentPath,
  onNavigate,
  showLogin = false,
  tocItems,
  tocActiveId,
  tocVisible = false,
  variant,
  pastHero = false,
  hargaAcuan = null,
}) => {
  const jarum = variant === 'jarum';
  const [menuOpen, setMenuOpen] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);
  const tocRef = useRef<HTMLDivElement>(null);
  const tocCloseTimer = useRef<number | null>(null);
  const headerRef = useRef<HTMLElement>(null);

  // Morph navbar mengikuti scroll secara kontinu: --nav-p 0 di hero,
  // 1 setelah 420px; --toc-p membuka "Isi halaman" bertahap 520-740px
  // supaya menu tidak melompat saat item itu muncul. Nilai di-lerp tiap
  // frame menuju target scroll, jadi tidak ada langkah kasar di titik mana pun.
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const apply = () => {
        el.style.setProperty('--nav-p', clamp01(window.scrollY / 420).toFixed(3));
        el.style.setProperty('--toc-p', clamp01((window.scrollY - 520) / 220).toFixed(3));
      };
      apply();
      window.addEventListener('scroll', apply, { passive: true });
      return () => window.removeEventListener('scroll', apply);
    }
    let raf = 0;
    let navP = clamp01(window.scrollY / 420);
    let tocP = clamp01((window.scrollY - 520) / 220);
    const tick = () => {
      const navTarget = clamp01(window.scrollY / 420);
      const tocTarget = clamp01((window.scrollY - 520) / 220);
      navP += (navTarget - navP) * 0.16;
      tocP += (tocTarget - tocP) * 0.16;
      if (Math.abs(navTarget - navP) < 0.0005) navP = navTarget;
      if (Math.abs(tocTarget - tocP) < 0.0005) tocP = tocTarget;
      el.style.setProperty('--nav-p', navP.toFixed(4));
      el.style.setProperty('--toc-p', tocP.toFixed(4));
      raf = navP !== navTarget || tocP !== tocTarget ? requestAnimationFrame(tick) : 0;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(tick); };
    el.style.setProperty('--nav-p', navP.toFixed(4));
    el.style.setProperty('--toc-p', tocP.toFixed(4));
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
    <header ref={headerRef} className={`site-header${tocItems ? ' has-toc' : ''}${jarum ? ' jarum-header' : ''}${jarum && pastHero ? ' jarum-past-hero' : ''}`}>
      <div className="header-inner">
        <a
          href="/"
          className="brand-link"
          onClick={(e) => handleNavClick(e, '/')}
          aria-label="Beranda Saudagro"
        >
          {/* TODO: salin file logo Brand Kit v1 ke public/logo/ */}
          <img
            src="/logo/02-secondary-horizontal.png"
            alt="Saudagro"
            className="brand-logo"
          />
        </a>

        {jarum ? (
          <div className="jarum-header-center" aria-hidden={!pastHero}>
            {pastHero && hargaAcuan && (
              <>
                <ScaleDial mini farmerShare={hargaAcuan.farmerShare} marginShare={hargaAcuan.marginShare} label={`Timbangan mini harga acuan ${hargaAcuan.label}`} className="jarum-header-dial" />
                <span className="jarum-header-price">Harga acuan <strong>{hargaAcuan.label}</strong></span>
              </>
            )}
            {pastHero && !hargaAcuan && <span className="jarum-header-price">Harga minggu ini belum diumumkan</span>}
          </div>
        ) : (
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
            href="/tentang"
            className={`nav-link${currentPath === '/tentang' ? ' active' : ''}`}
            aria-current={currentPath === '/tentang' ? 'page' : undefined}
            onClick={(e) => handleNavClick(e, '/tentang')}
          >
            Tentang
          </a>
          <a
            href="/daftar"
            className={`nav-link${currentPath === '/daftar' ? ' active' : ''}`}
            aria-current={currentPath === '/daftar' ? 'page' : undefined}
            onClick={(e) => handleNavClick(e, '/daftar')}
          >
            Daftar
          </a>
          {tocItems && (
            <div
              className={`toc-dropdown${tocVisible ? ' toc-ready' : ''}`}
              ref={tocRef}
              onMouseEnter={() => {
                if (tocCloseTimer.current) window.clearTimeout(tocCloseTimer.current);
                setTocOpen(true);
              }}
              onMouseLeave={() => {
                // Jeda singkat: gerakan mouse yang sedikit meleset tidak
                // langsung menutup panel sebelum item diklik.
                tocCloseTimer.current = window.setTimeout(() => setTocOpen(false), 220);
              }}
            >
              <span className="toc-clip">
                <button
                  type="button"
                  className={`nav-link toc-toggle${tocOpen ? ' open' : ''}`}
                  aria-haspopup="true"
                  aria-expanded={tocOpen}
                  tabIndex={tocVisible ? 0 : -1}
                  onClick={() => setTocOpen((prev) => !prev)}
                >
                  Isi halaman
                  <ChevronDown size={15} aria-hidden="true" />
                </button>
              </span>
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
        )}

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
          {(!jarum || pastHero) && (
            <button
              type="button"
              className="btn-primary btn-header"
              onClick={() => {
                setMenuOpen(false);
                onNavigate('/daftar');
              }}
            >
              {jarum ? 'Daftar' : 'Daftar sebagai Mitra'}
            </button>
          )}

          <button
            type="button"
            className={`mobile-menu-btn${jarum ? ' jarum-menu-btn' : ''}`}
            aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
            {jarum && <span>Menu</span>}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className={`mobile-drawer${jarum ? ' jarum-drawer' : ''}`} aria-label="Menu navigasi">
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
            href="/tentang"
            className="nav-link"
            onClick={(e) => handleNavClick(e, '/tentang')}
          >
            Tentang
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
                  onClick={(e) => {
                    e.preventDefault();
                    setMenuOpen(false);
                    // Tunggu drawer tertutup dan layout stabil dulu, supaya
                    // tujuan scroll tidak meleset setinggi drawer.
                    window.setTimeout(() => onNavigate(`/#${item.id}`), 90);
                  }}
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
