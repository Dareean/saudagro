import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3, Bell, Boxes, CalendarCheck, ClipboardList, Home, LayoutDashboard,
  LogOut, Package, Scale, Search, ShoppingBasket, Tag, Truck, UserCheck,
  UserRound, Wallet, type LucideIcon,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { cariIsiDashboard, type SearchData } from '../lib/search';
import { ConfirmDialog } from './DashKit';

export interface DashboardNavItem {
  path: string;
  label: string;
  badge?: number;
}

export const ADMIN_NAV: DashboardNavItem[] = [
  { path: '/admin', label: 'Ringkasan' },
  { path: '/admin/konsolidasi', label: 'Papan Konsolidasi' },
  { path: '/admin/verifikasi', label: 'Verifikasi Mitra' },
  { path: '/admin/dana', label: 'Monitor Dana' },
  { path: '/admin/harga', label: 'Harga Referensi' },
  { path: '/admin/indikator', label: 'Indikator' },
  { path: '/sengketa', label: 'Sengketa' },
  { path: '/profil', label: 'Profil' },
];
export const TANI_NAV: DashboardNavItem[] = [
  { path: '/tani', label: 'Ringkasan' },
  { path: '/tani/lot', label: 'Kelola Lot' },
  { path: '/tani/pesanan', label: 'Pesanan Masuk' },
  { path: '/tani/dana', label: 'Dana & Margin' },
  { path: '/sengketa', label: 'Sengketa' },
  { path: '/profil', label: 'Profil' },
];
export const PETERNAK_NAV: DashboardNavItem[] = [
  { path: '/peternak', label: 'Ringkasan' },
  { path: '/peternak/komitmen', label: 'Komitmen' },
  { path: '/peternak/katalog', label: 'Katalog Lot' },
  { path: '/sengketa', label: 'Sengketa' },
  { path: '/profil', label: 'Profil' },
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

function iconFor(path: string): LucideIcon {
  if (path.includes('konsolidasi')) return Boxes;
  if (path.includes('verifikasi')) return UserCheck;
  if (path.includes('dana')) return Wallet;
  if (path.includes('harga')) return Tag;
  if (path.includes('indikator')) return BarChart3;
  if (path.includes('sengketa')) return Scale;
  if (path.includes('profil')) return UserRound;
  if (path.includes('lot')) return Package;
  if (path.includes('pesanan')) return Truck;
  if (path.includes('komitmen')) return CalendarCheck;
  if (path.includes('katalog')) return ShoppingBasket;
  if (path.includes('kelas')) return ClipboardList;
  return LayoutDashboard;
}

/** Label bottomnav mobile dipendekkan supaya menu muat tanpa geser. */
function labelBottomNav(label: string): string {
  const pendek: Record<string, string> = {
    'Papan Konsolidasi': 'Konsolidasi',
    'Verifikasi Mitra': 'Verifikasi',
    'Monitor Dana': 'Dana',
    'Harga Referensi': 'Harga',
    'Kelola Lot': 'Lot',
    'Pesanan Masuk': 'Pesanan',
    'Dana & Margin': 'Dana',
    'Katalog Lot': 'Katalog',
  };
  return pendek[label] ?? label;
}

function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('');
}

/**
 * Kerangka dashboard mengikuti referensi user: sidebar hijau tua lengkung
 * besar, menu aktif pil putih yang menyambung keluar ke area konten putih,
 * ikon lonceng, pencarian, dan avatar di kanan atas konten.
 */
