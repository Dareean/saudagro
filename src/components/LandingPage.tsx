import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { motion } from 'motion/react';

const HargaChart = lazy(() => import('./HargaChart'));
const PhotoCarousel = lazy(() => import('./PhotoCarousel'));
const PartnerHonor = lazy(() => import('./PartnerHonor'));
gsap.registerPlugin(ScrollTrigger);
import {
  ArrowRight, BadgeCheck, Check, Egg, GraduationCap, HandCoins,
  MessageCircle, Plus, ReceiptText, Sprout, Wheat,
} from 'lucide-react';
import { supabase, IS_DEMO } from '../lib/supabase';
import { ADMIN_WA_NUMBER, hitungHarga } from '../lib/core';
import { formatRupiah, formatDate } from '../lib/format';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';
import { SkeletonPrice } from './Loading';
import { BackToTop } from './PageTransition';
import { getDashboardPathForRole, useAuth } from '../context/AuthContext';

interface LandingPageProps { onNavigate: (to: string) => void; }

const STEPS = [
  ['Daftar sebagai mitra', 'Petani jagung atau peternak mengisi data usaha dan kapasitas melalui formulir pendaftaran.'],
  ['Verifikasi data', 'Tim Saudagro memeriksa kelengkapan data kelompok tani atau peternak sebelum kemitraan aktif.'],
  ['Sepakat pada harga', 'Peternak mengajukan kebutuhan jagung, petani mendaftarkan lot siap panen. Harga tiga angka dilihat dua pihak sebelum sepakat.'],
  ['Kirim dan serah terima', 'Lot jagung diantar ke kandang. Serah terima dicatat dengan timbang, berita acara, dan foto.'],
];

const FAQ = [
  ['Siapa saja yang bisa jadi mitra?', 'Petani atau kelompok tani jagung dan peternak ayam petelur dari wilayah mana saja. Saudagro dimulai di Sigi dan Palu, dan pengaktifan mitra dari wilayah lain mengikuti verifikasi serta kesiapan rute pengiriman.'],
  ['Bagaimana harga jagung ditentukan?', 'Dari harga referensi mingguan: harga petani mitra dan harga pasar di wilayah kemitraan. Awalnya acuannya harga petani Sigi dan pasar Palu. Setiap pesanan menampilkan tiga angka terpisah, harga petani, margin Saudagro maksimal 5 persen, dan harga yang dibayar peternak.'],
  ['Kapan petani menerima dana?', 'Dana ditahan sampai jagung diterima dan serah terima tercatat. Bila peternak belum konfirmasi dalam 3 hari setelah serah terima, dana rilis otomatis. Ada pengingat di hari ke-2.'],
  ['Kalau jagung tidak sesuai mutu, bagaimana?', 'Peternak mengajukan sengketa dari halaman pesanan. Dana tetap ditahan selama sengketa berjalan. Ketua Saudagro memutus maksimal 7 hari sejak sengketa diajukan, dan dana mengikuti putusan.'],
  ['Apakah kelas bulanannya berbayar?', 'Tidak. Kelas teknis dan konsultasi untuk mitra gratis tiap bulan. Jadwal diumumkan admin lewat WhatsApp.'],
];

