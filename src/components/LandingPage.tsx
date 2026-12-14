import React, { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, Check, MessageCircle, Wheat } from 'lucide-react';
import { supabase, IS_DEMO } from '../lib/supabase';
import { ADMIN_WA_NUMBER, hitungHarga } from '../lib/core';
import { formatRupiah, formatDate } from '../lib/format';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';
import { SkeletonPrice } from './Loading';
import { BackToTop } from './PageTransition';

interface LandingPageProps {
  onNavigate: (to: string) => void;
}

const STEPS = [
  {
    number: '01',
    title: 'Daftar sebagai mitra',
    description:
      'Petani jagung atau peternak mengisi data usaha dan kapasitas melalui formulir pendaftaran.',
  },
  {
    number: '02',
    title: 'Verifikasi',
    description:
      'Tim Saudagro memeriksa kelengkapan data kelompok tani atau peternak sebelum kemitraan aktif.',
  },
  {
    number: '03',
    title: 'Buat komitmen pesanan atau daftarkan lot jagung',
    description:
      'Peternak mengajukan komitmen kebutuhan jagung, dan petani mendaftarkan lot yang siap panen.',
  },
  {
    number: '04',
    title: 'Pengiriman dan serah terima',
    description:
      'Tim mengantarkan lot jagung ke peternak dan mencatat serah terima dengan berita acara serta foto.',
  },
];


