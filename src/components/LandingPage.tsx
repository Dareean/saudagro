import React, { useEffect, useState } from 'react';
import { ArrowRight, MessageCircle } from 'lucide-react';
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
    number: '1',
    title: 'Daftar sebagai mitra',
    description:
      'Petani jagung atau peternak mengisi data usaha dan kapasitas melalui formulir pendaftaran.',
  },
  {
    number: '2',
    title: 'Verifikasi',
    description:
      'Tim Saudagro memeriksa kelengkapan data kelompok tani atau peternak sebelum kemitraan aktif.',
  },
  {
    number: '3',
    title: 'Komitmen pesanan, atau daftarkan lot jagung',
    description:
      'Peternak mengajukan komitmen kebutuhan jagung. Petani mendaftarkan lot yang siap panen.',
  },
  {
    number: '4',
    title: 'Pengiriman dan serah terima',
    description:
      'Lot jagung diantar ke kandang peternak. Serah terima dicatat dengan timbang, berita acara, dan foto.',
  },
];

/* Tongkol jagung sebagai pahlawan visual. Ilustrasi SVG jujur,
   bukan foto. Biji digambar satu per satu dalam baris berselang. */
const CornCob: React.FC = () => {
  const rows = 15;
  const cols = 8;
  const kernels: React.ReactNode[] = [];
  const tones = ['#ffa000', '#f59a00', '#ffb52e', '#f08c00'];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = 118 + c * 27 + (r % 2 ? 13 : 0);
      const y = 92 + r * 27;
      kernels.push(
        <rect
          key={`${r}-${c}`}
          x={x}
          y={y}
          width="23"
          height="23"
          rx="8"
          fill={tones[(r * 3 + c * 7) % tones.length]}
        />
      );
    }
  }
  return (
    <svg viewBox="0 0 460 620" role="img" aria-label="Ilustrasi tongkol jagung">
      <defs>
        <clipPath id="cob-clip">
          <path d="M230 34 C 322 34 352 128 352 268 C 352 408 312 512 230 512 C 148 512 108 408 108 268 C 108 128 138 34 230 34 Z" />
        </clipPath>
      </defs>
      {/* rambut jagung */}
      <g stroke="#2c9200" strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.85">
        <path d="M205 44 C 188 8, 160 2, 138 14" />
        <path d="M230 38 C 226 4, 206 -4, 188 4" />
        <path d="M256 44 C 272 8, 300 0, 322 12" />
      </g>
      <g clipPath="url(#cob-clip)">
        <rect x="100" y="26" width="260" height="494" fill="#e8890c" />
        {kernels}
        <rect x="100" y="26" width="64" height="494" fill="#002515" opacity="0.14" />
        <rect x="318" y="26" width="42" height="494" fill="#fff7e0" opacity="0.28" />
      </g>
      {/* kelobot */}
      <path
        d="M118 402 C 52 470, 34 560, 58 618 C 118 586, 176 520, 196 448 C 168 428, 140 414, 118 402 Z"
        fill="#004b2b"
      />
      <path
        d="M342 402 C 408 470, 426 560, 402 618 C 342 586, 284 520, 264 448 C 292 428, 320 414, 342 402 Z"
        fill="#2c9200"
      />
      <path
        d="M196 448 C 210 520, 216 574, 214 618 L 248 618 C 246 560, 252 500, 264 448 C 242 462, 218 462, 196 448 Z"
        fill="#003a21"
      />
    </svg>
  );
};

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

  useEffect(() => {
    const raf = requestAnimationFrame(() => setBarsMounted(true));
    return () => cancelAnimationFrame(raf);
  }, []);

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

  const harga = hargaRef ? hitungHarga(hargaRef.harga_per_kg) : null;

  return (
    <div className="page-shell ed-landing">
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
        {/* ===== HERO: masthead + headline raksasa + jagung pahlawan ===== */}
        <section className="hero-section ed-hero">
          <div className="container">
            <div className="ed-masthead">
              <span>Sigi, Sulawesi Tengah</span>
              <span className="ed-masthead-mid">Uji coba terbatas Tahap 1</span>
              <span>Harga diperbarui tiap minggu</span>
            </div>

            <div className="ed-hero-grid">
              <div className="ed-hero-copy">
                <h1 className="ed-headline">
                  Jagung petani <em>Sigi</em>, sampai ke kandang peternak{' '}
                  <em>Palu</em>.
                </h1>
                <p className="ed-lede">
                  Saudagro mempertemukan petani jagung dan peternak ayam
                  petelur dalam satu kemitraan. Harga tiga angka, terbuka.
                  Margin kami <strong>maksimal 5 persen</strong>, tampil
                  terpisah di setiap pesanan.
                </p>
                <div className="ed-hero-actions">
                  <button
                    type="button"
                    className="btn-primary ed-cta"
                    onClick={() => onNavigate('/daftar')}
                  >
                    Daftar sebagai Mitra
                    <ArrowRight size={19} aria-hidden="true" />
                  </button>
                  <a
                    href="/#cara-kerja"
                    className="ed-text-link"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/#cara-kerja');
                    }}
                  >
                    Lihat cara kerja
                  </a>
                </div>
                <p className="ed-hero-note">
                  Kelas gratis tiap bulan. Serah terima tercatat dengan
                  timbang dan berita acara.
                </p>
              </div>

              <figure className="ed-cob">
                <CornCob />
                <figcaption>
                  Ilustrasi tongkol jagung. Foto panen mitra menyusul.
                </figcaption>
              </figure>
            </div>

            {/* Harga sebagai headline koran + ledger nota timbang */}
            <div className="ed-priceboard">
              <div className="ed-priceboard-head">
                <span>Harga referensi jagung minggu ini</span>
                {IS_DEMO ? (
                  <span className="ed-stamp">Data contoh</span>
                ) : (
                  hargaRef && <span>Berlaku dari {formatDate(hargaRef.berlaku_dari)}</span>
                )}
              </div>
              {hargaRef && harga ? (
                <div className="ed-priceboard-body">
                  <p className="ed-price-giant">
                    {formatRupiah(hargaRef.harga_per_kg)}
                    <span className="ed-price-per">per kg, diterima petani</span>
                  </p>
                  <dl className="ed-ledger">
                    <div>
                      <dt>Harga petani{hargaRef ? `, berlaku dari ${formatDate(hargaRef.berlaku_dari)}` : ''}</dt>
                      <dd>{formatRupiah(hargaRef.harga_per_kg)}/kg</dd>
                    </div>
                    <div>
                      <dt>Margin Saudagro, maksimal 5 persen</dt>
                      <dd>+ {formatRupiah(harga.marginPerKg)}/kg</dd>
                    </div>
                    <div className="ed-ledger-total">
                      <dt>Dibayar peternak</dt>
                      <dd>{formatRupiah(harga.hargaJualPerKg)}/kg</dd>
                    </div>
                  </dl>
                </div>
              ) : hargaLoading ? (
                <SkeletonPrice />
              ) : (
                <p className="ed-price-empty">
                  Harga referensi minggu ini diumumkan admin kepada mitra
                  terdaftar. Tanya langsung lewat WhatsApp untuk angka terbaru.
                </p>
              )}
              <div className="ed-route" aria-hidden="true">
                <span className="ed-route-dot sigi" />
                <span className="ed-route-line" />
                <span className="ed-route-dot palu" />
              </div>
              <div className="ed-route-labels">
                <span><strong>Sigi</strong> petani jagung</span>
                <span><strong>Palu</strong> peternak ayam petelur</span>
              </div>
            </div>
          </div>
        </section>

        {/* ===== BAB 1: MASALAH + APA ITU SAUDAGRO ===== */}
        <section id="apa-itu" className="ed-section" aria-label="Apa itu Saudagro">
          <div className="container">
            <div className="ed-chapter">
              <span className="ed-chapter-no">Bab 1</span>
              <span>Masalahnya</span>
            </div>
            <h2 className="ed-h2">
              Petani menjual murah, peternak membeli mahal. Di tengahnya,
              tidak ada yang tahu harga sebenarnya.
            </h2>
            <div className="ed-columns">
              <p className="ed-dropcap">
                Rantai jagung dari Sigi ke Palu panjang, dan setiap mata
                rantai mengambil potongan yang tidak pernah ditampilkan.
                Petani menerima harga di bawah pasar. Peternak membayar di
                atasnya. Dua-duanya menebak.
              </p>
              <p>
                Saudagro memotong tebakan itu. Petani jagung di Sigi menjual
                panennya lewat satu kemitraan. Peternak ayam petelur di Palu
                membeli jagung yang sama untuk pakan. Harga referensi
                ditetapkan tiap minggu dari harga petani di Sigi dan harga
                pasar Palu, disetujui Ketua, dan dilihat dua pihak sebelum
                sepakat.
              </p>
            </div>

            <dl className="ed-facts">
              <div>
                <dt>Harga tiga angka</dt>
                <dd>
                  Harga petani, margin Saudagro maksimal 5 persen, dan harga
                  yang dibayar peternak. Tampil terpisah, tanpa potongan
                  tersembunyi.
                </dd>
              </div>
              <div>
                <dt>Dana ditahan dulu</dt>
                <dd>
                  Uang peternak ditahan sampai jagung sampai dan serah terima
                  tercatat. Belum ada konfirmasi dalam 3 hari, dana rilis
                  otomatis ke petani.
                </dd>
              </div>
              <div>
                <dt>Kelas gratis tiap bulan</dt>
                <dd>
                  Mitra ikut kelas dan konsultasi gratis setiap bulan, soal
                  budidaya jagung dan pakan ayam.
                </dd>
              </div>
            </dl>
          </div>
        </section>

        {/* ===== BAB 2: CARA KERJA ===== */}
        <section id="cara-kerja" className="ed-section ed-section-alt">
          <div className="container">
            <div className="ed-chapter">
              <span className="ed-chapter-no">Bab 2</span>
              <span>Cara Saudagro bekerja</span>
            </div>
            <h2 className="ed-h2">Empat langkah, dari daftar sampai jagung di kandang.</h2>
            <ol className="ed-steps">
              {STEPS.map((step) => (
                <li key={step.number}>
                  <span className="ed-step-no" aria-hidden="true">{step.number}</span>
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ===== BAB 3: BUKTI ===== */}
        <section id="harga" className="ed-section">
          <div className="container">
            <div className="ed-chapter">
              <span className="ed-chapter-no">Bab 3</span>
              <span>Buktinya</span>
            </div>
            <div className="ed-proof-grid">
              <div>
                <h2 className="ed-h2">Tiga angka terbuka di setiap pesanan.</h2>
                <p className="ed-body">
                  Bukan janji transparansi. Angkanya sendiri yang
                  ditampilkan, dan petani serta peternak memeriksa keadilan
                  harga dari angka yang sama.
                </p>
              </div>
              <dl className="ed-ledger ed-ledger-big">
                <div>
                  <dt>Harga petani<small>Nilai yang diterima langsung petani atau kelompok tani</small></dt>
                  <dd>Harga dasar</dd>
                </div>
                <div>
                  <dt>Margin Saudagro<small>Biaya operasional dan konsolidasi, dibatasi terbuka</small></dt>
                  <dd aria-label="Maksimal 5 persen">Maks. 5%</dd>
                </div>
                <div className="ed-ledger-total">
                  <dt>Harga jual<small>Total yang dibayar peternak, sesuai rincian di atas</small></dt>
                  <dd>Terverifikasi</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <section id="layanan" className="ed-section ed-section-alt">
          <div className="container">
            <div className="ed-feed-grid">
              <div className="ed-feed-main">
                <h2 className="ed-h2">Pakan dibeli kolektif, komposisinya acuan terbuka.</h2>
                <p className="ed-body">
                  Saudagro mengoordinasikan pembelian pakan kolektif bagi
                  anggota peternak: jagung dari petani Sigi, dedak, dan
                  konsentrat dari luar. Perbandingannya tetap, supaya semua
                  anggota menghitung dari acuan yang sama.
                </p>
                <div
                  className="ratio-bar ed-ratio"
                  role="img"
                  aria-label="Komposisi acuan pakan: 15 dedak, 35 konsentrat, 50 jagung"
                >
                  <div
                    className={`ratio-segment dedak${selectedRatio && selectedRatio !== 'dedak' ? ' is-dim' : ''}`}
                    style={{ width: barsMounted ? '15%' : '0%', transitionDelay: '0ms' }}
                  >
                    <span className="ratio-num">15</span>
                    <span className="ratio-name">Dedak</span>
                  </div>
                  <div
                    className={`ratio-segment konsentrat${selectedRatio && selectedRatio !== 'konsentrat' ? ' is-dim' : ''}`}
                    style={{ width: barsMounted ? '35%' : '0%', transitionDelay: '45ms' }}
                  >
                    <span className="ratio-num">35</span>
                    <span className="ratio-name">Konsentrat</span>
                  </div>
                  <div
                    className={`ratio-segment jagung${selectedRatio && selectedRatio !== 'jagung' ? ' is-dim' : ''}`}
                    style={{ width: barsMounted ? '50%' : '0%', transitionDelay: '90ms' }}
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
                      onClick={() => setSelectedRatio(selectedRatio === key ? null : key)}
                    >
                      <span className={`dot ${key}`} /> {label} <strong>{value}</strong>
                    </button>
                  ))}
                </div>
              </div>
              <aside className="ed-feed-side">
                <p className="ed-side-kicker">Layanan anggota</p>
                <h3>Kelas dan konsultasi gratis, tiap bulan.</h3>
                <p>
                  Petani dan peternak anggota mengikuti kelas teknis dan sesi
                  konsultasi gratis setiap bulan untuk menjaga kualitas
                  budidaya dan pakan.
                </p>
                <a
                  href="/kelas"
                  className="ed-text-link"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/kelas');
                  }}
                >
                  Lihat jadwal kelas
                </a>
              </aside>
            </div>
          </div>
        </section>

        <section id="mutu" className="ed-section ed-dark">
          <div className="container">
            <div className="ed-rule-grid">
              <p className="ed-rule-giant" aria-hidden="true">7<span>hari</span></p>
              <div>
                <h2 className="ed-h2 ed-h2-light">Telur tidak boleh menua di gudang.</h2>
                <p className="ed-body ed-body-light">
                  Aturan mutu Saudagro: peternak mitra wajib menjaga
                  perputaran stok telur maksimal 7 hari sejak produksi.
                  Jagung yang adil harganya harus berujung telur yang segar.
                </p>
                <dl className="ed-circular">
                  <div>
                    <dt>Kotoran ternak</dt>
                    <dd>Diolah menjadi pupuk organik untuk lahan pertanian.</dd>
                  </div>
                  <div>
                    <dt>Cangkang telur</dt>
                    <dd>Diolah menjadi suplemen pakan atau tepung kalsium.</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </section>

        <section id="harga-mingguan" className="ed-section">
          <div className="container">
            <div className="ed-proof-grid">
              <div>
                <h2 className="ed-h2">Harga jagung minggu ini, terbuka.</h2>
                <p className="ed-body">
                  Harga referensi ditetapkan tiap minggu dari harga petani di
                  Sigi dan harga pasar Palu, disetujui Ketua. Petani dan
                  peternak melihat angka yang sama sebelum sepakat.
                </p>
                {IS_DEMO && (
                  <p className="ed-demo-note">Angka di samping adalah data contoh mode demo.</p>
                )}
              </div>
              <div>
                {hargaRef && harga ? (
                  <>
                    <dl className="ed-ledger ed-ledger-big">
                      <div>
                        <dt>Harga petani<small>Berlaku dari {formatDate(hargaRef.berlaku_dari)}</small></dt>
                        <dd>{formatRupiah(hargaRef.harga_per_kg)}/kg</dd>
                      </div>
                      <div>
                        <dt>Margin Saudagro<small>Maksimal 5 persen, tampil terpisah</small></dt>
                        <dd>{formatRupiah(harga.marginPerKg)}/kg</dd>
                      </div>
                      <div className="ed-ledger-total">
                        <dt>Dibayar peternak<small>Harga petani ditambah margin</small></dt>
                        <dd>{formatRupiah(harga.hargaJualPerKg)}/kg</dd>
                      </div>
                    </dl>
                    <div className="price-bars ed-price-bars" role="group" aria-label="Sorot komponen harga">
                      {[
                        ['petani', 'Harga petani', hargaRef.harga_per_kg],
                        ['margin', 'Margin Saudagro', harga.marginPerKg],
                        ['jual', 'Harga peternak', harga.hargaJualPerKg],
                      ].map(([key, label, value], i) => (
                        <button
                          key={key as string}
                          type="button"
                          className={`price-bar-row${selectedPrice && selectedPrice !== key ? ' is-dim' : ''}${selectedPrice === key ? ' active' : ''}`}
                          aria-pressed={selectedPrice === key}
                          onClick={() => setSelectedPrice(selectedPrice === key ? null : (key as string))}
                        >
                          <span className="price-bar-label">{label}</span>
                          <span className="price-bar-track">
                            <span
                              className={`price-bar-fill ${key}`}
                              style={{
                                width: barsMounted
                                  ? `${Math.max(3, ((value as number) / harga.hargaJualPerKg) * 100)}%`
                                  : '0%',
                                transitionDelay: `${i * 45}ms`,
                              }}
                            />
                          </span>
                          <span className="price-bar-value">{formatRupiah(value as number)}/kg</span>
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="ed-body">
                    Harga referensi minggu ini diumumkan admin kepada mitra
                    terdaftar. Tanya langsung lewat WhatsApp untuk angka terbaru.
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ===== BAB 4: DAFTAR ===== */}
        <section id="faq" className="ed-section ed-section-alt">
          <div className="container">
            <div className="ed-chapter">
              <span className="ed-chapter-no">Bab 4</span>
              <span>Sebelum daftar</span>
            </div>
            <h2 className="ed-h2">Yang paling sering ditanyakan calon mitra.</h2>
            <div className="ed-faq">
              <details>
                <summary>Siapa saja yang bisa jadi mitra?</summary>
                <p>Petani atau kelompok tani jagung, dan peternak ayam petelur di Palu dan sekitarnya, termasuk Sigi. Pendaftaran diverifikasi tim Saudagro sebelum kemitraan aktif.</p>
              </details>
              <details>
                <summary>Bagaimana harga jagung ditentukan?</summary>
                <p>Dari harga referensi mingguan: harga petani di Sigi dan harga pasar Palu. Setiap pesanan menampilkan tiga angka terpisah, harga petani, margin Saudagro maksimal 5 persen, dan harga yang dibayar peternak.</p>
              </details>
              <details>
                <summary>Kapan petani menerima dana?</summary>
                <p>Dana ditahan sampai jagung diterima dan serah terima tercatat dengan timbang dan berita acara. Bila peternak belum konfirmasi dalam 3 hari setelah serah terima, dana rilis otomatis. Ada pengingat di hari ke-2.</p>
              </details>
              <details>
                <summary>Kalau jagung tidak sesuai mutu, bagaimana?</summary>
                <p>Peternak mengajukan sengketa dari halaman pesanan. Dana tetap ditahan selama sengketa berjalan. Ketua Saudagro memutus maksimal 7 hari sejak sengketa diajukan, dan dana mengikuti putusan.</p>
              </details>
              <details>
                <summary>Apakah kelas bulanannya berbayar?</summary>
                <p>Tidak. Kelas teknis dan konsultasi untuk mitra gratis tiap bulan. Jadwal diumumkan admin lewat WhatsApp.</p>
              </details>
            </div>

            <div className="ed-closing">
              <h2 className="ed-closing-title">
                Panen berikutnya, jual dengan harga yang bisa Anda lihat.
              </h2>
              <div className="ed-hero-actions">
                <button type="button" className="btn-primary ed-cta" onClick={() => onNavigate('/daftar')}>
                  Daftar sebagai Mitra
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
                <a
                  className="ed-text-link"
                  href={`https://wa.me/${ADMIN_WA_NUMBER}?text=${encodeURIComponent('Halo Admin Saudagro Palu, saya mau bertanya soal kemitraan.')}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MessageCircle size={17} aria-hidden="true" /> Tanya admin di WhatsApp
                </a>
              </div>
              <p className="ed-hero-note">Admin Saudagro menjawab lewat WhatsApp pada jam kerja.</p>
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
