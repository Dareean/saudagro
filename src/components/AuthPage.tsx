import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, KeyRound, Phone } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { getDashboardPathForRole, useAuth } from '../context/AuthContext';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';

interface AuthPageProps {
  mode: 'masuk' | 'verifikasi';
  pendingPhone: string;
  onPendingPhoneChange: (phone: string) => void;
  onNavigate: (to: string) => void;
}

export function normalizePhoneToE164(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('0')) {
    return `+62${digits.slice(1)}`;
  }
  if (digits.startsWith('62')) {
    return `+${digits}`;
  }
  return `+${digits}`;
}

function isValidIndonesianPhone(raw: string): boolean {
  const cleaned = raw.replace(/[\s-]/g, '');
  return /^(08|\+628|628)[0-9]{7,12}$/.test(cleaned);
}

export const AuthPage: React.FC<AuthPageProps> = ({
  mode,
  pendingPhone,
  onPendingPhoneChange,
  onNavigate,
}) => {
  const { mitra, loading, refreshMitra } = useAuth();
  const [phoneInput, setPhoneInput] = useState(pendingPhone);
  const [otpCode, setOtpCode] = useState('');
  const [otpCountdown, setOtpCountdown] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setPhoneInput(pendingPhone);
    setFormError(null);
  }, [pendingPhone, mode]);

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

    if (!isValidIndonesianPhone(phoneInput)) {
      setFormError(
        'Masukkan nomor HP atau WhatsApp Indonesia yang valid (awalan 08 atau +62).'
      );
      return;
    }

    const e164Phone = normalizePhoneToE164(phoneInput);
    setIsSubmitting(true);

    const { error } = await supabase.auth.signInWithOtp({
      phone: e164Phone,
    });

    setIsSubmitting(false);

    if (error) {
      setFormError(error.message);
      return;
    }

    onPendingPhoneChange(e164Phone);
    setOtpCountdown(60);
    onNavigate('/verifikasi');
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const targetPhone = pendingPhone || normalizePhoneToE164(phoneInput);
    if (!targetPhone || targetPhone.length < 10) {
      setFormError('Nomor HP belum diisi. Kembali ke halaman masuk terlebih dahulu.');
      return;
    }

    const cleanToken = otpCode.replace(/\D/g, '');
    if (cleanToken.length < 6) {
      setFormError('Masukkan 6 digit kode OTP yang Anda terima.');
      return;
    }

    setIsSubmitting(true);

    const { data, error } = await supabase.auth.verifyOtp({
      phone: targetPhone,
      token: cleanToken,
      type: 'sms',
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
    if (otpCountdown > 0 || !pendingPhone) return;
    setFormError(null);
    setIsSubmitting(true);
    const { error } = await supabase.auth.signInWithOtp({
      phone: pendingPhone,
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
      <SiteHeader currentPath={`/${mode}`} onNavigate={onNavigate} />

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
              {mode === 'verifikasi' ? 'Ganti nomor HP' : 'Kembali ke beranda'}
            </a>

            {mode === 'masuk' ? (
              <div>
                <h1 style={{ fontSize: '1.75rem', marginBottom: '8px' }}>
                  Masuk ke Saudagro
                </h1>
                <p className="section-desc" style={{ marginBottom: '24px' }}>
                  Masukkan nomor HP atau WhatsApp yang terdaftar untuk menerima kode OTP.
                </p>

                <form onSubmit={handleSendOtp} noValidate className="form-grid">
                  <div className="field-group">
                    <label htmlFor="login-phone" className="field-label">
                      Nomor HP / WhatsApp *
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Phone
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
                        id="login-phone"
                        type="tel"
                        className={`field-input${formError ? ' error' : ''}`}
                        style={{ paddingLeft: '38px' }}
                        placeholder="081100000101 atau +6281100000101"
                        value={phoneInput}
                        onChange={(e) => setPhoneInput(e.target.value)}
                      />
                    </div>
                    <span className="field-hint">
                      Gunakan nomor Indonesia berawalan 08 atau +62.
                    </span>
                  </div>

                  {formError && <p className="field-error">{formError}</p>}

                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? 'Mengirim OTP...' : 'Kirim Kode OTP'}
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </form>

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
                  <strong>{pendingPhone || phoneInput}</strong>.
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
                      {isSubmitting ? 'Memverifikasi...' : 'Verifikasi & Masuk'}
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
