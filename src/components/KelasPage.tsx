import React, { useState } from 'react';
import { ArrowRight, BookOpen, CalendarDays, MessageCircle } from 'lucide-react';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';
import { ADMIN_WA_NUMBER, komposisiPakan } from '../lib/core';
import { formatNumber } from '../lib/format';

interface KelasPageProps {
  onNavigate: (to: string) => void;
}

// Jadwal di bawah adalah CONTOH format kelas bulanan. Jadwal resmi diumumkan
// admin lewat WhatsApp setelah mitra terverifikasi.
const JADWAL_CONTOH = [
  {
    topik: 'Menjaga kadar air jagung pakan',
    isi: 'Cara mengeringkan dan menyimpan jagung agar kadar air tetap di bawah 15 persen.',
    untuk: 'Petani jagung',
  },
  {
    topik: 'Menghitung kebutuhan pakan per bulan',
    isi: 'Menghitung kebutuhan jagung, dedak, dan konsentrat dari jumlah ayam petelur.',
    untuk: 'Peternak',
  },
  {
    topik: 'Aturan mutu telur 7 hari',
    isi: 'Perputaran stok telur maksimal 7 hari sejak produksi, dan cara mencatatnya.',
    untuk: 'Peternak',
  },
];

export const KelasPage: React.FC<KelasPageProps> = ({ onNavigate }) => {
  const [totalKg, setTotalKg] = useState('1000');
  const total = Number(totalKg);
  const komposisi =
    Number.isFinite(total) && total > 0 ? komposisiPakan(total) : null;

  const waUrl = `https://wa.me/${ADMIN_WA_NUMBER}?text=${encodeURIComponent(
    'Halo Admin Saudagro Palu, saya ingin ikut kelas dan konsultasi gratis bulanan.'
  )}`;

  return (
    <div className="page-shell">
      <SiteHeader currentPath="/kelas" onNavigate={onNavigate} showLogin />
      <main>
        <section className="section">
          <div className="container">
            <p className="section-eyebrow">Kelas Gratis Bulanan</p>
            <h1 className="section-title">Belajar bareng, tiap bulan, tanpa biaya</h1>
            <p className="section-desc" style={{ maxWidth: 640 }}>
              Mitra petani dan peternak mengikuti kelas teknis dan konsultasi
              gratis setiap bulan. Materinya praktis: mutu jagung, hitungan
              pakan, dan aturan mutu telur.
            </p>

            <div className="kelas-grid">
              {JADWAL_CONTOH.map((kelas) => (
                <article key={kelas.topik} className="kelas-card">
                  <BookOpen size={22} color="#2C9200" aria-hidden="true" />
                  <h2>{kelas.topik}</h2>
                  <p>{kelas.isi}</p>
                  <p className="kelas-meta">
                    <CalendarDays size={15} aria-hidden="true" /> Untuk {kelas.untuk}
                    {' · '}jadwal contoh, resmi diumumkan admin
                  </p>
                </article>
              ))}
            </div>

            <div className="kelas-cta">
              <div>
                <h2>Mau ikut kelas berikutnya?</h2>
                <p>
                  Daftar sebagai mitra dulu, atau tanya jadwal langsung ke admin
                  lewat WhatsApp.
                </p>
              </div>
              <div className="hero-actions">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => onNavigate('/daftar')}
                >
                  Daftar sebagai Mitra
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
                <a className="btn-secondary-link" href={waUrl} target="_blank" rel="noreferrer">
                  <MessageCircle size={17} aria-hidden="true" /> Tanya Admin di WhatsApp
                </a>
              </div>
            </div>
          </div>
        </section>

        <section className="section section-surface">
          <div className="container pricing-layout">
            <div>
              <p className="section-eyebrow">Pembelian Pakan Kolektif</p>
              <h2 className="section-title">Hitung komposisi pakan anggota</h2>
              <p className="section-desc">
                Komposisi acuan anggota Saudagro: 15 dedak, 35 konsentrat, 50
                jagung. Masukkan total kebutuhan pakan, rincian kilogramnya
                langsung terhitung.
              </p>
            </div>
            <div className="price-breakdown">
              <div className="field-group">
                <label htmlFor="total-pakan" className="field-label">
                  Total kebutuhan pakan (kg)
                </label>
                <input
                  id="total-pakan"
                  type="number"
                  min="1"
                  inputMode="numeric"
                  className="field-input"
                  value={totalKg}
                  onChange={(e) => setTotalKg(e.target.value)}
                />
              </div>
              {komposisi ? (
                <>
                  <div className="price-row">
                    <div>
                      <p className="price-row-label">Dedak (15)</p>
                      <p className="price-row-note">Dibeli kolektif dari luar</p>
                    </div>
                    <span className="price-row-tag">{formatNumber(komposisi.dedakKg)} kg</span>
                  </div>
                  <div className="price-row">
                    <div>
                      <p className="price-row-label">Konsentrat (35)</p>
                      <p className="price-row-note">Dibeli kolektif dari luar</p>
                    </div>
                    <span className="price-row-tag">{formatNumber(komposisi.konsentratKg)} kg</span>
                  </div>
                  <div className="price-row highlight">
                    <div>
                      <p className="price-row-label">Jagung (50)</p>
                      <p className="price-row-note">Dari petani mitra di Sigi</p>
                    </div>
                    <span className="price-row-tag">{formatNumber(komposisi.jagungKg)} kg</span>
                  </div>
                </>
              ) : (
                <p className="field-error">Masukkan total kebutuhan lebih dari 0 kg.</p>
              )}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter onNavigate={onNavigate} />
    </div>
  );
};
