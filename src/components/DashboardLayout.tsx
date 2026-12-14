import React from 'react';
import { LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SiteFooter } from './SiteFooter';

export interface DashboardNavItem {
  path: string;
  label: string;
}

interface DashboardLayoutProps {
  currentPath: string;
  navItems: DashboardNavItem[];
  roleLabel: string;
  onNavigate: (to: string) => void;
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  currentPath,
  navItems,
  roleLabel,
  onNavigate,
  children,
}) => {
  const { mitra, signOut } = useAuth();

  const handleSignOut = async () => {
    await signOut();
    onNavigate('/masuk');
  };

  return (
    <div className="page-shell dash-shell">
      <header className="site-header">
        <div className="header-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <a
              href="/"
              className="brand-link"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
            >
              {/* TODO: salin file logo Brand Kit v1 ke public/logo/ */}
              <img
                src="/logo/02-secondary-horizontal.png"
                alt="Saudagro"
                className="brand-logo"
              />
            </a>
            <span className="dash-role-pill">{roleLabel}</span>
          </div>

          <div className="header-actions">
            {mitra && (
              <span className="dash-user-name">{mitra.nama}</span>
            )}
            <button
              type="button"
              className="dash-outline-btn"
              onClick={handleSignOut}
            >
              <LogOut size={15} aria-hidden="true" />
              Keluar
            </button>
          </div>
        </div>

        <div className="dash-subnav-bar">
          <div className="dash-subnav-inner">
            {navItems.map((item) => {
              const isActive = currentPath === item.path;
              return (
                <a
                  key={item.path}
                  href={item.path}
                  aria-current={isActive ? 'page' : undefined}
                  ref={
                    isActive
                      ? (el) =>
                          el?.scrollIntoView({ block: 'nearest', inline: 'center' })
                      : undefined
                  }
                  className={`dash-subnav-link${isActive ? ' active' : ''}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(item.path);
                  }}
                >
                  {item.label}
                </a>
              );
            })}
          </div>
        </div>
      </header>

      <main className="dash-main">
        <div className="container">{children}</div>
      </main>

      <SiteFooter onNavigate={onNavigate} />
    </div>
  );
};
