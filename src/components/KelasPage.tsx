import React, { useState } from 'react';
import { ArrowRight, CalendarDays, Check, MessageCircle, Plus } from 'lucide-react';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';
import { getDashboardPathForRole, useAuth } from '../context/AuthContext';
import { ADMIN_WA_NUMBER, komposisiPakan } from '../lib/core';
import { formatNumber } from '../lib/format';

interface KelasPageProps {
  onNavigate: (to: string) => void;
}

// Foto stok yang sama dengan landing dan halaman Tentang.
const PHOTO = {
  field:
    'https://images.pexels.com/photos/8411350/pexels-photo-8411350.jpeg?auto=compress&cs=tinysrgb&w=900&h=700&fit=crop',
  cob: 'https://images.pexels.com/photos/37924359/pexels-photo-37924359.jpeg?auto=compress&cs=tinysrgb&w=900',
  hen: 'https://images.pexels.com/photos/2255459/pexels-photo-2255459.jpeg?auto=compress&cs=tinysrgb&w=900&h=700&fit=crop',
  egg: 'https://images.pexels.com/photos/10276378/pexels-photo-10276378.jpeg?auto=compress&cs=tinysrgb&w=900',
};

// Materi kelas bulanan. Tanggal kelas tidak ditulis di halaman ini:
// jadwal resmi diumumkan admin lewat WhatsApp ke mitra terverifikasi.
const MATERI = [
  {
    topik: 'Menjaga kadar air jagung pakan',
    isi: 'Cara mengeringkan dan menyimpan jagung agar kadar air tetap di bawah 15 persen, supaya jagung yang diserahkan ke peternak mutunya terjaga.',
    untuk: 'Petani jagung',
    foto: PHOTO.cob,
    alt: 'Tongkol jagung',
  },
  {
    topik: 'Menghitung kebutuhan pakan per bulan',
    isi: 'Menghitung kebutuhan jagung, dedak, dan konsentrat dari jumlah ayam petelur, memakai komposisi acuan 15 : 35 : 50.',
    untuk: 'Peternak',
    foto: PHOTO.hen,
    alt: 'Ayam petelur',
  },
  {
    topik: 'Aturan mutu telur 7 hari',
    isi: 'Perputaran stok telur maksimal 7 hari sejak produksi, dan cara mencatatnya supaya telur lama tidak tertumpuk.',
    untuk: 'Peternak',
    foto: PHOTO.egg,
    alt: 'Telur ayam',
  },
];

const CARA_IKUT = [
  { judul: 'Daftar sebagai mitra', isi: 'Isi formulir pendaftaran dengan email dan nomor WhatsApp aktif.' },
  { judul: 'Verifikasi admin', isi: 'Admin memeriksa pendaftaran dan menghubungi lewat WhatsApp.' },
  { judul: 'Terima jadwal kelas', isi: 'Jadwal kelas bulanan diumumkan admin lewat WhatsApp.' },
  { judul: 'Ikut kelas dan konsultasi', isi: 'Bawa pertanyaan soal mutu jagung, hitungan pakan, atau mutu telur.' },
];

const FAQ = [
  {
    tanya: 'Kelasnya benar-benar gratis?',
    jawab: 'Gratis untuk mitra Saudagro. Kelas teknis dan konsultasi diadakan setiap bulan tanpa biaya untuk petani dan peternak mitra.',
  },
  {
    tanya: 'Siapa yang bisa ikut?',
    jawab: 'Petani jagung dan peternak ayam petelur yang sudah terdaftar dan terverifikasi sebagai mitra. Calon mitra bisa daftar dulu lewat halaman pendaftaran.',
  },
  {
    tanya: 'Jadwal kelasnya kapan?',
    jawab: 'Jadwal resmi diumumkan admin lewat WhatsApp ke mitra terverifikasi. Kalau belum jadi mitra, tanya jadwal terdekat ke admin lewat WhatsApp.',
  },
  {
    tanya: 'Bisa konsultasi di luar materi kelas?',
    jawab: 'Bisa. Sesi kelas juga dipakai untuk konsultasi, misalnya hitungan kebutuhan pakan atau cara menjaga mutu jagung dan telur.',
  },
];

