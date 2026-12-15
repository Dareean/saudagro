import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AuthProvider,
  MitraJenis,
  getDashboardPathForRole,
  useAuth,
} from './context/AuthContext';
import { LandingPage } from './components/LandingPage';
import { RegisterPage } from './components/RegisterPage';
import { AuthPage } from './components/AuthPage';
import { TaniDashboard } from './components/TaniDashboard';
import { PeternakDashboard } from './components/PeternakDashboard';
import { SengketaPage } from './components/SengketaPage';
import { HargaPage } from './components/HargaPage';
import { AdminDashboard } from './components/AdminDashboard';
import { KelasPage } from './components/KelasPage';
import { TentangPage } from './components/TentangPage';
import { LegalPage } from './components/LegalPage';
import { DemoBanner } from './components/DemoBanner';
import { DashboardSkeleton } from './components/Loading';
import { PageTransition, TransitionPhase } from './components/PageTransition';

function normalizePath(path: string): string {
  const clean = path.replace(/\/+$/, '') || '/';
  if (
    clean === '/daftar' ||
    clean === '/masuk' ||
    clean === '/verifikasi' ||
    clean === '/harga' ||
    clean === '/kelas' ||
    clean === '/tentang' ||
    clean === '/syarat-ketentuan' ||
    clean === '/privasi' ||
    clean === '/sengketa' ||
    clean.startsWith('/sengketa/') ||
    clean === '/tani' ||
    clean.startsWith('/tani/') ||
    clean === '/peternak' ||
    clean.startsWith('/peternak/') ||
    clean === '/admin' ||
    clean.startsWith('/admin/')
  ) {
    return clean;
  }
  return '/';
}

interface RoleGuardProps {
  allowedRole?: MitraJenis;
  onNavigate: (to: string) => void;
  children: React.ReactNode;
}

const RoleGuard: React.FC<RoleGuardProps> = ({
  allowedRole,
  onNavigate,
  children,
}) => {
  const { session, mitra, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (!session) {
      onNavigate('/masuk');
      return;
    }
    if (!mitra) {
      onNavigate('/daftar');
      return;
    }
    if (allowedRole && mitra.jenis !== allowedRole) {
      onNavigate(getDashboardPathForRole(mitra.jenis));
    }
  }, [loading, session, mitra, allowedRole, onNavigate]);

  if (loading) {
    return (
      <main className="container" style={{ paddingTop: 48 }}>
        <DashboardSkeleton label="Menyiapkan halaman Anda…" />
      </main>
    );
  }

  if (!session || !mitra || (allowedRole && mitra.jenis !== allowedRole)) {
    return null;
  }

  return <>{children}</>;
};

