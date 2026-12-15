import React, { useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Boxes,
  CalendarCheck,
  ClipboardList,
  Home,
  Bell,
  LayoutDashboard,
  LogOut,
  Package,
  Scale,
  Search,
  ShieldCheck,
  ShoppingBasket,
  Tag,
  Truck,
  UserCheck,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export interface DashboardNavItem {
  path: string;
  label: string;
  /** Jumlah antrean menunggu di menu ini, tampil sebagai lencana. */
  badge?: number;
}

/** Satu daftar menu per peran, dipakai semua halaman dashboard. */
export const ADMIN_NAV: DashboardNavItem[] = [
  { path: '/admin', label: 'Ringkasan' },
  { path: '/admin/konsolidasi', label: 'Papan Konsolidasi' },
  { path: '/admin/verifikasi', label: 'Verifikasi Mitra' },
  { path: '/admin/dana', label: 'Monitor Dana' },
  { path: '/admin/harga', label: 'Harga Referensi' },
  { path: '/admin/indikator', label: 'Indikator' },
  { path: '/sengketa', label: 'Sengketa' },
];
export const TANI_NAV: DashboardNavItem[] = [
  { path: '/tani', label: 'Ringkasan' },
  { path: '/tani/lot', label: 'Kelola Lot' },
  { path: '/tani/pesanan', label: 'Pesanan Masuk' },
  { path: '/tani/dana', label: 'Dana & Margin' },
  { path: '/sengketa', label: 'Sengketa' },
];
export const PETERNAK_NAV: DashboardNavItem[] = [
  { path: '/peternak', label: 'Ringkasan' },
  { path: '/peternak/komitmen', label: 'Komitmen' },
  { path: '/peternak/katalog', label: 'Katalog Lot' },
  { path: '/sengketa', label: 'Sengketa' },
];
export function navForRole(jenis: string | undefined): DashboardNavItem[] {
  if (jenis === 'admin') return ADMIN_NAV;
  if (jenis === 'peternak') return PETERNAK_NAV;
  return TANI_NAV;
}

interface DashboardLayoutProps {
  currentPath: string;
  navItems: DashboardNavItem[];
  roleLabel: string;
  onNavigate: (to: string) => void;
  children: React.ReactNode;
}

/** Ikon menu ditentukan dari tujuan, supaya menu tiap peran konsisten. */
function iconFor(path: string): LucideIcon {
  if (path.includes('konsolidasi')) return Boxes;
  if (path.includes('verifikasi')) return UserCheck;
  if (path.includes('dana')) return Wallet;
  if (path.includes('harga')) return Tag;
  if (path.includes('indikator')) return BarChart3;
  if (path.includes('sengketa')) return Scale;
  if (path.includes('lot')) return Package;
  if (path.includes('pesanan')) return Truck;
  if (path.includes('komitmen')) return CalendarCheck;
  if (path.includes('katalog')) return ShoppingBasket;
  if (path.includes('kelas')) return ClipboardList;
  return LayoutDashboard;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  currentPath,
  navItems,
  roleLabel,
  onNavigate,
  children,
}) => {
  const { mitra, signOut } = useAuth();
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const activeItem =
    navItems.find((i) => i.path === currentPath) ?? navItems[0];
  const today = useMemo(
    () =>
      new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'Asia/Makassar',
      }).format(new Date()),
    []
  );
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return navItems;
    return navItems.filter((i) => i.label.toLowerCase().includes(q));
  }, [query, navItems]);

  const go = (to: string) => {
    setQuery('');
    setSearchOpen(false);
    onNavigate(to);
  };

  const handleSignOut = async () => {
    await signOut();
    onNavigate('/masuk');
  };

  const navLink = (item: DashboardNavItem, bottom = false) => {
    const Icon = iconFor(item.path);
    const isActive = currentPath === item.path;
    return (
      <a
        key={`${bottom ? 'b' : 's'}-${item.path}`}
        href={item.path}
        aria-current={isActive ? 'page' : undefined}
        className={`${bottom ? 'dash-bottom-link' : 'dash-side-link'}${isActive ? ' active' : ''}`}
        onClick={(e) => {
          e.preventDefault();
          go(item.path);
        }}
      >
        <Icon size={bottom ? 20 : 18} aria-hidden="true" />
        <span>{item.label}</span>
        {!!item.badge && item.badge > 0 && (
          <span className="dash-nav-badge" aria-label={`${item.badge} menunggu`}>{item.badge}</span>
        )}
      </a>
    );
  };

  return (
    <div className="dash-app">
      <aside className="dash-sidebar" aria-label="Navigasi dashboard">
        <a
          href="/"
          className="dash-side-brand"
          onClick={(e) => {
            e.preventDefault();
            go('/');
          }}
        >
          <img src="/logo/02-secondary-horizontal.png" alt="Saudagro" />
        </a>
        <p className="dash-side-role">{roleLabel}</p>
        <nav className="dash-side-nav">{navItems.map((i) => navLink(i))}</nav>
        <div className="dash-side-foot">
          <a
            href="/"
            className="dash-side-link"
            onClick={(e) => {
              e.preventDefault();
              go('/');
            }}
          >
            <Home size={18} aria-hidden="true" />
            <span>Ke beranda</span>
          </a>
          {mitra && (
            <div className="dash-side-user">
              <span className="dash-avatar" aria-hidden="true">
                {initials(mitra.nama)}
              </span>
              <span className="dash-side-user-text">
                <strong>{mitra.nama}</strong>
                <small>{roleLabel}</small>
              </span>
            </div>
          )}
          <button type="button" className="dash-side-signout" onClick={handleSignOut}>
            <LogOut size={17} aria-hidden="true" />
            Keluar
          </button>
        </div>
      </aside>

      <div className="dash-content">
        <header className="dash-topbar">
          <div className="dash-topbar-title">
            <strong>{activeItem?.label ?? 'Dashboard'}</strong>
            <span>{today} WITA</span>
          </div>

          <div className="dash-search">
            <Search size={17} aria-hidden="true" />
            <input
              ref={searchRef}
              type="search"
              value={query}
              placeholder="Cari menu…"
              aria-label="Cari menu dashboard"
              onFocus={() => setSearchOpen(true)}
              onBlur={() => window.setTimeout(() => setSearchOpen(false), 150)}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && results[0]) go(results[0].path);
                if (e.key === 'Escape') {
                  setQuery('');
                  setSearchOpen(false);
                  searchRef.current?.blur();
                }
              }}
            />
            {searchOpen && (
              <div className="dash-search-results" role="listbox" aria-label="Hasil pencarian menu">
                {results.length === 0 ? (
                  <p>Tidak ada menu yang cocok. Coba kata lain.</p>
                ) : (
                  results.map((item) => {
                    const Icon = iconFor(item.path);
                    return (
                      <button key={item.path} type="button" onClick={() => go(item.path)}>
                        <Icon size={16} aria-hidden="true" />
                        {item.label}
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>


          <div className="dash-bell">
            <button
              type="button"
              className="dash-bell-btn"
              aria-label={`Notifikasi antrean, ${navItems.reduce((a, i) => a + (i.badge ?? 0), 0)} menunggu`}
              aria-expanded={bellOpen}
              onClick={() => setBellOpen((v) => !v)}
            >
              <Bell size={19} aria-hidden="true" />
              {navItems.some((i) => (i.badge ?? 0) > 0) && (
                <span className="dash-bell-count">
                  {navItems.reduce((a, i) => a + (i.badge ?? 0), 0)}
                </span>
              )}
            </button>
            {bellOpen && (
              <div className="dash-bell-panel" role="menu" aria-label="Antrean menunggu">
                <strong>Antrean menunggu</strong>
                {navItems.filter((i) => (i.badge ?? 0) > 0).length === 0 ? (
                  <p>Tidak ada antrean. Semua beres.</p>
                ) : (
                  navItems
                    .filter((i) => (i.badge ?? 0) > 0)
                    .map((i) => (
                      <button key={i.path} type="button" onClick={() => { setBellOpen(false); go(i.path); }}>
                        <span>{i.label}</span>
                        <span className="dash-nav-badge">{i.badge}</span>
                      </button>
                    ))
                )}
              </div>
            )}
          </div>
          <div className="dash-topbar-user">
            <span className="dash-topbar-role">
              <ShieldCheck size={15} aria-hidden="true" />
              {roleLabel}
            </span>
            {mitra && (
              <span className="dash-avatar" aria-hidden="true" title={mitra.nama}>
                {initials(mitra.nama)}
              </span>
            )}
            <button type="button" className="dash-topbar-signout" aria-label="Keluar" onClick={handleSignOut}>
              <LogOut size={16} aria-hidden="true" />
              <span>Keluar</span>
            </button>
          </div>
        </header>

        <main className="dash-main">
          <div className="dash-container">{children}</div>
        </main>
      </div>

      <nav className="dash-bottomnav" aria-label="Navigasi dashboard">
        {navItems.map((i) => navLink(i, true))}
      </nav>
    </div>
  );
};
