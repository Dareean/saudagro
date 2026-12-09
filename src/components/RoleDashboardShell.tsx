import React from 'react';
import { LogOut } from 'lucide-react';
import { MitraJenis, useAuth } from '../context/AuthContext';

interface RoleDashboardShellProps {
  expectedRole: MitraJenis;
  onNavigate: (to: string) => void;
}

const ROLE_TITLES: Record<MitraJenis, string> = {
  kelompok_tani: 'Dasbor Kelompok Tani',
  peternak: 'Dasbor Peternak',
  admin: 'Dasbor Admin Saudagro',
};

export const RoleDashboardShell: React.FC<RoleDashboardShellProps> = ({
  expectedRole,
  onNavigate,
}) => {
  const { mitra, signOut } = useAuth();

  const handleSignOut = async () => {
    await signOut();
    onNavigate('/masuk');
  };

  return (
    <div className="page-shell">
      <header className="site-header">
        <div className="container header-inner">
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
              alt="Saudagro Palu"
              className="brand-logo"
            />
          </a>

          <div className="header-actions">
            <button
              type="button"
              className="nav-link"
              onClick={handleSignOut}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'transparent',
                border: '1px solid var(--border-strong)',
                borderRadius: '8px',
                padding: '8px 14px',
              }}
            >
              <LogOut size={16} aria-hidden="true" />
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="register-main">
        <div className="container">
          <div className="register-card">
            <p className="section-eyebrow">Area Mitra</p>
            <h1 style={{ fontSize: '1.75rem', marginBottom: '12px' }}>
              {ROLE_TITLES[expectedRole]}
            </h1>
            {mitra && (
              <div className="summary-box">
                <div className="summary-row">
                  <span className="summary-key">Nama</span>
                  <span className="summary-val">{mitra.nama}</span>
                </div>
                <div className="summary-row">
                  <span className="summary-key">Peran</span>
                  <span className="summary-val">{mitra.jenis}</span>
                </div>
                <div className="summary-row">
                  <span className="summary-key">Lokasi</span>
                  <span className="summary-val">
                    Kec. {mitra.kecamatan}, {mitra.kabupaten}
                  </span>
                </div>
                <div className="summary-row">
                  <span className="summary-key">Status verifikasi</span>
                  <span className="summary-val">{mitra.status_verifikasi}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
