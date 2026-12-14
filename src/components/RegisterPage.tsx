import confetti from 'canvas-confetti';
import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, ExternalLink } from 'lucide-react';
import { isValidEmail } from '../lib/email';
import { supabase } from '../lib/supabase';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';

import { ADMIN_WA_NUMBER, isValidIndonesianPhone, isPositiveNumber } from '../lib/core';
import { BusyLabel } from './Loading';

type PartnerRole = 'KELOMPOK_TANI' | 'PETERNAK';

interface FormValues {
  role: PartnerRole;
  name: string;
  email: string;
  phone: string;
  regency: string;
  district: string;
  landAreaHa: string;
  harvestPerSeasonKg: string;
  layingHensCount: string;
  monthlyCornNeedKg: string;
  notes: string;
}

type FormErrors = Partial<Record<keyof FormValues, string>> & {
  agreed?: string;
};

interface RegisterPageProps {
  onNavigate: (to: string) => void;
}

const INITIAL_VALUES: FormValues = {
  role: 'KELOMPOK_TANI',
  name: '',
  email: '',
  phone: '',
  regency: '',
  district: '',
  landAreaHa: '',
  harvestPerSeasonKg: '',
  layingHensCount: '',
  monthlyCornNeedKg: '',
  notes: '',
};



function buildWhatsAppMessage(values: FormValues): string {
  const roleLabel =
    values.role === 'KELOMPOK_TANI' ? 'Kelompok Tani' : 'Peternak';

  const lines = [
    'Halo Admin Saudagro, saya ingin mendaftar sebagai mitra.',
    '',
    `Peran: ${roleLabel}`,
    `Nama: ${values.name.trim()}`,
    `Email: ${values.email.trim().toLowerCase()}`,
    `Nomor HP/WhatsApp: ${values.phone.trim()}`,
    `Kabupaten/Kota: ${values.regency.trim()}`,
    `Kecamatan: ${values.district.trim()}`,
  ];

  if (values.role === 'KELOMPOK_TANI') {
    lines.push(
      `Perkiraan luas lahan jagung: ${values.landAreaHa.trim()} hektare`,
      `Perkiraan panen per musim: ${values.harvestPerSeasonKg.trim()} kg`
    );
  } else {
    lines.push(
      `Jumlah ayam petelur: ${values.layingHensCount.trim()} ekor`,
      `Kebutuhan jagung per bulan: ${values.monthlyCornNeedKg.trim()} kg`
    );
  }

  if (values.notes.trim()) {
    lines.push(`Catatan: ${values.notes.trim()}`);
  }

  lines.push(
    '',
    'Saya sudah membaca dan menyetujui Syarat dan Ketentuan serta Kebijakan Privasi Saudagro.'
  );

  return lines.join('\n');
}