const AppRoutes: React.FC = () => {
  const [pathname, setPathname] = useState<string>(() =>
    normalizePath(window.location.pathname)
  );
  const [pendingEmail, setPendingEmail] = useState('');
  const [targetPath, setTargetPath] = useState<string>(() =>
    normalizePath(window.location.pathname)
  );
  const { mitra } = useAuth();
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Loading rantai tersambung: titik terhubung jadi lingkaran, halaman
  // berganti di baliknya, lingkaran membesar membuka halaman baru.
  const [phase, setPhase] = useState<TransitionPhase>(() =>
    reducedMotion ? 'idle' : 'hold'
  );
  const busyRef = useRef(!reducedMotion);
  const navigateRef = useRef<(to: string) => void>(() => {});
  const queuedRef = useRef<string | null>(null);
  const timersRef = useRef<number[]>([]);

  const later = useCallback((fn: () => void, ms: number) => {
    timersRef.current.push(window.setTimeout(fn, ms));
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, []);

  const finishTransition = useCallback(() => {
    setPhase('idle');
    busyRef.current = false;
    const queued = queuedRef.current;
    queuedRef.current = null;
    if (queued) {
      window.setTimeout(() => navigateRef.current(queued), 30);
    }
  }, []);

  const runReveal = useCallback(() => {
    setPhase('reveal');
    later(finishTransition, 470);
  }, [finishTransition, later]);

  // Masuk pertama: blok piksel membuka halaman, sekali saja.
  useEffect(() => {
    if (reducedMotion) return;
    const t = window.setTimeout(runReveal, 680);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyNavigation = useCallback((to: string) => {
    const [pathPart, hashPart] = to.split('#');
    const targetPath = normalizePath(pathPart || '/');
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', to);
      setPathname(targetPath);
    }
    if (hashPart) {
      requestAnimationFrame(() => {
        document
          .getElementById(hashPart)
          ?.scrollIntoView({ behavior: 'smooth' });
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  const navigate = useCallback(
    (to: string) => {
      const [pathPart, hashPart] = to.split('#');
      const targetPath = normalizePath(pathPart || '/');
      const samePage = targetPath === normalizePath(window.location.pathname);

      // Anchor di halaman yang sama: smooth scroll saja, tanpa transisi.
      if (samePage && hashPart) {
        applyNavigation(to);
        return;
      }
      if (samePage && !hashPart) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (busyRef.current) {
        queuedRef.current = to;
        return;
      }
      if (reducedMotion) {
        setPhase('fade');
        later(() => {
          applyNavigation(to);
          later(finishTransition, 160);
        }, 160);
        busyRef.current = true;
        return;
      }
      busyRef.current = true;
      setTargetPath(targetPath);
      setPhase('cover');
      later(() => {
        applyNavigation(to);
        setPhase('hold');
      }, 340);
      later(runReveal, 720);
    },
    [applyNavigation, finishTransition, later, reducedMotion, runReveal]
  );

  useEffect(() => {
    navigateRef.current = navigate;
  }, [navigate]);

  useEffect(() => {
    const handlePopState = () => {
      setPathname(normalizePath(window.location.pathname));
      if (reducedMotion || busyRef.current) return;
      busyRef.current = true;
      setTargetPath(normalizePath(window.location.pathname));
      setPhase('cover');
      later(() => setPhase('hold'), 340);
      later(runReveal, 720);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [later, reducedMotion, runReveal]);

  const page = (() => {
  if (pathname === '/daftar') {
    return <RegisterPage onNavigate={navigate} />;
  }

  if (pathname === '/masuk') {
    return (
      <AuthPage
        mode="masuk"
        pendingEmail={pendingEmail}
        onPendingEmailChange={setPendingEmail}
        onNavigate={navigate}
      />
    );
  }

  if (pathname === '/verifikasi') {
    return (
      <AuthPage
        mode="verifikasi"
        pendingEmail={pendingEmail}
        onPendingEmailChange={setPendingEmail}
        onNavigate={navigate}
      />
    );
  }

  if (pathname === '/kelas') {
    return <KelasPage onNavigate={navigate} />;
  }

  if (pathname === '/tentang') {
    return <TentangPage onNavigate={navigate} />;
  }

  if (pathname === '/syarat-ketentuan') {
    return <LegalPage kind="syarat" onNavigate={navigate} />;
  }

  if (pathname === '/privasi') {
    return <LegalPage kind="privasi" onNavigate={navigate} />;
  }

  if (pathname === '/harga') {
    return (
      <RoleGuard onNavigate={navigate}>
        <HargaPage currentPath="/harga" onNavigate={navigate} />
      </RoleGuard>
    );
  }

  if (pathname === '/admin/harga') {
    return (
      <RoleGuard allowedRole="admin" onNavigate={navigate}>
        <HargaPage currentPath="/admin/harga" onNavigate={navigate} />
      </RoleGuard>
    );
  }

  if (pathname === '/sengketa' || pathname.startsWith('/sengketa/')) {
    return (
      <RoleGuard onNavigate={navigate}>
        <SengketaPage currentPath={pathname} onNavigate={navigate} />
      </RoleGuard>
    );
  }

  if (pathname === '/tani' || pathname.startsWith('/tani/')) {
    return (
      <RoleGuard allowedRole="kelompok_tani" onNavigate={navigate}>
        <TaniDashboard currentPath={pathname} onNavigate={navigate} />
      </RoleGuard>
    );
  }

  if (pathname === '/peternak' || pathname.startsWith('/peternak/')) {
    return (
      <RoleGuard allowedRole="peternak" onNavigate={navigate}>
        <PeternakDashboard currentPath={pathname} onNavigate={navigate} />
      </RoleGuard>
    );
  }

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return (
      <RoleGuard allowedRole="admin" onNavigate={navigate}>
        <AdminDashboard currentPath={pathname} onNavigate={navigate} />
      </RoleGuard>
    );
  }

  return <LandingPage onNavigate={navigate} />;
  })();

  return (
    <>
      {page}
      <PageTransition
        phase={phase}
        nama={mitra?.nama}
        jenis={mitra?.jenis}
        pathname={targetPath}
      />
    </>
  );
};

export function App() {
  return (
    <AuthProvider>
      <DemoBanner />
      <AppRoutes />
    </AuthProvider>
  );
}

export default App;
