import React, { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, Check, MessageCircle, Wheat } from 'lucide-react';
import { supabase, IS_DEMO } from '../lib/supabase';
import { ADMIN_WA_NUMBER, hitungHarga } from '../lib/core';
import { formatRupiah, formatDate } from '../lib/format';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';
import { SkeletonPrice } from './Loading';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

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

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  const [loaderVisible, setLoaderVisible] = useState(() => {
    if (prefersReducedMotion()) return false;
    try {
      if (sessionStorage.getItem('saudagro-splash')) return false;
      sessionStorage.setItem('saudagro-splash', '1');
    } catch { /* penyimpanan tidak tersedia, splash tetap tampil sekali */ }
    return true;
  });
  const [loaderExiting, setLoaderExiting] = useState(false);
  const [hargaRef, setHargaRef] = useState<{ harga_per_kg: number; berlaku_dari: string } | null>(null);
  const [hargaLoading, setHargaLoading] = useState(true);
  const [showStickyCta, setShowStickyCta] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowStickyCta(window.scrollY > 560);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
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

  useEffect(() => {
    if (!loaderVisible) return;

    const exitTimer = window.setTimeout(() => setLoaderExiting(true), 950);
    const hideTimer = window.setTimeout(() => setLoaderVisible(false), 1190);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(hideTimer);
    };
  }, [loaderVisible]);

  useEffect(() => {
    const motionPreference = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    );
    if (motionPreference.matches || !('IntersectionObserver' in window)) return;

    const revealTargets = document.querySelectorAll<HTMLElement>(
      '[data-scroll-reveal]'
    );
    const activeFrames = new Set<number>();
    const animateCount = (element: HTMLElement) => {
      const target = Number(element.dataset.countTo);
      if (!Number.isFinite(target)) return;

      const prefix = element.dataset.countPrefix ?? '';
      const suffix = element.dataset.countSuffix ?? '';
      const startedAt = performance.now();
      let frameId = 0;

      const update = (time: number) => {
        if (frameId) activeFrames.delete(frameId);
        const progress = Math.min((time - startedAt) / 600, 1);
        const easedProgress = 1 - (1 - progress) ** 3;
        const value = Math.round(target * easedProgress);
        element.textContent = `${prefix}${value}${suffix}`;

        if (progress < 1 && !motionPreference.matches) {
          frameId = window.requestAnimationFrame(update);
          activeFrames.add(frameId);
        } else if (motionPreference.matches) {
          element.textContent = `${prefix}${target}${suffix}`;
        }
      };

      frameId = window.requestAnimationFrame(update);
      activeFrames.add(frameId);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;

          const target = entry.target as HTMLElement;
          target.classList.add('is-visible');
          const counter = target.querySelector<HTMLElement>('[data-count-to]');
          if (counter && !counter.dataset.counted) {
            counter.dataset.counted = 'true';
            animateCount(counter);
          }
          observer.unobserve(target);
        });
      },
      { threshold: 0.05, rootMargin: '0px 0px -4% 0px' }
    );

    document.documentElement.classList.add('landing-motion-ready');
    revealTargets.forEach((target) => observer.observe(target));

    return () => {
      observer.disconnect();
      activeFrames.forEach((frameId) => window.cancelAnimationFrame(frameId));
      document.documentElement.classList.remove('landing-motion-ready');
    };
  }, []);

  // Animasi scroll premium: reveal bertahap, parallax ringan, rute menggambar,
  // bar pakan terisi, angka harga menghitung naik. Hormati reduced motion.
  useEffect(() => {
    if (prefersReducedMotion()) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-scroll-reveal]').forEach((el) => {
        gsap.fromTo(el, { opacity: 0, y: 26 }, {
          opacity: 1, y: 0, duration: 0.8, ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        });
      });
      gsap.to('.hero-price-panel', {
        y: -18, ease: 'none',
        scrollTrigger: { trigger: '.hero-section', start: 'top top', end: 'bottom top', scrub: 0.6 },
      });
      const route = document.querySelector<SVGPathElement>('.hero-route-path');
      if (route) {
        const len = route.getTotalLength();
        gsap.fromTo(route, { strokeDasharray: len, strokeDashoffset: len }, {
          strokeDashoffset: 0, ease: 'none',
          scrollTrigger: { trigger: '.hero-route', start: 'top 92%', end: 'top 45%', scrub: 0.5 },
        });
      }
      gsap.utils.toArray<HTMLElement>('.ratio-segment').forEach((seg, i) => {
        const target = Number(seg.dataset.ratio ?? 0);
        gsap.fromTo(seg, { width: '0%' }, {
          width: `${target}%`, duration: 1, delay: i * 0.15, ease: 'power3.inOut',
          scrollTrigger: { trigger: '.ratio-bar', start: 'top 85%', once: true },
        });
      });
      const priceEl = document.querySelector<HTMLElement>('[data-price-count]');
      if (priceEl) {
        const target = Number(priceEl.dataset.priceCount ?? 0);
        const obj = { v: 0 };
        gsap.to(obj, {
          v: target, duration: 1.2, ease: 'power2.out',
          scrollTrigger: { trigger: priceEl, start: 'top 92%', once: true },
          onUpdate: () => {
            priceEl.textContent = `Rp ${Math.round(obj.v).toLocaleString('id-ID')}`;
          },
        });
      }
    });
    return () => ctx.revert();
  }, [hargaRef]);

  return (
    <div className="page-shell">
      {loaderVisible && (
        <div
          className={`landing-loader${loaderExiting ? ' is-exiting' : ''}`}
          role="status"
          aria-label="Memuat Saudagro"
          aria-hidden={loaderExiting}
          onClick={() => { setLoaderExiting(true); window.setTimeout(() => setLoaderVisible(false), 180); }}
        >
          <div className="landing-loader-panel">
            <img src="/logo/04-submark-ikon.png" alt="" />
            <span className="landing-loader-name">Saudagro</span>
            <span className="landing-loader-route-label">Sigi → Palu</span>
            <svg className="landing-loader-route" viewBox="0 0 280 56" aria-hidden="true">
              <path className="landing-loader-route-path" d="M14 40 C 90 6, 190 52, 266 16" fill="none" stroke="#2C9200" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="1 7" />
              <circle cx="14" cy="40" r="6" fill="#2C9200" stroke="#fff" strokeWidth="2.5" />
              <circle cx="266" cy="16" r="6" fill="#FFA000" stroke="#fff" strokeWidth="2.5" />
              <ellipse className="landing-loader-kernel" rx="5" ry="7.5" fill="#FFA000" stroke="#004B2B" strokeWidth="1.5" />
            </svg>
            <span className="landing-loader-skip">Ketuk untuk lewati</span>
          </div>
        </div>
      )}
      <SiteHeader currentPath="/" onNavigate={onNavigate} showLogin />

      <main>
        {/* Hero */}
        <section className="hero-section">
          <div className="container hero-grid">
            <div>
              <span className="hero-badge hero-enter">Uji coba terbatas Tahap 1</span>
              <h1
                className="hero-title hero-enter"
                style={{ '--enter-delay': '90ms' } as React.CSSProperties}
              >
                Jagung petani <span className="hero-mark">Sigi</span>, sampai ke
                kandang peternak <span className="hero-mark">Palu</span>.
              </h1>
              <p
                className="hero-subtitle hero-enter"
                style={{ '--enter-delay': '180ms' } as React.CSSProperties}
              >
                Saudagro menghubungkan petani jagung dan peternak ayam petelur
                dengan harga tiga angka yang terbuka. Margin kami{' '}
                <strong>maksimal 5 persen</strong> dan tampil terpisah di setiap
                pesanan.
              </p>
              <div
                className="hero-actions hero-enter"
                style={{ '--enter-delay': '270ms' } as React.CSSProperties}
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
                className="hero-points hero-enter"
                style={{ '--enter-delay': '360ms' } as React.CSSProperties}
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
              className="hero-price-panel hero-enter"
              style={{ '--enter-delay': '220ms' } as React.CSSProperties}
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
                    <span className="amount" data-price-count={hargaRef.harga_per_kg}>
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
        <section className="section explain-section" aria-label="Apa itu Saudagro">
          <div className="container">
            <p className="section-eyebrow" data-scroll-reveal>Apa itu Saudagro?</p>
            <h2 className="section-title" data-scroll-reveal>
              Kami mempertemukan petani jagung dan peternak ayam, dengan harga yang terbuka.
            </h2>
            <div className="explain-grid">
              <article className="explain-card" data-scroll-reveal>
                <strong>Petani Sigi, peternak Palu</strong>
                <p>Petani jagung di Sigi menjual panennya lewat Saudagro. Peternak ayam petelur di Palu membeli jagung itu untuk pakan.</p>
              </article>
              <article className="explain-card" data-scroll-reveal>
                <strong>Harga tiga angka, terbuka</strong>
                <p>Setiap pesanan menampilkan harga petani, margin Saudagro maksimal 5 persen, dan harga yang dibayar peternak. Tidak ada potongan tersembunyi.</p>
              </article>
              <article className="explain-card" data-scroll-reveal>
                <strong>Dana ditahan, aman untuk dua pihak</strong>
                <p>Uang peternak ditahan dulu. Jagung sampai dan serah terima tercatat, dana diteruskan ke petani. Belum ada konfirmasi dalam 3 hari, dana rilis otomatis.</p>
              </article>
              <article className="explain-card" data-scroll-reveal>
                <strong>Kelas gratis tiap bulan</strong>
                <p>Mitra ikut kelas dan konsultasi gratis setiap bulan, soal budidaya jagung dan pakan ayam.</p>
              </article>
            </div>
          </div>
        </section>

        <section id="cara-kerja" className="section">
          <div className="container">
            <div className="section-header">
              <p className="section-eyebrow" data-scroll-reveal>
                Cara Kerja
              </p>
              <h2 className="section-title" data-scroll-reveal>
                Empat langkah kemitraan
              </h2>
              <p className="section-desc">
                Petani jagung dan peternak menjalankan alur transaksi terstruktur dari pendaftaran hingga serah terima barang.
              </p>
            </div>

            <div className="steps-grid">
              {STEPS.map((step, index) => (
                <article
                  key={step.number}
                  className="step-card"
                  data-scroll-reveal
                  style={{ transitionDelay: `${index * 90}ms` }}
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
        <section className="section section-surface">
          <div className="container pricing-layout">
            <div>
              <p className="section-eyebrow" data-scroll-reveal>
                Harga Transparan
              </p>
              <h2 className="section-title" data-scroll-reveal>
                Tiga angka terbuka di setiap pesanan
              </h2>
              <p className="section-desc">
                Setiap transaksi menampilkan tiga angka terpisah agar petani dan peternak dapat memverifikasi keadilan harga secara langsung.
              </p>
            </div>

            <div className="price-breakdown price-breakdown--formula" data-scroll-reveal>
              <div
                className="price-row"
                data-scroll-reveal
                style={{ transitionDelay: '0ms' }}
              >
                <div>
                  <p className="price-row-label">Harga petani</p>
                  <p className="price-row-note">Nilai yang diterima langsung oleh petani atau kelompok tani</p>
                </div>
                <span className="price-row-tag">Harga dasar</span>
              </div>

              <div
                className="price-row"
                data-scroll-reveal
                style={{ transitionDelay: '90ms' }}
              >
                <div>
                  <p className="price-row-label">Margin Saudagro</p>
                  <p className="price-row-note">Biaya operasional dan konsolidasi yang dibatasi terbuka</p>
                </div>
                <span
                  className="price-row-tag"
                  data-count-to="5"
                  data-count-prefix="Maks. "
                  data-count-suffix="%"
                  aria-label="Maksimal 5 persen"
                >
                  Maks. 5%
                </span>
              </div>

              <div
                className="price-row highlight"
                data-scroll-reveal
                style={{ transitionDelay: '180ms' }}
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
        <section className="section">
          <div className="container">
            <div className="section-header">
              <p className="section-eyebrow" data-scroll-reveal>Layanan Anggota</p>
              <h2 className="section-title" data-scroll-reveal>Dua fungsi utama Saudagro</h2>
            </div>

            <div className="functions-grid">
              <article className="function-primary" data-scroll-reveal>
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
                  <div className="ratio-segment dedak" data-ratio="15" style={{ width: '15%' }}>
                    <span className="ratio-num">15</span>
                    <span className="ratio-name">Dedak</span>
                  </div>
                  <div className="ratio-segment konsentrat" data-ratio="35" style={{ width: '35%' }}>
                    <span className="ratio-num">35</span>
                    <span className="ratio-name">Konsentrat</span>
                  </div>
                  <div className="ratio-segment jagung" data-ratio="50" style={{ width: '50%' }}>
                    <span className="ratio-num">50</span>
                    <span className="ratio-name">Jagung</span>
                  </div>
                </div>
                <ul className="ratio-legend" aria-hidden="true">
                  <li>
                    <span className="dot dedak" /> Dedak <strong>15</strong>
                  </li>
                  <li>
                    <span className="dot konsentrat" /> Konsentrat{' '}
                    <strong>35</strong>
                  </li>
                  <li>
                    <span className="dot jagung" /> Jagung dari petani Sigi{' '}
                    <strong>50</strong>
                  </li>
                </ul>
              </article>

              <article className="function-secondary" data-scroll-reveal>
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
        <section className="section section-surface">
          <div className="container">
            <div className="rule-banner" data-scroll-reveal>
              <div className="rule-days" aria-hidden="true">
                <strong data-count-to="7">7</strong>
                <span>hari</span>
              </div>
              <p>
                Aturan mutu telur: peternak mitra wajib menjaga perputaran
                stok telur maksimal 7 hari sejak produksi.
              </p>
            </div>

            <div className="circular-strip" data-scroll-reveal>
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
        <section className="section">
          <div className="container pricing-layout">
            <div>
              <p className="section-eyebrow" data-scroll-reveal>Harga Referensi Mingguan</p>
              <h2 className="section-title" data-scroll-reveal>Harga jagung minggu ini, terbuka</h2>
              <p className="section-desc">
                Harga referensi ditetapkan tiap minggu dari harga petani di Sigi dan
                harga pasar Palu, disetujui Ketua. Petani dan peternak melihat angka
                yang sama sebelum sepakat.
              </p>
              {IS_DEMO && (
                <p className="field-hint">Angka di samping adalah data contoh mode demo.</p>
              )}
            </div>
            <div className="price-breakdown price-breakdown--formula" data-scroll-reveal>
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
        <section className="section section-surface">
          <div className="container">
            <div className="section-header">
              <p className="section-eyebrow" data-scroll-reveal>Sering Ditanyakan</p>
              <h2 className="section-title" data-scroll-reveal>Sebelum daftar, ini yang perlu tahu</h2>
            </div>
            <div className="faq-list">
              <details className="faq-item" data-scroll-reveal>
                <summary>Siapa saja yang bisa jadi mitra?</summary>
                <p>Petani atau kelompok tani jagung, dan peternak ayam petelur di Palu dan sekitarnya, termasuk Sigi. Pendaftaran diverifikasi tim Saudagro sebelum kemitraan aktif.</p>
              </details>
              <details className="faq-item" data-scroll-reveal>
                <summary>Bagaimana harga jagung ditentukan?</summary>
                <p>Dari harga referensi mingguan: harga petani di Sigi dan harga pasar Palu. Setiap pesanan menampilkan tiga angka terpisah, harga petani, margin Saudagro maksimal 5 persen, dan harga yang dibayar peternak.</p>
              </details>
              <details className="faq-item" data-scroll-reveal>
                <summary>Kapan petani menerima dana?</summary>
                <p>Dana ditahan sampai jagung diterima dan serah terima tercatat dengan timbang dan berita acara. Bila peternak belum konfirmasi dalam 3 hari setelah serah terima, dana rilis otomatis. Ada pengingat di hari ke-2.</p>
              </details>
              <details className="faq-item" data-scroll-reveal>
                <summary>Kalau jagung tidak sesuai mutu, bagaimana?</summary>
                <p>Peternak mengajukan sengketa dari halaman pesanan. Dana tetap ditahan selama sengketa berjalan. Ketua Saudagro memutus maksimal 7 hari sejak sengketa diajukan, dan dana mengikuti putusan.</p>
              </details>
              <details className="faq-item" data-scroll-reveal>
                <summary>Apakah kelas bulanannya berbayar?</summary>
                <p>Tidak. Kelas teknis dan konsultasi untuk mitra gratis tiap bulan. Jadwal diumumkan admin lewat WhatsApp.</p>
              </details>
            </div>
            <div className="kelas-cta" data-scroll-reveal>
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
      <SiteFooter onNavigate={onNavigate} />
    </div>
  );
};
