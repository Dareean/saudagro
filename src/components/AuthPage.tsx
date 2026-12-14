import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, KeyRound, Mail } from 'lucide-react';
import { isValidEmail } from '../lib/email';
import { supabase, IS_DEMO } from '../lib/supabase';
import { DEMO_ACCOUNTS, DEMO_OTP } from '../lib/demo';
import { getDashboardPathForRole, useAuth } from '../context/AuthContext';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';
import { BusyLabel } from './Loading';

interface AuthPageProps {
  mode: 'masuk' | 'verifikasi';
  pendingEmail: string;
  onPendingEmailChange: (email: string) => void;
  onNavigate: (to: string) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  mode,
  pendingEmail,
  onPendingEmailChange,
  onNavigate,
}) => {
  const { mitra, loading, refreshMitra } = useAuth();
  const [emailInput, setEmailInput] = useState(pendingEmail);
  const [otpCode, setOtpCode] = useState('');
  const [otpCountdown, setOtpCountdown] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setEmailInput(pendingEmail);
    setFormError(null);
  }, [pendingEmail, mode]);

  useEffect(() => {
    if (!loading && mitra) {
      onNavigate(getDashboardPathForRole(mitra.jenis));
    }
  }, [loading, mitra, onNavigate]);

  useEffect(() => {
    if (otpCountdown <= 0) return;
    const timer = window.setTimeout(() => setOtpCountdown((c) => c - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [otpCountdown]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const email = emailInput.trim().toLowerCase();
    if (!isValidEmail(email)) {
      setFormError('Masukkan alamat email yang valid.');
      return;
    }

    setIsSubmitting(true);

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false },
    });

    setIsSubmitting(false);

    if (error) {
      setFormError(error.message);
      return;
    }

    onPendingEmailChange(email);
    setOtpCountdown(60);
    onNavigate('/verifikasi');
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const targetEmail = (pendingEmail || emailInput).trim().toLowerCase();
    if (!isValidEmail(targetEmail)) {
      setFormError('Alamat email belum valid. Kembali ke halaman masuk terlebih dahulu.');
      return;
    }

    const cleanToken = otpCode.replace(/\D/g, '');
    if (cleanToken.length < 6) {
      setFormError('Masukkan 6 digit kode OTP yang Anda terima.');
      return;
    }

    setIsSubmitting(true);

    const { data, error } = await supabase.auth.verifyOtp({
      email: targetEmail,
      token: cleanToken,
      type: 'email',
    });

    if (error) {
      setIsSubmitting(false);
      setFormError(error.message);
      return;
    }

    const profile = await refreshMitra(data.user);
    setIsSubmitting(false);

    if (profile) {
      onNavigate(getDashboardPathForRole(profile.jenis));
    } else {
      onNavigate('/daftar');
    }
  };

  const handleResendOtp = async () => {
    if (otpCountdown > 0 || !pendingEmail) return;
    setFormError(null);
    setIsSubmitting(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: pendingEmail,
      options: { shouldCreateUser: false },
    });
    setIsSubmitting(false);
    if (error) {
      setFormError(error.message);
      return;
    }
    setOtpCountdown(60);
  };

  return (
    <div className="page-shell">
      <SiteHeader currentPath={`/${mode}`} onNavigate={onNavigate} showLogin />

      <main className="register-main">
        <div className="container">
          <div className="register-card" style={{ maxWidth: '500px' }}>
            <a
              href={mode === 'verifikasi' ? '/masuk' : '/'}
              className="back-link"
              onClick={(e) => {
                e.preventDefault();
                onNavigate(mode === 'verifikasi' ? '/masuk' : '/');
              }}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              {mode === 'verifikasi' ? 'Ganti email' : 'Kembali ke beranda'}
            </a>

            {mode === 'masuk' ? (
              <div>
                <h1 style={{ fontSize: '1.75rem', marginBottom: '8px' }}>
                  Masuk ke Saudagro
                </h1>
                <p className="section-desc" style={{ marginBottom: '24px' }}>
                  Masukkan email terdaftar untuk menerima kode OTP.
                </p>

                <form onSubmit={handleSendOtp} noValidate className="form-grid">
                  <div className="field-group">
                    <label htmlFor="login-email" className="field-label">
                      Email *
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Mail
                        size={16}
                        aria-hidden="true"
                        style={{
                          position: 'absolute',
                          left: '12px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          color: 'var(--text-muted)',
                        }}
                      />
                      <input
                        id="login-email"
                        type="email"
                        autoComplete="email"
                        className={`field-input${formError ? ' error' : ''}`}
                        style={{ paddingLeft: '38px' }}
                        placeholder="nama@email.com"
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                      />
                    </div>
                    <span className="field-hint">
                      Kode OTP akan dikirim ke alamat email ini.
                    </span>
                  </div>

                  {formError && <p className="field-error">{formError}</p>}

                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? <BusyLabel text="Mengirim kode OTP…" /> : 'Kirim Kode OTP'}
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </form>

                {IS_DEMO && (
                  <div className="summary-box" style={{ marginTop: '20px' }}>
                    <p className="field-hint" style={{ marginBottom: '8px' }}>
                      Akun contoh mode demo, kode OTP-nya {DEMO_OTP}:
                    </p>
                    {DEMO_ACCOUNTS.map((akun) => (
                      <div className="summary-row" key={akun.email}>
                        <span className="summary-key">{akun.peran}</span>
                        <button
                          type="button"
                          className="summary-val"
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--brand-primary)', fontWeight: 600, minHeight: '44px' }}
                          onClick={() => setEmailInput(akun.email)}
                        >
                          {akun.email}
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <p className="field-hint" style={{ marginTop: '20px' }}>
                  Belum terdaftar sebagai mitra?{' '}
                  <a
                    href="/daftar"
                    style={{ color: 'var(--brand-primary)', fontWeight: 600 }}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/daftar');
                    }}
                  >
                    Daftar sebagai Mitra
                  </a>
                </p>
              </div>
            ) : (
              <div>
                <h1 style={{ fontSize: '1.75rem', marginBottom: '8px' }}>
                  Verifikasi Kode OTP
                </h1>
                <p className="section-desc" style={{ marginBottom: '24px' }}>
                  Masukkan 6 digit kode OTP yang dikirim ke{' '}
                  <strong>{pendingEmail || emailInput}</strong>.
                </p>

                <form onSubmit={handleVerifyOtp} noValidate className="form-grid">
                  <div className="field-group">
                    <label htmlFor="otp-code" className="field-label">
                      Kode OTP (6 digit) *
                    </label>
                    <div style={{ position: 'relative' }}>
                      <KeyRound
                        size={16}
                        aria-hidden="true"
                        style={{
                          position: 'absolute',
                          left: '12px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          color: 'var(--text-muted)',
                        }}
                      />
                      <input
                        id="otp-code"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        className={`field-input${formError ? ' error' : ''}`}
                        style={{ paddingLeft: '38px', letterSpacing: '0.2em' }}
                        placeholder="123456"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                      />
                    </div>
                  </div>

                  {formError && <p className="field-error">{formError}</p>}

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
                    <button
                      type="submit"
                      className="btn-primary"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? <BusyLabel text="Memverifikasi kode…" /> : 'Verifikasi & Masuk'}
                    </button>

                    <button
                      type="button"
                      className="nav-link"
                      disabled={otpCountdown > 0 || isSubmitting}
                      onClick={handleResendOtp}
                      style={{
                        background: 'transparent',
                        border: '1px solid var(--border-strong)',
                        borderRadius: '8px',
                        padding: '10px 14px',
                      }}
                    >
                      {otpCountdown > 0
                        ? `Kirim ulang (${otpCountdown}d)`
                        : 'Kirim ulang OTP'}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      </main>

      <SiteFooter onNavigate={onNavigate} />
    </div>
  );
};