export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ currentPath, navItems, roleLabel, onNavigate, children }) => {
  const { mitra, signOut } = useAuth();
  // Satu kerangka untuk semua halaman: label peran dan lencana antrean
  // dihitung di sini, bukan diserahkan ke tiap halaman, supaya angka
  // tidak muncul-hilang saat berpindah menu (mis. Harga Referensi).
  const labelPeran = mitra?.jenis === 'admin' ? 'Admin Saudagro'
    : mitra?.jenis === 'peternak' ? 'Peternak'
    : mitra?.jenis === 'kelompok_tani' ? 'Kelompok Tani'
    : roleLabel;
  const [lencana, setLencana] = useState<Record<string, number> | null>(null);
  useEffect(() => {
    if (!mitra) return;
    let hidup = true;
    (async () => {
      const hasil: Record<string, number> = {};
      if (mitra.jenis === 'admin') {
        const [mRes, sRes] = await Promise.all([
          supabase.from('mitra').select('id').eq('status_verifikasi', 'menunggu'),
          supabase.from('sengketa').select('id, status'),
        ]);
        hasil['/admin/verifikasi'] = mRes.data?.length ?? 0;
        hasil['/sengketa'] = ((sRes.data as { status: string }[]) ?? [])
          .filter((d) => d.status !== 'DIPUTUS').length;
      } else if (mitra.jenis === 'kelompok_tani') {
        const pRes = await supabase.from('pesanan').select('id, status')
          .eq('kelompok_tani_id', mitra.id);
        hasil['/tani/pesanan'] = ((pRes.data as { status: string }[]) ?? [])
          .filter((o) => o.status === 'DIBUAT' || o.status === 'DITAHAN').length;
      } else if (mitra.jenis === 'peternak') {
        const pRes = await supabase.from('pesanan').select('id, status')
          .eq('peternak_id', mitra.id);
        hasil['/peternak'] = ((pRes.data as { status: string }[]) ?? [])
          .filter((o) => !['DILEPAS', 'BATAL'].includes(o.status)).length;
      }
      if (hidup) setLencana(hasil);
    })();
    return () => { hidup = false; };
  }, [mitra, currentPath]);
  const navTampil = useMemo(() => navItems.map((i) => ({
    ...i,
    badge: lencana && i.path in lencana ? lencana[i.path] : i.badge,
  })), [navItems, lencana]);
  const reduceMotion = useReducedMotion();
  const pillTransition = reduceMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 320, damping: 30, mass: 0.8 };
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const totalAntrean = navTampil.reduce((a, i) => a + (i.badge ?? 0), 0);
  const today = useMemo(() => new Intl.DateTimeFormat('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Makassar',
  }).format(new Date()), []);
  const [searchData, setSearchData] = useState<SearchData | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const loadSearchData = useCallback(async () => {
    if (searchData || searchLoading || !mitra) return;
    setSearchLoading(true);
    const peran = mitra.jenis;
    const pesananQuery = supabase.from('pesanan')
      .select('id, kode, status, kuantitas_kg')
      .order('dibuat_pada', { ascending: false }).limit(50);
    const lotQuery = supabase.from('lot')
      .select('id, kode, asal, lokasi_gudang, sisa_kg, status')
      .order('dibuat_pada', { ascending: false }).limit(50);
    const [pRes, lRes, mRes] = await Promise.all([
      peran === 'kelompok_tani' ? pesananQuery.eq('kelompok_tani_id', mitra.id)
        : peran === 'peternak' ? pesananQuery.eq('peternak_id', mitra.id)
        : pesananQuery,
      peran === 'kelompok_tani' ? lotQuery.eq('mitra_id', mitra.id)
        : peran === 'peternak' ? lotQuery.eq('status', 'aktif').gt('sisa_kg', 0)
        : lotQuery,
      peran === 'admin'
        ? supabase.from('mitra').select('id, nama, jenis, kabupaten, kecamatan, desa, status_verifikasi')
            .order('dibuat_pada', { ascending: false }).limit(50)
        : Promise.resolve({ data: [] as unknown[] }),
    ]);
    const pesanan = (pRes.data as Record<string, unknown>[]) ?? [];
    const sRes = pesanan.length
      ? await supabase.from('sengketa')
          .select('id, jenis, status, keterangan, pesanan:pesanan_id(kode)')
          .in('pesanan_id', pesanan.map((p) => String(p.id)))
          .order('dibuat_pada', { ascending: false }).limit(50)
      : { data: [] as unknown[] };
    const sengketa = ((sRes.data as Record<string, unknown>[]) ?? []).map((s) => ({
      ...s,
      pesanan: Array.isArray(s.pesanan) ? s.pesanan[0] ?? null : s.pesanan ?? null,
    }));
    setSearchData({
      menu: navTampil,
      pesanan,
      mitra: (mRes.data as Record<string, unknown>[]) ?? [],
      lot: (lRes.data as Record<string, unknown>[]) ?? [],
      sengketa,
    });
    setSearchLoading(false);
  }, [searchData, searchLoading, mitra, navTampil]);
  const groups = useMemo(
    () => (searchData && mitra ? cariIsiDashboard(query, mitra.jenis, searchData) : []),
    [query, searchData, mitra],
  );
  const firstResult = groups[0]?.items[0];
  const go = (to: string) => { setQuery(''); setSearchOpen(false); setBellOpen(false); onNavigate(to); };
  // Keluar tidak langsung: dialog konfirmasi dulu supaya tidak sengaja terklik.
  const [confirmKeluar, setConfirmKeluar] = useState(false);
  const [keluarBusy, setKeluarBusy] = useState(false);
  const handleSignOut = async () => {
    setKeluarBusy(true);
    try { await signOut(); setConfirmKeluar(false); onNavigate('/masuk'); }
    finally { setKeluarBusy(false); }
  };

  return (
    <div className="dash-app ref-dash">
      <aside className="ref-side" aria-label="Navigasi dashboard">
        <button type="button" className="ref-brand" onClick={() => go('/')} aria-label="Saudagro, ke beranda">
          <img src="/logo/02-secondary-horizontal.png" alt="Saudagro" />
        </button>
        <p className="ref-role">{labelPeran}</p>
        <nav className="ref-nav">
          {navTampil.map((item) => {
            const Icon = iconFor(item.path);
            const isActive = currentPath === item.path;
            return (
              <button key={item.path} type="button"
                className={`ref-nav-link${isActive ? ' active' : ''}`}
                onClick={() => go(item.path)}
                aria-current={isActive ? 'page' : undefined}>
                {isActive && (
                  <motion.span
                    className="ref-nav-pill"
                    layoutId="saudagro-sidebar-active-pill"
                    transition={pillTransition}
                    aria-hidden="true"
                  >
                    <span className="ref-nav-curve ref-nav-curve-top" />
                    <span className="ref-nav-curve ref-nav-curve-bottom" />
                  </motion.span>
                )}
                <Icon size={19} aria-hidden="true" />
                <span className="ref-nav-label">{item.label}</span>
                {!!item.badge && item.badge > 0 && (
                  <em aria-label={`${item.badge} menunggu`}>{item.badge}</em>
                )}
              </button>
            );
          })}
        </nav>
        <div className="ref-side-foot">
          <button type="button" className="ref-home-btn" onClick={() => go('/')}
            aria-label="Ke beranda, keluar dari dashboard ke halaman utama">
            <Home size={19} aria-hidden="true" /><span>Ke beranda</span>
          </button>
          {mitra && (
            <div className="ref-user">
              <span className="ref-avatar" aria-hidden="true">{initials(mitra.nama)}</span>
              <span className="ref-user-text">
                <strong>{mitra.nama}</strong>
                <small>{labelPeran}</small>
              </span>
            </div>
          )}
          <button type="button" className="ref-signout ref-signout-desktop" onClick={() => setConfirmKeluar(true)}>
            <LogOut size={18} aria-hidden="true" /> Keluar
          </button>
        </div>
      </aside>

      <div className="ref-content">
        <header className="ref-topbar">
          <p className="ref-date">{today} WITA</p>
          <div className="ref-tools">
            <div className="ref-bell-wrap">
              <button type="button" className="ref-tool-btn" aria-label={`Notifikasi antrean, ${totalAntrean} menunggu`}
                aria-expanded={bellOpen} onClick={() => setBellOpen((v) => !v)}>
                <Bell size={19} aria-hidden="true" />
                {totalAntrean > 0 && <em>{totalAntrean}</em>}
              </button>
              {bellOpen && (
                <div className="ref-pop" role="menu" aria-label="Antrean menunggu">
                  <strong>Antrean menunggu</strong>
                  {navTampil.filter((i) => (i.badge ?? 0) > 0).length === 0 ? (
                    <p>Tidak ada antrean. Semua beres.</p>
                  ) : navTampil.filter((i) => (i.badge ?? 0) > 0).map((i) => (
                    <button key={i.path} type="button" onClick={() => go(i.path)}>
                      <span>{i.label}</span><em>{i.badge}</em>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="ref-search">
              <Search size={17} aria-hidden="true" />
              <input ref={searchRef} type="search" value={query} placeholder="Cari pesanan, mitra, lot"
                aria-label="Cari isi dashboard"
                onFocus={() => { setSearchOpen(true); void loadSearchData(); }}
                onBlur={() => window.setTimeout(() => setSearchOpen(false), 150)}
                onChange={(e) => { setQuery(e.target.value); setSearchOpen(true); void loadSearchData(); }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && firstResult) go(firstResult.tujuan);
                  if (e.key === 'Escape') { setQuery(''); setSearchOpen(false); searchRef.current?.blur(); }
                }} />
              {searchOpen && query.trim() && (
                <div className="ref-pop ref-search-pop" role="listbox" aria-label="Hasil pencarian isi dashboard">
                  {searchLoading && !searchData ? (
                    <p>Menyiapkan data pencarian.</p>
                  ) : groups.length === 0 ? (
                    <p>Tidak ada yang cocok untuk "{query.trim()}". Coba kode pesanan, nama mitra, wilayah, atau kata pesanan, lot, sengketa.</p>
                  ) : groups.map((group) => (
                    <div key={group.label} className="ref-search-group">
                      <strong>{group.label}</strong>
                      {group.items.map((item) => (
                        <button key={item.id} type="button" onClick={() => go(item.tujuan)}>
                          <span className="ref-search-item">
                            <span>{item.judul}</span>
                            <small>{item.keterangan}</small>
                          </span>
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
            {mitra && (
              <span className="ref-avatar ref-avatar-top" title={mitra.nama} aria-label={mitra.nama}>
                {initials(mitra.nama)}
              </span>
            )}
            <button type="button" className="ref-signout ref-signout-mobile" onClick={() => setConfirmKeluar(true)} aria-label="Keluar">
              <LogOut size={18} aria-hidden="true" />
            </button>
          </div>
        </header>
        <main className="dash-main ref-main">
          <motion.div
            key={currentPath}
            className="dash-container"
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={reduceMotion ? { duration: 0 } : { duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.div>
        </main>
      </div>

      <nav className="ref-bottomnav" aria-label="Navigasi dashboard">
        {navTampil.map((item) => {
          const Icon = iconFor(item.path);
          const isActive = currentPath === item.path;
          return (
            <button key={item.path} type="button"
              className={`ref-bottom-link${isActive ? ' active' : ''}`}
              onClick={() => go(item.path)}
              aria-current={isActive ? 'page' : undefined}>
              {isActive && (
                <motion.span
                  className="ref-bottom-pill"
                  layoutId="saudagro-bottomnav-active-pill"
                  transition={pillTransition}
                  aria-hidden="true"
                />
              )}
              <Icon size={20} aria-hidden="true" />
              <span>{labelBottomNav(item.label)}</span>
              {!!item.badge && item.badge > 0 && <em>{item.badge}</em>}
            </button>
          );
        })}
      </nav>

      <ConfirmDialog
        state={confirmKeluar ? {
          judul: 'Keluar dari akun?',
          isi: <p>Anda akan keluar dari dashboard Saudagro dan perlu masuk lagi dengan kode OTP email untuk kembali.</p>,
          labelKonfirmasi: 'Ya, keluar',
          nada: 'bahaya',
          onKonfirmasi: handleSignOut,
        } : null}
        busy={keluarBusy}
        onTutup={() => setConfirmKeluar(false)}
      />
    </div>
  );
};
