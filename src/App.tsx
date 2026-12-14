import React, { useCallback, useEffect, useState } from 'react';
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
import { DemoBanner } from './components/DemoBanner';
import { LoadingState } from './components/Loading';

function normalizePath(path: string): string {
  const clean = path.replace(/\/+$/, '') || '/';
  if (
    clean === '/daftar' ||
    clean === '/masuk' ||
    clean === '/verifikasi' ||
    clean === '/harga' ||
    clean === '/kelas' ||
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
        <LoadingState text="Memuat halaman Saudagro…" />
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

  useEffect(() => {
    const handlePopState = () => {
      setPathname(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((to: string) => {
    const [pathPart, hashPart] = to.split('#');
    const targetPath = normalizePath(pathPart || '/');

    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', to);
      setPathname(targetPath);
    }

    if (hashPart) {
      requestAnimationFrame(() => {
        const el = document.getElementById(hashPart);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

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