export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  const [hargaRef, setHargaRef] = useState<{ harga_per_kg: number; berlaku_dari: string } | null>(null);
  const [hargaLoading, setHargaLoading] = useState(true);
  const [showStickyCta, setShowStickyCta] = useState(false);
  const [showToc, setShowToc] = useState(false);
  const [activeSection, setActiveSection] = useState('apa-itu');
  const [barsMounted, setBarsMounted] = useState(false);
  const [selectedRatio, setSelectedRatio] = useState<string | null>(null);
  const [selectedPrice, setSelectedPrice] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => setShowStickyCta(window.scrollY > 560);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Daftar isi baru muncul setelah hero terlewati, supaya layar pertama
  // hanya punya satu navbar dan tidak membingungkan calon pengguna.
  useEffect(() => {
    const hero = document.querySelector('.hero-section');
    if (!hero) return;
    const observer = new IntersectionObserver(
      ([entry]) => setShowToc(!entry.isIntersecting && entry.boundingClientRect.top < 0),
      { rootMargin: '-120px 0px 0px 0px' }
    );
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  // Bar grafik masuk dengan stagger 45ms per bar saat mount (ala HMTI),
  // bukan saat scroll masuk viewport.
  useEffect(() => {
    const raf = requestAnimationFrame(() => setBarsMounted(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  // Scrollspy daftar isi: item aktif jadi pill hijau tua.
  useEffect(() => {
    const ids = ['apa-itu', 'cara-kerja', 'harga', 'layanan', 'mutu', 'harga-mingguan', 'faq'];
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        });
      },
      { rootMargin: '-30% 0px -60% 0px' }
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    supabase
      .from('harga_referensi')
      .select('harga_per_kg, berlaku_dari')
      .order('berlaku_dari', { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (!active) return;
        if (data) setHargaRef(data as { harga_per_kg: number; berlaku_dari: string });
        setHargaLoading(false);
      });
    return () => { active = false; };
  }, []);

  return (
    <div className="page-shell">
      <SiteHeader
        currentPath="/"
        onNavigate={onNavigate}
        showLogin
        tocVisible={showToc}
        tocActiveId={activeSection}
        tocItems={[
          { id: 'apa-itu', label: 'Apa itu Saudagro' },
          { id: 'cara-kerja', label: 'Cara kerja' },
          { id: 'harga', label: 'Harga transparan' },
          { id: 'layanan', label: 'Layanan anggota' },
          { id: 'mutu', label: 'Mutu telur' },
          { id: 'harga-mingguan', label: 'Harga mingguan' },
          { id: 'faq', label: 'Tanya jawab' },
        ]}
      />


      <main>
        {/* Hero */}
        <section className="hero-section">
          <div className="container hero-grid">
            <div>
              <span className="hero-badge">Uji coba terbatas Tahap 1</span>
              <h1
                className="hero-title"
               
              >
                Jagung petani <span className="hero-mark">Sigi</span>, sampai ke
                kandang peternak <span className="hero-mark">Palu</span>.
              </h1>
              <p
                className="hero-subtitle"
               
              >
                Saudagro menghubungkan petani jagung dan peternak ayam petelur
                dengan harga tiga angka yang terbuka. Margin kami{' '}
                <strong>maksimal 5 persen</strong> dan tampil terpisah di setiap
                pesanan.
              </p>
              <div
                className="hero-actions"
               
              >
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => onNavigate('/daftar')}
                >
                  Daftar sebagai Mitra
                  <ArrowRight size={19} aria-hidden="true" />
                </button>
                <a
                  href="/#cara-kerja"
                  className="btn-secondary-link"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/#cara-kerja');
                  }}
                >
                  Lihat cara kerja
                </a>
              </div>
              <ul
                className="hero-points"
               
              >
                <li>
                  <Check size={17} strokeWidth={3} aria-hidden="true" />
                  Harga tiga angka terbuka
                </li>
                <li>
                  <Check size={17} strokeWidth={3} aria-hidden="true" />
                  Kelas gratis tiap bulan
                </li>
                <li>
                  <Check size={17} strokeWidth={3} aria-hidden="true" />
                  Serah terima tercatat
                </li>
              </ul>
            </div>

            <div
              className="hero-price-panel"
             
            >
              <div className="hero-price-head">
                <span className="hero-price-label">
                  Harga referensi minggu ini
                </span>
                {IS_DEMO ? (
                  <span className="hero-price-chip">Data contoh</span>
                ) : (
                  hargaRef && (
                    <span className="hero-price-chip soft">
                      Berlaku dari {formatDate(hargaRef.berlaku_dari)}
                    </span>
                  )
                )}
              </div>

              {hargaRef ? (
                <>
                  <p className="hero-price-big">
                    <span className="amount">
                      {formatRupiah(hargaRef.harga_per_kg)}
                    </span>
                    <span className="per">/ kg</span>
                  </p>
                  <p className="hero-price-caption">
                    Harga yang diterima petani
                    {IS_DEMO
                      ? `, berlaku dari ${formatDate(hargaRef.berlaku_dari)}`
                      : ''}
                    .
                  </p>
                  <div className="hero-price-rows">
                    <div className="hero-price-row">
                      <span className="name">
                        Margin Saudagro
                        <small>Maksimal 5 persen, tampil terpisah</small>
                      </span>
                      <span className="value">
                        {formatRupiah(
                          hitungHarga(hargaRef.harga_per_kg).marginPerKg
                        )}
                        /kg
                      </span>
                    </div>
                    <div className="hero-price-row total">
                      <span className="name">Harga dibayar peternak</span>
                      <span className="value">
                        {formatRupiah(
                          hitungHarga(hargaRef.harga_per_kg).hargaJualPerKg
                        )}
                        /kg
                      </span>
                    </div>
                  </div>
                </>
              ) : hargaLoading ? (
                  <SkeletonPrice />
                ) : (
                  <p className="hero-price-empty">
                    Harga referensi minggu ini diumumkan admin kepada mitra terdaftar. Tanya langsung lewat WhatsApp untuk angka terbaru.
                  </p>
                )
              }

              <div className="hero-route" aria-hidden="true">
                <svg viewBox="0 0 420 64" role="presentation">
                  <path
                    className="hero-route-path"
                    d="M14 46 C 120 6, 300 58, 406 18"
                    fill="none"
                    stroke="rgba(255,255,255,0.65)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <circle cx="14" cy="46" r="7" fill="#2C9200" stroke="#fff" strokeWidth="2.5" />
                  <circle cx="406" cy="18" r="7" fill="#FFA000" stroke="#fff" strokeWidth="2.5" />
                </svg>
                <div className="hero-route-labels">
                  <div>
                    <strong>Sigi</strong>
                    <span>Petani jagung</span>
                  </div>
                  <div className="end">
                    <strong>Palu</strong>
                    <span>Peternak ayam petelur</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Cara Kerja: 4 Langkah */}

        {/* Apa itu Saudagro: penjelasan gamblang untuk yang baru pertama dengar */}
        <section id="apa-itu" className="section explain-section" aria-label="Apa itu Saudagro">
          <div className="container">
            <p className="section-eyebrow">Apa itu Saudagro?</p>
            <h2 className="section-title">
              Kami mempertemukan petani jagung dan peternak ayam, dengan harga yang terbuka.
            </h2>
            <div className="explain-grid">
              <article className="explain-card">
                <strong>Petani Sigi, peternak Palu</strong>
                <p>Petani jagung di Sigi menjual panennya lewat Saudagro. Peternak ayam petelur di Palu membeli jagung itu untuk pakan.</p>
              </article>
              <article className="explain-card">
                <strong>Harga tiga angka, terbuka</strong>
                <p>Setiap pesanan menampilkan harga petani, margin Saudagro maksimal 5 persen, dan harga yang dibayar peternak. Tidak ada potongan tersembunyi.</p>
              </article>
              <article className="explain-card">
                <strong>Dana ditahan, aman untuk dua pihak</strong>
                <p>Uang peternak ditahan dulu. Jagung sampai dan serah terima tercatat, dana diteruskan ke petani. Belum ada konfirmasi dalam 3 hari, dana rilis otomatis.</p>
              </article>
              <article className="explain-card">
                <strong>Kelas gratis tiap bulan</strong>
                <p>Mitra ikut kelas dan konsultasi gratis setiap bulan, soal budidaya jagung dan pakan ayam.</p>
              </article>
            </div>
          </div>
        </section>

        <section id="cara-kerja" className="section">
          <div className="container">
            <div className="section-header">
              <p className="section-eyebrow">
                Cara Kerja
              </p>
              <h2 className="section-title">
                Empat langkah kemitraan
              </h2>
              <p className="section-desc">
                Petani jagung dan peternak menjalankan alur transaksi terstruktur dari pendaftaran hingga serah terima barang.
              </p>
            </div>

            <div className="steps-grid">
              {STEPS.map((step) => (
                <article
                  key={step.number}
                  className="step-card"
                 
                 
                >
                  <span className="step-number">{step.number}</span>
                  <h3 className="step-title">{step.title}</h3>
                  <p className="step-text">{step.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Harga Transparan */}
        <section id="harga" className="section section-surface">
          <div className="container pricing-layout">
            <div>
              <p className="section-eyebrow">
                Harga Transparan
              </p>
              <h2 className="section-title">
                Tiga angka terbuka di setiap pesanan
              </h2>
              <p className="section-desc">
                Setiap transaksi menampilkan tiga angka terpisah agar petani dan peternak dapat memverifikasi keadilan harga secara langsung.
              </p>
            </div>

            <div className="price-breakdown price-breakdown--formula">
              <div
                className="price-row"
              >
                <div>
                  <p className="price-row-label">Harga petani</p>
                  <p className="price-row-note">Nilai yang diterima langsung oleh petani atau kelompok tani</p>
                </div>
                <span className="price-row-tag">Harga dasar</span>
              </div>

              <div
                className="price-row"
              >
                <div>
                  <p className="price-row-label">Margin Saudagro</p>
                  <p className="price-row-note">Biaya operasional dan konsolidasi yang dibatasi terbuka</p>
                </div>
                <span
                  className="price-row-tag"
                 
                 
                 
                  aria-label="Maksimal 5 persen"
                >
                  Maks. 5%
                </span>
              </div>

              <div
                className="price-row highlight"
              >
                <div>
                  <p className="price-row-label">Harga jual</p>
                  <p className="price-row-note">Total harga yang dibayar peternak sesuai rincian di atas</p>
                </div>
                <span className="price-row-tag">Terverifikasi</span>
              </div>
            </div>
          </div>
        </section>

        {/* Dua Fungsi Saudagro */}
        <section id="layanan" className="section">
          <div className="container">
            <div className="section-header">
              <p className="section-eyebrow">Layanan Anggota</p>
              <h2 className="section-title">Dua fungsi utama Saudagro</h2>
            </div>

            <div className="functions-grid">
              <article className="function-primary">
                <span className="function-icon-chip">
                  <Wheat size={26} aria-hidden="true" />
                </span>
                <h3>Pembelian pakan kolektif untuk anggota</h3>
                <p>
                  Saudagro mengoordinasikan pembelian pakan kolektif bagi anggota peternak, mencakup jagung, dedak, dan konsentrat dari luar dengan komposisi acuan berikut.
                </p>
                <div
                  className="ratio-bar"
                  role="img"
                  aria-label="Komposisi acuan pakan: 15 dedak, 35 konsentrat, 50 jagung"
                >
                  <div
                    className={`ratio-segment dedak${selectedRatio && selectedRatio !== 'dedak' ? ' is-dim' : ''}`}
                    style={{ width: barsMounted ? '15%' : '0%', transitionDelay: '$0ms' }}
                  >
                    <span className="ratio-num">15</span>
                    <span className="ratio-name">Dedak</span>
                  </div>
                  <div
                    className={`ratio-segment konsentrat${selectedRatio && selectedRatio !== 'konsentrat' ? ' is-dim' : ''}`}
                    style={{ width: barsMounted ? '35%' : '0%', transitionDelay: '$45ms' }}
                  >
                    <span className="ratio-num">35</span>
                    <span className="ratio-name">Konsentrat</span>
                  </div>
                  <div
                    className={`ratio-segment jagung${selectedRatio && selectedRatio !== 'jagung' ? ' is-dim' : ''}`}
                    style={{ width: barsMounted ? '50%' : '0%', transitionDelay: '$90ms' }}
                  >
                    <span className="ratio-num">50</span>
                    <span className="ratio-name">Jagung</span>
                  </div>
                </div>
                <div className="ratio-legend" role="group" aria-label="Sorot komposisi pakan">
                  {[
                    ['dedak', 'Dedak', '15'],
                    ['konsentrat', 'Konsentrat', '35'],
                    ['jagung', 'Jagung dari petani Sigi', '50'],
                  ].map(([key, label, value]) => (
                    <button
                      key={key}
                      type="button"
                      className={`ratio-legend-btn${selectedRatio === key ? ' active' : ''}`}
                      aria-pressed={selectedRatio === key}
                      onClick={() =>
                        setSelectedRatio(selectedRatio === key ? null : key)
                      }
                    >
                      <span className={`dot ${key}`} /> {label}{' '}
                      <strong>{value}</strong>
                    </button>
                  ))}
                </div>
              </article>

              <article className="function-secondary">
                <span className="function-icon-chip light">
                  <BookOpen size={26} aria-hidden="true" />
                </span>
                <h3>Kelas dan konsultasi gratis bulanan</h3>
                <p className="section-desc">
                  Petani dan peternak anggota mengikuti kelas teknis dan sesi konsultasi gratis setiap bulan untuk menjaga kualitas budidaya dan pakan.
                </p>
                <a
                  href="/kelas"
                  className="btn-secondary-link"
                  style={{ marginTop: 'auto', alignSelf: 'flex-start' }}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/kelas');
                  }}
                >
                  Lihat jadwal kelas
                  <ArrowRight size={17} aria-hidden="true" />
                </a>
              </article>
            </div>
          </div>
        </section>

        {/* Aturan Mutu & Ekonomi Sirkular */}
        <section id="mutu" className="section section-surface">
          <div className="container">
            <div className="rule-banner">
              <div className="rule-days" aria-hidden="true">
                <strong>7</strong>
                <span>hari</span>
              </div>
              <p>
                Aturan mutu telur: peternak mitra wajib menjaga perputaran
                stok telur maksimal 7 hari sejak produksi.
              </p>
            </div>

            <div className="circular-strip">
              <div>
                <p className="section-eyebrow">Ekonomi Sirkular</p>
                <h3>Pemanfaatan limbah ternak</h3>
              </div>
              <div className="circular-items">
                <div className="circular-item">
                  <strong>Kotoran ternak</strong>
                  <span>Diolah menjadi pupuk organik untuk lahan pertanian.</span>
                </div>
                <div className="circular-item">
                  <strong>Cangkang telur</strong>
                  <span>Diolah menjadi suplemen pakan atau tepung kalsium.</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Harga Referensi Mingguan */}
        <section id="harga-mingguan" className="section">
          <div className="container pricing-layout">
            <div>
              <p className="section-eyebrow">Harga Referensi Mingguan</p>
              <h2 className="section-title">Harga jagung minggu ini, terbuka</h2>
              <p className="section-desc">
                Harga referensi ditetapkan tiap minggu dari harga petani di Sigi dan
                harga pasar Palu, disetujui Ketua. Petani dan peternak melihat angka
                yang sama sebelum sepakat.
              </p>
              {IS_DEMO && (
                <p className="field-hint">Angka di samping adalah data contoh mode demo.</p>
              )}
            </div>
            <div className="price-breakdown price-breakdown--formula">
              {hargaRef ? (
                <>
                  <div className="price-row">
                    <div>
                      <p className="price-row-label">Harga petani</p>
                      <p className="price-row-note">Berlaku dari {formatDate(hargaRef.berlaku_dari)}</p>
                    </div>
                    <span className="price-row-tag">{formatRupiah(hargaRef.harga_per_kg)}/kg</span>
                  </div>
                  <div className="price-row">
                    <div>
                      <p className="price-row-label">Margin Saudagro</p>
                      <p className="price-row-note">Maksimal 5 persen, tampil terpisah</p>
                    </div>
                    <span className="price-row-tag">{formatRupiah(hitungHarga(hargaRef.harga_per_kg).marginPerKg)}/kg</span>
                  </div>
                  <div className="price-row highlight">
                    <div>
                      <p className="price-row-label">Harga yang dibayar peternak</p>
                      <p className="price-row-note">Harga petani ditambah margin</p>
                    </div>
                    <span className="price-row-tag">{formatRupiah(hitungHarga(hargaRef.harga_per_kg).hargaJualPerKg)}/kg</span>
                  </div>
                  <div className="price-bars" role="group" aria-label="Sorot komponen harga">
                    {[
                      ['petani', 'Harga petani', hargaRef.harga_per_kg],
                      ['margin', 'Margin Saudagro', hitungHarga(hargaRef.harga_per_kg).marginPerKg],
                      ['jual', 'Harga peternak', hitungHarga(hargaRef.harga_per_kg).hargaJualPerKg],
                    ].map(([key, label, value], i) => (
                      <button
                        key={key as string}
                        type="button"
                        className={`price-bar-row${selectedPrice && selectedPrice !== key ? ' is-dim' : ''}${selectedPrice === key ? ' active' : ''}`}
                        aria-pressed={selectedPrice === key}
                        onClick={() =>
                          setSelectedPrice(
                            selectedPrice === key ? null : (key as string)
                          )
                        }
                      >
                        <span className="price-bar-label">{label}</span>
                        <span className="price-bar-track">
                          <span
                            className={`price-bar-fill ${key}`}
                            style={{
                              width: barsMounted
                                ? `${Math.max(3, ((value as number) / hitungHarga(hargaRef.harga_per_kg).hargaJualPerKg) * 100)}%`
                                : '0%',
                              transitionDelay: `${i * 45}ms`,
                            }}
                          />
                        </span>
                        <span className="price-bar-value">
                          {formatRupiah(value as number)}/kg
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <p className="section-desc">
                  Harga referensi minggu ini diumumkan admin kepada mitra terdaftar.
                  Tanya langsung lewat WhatsApp untuk angka terbaru.
                </p>
              )}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="section section-surface">
          <div className="container">
            <div className="section-header">
              <p className="section-eyebrow">Sering Ditanyakan</p>
              <h2 className="section-title">Sebelum daftar, ini yang perlu tahu</h2>
            </div>
            <div className="faq-list">
              <details className="faq-item">
                <summary>Siapa saja yang bisa jadi mitra?</summary>
                <p>Petani atau kelompok tani jagung, dan peternak ayam petelur di Palu dan sekitarnya, termasuk Sigi. Pendaftaran diverifikasi tim Saudagro sebelum kemitraan aktif.</p>
              </details>
              <details className="faq-item">
                <summary>Bagaimana harga jagung ditentukan?</summary>
                <p>Dari harga referensi mingguan: harga petani di Sigi dan harga pasar Palu. Setiap pesanan menampilkan tiga angka terpisah, harga petani, margin Saudagro maksimal 5 persen, dan harga yang dibayar peternak.</p>
              </details>
              <details className="faq-item">
                <summary>Kapan petani menerima dana?</summary>
                <p>Dana ditahan sampai jagung diterima dan serah terima tercatat dengan timbang dan berita acara. Bila peternak belum konfirmasi dalam 3 hari setelah serah terima, dana rilis otomatis. Ada pengingat di hari ke-2.</p>
              </details>
              <details className="faq-item">
                <summary>Kalau jagung tidak sesuai mutu, bagaimana?</summary>
                <p>Peternak mengajukan sengketa dari halaman pesanan. Dana tetap ditahan selama sengketa berjalan. Ketua Saudagro memutus maksimal 7 hari sejak sengketa diajukan, dan dana mengikuti putusan.</p>
              </details>
              <details className="faq-item">
                <summary>Apakah kelas bulanannya berbayar?</summary>
                <p>Tidak. Kelas teknis dan konsultasi untuk mitra gratis tiap bulan. Jadwal diumumkan admin lewat WhatsApp.</p>
              </details>
            </div>
            <div className="kelas-cta">
              <div>
                <h2>Masih ragu? Tanya dulu saja.</h2>
                <p>Admin Saudagro menjawab lewat WhatsApp pada jam kerja.</p>
              </div>
              <div className="hero-actions">
                <button type="button" className="btn-primary" onClick={() => onNavigate('/daftar')}>
                  Daftar sebagai Mitra
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
                <a
                  className="btn-secondary-link"
                  href={`https://wa.me/${ADMIN_WA_NUMBER}?text=${encodeURIComponent('Halo Admin Saudagro Palu, saya mau bertanya soal kemitraan.')}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MessageCircle size={17} aria-hidden="true" /> Chat Admin di WhatsApp
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>


      <div className={`mobile-cta-bar${showStickyCta ? ' is-shown' : ''}`} aria-hidden={!showStickyCta}>
        <button type="button" className="btn-primary" onClick={() => onNavigate('/daftar')}>
          Daftar sebagai Mitra
        </button>
        <a
          className="mobile-cta-wa"
          href={`https://wa.me/${ADMIN_WA_NUMBER}?text=${encodeURIComponent('Halo Admin Saudagro Palu, saya mau bertanya soal kemitraan.')}`}
          target="_blank"
          rel="noreferrer"
          aria-label="Chat admin Saudagro di WhatsApp"
        >
          <MessageCircle size={20} aria-hidden="true" />
          WhatsApp
        </a>
      </div>
      <BackToTop />
      <SiteFooter onNavigate={onNavigate} />
    </div>
  );
};