export const KelasPage: React.FC<KelasPageProps> = ({ onNavigate }) => {
  const { mitra, loading: authLoading } = useAuth();
  const [totalKg, setTotalKg] = useState('1000');
  const total = Number(totalKg);
  const komposisi =
    Number.isFinite(total) && total > 0 ? komposisiPakan(total) : null;

  const waUrl = `https://wa.me/${ADMIN_WA_NUMBER}?text=${encodeURIComponent(
    'Halo Admin Saudagro, saya ingin ikut kelas dan konsultasi gratis bulanan.'
  )}`;

  const ctaUtama = authLoading ? null : mitra ? (
    <button
      type="button"
      className="kl-btn kl-btn-orange"
      onClick={() => onNavigate(getDashboardPathForRole(mitra.jenis))}
    >
      Buka Dashboard
    </button>
  ) : (
    <button
      type="button"
      className="kl-btn kl-btn-orange"
      onClick={() => onNavigate('/daftar')}
    >
      Daftar sebagai Mitra
    </button>
  );

  const terdekat = MATERI[0];

  return (
    <div className="page-shell kl-page">
      <SiteHeader currentPath="/kelas" onNavigate={onNavigate} showLogin />
      <main>
        {/* Pembuka: teks kiri, kolase foto lengkung kanan */}
        <section className="kl-hero">
          <div className="kl-wrap kl-hero-grid">
            <div>
              <h1>
                Belajar bareng, tiap bulan, <span>tanpa biaya</span>
              </h1>
              <p className="kl-lede">
                Mitra petani dan peternak mengikuti kelas teknis dan
                konsultasi gratis setiap bulan. Materinya praktis: mutu
                jagung, hitungan pakan, dan aturan mutu telur.
              </p>
              <div className="kl-actions">
                {ctaUtama}
                <a className="kl-btn kl-btn-ghost" href={waUrl} target="_blank" rel="noreferrer">
                  <MessageCircle size={17} aria-hidden="true" /> Tanya Admin di WhatsApp
                </a>
              </div>
            </div>
            <div className="kl-collage" aria-hidden="true">
              <img className="kl-arch-tall" src={PHOTO.field} alt="" />
              <img className="kl-arch-round" src={PHOTO.hen} alt="" />
            </div>
          </div>
          <svg className="kl-wave" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0,90 L0,58 Q180,6 360,44 T720,52 T1080,34 T1440,56 L1440,90 Z" />
          </svg>
        </section>

        {/* Kelas terdekat menonjol: panel hijau besar */}
        <section className="kl-wrap kl-section" aria-label="Kelas terdekat">
          <div className="kl-next">
            <div className="kl-next-copy">
              <p className="kl-next-tag">
                <CalendarDays size={16} aria-hidden="true" /> Kelas terdekat · untuk {terdekat.untuk.toLowerCase()}
              </p>
              <h2>{terdekat.topik}</h2>
              <p>{terdekat.isi}</p>
              <ul className="kl-checks">
                <li><span><Check size={13} aria-hidden="true" /></span> Kapan jagung cukup kering untuk disimpan</li>
                <li><span><Check size={13} aria-hidden="true" /></span> Cara menyimpan supaya kadar air tidak naik lagi</li>
                <li><span><Check size={13} aria-hidden="true" /></span> Sesi tanya jawab dan konsultasi sesudah materi</li>
              </ul>
              <p className="kl-next-note">
                Jadwal resmi diumumkan admin lewat WhatsApp ke mitra
                terverifikasi.
              </p>
              <div className="kl-actions">
                {ctaUtama}
                <a className="kl-btn kl-btn-light" href={waUrl} target="_blank" rel="noreferrer">
                  <MessageCircle size={17} aria-hidden="true" /> Tanya jadwal ke admin
                </a>
              </div>
            </div>
            <figure className="kl-next-photo">
              <img src={terdekat.foto} alt={terdekat.alt} />
            </figure>
          </div>
        </section>

        {/* Materi bulan ini: daftar baris, bukan kartu sama rata */}
        <section className="kl-wrap kl-section" aria-label="Materi kelas bulan ini">
          <h2 className="kl-h2">Materi kelas bulan ini</h2>
          <p className="kl-sub">
            Tiga materi yang dibahas bergantian untuk petani dan peternak.
            Urutannya mengikuti kebutuhan mitra di lapangan.
          </p>
          <ol className="kl-materi">
            {MATERI.map((m, i) => (
              <li key={m.topik} className={i === 0 ? 'kl-materi-row is-next' : 'kl-materi-row'}>
                <span className="kl-materi-no">{i + 1}</span>
                <img src={m.foto} alt={m.alt} loading="lazy" />
                <div>
                  <h3>{m.topik}</h3>
                  <p>{m.isi}</p>
                </div>
                <span className="kl-materi-for">Untuk {m.untuk}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* Kalkulator pakan ditonjolkan */}
        <section className="kl-calc-band" aria-label="Kalkulator komposisi pakan">
          <div className="kl-wrap kl-calc-grid">
            <div>
              <h2 className="kl-h2">Hitung komposisi pakan anggota</h2>
              <p className="kl-sub">
                Pembelian pakan kolektif memakai komposisi acuan 15 dedak,
                35 konsentrat, 50 jagung. Masukkan total kebutuhan pakan,
                rincian kilogramnya langsung terhitung. Jagungnya dari
                petani mitra.
              </p>
              <div className="kl-calc-input">
                <label htmlFor="total-pakan">Total kebutuhan pakan (kg)</label>
                <input
                  id="total-pakan"
                  type="number"
                  min="1"
                  inputMode="numeric"
                  value={totalKg}
                  onChange={(e) => setTotalKg(e.target.value)}
                />
                <div className="kl-chips">
                  {[500, 1000, 2000].map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={total === n ? 'kl-chip is-on' : 'kl-chip'}
                      onClick={() => setTotalKg(String(n))}
                    >
                      {formatNumber(n)} kg
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="kl-calc-card">
              {komposisi ? (
                <>
                  <div className="kl-ratio" aria-hidden="true">
                    <span className="kl-ratio-dedak" />
                    <span className="kl-ratio-konsentrat" />
                    <span className="kl-ratio-jagung" />
                  </div>
                  <dl className="kl-calc-rows">
                    <div>
                      <dt>Dedak <small>15 · dibeli kolektif</small></dt>
                      <dd>{formatNumber(komposisi.dedakKg)} kg</dd>
                    </div>
                    <div>
                      <dt>Konsentrat <small>35 · dibeli kolektif</small></dt>
                      <dd>{formatNumber(komposisi.konsentratKg)} kg</dd>
                    </div>
                    <div className="kl-calc-main">
                      <dt>Jagung <small>50 · dari petani mitra</small></dt>
                      <dd>{formatNumber(komposisi.jagungKg)} kg</dd>
                    </div>
                  </dl>
                  <p className="kl-calc-note">
                    Dari {formatNumber(total)} kg pakan, separuhnya jagung
                    dari petani mitra Saudagro.
                  </p>
                </>
              ) : (
                <p className="field-error">Masukkan total kebutuhan lebih dari 0 kg.</p>
              )}
            </div>
          </div>
        </section>

        {/* Cara ikut: jalur langkah, bukan kartu */}
        <section className="kl-wrap kl-section" aria-label="Cara ikut kelas">
          <h2 className="kl-h2">Cara ikut kelas</h2>
          <ol className="kl-steps">
            {CARA_IKUT.map((s, i) => (
              <li key={s.judul}>
                <span className="kl-step-no">{i + 1}</span>
                <h3>{s.judul}</h3>
                <p>{s.isi}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Tanya jawab singkat */}
        <section className="kl-wrap kl-section kl-faq-grid" aria-label="Tanya jawab kelas">
          <div>
            <h2 className="kl-h2">Sering ditanyakan</h2>
            <p className="kl-sub">
              Belum terjawab di sini? Tanya langsung ke admin lewat WhatsApp.
            </p>
            <a className="kl-btn kl-btn-ghost" href={waUrl} target="_blank" rel="noreferrer">
              <MessageCircle size={17} aria-hidden="true" /> Tanya Admin di WhatsApp
            </a>
          </div>
          <div className="kl-faq">
            {FAQ.map((f) => (
              <details key={f.tanya}>
                <summary>
                  {f.tanya}
                  <Plus size={18} aria-hidden="true" />
                </summary>
                <p>{f.jawab}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Penutup */}
        <section className="kl-wrap kl-closing" aria-label="Ikut kelas berikutnya">
          <div className="kl-closing-strip">
            <div>
              <h2>Mau ikut kelas berikutnya?</h2>
              <p>
                {mitra
                  ? 'Jadwal kelas diumumkan admin lewat WhatsApp. Pantau pesanan dan lot dari dashboard.'
                  : 'Daftar sebagai mitra dulu, atau tanya jadwal langsung ke admin lewat WhatsApp.'}
              </p>
            </div>
            <div className="kl-actions">
              {ctaUtama}
              <a className="kl-btn kl-btn-light" href={waUrl} target="_blank" rel="noreferrer">
                <MessageCircle size={17} aria-hidden="true" /> WhatsApp admin
                <ArrowRight size={16} aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter onNavigate={onNavigate} />
    </div>
  );
};
