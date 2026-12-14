import React from 'react';
import { IS_DEMO } from '../lib/supabase';
import { DEMO_OTP, resetDemoDb } from '../lib/demo';

export const DemoBanner: React.FC = () => {
  if (!IS_DEMO) return null;
  return (
    <div className="demo-banner" role="note">
      <span>
        <strong>Mode demo.</strong> Semua nama, harga, dan transaksi di halaman
        ini data contoh. Tidak ada uang mitra yang bergerak. Kode masuk demo:{' '}
        <span className="demo-otp">{DEMO_OTP}</span>
      </span>
      <button
        type="button"
        className="demo-banner-reset"
        onClick={() => {
          resetDemoDb();
          window.location.reload();
        }}
      >
        Atur ulang data contoh
      </button>
    </div>
  );
};