const PHOTO = {
  field: 'https://images.pexels.com/photos/8411350/pexels-photo-8411350.jpeg?auto=compress&cs=tinysrgb&w=1600',
  cob: 'https://images.pexels.com/photos/37924359/pexels-photo-37924359.jpeg?auto=compress&cs=tinysrgb&w=900',
  hen: 'https://images.pexels.com/photos/2255459/pexels-photo-2255459.jpeg?auto=compress&cs=tinysrgb&w=900',
  egg: 'https://images.pexels.com/photos/10276378/pexels-photo-10276378.jpeg?auto=compress&cs=tinysrgb&w=900',
};

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  const [hargaRef, setHargaRef] = useState<{ harga_per_kg: number; berlaku_dari: string } | null>(null);
  const [hargaLoading, setHargaLoading] = useState(true);
  const [showStickyCta, setShowStickyCta] = useState(false);
  const [showToc, setShowToc] = useState(false);
  const [activeSection, setActiveSection] = useState('layanan');
  const [barsMounted, setBarsMounted] = useState(false);
  const [selectedRatio, setSelectedRatio] = useState<string | null>(null);
  const [hargaHistory, setHargaHistory] = useState<{ harga_per_kg: number; berlaku_dari: string }[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setShowStickyCta(window.scrollY > 560);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const hero = document.querySelector('.hero-section');
    if (!hero) return;
    const observer = new IntersectionObserver(
      ([entry]) => setShowToc(!entry.isIntersecting && entry.boundingClientRect.top < 0),
      { rootMargin: '-120px 0px 0px 0px' },
    );
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setBarsMounted(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const ids = ['layanan', 'apa-itu', 'cara-kerja', 'harga', 'mitra', 'faq'];
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) setActiveSection(e.target.id); }),
      { rootMargin: '-30% 0px -60% 0px' },
    );
    ids.forEach((id) => { const el = document.getElementById(id); if (el) observer.observe(el); });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    supabase.from('harga_referensi').select('harga_per_kg, berlaku_dari')
      .order('berlaku_dari', { ascending: true }).limit(12)
      .then(({ data }) => {
        if (!active) return;
        const rows = (data as { harga_per_kg: number; berlaku_dari: string }[]) || [];
        setHargaHistory(rows);
        if (rows.length) setHargaRef(rows[rows.length - 1]);
        setHargaLoading(false);
      });
    return () => { active = false; };
  }, []);


  // GSAP + ScrollTrigger + Lenis: gerak premium, mati total di reduced-motion.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // anchors dimatikan: navigasi hash ditangani App. Bila Lenis ikut
    // menangani klik anchor, tujuannya dihitung saat drawer mobile masih
    // terbuka dan scroll meleset setinggi drawer.
    const lenis = new Lenis({ duration: 1.15, anchors: false });
    lenis.on('scroll', ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      gsap.from('.ag-hero-copy > *', { y: 34, opacity: 0, duration: 0.9, stagger: 0.12, ease: 'power3.out', delay: 0.15 });
      gsap.from('.ag-glass', { y: 44, opacity: 0, duration: 1, ease: 'power3.out', delay: 0.45 });
      gsap.to('.ag-hero-photo', { yPercent: 12, ease: 'none',
        scrollTrigger: { trigger: '.ag-hero', start: 'top top', end: 'bottom top', scrub: true } });
      // Rute perjalanan jagung menggambar mengikuti scroll di bagian cara kerja,
      // versi berkelok desktop dan versi vertikal mobile.
      gsap.utils.toArray<SVGPathElement>('.ag-route-path').forEach((path) => {
        gsap.fromTo(path, { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: 'none',
          scrollTrigger: { trigger: '#cara-kerja', start: 'top 72%', end: 'bottom 60%', scrub: 0.6 } });
      });
      gsap.utils.toArray<HTMLElement>('.ag-stop-dot').forEach((dot) => {
        gsap.from(dot, { scale: 0, duration: 0.45, ease: 'back.out(2.2)',
          scrollTrigger: { trigger: dot, start: 'top 82%' } });
      });
      gsap.utils.toArray<HTMLElement>('.ag-card, .ag-steps li, .ag-arch, .ag-phone, .ag-panel').forEach((el, i) => {
        gsap.from(el, { y: 40, opacity: 0, duration: 0.8, delay: (i % 4) * 0.08, ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 88%' } });
      });
      // Angka band statistik menghitung naik saat terlihat.
      gsap.utils.toArray<HTMLElement>('.ag-band strong[data-count]').forEach((el) => {
        const target = Number(el.dataset.count || 0);
        const suffix = el.dataset.suffix || '';
        const obj = { v: 0 };
        gsap.to(obj, { v: target, duration: 1.4, ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 90%' },
          onUpdate: () => { el.textContent = `${Math.round(obj.v)}${suffix}`; } });
      });
    }, rootRef);
    return () => { ctx.revert(); gsap.ticker.remove(tick); lenis.destroy(); };
  }, []);

  const { mitra } = useAuth();
  const ctaTujuan = mitra ? getDashboardPathForRole(mitra.jenis) : '/daftar';
  const ctaLabel = mitra ? 'Buka Dashboard' : 'Daftar sebagai Mitra';
  const harga = hargaRef ? hitungHarga(hargaRef.harga_per_kg) : null;
  const waLink = `https://wa.me/${ADMIN_WA_NUMBER}?text=${encodeURIComponent('Halo Admin Saudagro, saya mau bertanya soal kemitraan.')}`;
  const go = (to: string) => (e: React.MouseEvent) => { e.preventDefault(); onNavigate(to); };

  return (
    <div className="page-shell ag-landing" ref={rootRef}>
      <SiteHeader
        currentPath="/" onNavigate={onNavigate} showLogin
        tocVisible={showToc} tocActiveId={activeSection}
        tocItems={[
          { id: 'layanan', label: 'Layanan mitra' },
          { id: 'apa-itu', label: 'Apa itu Saudagro' },
          { id: 'cara-kerja', label: 'Cara kerja' },
          { id: 'harga', label: 'Harga transparan' },
          { id: 'mitra', label: 'Mitra kehormatan' },
          { id: 'faq', label: 'Tanya jawab' },
        ]}
      />
      <main>
        {/* HERO terang lapang: foto ladang memudar ke latar, kartu kaca harga */}
        <section className="hero-section ag-hero">
          <img className="ag-hero-photo" src={PHOTO.field} alt="Ladang jagung hijau membentang sampai ke horizon" loading="eager" />
          <div className="container ag-hero-inner">
            <div className="ag-hero-copy">
              <h1>Jagung dari ladang petani,<span>sampai ke kandang peternak.</span></h1>
              <p className="ag-lede">
                Saudagro mempertemukan petani jagung dan peternak ayam petelur
                dari berbagai wilayah dalam satu kemitraan. Dimulai di Sigi dan
                Palu, mitra dapat berasal dari wilayah mana saja. Harga tiga angka, terbuka, dan margin
                kami <strong>maksimal 5 persen</strong> tampil terpisah di
                setiap pesanan.
              </p>
              <div className="ag-actions">
                <motion.button type="button" className="ag-btn ag-btn-solid" whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} onClick={() => onNavigate(ctaTujuan)}>
                  {ctaLabel} <ArrowRight size={17} aria-hidden="true" />
                </motion.button>
                <a href="/#cara-kerja" className="ag-btn ag-btn-ghost" onClick={go('/#cara-kerja')}>
                  Lihat cara kerja
                </a>
              </div>
            </div>
            <aside className="ag-glass" aria-label="Harga referensi jagung minggu ini">
              {hargaRef && harga ? (
                <>
                  <div className="ag-glass-head">
                    <span>Harga referensi jagung</span>
                    <em>{IS_DEMO ? 'Data contoh' : 'Mingguan'}</em>
                  </div>
                  <p className="ag-glass-price">{formatRupiah(hargaRef.harga_per_kg)}<span>/kg diterima petani</span></p>
                  <dl>
                    <div><dt>Margin Saudagro, maks. 5%</dt><dd>+{formatRupiah(harga.marginPerKg)}</dd></div>
                    <div><dt>Dibayar peternak</dt><dd>{formatRupiah(harga.hargaJualPerKg)}/kg</dd></div>
                  </dl>
                  <p className="ag-glass-foot">Berlaku dari {formatDate(hargaRef.berlaku_dari)}, diperbarui tiap minggu.</p>
                </>
              ) : hargaLoading ? <SkeletonPrice /> : (
                <p className="ag-glass-empty">Harga referensi minggu ini diumumkan admin kepada mitra terdaftar. Tanya langsung lewat WhatsApp untuk angka terbaru.</p>
              )}
            </aside>
          </div>
          <svg className="ag-scallop" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
            <path className="ag-scallop-back" d="M0,120 L0,78 Q90,8 180,78 T360,78 T540,78 T720,78 T900,78 T1080,78 T1260,78 T1440,78 L1440,120 Z" />
            <path d="M0,120 L0,92 Q60,18 120,92 T240,92 T360,92 T480,92 T600,92 T720,92 T840,92 T960,92 T1080,92 T1200,92 T1320,92 T1440,92 L1440,120 Z" />
          </svg>
        </section>

        {/* LAYANAN */}
        <section id="layanan" className="ag-section ag-services">
          <img className="ag-services-bg" src={PHOTO.hen} alt="" aria-hidden="true" loading="lazy" />
          <div className="container">
            <p className="ag-eyebrow"><Sprout size={15} aria-hidden="true" /> Yang mitra dapatkan</p>
            <h2 className="ag-h2 ag-center">Kemitraan yang angkanya bisa diperiksa</h2>
            <p className="ag-sub ag-center">Empat aturan main yang membuat petani dan peternak berani sepakat.</p>
            <div className="ag-cards">
              {[
                [ReceiptText, 'Harga Tiga Angka Terbuka', 'Harga petani, margin Saudagro maksimal 5 persen, dan harga dibayar peternak tampil terpisah di setiap pesanan.'],
                [HandCoins, 'Dana Rilis 3 Hari', 'Dana ditahan sampai serah terima tercatat. Belum ada konfirmasi dalam 3 hari, dana rilis otomatis ke petani.'],
                [Egg, 'Mutu Telur 7 Hari', 'Peternak mitra menjaga perputaran stok telur maksimal 7 hari sejak produksi, supaya telur tetap segar.'],
                [GraduationCap, 'Kelas Gratis Bulanan', 'Kelas teknis dan konsultasi gratis tiap bulan untuk petani dan peternak anggota.'],
              ].map(([Icon, title, text]) => {
                const I = Icon as typeof ReceiptText;
                return (
                  <motion.article className="ag-card" key={title as string} whileHover={{ y: -6 }} whileTap={{ scale: 0.985 }} transition={{ type: 'spring', stiffness: 320, damping: 22 }}>
                    <span className="ag-card-icon"><I size={24} strokeWidth={1.7} aria-hidden="true" /></span>
                    <h3>{title as string}</h3>
                    <p>{text as string}</p>
                  </motion.article>
                );
              })}
            </div>
            <p className="ag-center ag-more">
              <a href="/kelas" onClick={go('/kelas')}>Lihat kelas gratis mitra <ArrowRight size={16} aria-hidden="true" /></a>
            </p>

            <div className="ag-band" aria-label="Angka aturan kemitraan Saudagro">
              {([
                [5, '%', 'Margin maksimal, tampil terpisah'],
                [3, ' hari', 'Dana rilis otomatis'],
                [7, ' hari', 'Batas stok telur mitra'],
                [50, '%', 'Jagung dalam acuan pakan'],
              ] as const).map(([num, suffix, label]) => (
                <div key={label}><strong data-count={num} data-suffix={suffix}>{num}{suffix}</strong><span>{label}</span></div>
              ))}
            </div>
          </div>
        </section>

        {/* TEKNOLOGI: ponsel dashboard mitra + panel kemitraan */}
        <section id="apa-itu" className="ag-section ag-tech">
          <div className="container ag-tech-grid">
            <div className="ag-tech-copy">
              <p className="ag-eyebrow">Sederhana, jelas, tercatat</p>
              <h2 className="ag-h2">Harga dan pesanan,<span>terlihat dari ponsel Anda.</span></h2>
              <p>
                Saudagro adalah kemitraan rantai pasok jagung antara petani
                jagung dan peternak ayam petelur, dari wilayah mana saja.
                Perjalanan awalnya dimulai dari petani Sigi ke peternak Palu.
                Mitra melihat harga
                referensi mingguan, mengajukan pesanan atau lot panen, dan
                mengikuti dana sampai rilis, semua dari satu tempat.
              </p>
              <div className="ag-arches" aria-hidden="true">
                <img className="ag-arch ag-arch-tall" src={PHOTO.cob} alt="" loading="lazy" />
                <img className="ag-arch ag-arch-round" src={PHOTO.egg} alt="" loading="lazy" />
              </div>
              <Suspense fallback={null}>
                <PhotoCarousel photos={[
                  { src: PHOTO.field, alt: 'Ladang jagung hijau membentang', caption: 'Ladang jagung petani mitra' },
                  { src: PHOTO.cob, alt: 'Tongkol jagung matang oranye', caption: 'Panen jagung siap lot' },
                  { src: PHOTO.hen, alt: 'Ayam petelur cokelat di kandang', caption: 'Kandang peternak mitra' },
                  { src: PHOTO.egg, alt: 'Telur cokelat dalam tray', caption: 'Telur segar maksimal 7 hari' },
                ]} />
              </Suspense>
              <ul className="ag-checks">
                {['Harga terlihat sebelum pesan', 'Serah terima tercatat dengan timbang dan foto', 'Mudah dipakai dari ponsel'].map((t) => (
                  <li key={t}><span><Check size={14} aria-hidden="true" /></span>{t}</li>
                ))}
              </ul>
              <button type="button" className="ag-btn ag-btn-solid" onClick={() => onNavigate('/daftar')}>
                Mulai daftar mitra <ArrowRight size={17} aria-hidden="true" />
              </button>
            </div>

            <div className="ag-devices">
              <div className="ag-phone" aria-label="Contoh tampilan dashboard mitra Saudagro di ponsel">
                <div className="ag-phone-notch" aria-hidden="true" />
                <p className="ag-phone-hello">Halo, Mitra Saudagro</p>
                <p className="ag-phone-sub">Ringkasan kemitraan Anda</p>
                <div className="ag-phone-card">
                  <span>Harga referensi jagung</span>
                  <strong>{hargaRef ? `${formatRupiah(hargaRef.harga_per_kg)}/kg` : 'Mingguan'}</strong>
                  <small>{IS_DEMO ? 'Data contoh mode demo' : 'Diperbarui tiap minggu'}</small>
                </div>
                <div className="ag-phone-rows">
                  <div><span>Pesanan aktif</span><strong>Menunggu kirim</strong></div>
                  <div><span>Dana ditahan</span><strong>Rilis maks. 3 hari</strong></div>
                  <div><span>Kelas bulan ini</span><strong>Gratis untuk mitra</strong></div>
                </div>
                <div className="ag-phone-nav" aria-hidden="true">
                  <span className="on">Beranda</span><span>Pesanan</span><span>Dana</span><span>Kelas</span>
                </div>
              </div>

              <div className="ag-panel">
                <p className="ag-panel-title">Ringkasan kemitraan petani dan peternak</p>
                <img src={PHOTO.hen} alt="Ayam petelur cokelat berkumpul di area kandang" loading="lazy" />
                <dl>
                  <div><dt><Wheat size={15} aria-hidden="true" /> Petani jagung</dt><dd>Lot jagung siap panen</dd></div>
                  <div><dt><Egg size={15} aria-hidden="true" /> Peternak ayam petelur</dt><dd>Kebutuhan pakan tercatat</dd></div>
                  <div><dt><BadgeCheck size={15} aria-hidden="true" /> Serah terima</dt><dd>Timbang, berita acara, foto</dd></div>
                </dl>
              </div>
            </div>
          </div>
        </section>

        {/* CARA KERJA: perjalanan jagung petani ke peternak, rute jadi tulang punggung */}
        <section id="cara-kerja" className="ag-section ag-journey">
          <div className="container">
            <div className="ag-journey-head">
              <div>
                <p className="ag-eyebrow">Cara kerja</p>
                <h2 className="ag-h2">Dari daftar sampai jagung di kandang</h2>
                <p className="ag-sub">Empat langkah yang sama untuk petani dan peternak di wilayah mana saja, mengikuti perjalanan jagungnya. Rute pertamanya berjalan dari Sigi ke Palu.</p>
              </div>
              <p className="ag-journey-legend" aria-hidden="true">
                <span className="ag-legend-start"><i />Petani jagung</span>
                <span className="ag-legend-arrow">→</span>
                <span className="ag-legend-end"><i />Peternak ayam petelur</span>
              </p>
            </div>
            <div className="ag-journey-board">
              <svg className="ag-journey-route" viewBox="0 0 1200 620" preserveAspectRatio="none" aria-hidden="true">
                <path className="ag-route-track" pathLength={1} d="M70,150 C260,60 330,300 520,330 C700,358 760,120 950,150 C1040,164 1100,240 1130,330" fill="none" />
                <path className="ag-route-path" pathLength={1} d="M70,150 C260,60 330,300 520,330 C700,358 760,120 950,150 C1040,164 1100,240 1130,330" fill="none" />
              </svg>
              <svg className="ag-journey-route-v" viewBox="0 0 60 1000" preserveAspectRatio="none" aria-hidden="true">
                <path className="ag-route-track" pathLength={1} d="M30,10 C52,220 8,420 30,620 C46,760 20,880 30,990" fill="none" />
                <path className="ag-route-path" pathLength={1} d="M30,10 C52,220 8,420 30,620 C46,760 20,880 30,990" fill="none" />
              </svg>
              <ol className="ag-steps">
                {STEPS.map(([title, text], i) => (
                  <li key={title} className={`ag-stop ag-stop-${i + 1}`}>
                    <span className="ag-stop-dot" aria-hidden="true" />
                    <span className="ag-step-no" aria-hidden="true">{i + 1}</span>
                    {i === 0 && (
                      <figure className="ag-stop-photo ag-stop-arch">
                        <img src={PHOTO.field} alt="Ladang jagung hijau di lahan petani" loading="lazy" />
                      </figure>
                    )}
                    <h3>{title}</h3>
                    <p>{text}</p>
                    {i === 2 && (
                      <p className="ag-stop-price" aria-hidden="true">
                        <span>Harga petani</span><i /><span>Margin maks. 5%</span><i /><span>Dibayar peternak</span>
                      </p>
                    )}
                    {i === 3 && (
                      <figure className="ag-stop-photo ag-stop-blob">
                        <img src={PHOTO.hen} alt="Ayam petelur cokelat di area kandang peternak" loading="lazy" />
                      </figure>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* HARGA + PAKAN */}
        <section id="harga" className="ag-section ag-soft">
          <div className="container ag-price-grid">
            <div>
              <p className="ag-eyebrow">Harga transparan</p>
              <h2 className="ag-h2">Tiga angka yang sama<span>dilihat dua pihak.</span></h2>
              <p className="ag-body">
                Harga referensi ditetapkan tiap minggu dari harga petani mitra
                dan harga pasar di wilayah kemitraan. Awalnya acuannya harga
                petani Sigi dan pasar Palu. Margin Saudagro
                dibatasi maksimal
                5 persen dan tidak pernah disembunyikan di dalam harga.
              </p>
              {hargaRef && harga ? (
                <dl className="ag-ledger">
                  <div><dt>Harga petani</dt><dd>{formatRupiah(hargaRef.harga_per_kg)}/kg</dd></div>
                  <div><dt>Margin Saudagro, maks. 5%</dt><dd>{formatRupiah(harga.marginPerKg)}/kg</dd></div>
                  <div className="ag-ledger-total"><dt>Dibayar peternak</dt><dd>{formatRupiah(harga.hargaJualPerKg)}/kg</dd></div>
                </dl>
              ) : (
                <p className="ag-body">Harga referensi minggu ini diumumkan admin kepada mitra terdaftar.</p>
              )}
              <Suspense fallback={null}>
                <HargaChart data={hargaHistory} demo={IS_DEMO} />
              </Suspense>
              {IS_DEMO && <p className="ag-note">Angka di halaman ini adalah data contoh mode demo. Belum ada uang mitra yang bergerak.</p>}
            </div>
            <div className="ag-feed">
              <img src={PHOTO.cob} alt="Tongkol jagung matang berwarna oranye dengan kelobot terbuka" loading="lazy" />
              <h3>Pakan dibeli kolektif, acuannya terbuka</h3>
              <p>Komposisi acuan pakan anggota tetap, supaya semua menghitung dari dasar yang sama. Ketuk satu bagian untuk menyorotnya.</p>
              <div className="ratio-bar ag-ratio" role="img" aria-label="Komposisi acuan pakan: 15 dedak, 35 konsentrat, 50 jagung">
                {([['dedak', '15', 'Dedak', 0], ['konsentrat', '35', 'Konsentrat', 45], ['jagung', '50', 'Jagung', 90]] as const).map(([key, num, name, delay]) => (
                  <div key={key}
                    className={`ratio-segment ${key}${selectedRatio && selectedRatio !== key ? ' is-dim' : ''}`}
                    style={{ width: barsMounted ? `${num}%` : '0%', transitionDelay: `${delay}ms` }}>
                    <span className="ratio-num">{num}</span>
                    <span className="ratio-name">{name}</span>
                  </div>
                ))}
              </div>
              <div className="ratio-legend" role="group" aria-label="Sorot komposisi pakan">
                {([['dedak', 'Dedak', '15'], ['konsentrat', 'Konsentrat', '35'], ['jagung', 'Jagung dari petani mitra', '50']] as const).map(([key, label, value]) => (
                  <button key={key} type="button" aria-pressed={selectedRatio === key}
                    className={`ratio-legend-btn${selectedRatio === key ? ' active' : ''}`}
                    onClick={() => setSelectedRatio(selectedRatio === key ? null : key)}>
                    <span className={`dot ${key}`} /> {label} <strong>{value}</strong>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* GALLERY OF HONOR MITRA */}
        <section id="mitra" className="ag-section ag-honor-section">
          <div className="container">
            <p className="ag-eyebrow ag-center"><BadgeCheck size={15} aria-hidden="true" /> Gallery of honor</p>
            <h2 className="ag-h2 ag-center">Mitra yang menjaga<span>rantai ini tetap hidup.</span></h2>
            <p className="ag-sub ag-center">Petani dan peternak dari berbagai wilayah yang berjalan bersama Saudagro, dengan harga terbuka dan dana tercatat.</p>
            <Suspense fallback={null}>
              <PartnerHonor />
            </Suspense>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="ag-section">
          <div className="container ag-faq-grid">
            <div>
              <p className="ag-eyebrow">Tanya jawab</p>
              <h2 className="ag-h2">Yang paling sering<span>ditanyakan calon mitra.</span></h2>
              <p className="ag-body">Belum terjawab di sini? Tanya admin Saudagro langsung lewat WhatsApp pada jam kerja.</p>
              <a className="ag-wa" href={waLink} target="_blank" rel="noreferrer">
                <MessageCircle size={17} aria-hidden="true" /> Tanya admin di WhatsApp
              </a>
              <figure className="ag-egg">
                <img src={PHOTO.egg} alt="Telur ayam cokelat tersusun rapi dalam tray" loading="lazy" />
                <figcaption>Telur peternak mitra</figcaption>
              </figure>
            </div>
            <div className="ag-faq">
              {FAQ.map(([q, a]) => (
                <motion.details key={q} whileHover={{ x: 4 }} transition={{ type: 'spring', stiffness: 300, damping: 24 }}>
                  <summary>{q}<Plus size={18} aria-hidden="true" /></summary>
                  <p>{a}</p>
                </motion.details>
              ))}
            </div>
          </div>
        </section>

        {/* PENUTUP */}
        <section className="ag-closing">
          <div className="container">
            <div className="ag-closing-strip">
              <div className="ag-closing-copy">
                <Sprout size={26} aria-hidden="true" />
                <p><strong>Panen berikutnya, jual dengan harga yang bisa Anda lihat.</strong>
                <span>Daftar sebagai mitra petani atau peternak, tim Saudagro memverifikasi data Anda.</span></p>
              </div>
              <div className="ag-closing-values" aria-hidden="true">
                <span>Harga terbuka</span><span>Dana tercatat</span><span>Kelas gratis</span>
              </div>
              <button type="button" className="ag-btn ag-btn-solid" onClick={() => onNavigate(ctaTujuan)}>
                {ctaLabel} <ArrowRight size={17} aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      </main>

      <div className={`mobile-cta-bar${showStickyCta ? ' is-shown' : ''}`} aria-hidden={!showStickyCta}>
        <button type="button" className="btn-primary" onClick={() => onNavigate(ctaTujuan)}>{ctaLabel}</button>
        <a className="mobile-cta-wa" href={waLink} target="_blank" rel="noreferrer" aria-label="Chat admin Saudagro di WhatsApp">
          <MessageCircle size={20} aria-hidden="true" /> WhatsApp
        </a>
      </div>
      <BackToTop />
      <SiteFooter onNavigate={onNavigate} />
    </div>
  );
};