export const RegisterPage: React.FC<RegisterPageProps> = ({ onNavigate }) => {
  const [values, setValues] = useState<FormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [agreed, setAgreed] = useState(false);

  const updateField = <K extends keyof FormValues>(
    field: K,
    value: FormValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleRoleChange = (role: PartnerRole) => {
    setValues((prev) => ({ ...prev, role }));
    setErrors((prev) => ({
      ...prev,
      landAreaHa: undefined,
      harvestPerSeasonKg: undefined,
      layingHensCount: undefined,
      monthlyCornNeedKg: undefined,
    }));
  };

  const validate = (): FormErrors => {
    const nextErrors: FormErrors = {};

    if (!values.name.trim()) {
      nextErrors.name = 'Nama lengkap atau nama kelompok wajib diisi.';
    }

    if (!values.email.trim()) {
      nextErrors.email = 'Email wajib diisi untuk login.';
    } else if (!isValidEmail(values.email.trim())) {
      nextErrors.email = 'Masukkan alamat email yang valid.';
    }

    if (!values.phone.trim()) {
      nextErrors.phone = 'Nomor HP atau WhatsApp wajib diisi.';
    } else if (!isValidIndonesianPhone(values.phone)) {
      nextErrors.phone =
        'Gunakan nomor Indonesia yang diawali 08 atau +628 (contoh: 081234567890).';
    }

    if (!values.regency.trim()) {
      nextErrors.regency = 'Kabupaten atau kota wajib diisi.';
    }

    if (!values.district.trim()) {
      nextErrors.district = 'Kecamatan wajib diisi.';
    }

    if (values.role === 'KELOMPOK_TANI') {
      if (!isPositiveNumber(values.landAreaHa)) {
        nextErrors.landAreaHa = 'Masukkan perkiraan luas lahan dalam hektare (lebih dari 0).';
      }
      if (!isPositiveNumber(values.harvestPerSeasonKg)) {
        nextErrors.harvestPerSeasonKg = 'Masukkan perkiraan panen per musim dalam kg (lebih dari 0).';
      }
    } else {
      if (!isPositiveNumber(values.layingHensCount)) {
        nextErrors.layingHensCount = 'Masukkan jumlah ayam petelur dalam ekor (lebih dari 0).';
      }
      if (!isPositiveNumber(values.monthlyCornNeedKg)) {
        nextErrors.monthlyCornNeedKg = 'Masukkan kebutuhan jagung per bulan dalam kg (lebih dari 0).';
      }
    }

    if (!agreed) {
      nextErrors.agreed =
        'Centang persetujuan Syarat dan Ketentuan serta Kebijakan Privasi untuk melanjutkan pendaftaran.';
    }

    return nextErrors;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setErrors({});
    setIsSubmitting(true);

    const capacitySummary =
      values.role === 'KELOMPOK_TANI'
        ? `${values.landAreaHa.trim()} ha / ${values.harvestPerSeasonKg.trim()} kg per musim`
        : `${values.layingHensCount.trim()} ekor / ${values.monthlyCornNeedKg.trim()} kg per bulan`;

    const { error } = await supabase.from('mitra').insert({
      jenis: values.role === 'KELOMPOK_TANI' ? 'kelompok_tani' : 'peternak',
      nama: values.name.trim(),
      email: values.email.trim().toLowerCase(),
      hp: values.phone.trim(),
      kabupaten: values.regency.trim(),
      kecamatan: values.district.trim(),
      status_verifikasi: 'menunggu',
      kapasitas: capacitySummary,
      catatan: values.notes.trim() || null,
    });

    setIsSubmitting(false);

    if (error) {
      setSubmitError('Pendaftaran gagal disimpan. Periksa koneksi lalu coba lagi.');
      return;
    }

    setSubmitted(true);
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      confetti({ particleCount: 90, spread: 72, origin: { y: 0.7 }, colors: ['#004B2B', '#2C9200', '#FFA000'] });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const waUrl = `https://wa.me/${ADMIN_WA_NUMBER}?text=${encodeURIComponent(
    buildWhatsAppMessage(values)
  )}`;

  const roleLabel =
    values.role === 'KELOMPOK_TANI' ? 'Kelompok Tani' : 'Peternak';

  return (
    <div className="page-shell">
      <SiteHeader currentPath="/daftar" onNavigate={onNavigate} showLogin />

      <main className="register-main">
        <div className="container">
          <div className="register-card">
            <a
              href="/"
              className="back-link"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Kembali ke beranda
            </a>

            {submitted ? (
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    marginBottom: '10px',
                  }}
                >
                  <CheckCircle2 size={28} color="#2C9200" aria-hidden="true" />
                  <h1 style={{ fontSize: '1.625rem' }}>Pendaftaran siap dikirim</h1>
                </div>
                <p className="section-desc">
                  Periksa ringkasan data Anda di bawah ini, lalu lanjutkan ke WhatsApp untuk mengirimkannya ke tim Saudagro.
                </p>

                <div className="summary-box">
                  <div className="summary-row">
                    <span className="summary-key">Peran</span>
                    <span className="summary-val">{roleLabel}</span>
                  </div>
                  <div className="summary-row">
                    <span className="summary-key">Nama</span>
                    <span className="summary-val">{values.name.trim()}</span>
                  </div>
                  <div className="summary-row">
                    <span className="summary-key">Email</span>
                    <span className="summary-val">{values.email.trim().toLowerCase()}</span>
                  </div>
                  <div className="summary-row">
                    <span className="summary-key">Nomor HP / WhatsApp</span>
                    <span className="summary-val">{values.phone.trim()}</span>
                  </div>
                  <div className="summary-row">
                    <span className="summary-key">Lokasi</span>
                    <span className="summary-val">
                      Kec. {values.district.trim()}, {values.regency.trim()}
                    </span>
                  </div>

                  {values.role === 'KELOMPOK_TANI' ? (
                    <>
                      <div className="summary-row">
                        <span className="summary-key">Perkiraan luas lahan</span>
                        <span className="summary-val">{values.landAreaHa.trim()} hektare</span>
                      </div>
                      <div className="summary-row">
                        <span className="summary-key">Perkiraan panen / musim</span>
                        <span className="summary-val">{values.harvestPerSeasonKg.trim()} kg</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="summary-row">
                        <span className="summary-key">Jumlah ayam petelur</span>
                        <span className="summary-val">{values.layingHensCount.trim()} ekor</span>
                      </div>
                      <div className="summary-row">
                        <span className="summary-key">Kebutuhan jagung / bulan</span>
                        <span className="summary-val">{values.monthlyCornNeedKg.trim()} kg</span>
                      </div>
                    </>
                  )}

                  {values.notes.trim() && (
                    <div className="summary-row">
                      <span className="summary-key">Catatan</span>
                      <span className="summary-val">{values.notes.trim()}</span>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary"
                  >
                    Lanjutkan ke WhatsApp
                    <ExternalLink size={16} aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    className="nav-link"
                    style={{
                      background: 'transparent',
                      border: '1px solid var(--border-strong)',
                      borderRadius: '8px',
                      padding: '11px 16px',
                    }}
                    onClick={() => setSubmitted(false)}
                  >
                    Ubah data
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <h1 style={{ fontSize: '1.75rem', marginBottom: '8px' }}>
                  Pendaftaran Mitra Saudagro
                </h1>
                <p className="section-desc">
                  Pilih peran Anda terlebih dahulu, lalu lengkapi data usaha untuk uji coba Tahap 1.
                </p>

                <form onSubmit={handleSubmit} noValidate>
                  <div className="role-selector" role="radiogroup" aria-label="Pilih peran mitra">
                    <button
                      type="button"
                      role="radio"
                      aria-checked={values.role === 'KELOMPOK_TANI'}
                      className={`role-option${values.role === 'KELOMPOK_TANI' ? ' selected' : ''}`}
                      onClick={() => handleRoleChange('KELOMPOK_TANI')}
                    >
                      <span className="role-option-title">Kelompok Tani</span>
                      <span className="role-option-desc">Pemasok lot jagung</span>
                    </button>

                    <button
                      type="button"
                      role="radio"
                      aria-checked={values.role === 'PETERNAK'}
                      className={`role-option${values.role === 'PETERNAK' ? ' selected' : ''}`}
                      onClick={() => handleRoleChange('PETERNAK')}
                    >
                      <span className="role-option-title">Peternak</span>
                      <span className="role-option-desc">Peternak ayam petelur</span>
                    </button>
                  </div>

                  <div className="form-grid">
                    <div className="field-group">
                      <label htmlFor="partner-name" className="field-label">
                        Nama lengkap / nama kelompok *
                      </label>
                      <input
                        id="partner-name"
                        type="text"
                        className={`field-input${errors.name ? ' error' : ''}`}
                        placeholder={
                          values.role === 'KELOMPOK_TANI'
                            ? 'Contoh: Kelompok Tani Harapan'
                            : 'Contoh: Budi Santoso / Peternakan Berkah'
                        }
                        value={values.name}
                        onChange={(e) => updateField('name', e.target.value)}
                      />
                      {errors.name && <span className="field-error">{errors.name}</span>}
                    </div>

                    <div className="field-group">
                      <label htmlFor="partner-email" className="field-label">
                        Email untuk login *
                      </label>
                      <input
                        id="partner-email"
                        type="email"
                        autoComplete="email"
                        className={`field-input${errors.email ? ' error' : ''}`}
                        placeholder="nama@email.com"
                        value={values.email}
                        onChange={(e) => updateField('email', e.target.value)}
                      />
                      <span className="field-hint">
                        Kode OTP untuk masuk akan dikirim ke email ini.
                      </span>
                      {errors.email && <span className="field-error">{errors.email}</span>}
                    </div>

                    <div className="field-group">
                      <label htmlFor="partner-phone" className="field-label">
                        Nomor HP / WhatsApp *
                      </label>
                      <input
                        id="partner-phone"
                        type="tel"
                        className={`field-input${errors.phone ? ' error' : ''}`}
                        placeholder="081234567890 atau +6281234567890"
                        value={values.phone}
                        onChange={(e) => updateField('phone', e.target.value)}
                      />
                      <span className="field-hint">
                        Gunakan nomor aktif berawalan 08 atau +62.
                      </span>
                      {errors.phone && <span className="field-error">{errors.phone}</span>}
                    </div>

                    <div className="form-row-2">
                      <div className="field-group">
                        <label htmlFor="partner-regency" className="field-label">
                          Kabupaten / Kota *
                        </label>
                        <input
                          id="partner-regency"
                          type="text"
                          className={`field-input${errors.regency ? ' error' : ''}`}
                          placeholder="Contoh: kabupaten/kota tempat usaha Anda"
                          value={values.regency}
                          onChange={(e) => updateField('regency', e.target.value)}
                        />
                        {errors.regency && (
                          <span className="field-error">{errors.regency}</span>
                        )}
                      </div>

                      <div className="field-group">
                        <label htmlFor="partner-district" className="field-label">
                          Kecamatan *
                        </label>
                        <input
                          id="partner-district"
                          type="text"
                          className={`field-input${errors.district ? ' error' : ''}`}
                          placeholder="Contoh: kecamatan tempat usaha Anda"
                          value={values.district}
                          onChange={(e) => updateField('district', e.target.value)}
                        />
                        {errors.district && (
                          <span className="field-error">{errors.district}</span>
                        )}
                      </div>
                    </div>

                    {values.role === 'KELOMPOK_TANI' ? (
                      <div className="form-row-2">
                        <div className="field-group">
                          <label htmlFor="land-area" className="field-label">
                            Perkiraan luas lahan jagung (hektare) *
                          </label>
                          <input
                            id="land-area"
                            type="number"
                            step="any"
                            min="0"
                            className={`field-input${errors.landAreaHa ? ' error' : ''}`}
                            placeholder="Contoh: 2.5"
                            value={values.landAreaHa}
                            onChange={(e) => updateField('landAreaHa', e.target.value)}
                          />
                          {errors.landAreaHa && (
                            <span className="field-error">{errors.landAreaHa}</span>
                          )}
                        </div>

                        <div className="field-group">
                          <label htmlFor="harvest-kg" className="field-label">
                            Perkiraan panen per musim (kg) *
                          </label>
                          <input
                            id="harvest-kg"
                            type="number"
                            step="any"
                            min="0"
                            className={`field-input${errors.harvestPerSeasonKg ? ' error' : ''}`}
                            placeholder="Contoh: 5000"
                            value={values.harvestPerSeasonKg}
                            onChange={(e) =>
                              updateField('harvestPerSeasonKg', e.target.value)
                            }
                          />
                          {errors.harvestPerSeasonKg && (
                            <span className="field-error">
                              {errors.harvestPerSeasonKg}
                            </span>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="form-row-2">
                        <div className="field-group">
                          <label htmlFor="hens-count" className="field-label">
                            Jumlah ayam petelur (ekor) *
                          </label>
                          <input
                            id="hens-count"
                            type="number"
                            step="1"
                            min="0"
                            className={`field-input${errors.layingHensCount ? ' error' : ''}`}
                            placeholder="Contoh: 1000"
                            value={values.layingHensCount}
                            onChange={(e) =>
                              updateField('layingHensCount', e.target.value)
                            }
                          />
                          {errors.layingHensCount && (
                            <span className="field-error">
                              {errors.layingHensCount}
                            </span>
                          )}
                        </div>

                        <div className="field-group">
                          <label htmlFor="corn-need" className="field-label">
                            Kebutuhan jagung per bulan (kg) *
                          </label>
                          <input
                            id="corn-need"
                            type="number"
                            step="any"
                            min="0"
                            className={`field-input${errors.monthlyCornNeedKg ? ' error' : ''}`}
                            placeholder="Contoh: 1500"
                            value={values.monthlyCornNeedKg}
                            onChange={(e) =>
                              updateField('monthlyCornNeedKg', e.target.value)
                            }
                          />
                          {errors.monthlyCornNeedKg && (
                            <span className="field-error">
                              {errors.monthlyCornNeedKg}
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="field-group">
                      <label htmlFor="partner-notes" className="field-label">
                        Catatan (opsional)
                      </label>
                      <textarea
                        id="partner-notes"
                        rows={3}
                        className="field-textarea"
                        placeholder="Informasi tambahan tentang jadwal panen, kebutuhan pakan, atau akses lokasi."
                        value={values.notes}
                        onChange={(e) => updateField('notes', e.target.value)}
                      />
                    </div>

                    <div className={`consent-field${errors.agreed ? ' error' : ''}`}>
                      <label htmlFor="partner-agreement" className="consent-label">
                        <input
                          id="partner-agreement"
                          type="checkbox"
                          checked={agreed}
                          aria-invalid={Boolean(errors.agreed)}
                          aria-describedby={errors.agreed ? 'partner-agreement-error' : undefined}
                          onChange={(e) => {
                            setAgreed(e.target.checked);
                            if (e.target.checked) {
                              setErrors((prev) => ({ ...prev, agreed: undefined }));
                            }
                          }}
                        />
                        <span>
                          Saya sudah membaca dan menyetujui{' '}
                          <a href="/syarat-ketentuan" target="_blank" rel="noreferrer">
                            Syarat dan Ketentuan
                          </a>{' '}
                          serta{' '}
                          <a href="/privasi" target="_blank" rel="noreferrer">
                            Kebijakan Privasi
                          </a>{' '}
                          Saudagro. *
                        </span>
                      </label>
                      {errors.agreed && (
                        <span id="partner-agreement-error" className="field-error" role="alert">
                          {errors.agreed}
                        </span>
                      )}
                    </div>

                    {submitError && <p className="field-error">{submitError}</p>}

                    <div>
                      <button
                        type="submit"
                        className="btn-primary"
                        disabled={isSubmitting}
                      >
                        {isSubmitting ? <BusyLabel text="Mengirim pendaftaran…" /> : 'Kirim Pendaftaran'}
                      </button>
                    </div>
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
