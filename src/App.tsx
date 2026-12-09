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
import { RoleDashboardShell } from './components/RoleDashboardShell';

function normalizePath(path: string): string {
  const clean = path.replace(/\/+$/, '') || '/';
  if (
    clean === '/daftar' ||
    clean === '/masuk' ||
    clean === '/verifikasi' ||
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
  allowedRole: MitraJenis;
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
    if (mitra.jenis !== allowedRole) {
      onNavigate(getDashboardPathForRole(mitra.jenis));
    }
  }, [loading, session, mitra, allowedRole, onNavigate]);

  if (loading || !session || !mitra || mitra.jenis !== allowedRole) {
    return null;
  }

  return <>{children}</>;
};

const AppRoutes: React.FC = () => {
  const [pathname, setPathname] = useState<string>(() =>
    normalizePath(window.location.pathname)
  );
  const [pendingPhone, setPendingPhone] = useState('');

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
        pendingPhone={pendingPhone}
        onPendingPhoneChange={setPendingPhone}
        onNavigate={navigate}
      />
    );
  }

  if (pathname === '/verifikasi') {
    return (
      <AuthPage
        mode="verifikasi"
        pendingPhone={pendingPhone}
        onPendingPhoneChange={setPendingPhone}
        onNavigate={navigate}
      />
    );
  }

  if (pathname === '/tani' || pathname.startsWith('/tani/')) {
    return (
      <RoleGuard allowedRole="kelompok_tani" onNavigate={navigate}>
        <RoleDashboardShell expectedRole="kelompok_tani" onNavigate={navigate} />
      </RoleGuard>
    );
  }

  if (pathname === '/peternak' || pathname.startsWith('/peternak/')) {
    return (
      <RoleGuard allowedRole="peternak" onNavigate={navigate}>
        <RoleDashboardShell expectedRole="peternak" onNavigate={navigate} />
      </RoleGuard>
    );
  }

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return (
      <RoleGuard allowedRole="admin" onNavigate={navigate}>
        <RoleDashboardShell expectedRole="admin" onNavigate={navigate} />
      </RoleGuard>
    );
  }

  return <LandingPage onNavigate={navigate} />;
};

export function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}

export default App;
