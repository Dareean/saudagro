import React, { useEffect, useState } from 'react';
import { ArrowRight, MessageCircle, Plus } from 'lucide-react';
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

/* Empat pemberhentian rute yang sama: Sigi menuju Palu. */
const STOPS = [
  {
    no: '01',
    place: 'Sigi / Palu',
    title: 'Daftar sebagai mitra',
    description:
      'Petani jagung atau peternak mengisi data usaha dan kapasitas melalui formulir pendaftaran.',
  },
  {
    no: '02',
    place: 'Pemeriksaan',
    title: 'Verifikasi',
    description:
      'Tim Saudagro memeriksa kelengkapan data kelompok tani atau peternak sebelum kemitraan aktif.',
  },
  {
    no: '03',
    place: 'Kesepakatan',
    title: 'Komitmen pesanan, atau daftarkan lot jagung',
    description:
      'Peternak mengajukan komitmen kebutuhan jagung. Petani mendaftarkan lot yang siap panen. Harga tiga angka dilihat dua pihak sebelum sepakat.',
  },
  {
    no: '04',
    place: 'Palu',
    title: 'Pengiriman dan serah terima',
    description:
      'Lot jagung diantar ke kandang peternak. Serah terima dicatat dengan timbang, berita acara, dan foto.',
  },
];

const FAQ = [
  {
    q: 'Siapa saja yang bisa jadi mitra?',
    a: 'Petani atau kelompok tani jagung, dan peternak ayam petelur di Palu dan sekitarnya, termasuk Sigi. Pendaftaran diverifikasi tim Saudagro sebelum kemitraan aktif.',
  },
  {
    q: 'Bagaimana harga jagung ditentukan?',
    a: 'Dari harga referensi mingguan: harga petani di Sigi dan harga pasar Palu. Setiap pesanan menampilkan tiga angka terpisah, harga petani, margin Saudagro maksimal 5 persen, dan harga yang dibayar peternak.',
  },
  {
    q: 'Kapan petani menerima dana?',
    a: 'Dana ditahan sampai jagung diterima dan serah terima tercatat dengan timbang dan berita acara. Bila peternak belum konfirmasi dalam 3 hari setelah serah terima, dana rilis otomatis. Ada pengingat di hari ke-2.',
  },
  {
    q: 'Kalau jagung tidak sesuai mutu, bagaimana?',
    a: 'Peternak mengajukan sengketa dari halaman pesanan. Dana tetap ditahan selama sengketa berjalan. Ketua Saudagro memutus maksimal 7 hari sejak sengketa diajukan, dan dana mengikuti putusan.',
  },
  {
    q: 'Apakah kelas bulanannya berbayar?',
    a: 'Tidak. Kelas teknis dan konsultasi untuk mitra gratis tiap bulan. Jadwal diumumkan admin lewat WhatsApp.',
  },
];

const PHOTO = {
  field:
    'https://images.pexels.com/photos/8411350/pexels-photo-8411350.jpeg?auto=compress&cs=tinysrgb&w=1400',
  cob: 'https://images.pexels.com/photos/37924359/pexels-photo-37924359.jpeg?auto=compress&cs=tinysrgb&w=900',
  hen: 'https://images.pexels.com/photos/2255459/pexels-photo-2255459.jpeg?auto=compress&cs=tinysrgb&w=900',
  egg: 'https://images.pexels.com/photos/10276378/pexels-photo-10276378.jpeg?auto=compress&cs=tinysrgb&w=900',
};

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  const [hargaRef, setHargaRef] = useState<{ harga_per_kg: number; berlaku_dari: string } | null>(null);
  const [hargaLoading, setHargaLoading] = useState(true);
  const [showStickyCta, setShowStickyCta] = useState(false);
  const [showToc, setShowToc] = useState(false);
  const [activeSection, setActiveSection] = useState('apa-itu');
  const [barsMounted, setBarsMounted] = useState(false);
  const [selectedRatio, setSelectedRatio] = useState<string | null>(null);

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
  const waLink = `https://wa.me/${ADMIN_WA_NUMBER}?text=${encodeURIComponent('Halo Admin Saudagro Palu, saya mau bertanya soal kemitraan.')}`;

  /* Nota harga pasar: tabel, bukan kartu. Tiga angka, margin terlihat kecil. */
  const nota = (
    <div className="hc-nota">
      <div className="hc-nota-head">
        <span>Harga referensi jagung</span>
        <span>{IS_DEMO ? 'Data contoh' : 'Mingguan'}</span>
      </div>
      {hargaRef && harga ? (
        <>
          <p className="hc-nota-giant">
            {formatRupiah(hargaRef.harga_per_kg)}
            <span>/kg diterima petani</span>
          </p>
          <dl className="hc-nota-rows">
            <div>
              <dt>Harga petani</dt>
              <dd>{formatRupiah(hargaRef.harga_per_kg)}</dd>
            </div>
            <div>
              <dt>Margin Saudagro, maks. 5%</dt>
              <dd>+{formatRupiah(harga.marginPerKg)}</dd>
            </div>
            <div className="hc-nota-total">
              <dt>Dibayar peternak</dt>
              <dd>{formatRupiah(harga.hargaJualPerKg)}/kg</dd>
            </div>
          </dl>
          <div className="hc-margin-bar" aria-hidden="true">
            <span className="hc-margin-farmer" />
            <span className="hc-margin-cut" />
          </div>
          <p className="hc-nota-foot">
            Berlaku dari {formatDate(hargaRef.berlaku_dari)}. Diperbarui tiap minggu.
            Batang oranye di atas adalah seluruh margin Saudagro.
          </p>
        </>
      ) : hargaLoading ? (
        <SkeletonPrice />
      ) : (
        <p className="hc-nota-empty">
          Harga referensi minggu ini diumumkan admin kepada mitra terdaftar.
          Tanya langsung lewat WhatsApp untuk angka terbaru.
        </p>
      )}
    </div>
  );

  return (
    <div className="page-shell hc-landing">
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
        {/* HERO: dua ujung perjalanan dalam satu grid tegas.
            Kiri kata, kanan bukti: foto Sigi, foto Palu, nota harga. */}
        <section className="hero-section hc-hero">
          <div className="container">
            <div className="hc-hero-meta">
              <span>Uji coba terbatas Tahap 1</span>
              <span className="hc-hero-meta-route" aria-hidden="true">
                <i className="hc-dot hc-dot-sigi" />
                <i className="hc-dash" />
                <i className="hc-dot hc-dot-palu" />
              </span>
              <span>Sigi — Palu, Sulawesi Tengah</span>
            </div>

            <div className="hc-hero-grid">
              <div className="hc-hero-copy">
                <h1>
                  Jagung petani Sigi, sampai ke kandang peternak Palu.
                </h1>
                <p className="hc-lede">
                  Saudagro mempertemukan petani jagung dan peternak ayam
                  petelur dalam satu kemitraan. Harga tiga angka, terbuka.
                  Margin kami <strong>maksimal 5 persen</strong> dan tampil
                  terpisah di setiap pesanan.
                </p>
                <div className="hc-actions">
                  <button
                    type="button"
                    className="btn-primary hc-cta"
                    onClick={() => onNavigate('/daftar')}
                  >
                    Daftar sebagai Mitra
                    <ArrowRight size={18} aria-hidden="true" />
                  </button>
                  <a
                    href="/#cara-kerja"
                    className="hc-link"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/#cara-kerja');
                    }}
                  >
                    Lihat cara kerja
                  </a>
                </div>
                <dl className="hc-hero-facts">
                  <div><dt>Harga</dt><dd>Tiga angka terbuka</dd></div>
                  <div><dt>Dana</dt><dd>Rilis otomatis 3 hari</dd></div>
                  <div><dt>Kelas</dt><dd>Gratis tiap bulan</dd></div>
                </dl>
              </div>

              <div className="hc-hero-proof">
                <figure className="hc-photo hc-photo-field">
                  <img
                    src={PHOTO.field}
                    alt="Ladang jagung hijau membentang sampai ke horizon"
                    loading="eager"
                  />
                  <figcaption>
                    <span>01</span> Sigi, petani jagung
                    <em>Foto ilustrasi</em>
                  </figcaption>
                </figure>
                <div className="hc-hero-proof-row">
                  <figure className="hc-photo hc-photo-hen">
                    <img
                      src={PHOTO.hen}
                      alt="Ayam petelur cokelat berkumpul di area kandang"
                      loading="lazy"
                    />
                    <figcaption>
                      <span>02</span> Palu, peternak petelur
                      <em>Foto ilustrasi</em>
                    </figcaption>
                  </figure>
                  {nota}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 01 APA ITU */}
        <section id="apa-itu" className="hc-section" aria-label="Apa itu Saudagro">
          <div className="container">
            <header className="hc-sec-head">
              <span className="hc-sec-no">01</span>
              <h2>Apa itu Saudagro?</h2>
              <span className="hc-sec-tag">Rantai yang dipotong tebakannya</span>
            </header>
            <div className="hc-apa-grid">
              <div className="hc-apa-copy">
                <p className="hc-apa-lead">
                  Rantai jagung dari Sigi ke Palu panjang, dan setiap mata
                  rantai mengambil potongan yang tidak pernah ditampilkan.
                </p>
                <p>
                  Petani menerima harga di bawah pasar. Peternak membayar di
                  atasnya. Dua-duanya menebak. Saudagro memotong tebakan itu:
                  petani menjual panennya lewat satu kemitraan, peternak
                  membeli jagung yang sama untuk pakan, dan harga
                  referensinya dilihat dua pihak sebelum sepakat.
                </p>
                <figure className="hc-photo hc-photo-cob">
                  <img
                    src={PHOTO.cob}
                    alt="Tongkol jagung matang berwarna oranye dengan kelobot terbuka"
                    loading="lazy"
                  />
                  <figcaption>
                    <span>03</span> Panen yang dijual dengan harga terlihat
                    <em>Foto ilustrasi</em>
                  </figcaption>
                </figure>
              </div>
              <dl className="hc-ledger-list">
                <div>
                  <dt>Harga tiga angka</dt>
                  <dd>
                    Harga petani, margin Saudagro maksimal 5 persen, dan
                    harga yang dibayar peternak. Tampil terpisah, tanpa
                    potongan tersembunyi.
                  </dd>
                </div>
                <div>
                  <dt>Dana ditahan dulu</dt>
                  <dd>
                    Uang peternak ditahan sampai jagung sampai dan serah
                    terima tercatat. Belum ada konfirmasi dalam 3 hari, dana
                    rilis otomatis ke petani.
                  </dd>
                </div>
                <div>
                  <dt>Kelas gratis tiap bulan</dt>
                  <dd>
                    Mitra ikut kelas dan konsultasi gratis setiap bulan, soal
                    budidaya jagung dan pakan ayam.
                  </dd>
                </div>
                <div>
                  <dt>Serah terima tercatat</dt>
                  <dd>
                    Setiap pengiriman ditimbang, dibuatkan berita acara, dan
                    difoto. Tidak ada angka yang hanya diingat.
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        {/* 02 CARA KERJA: rute berjalan vertikal, empat pemberhentian */}
        <section id="cara-kerja" className="hc-section hc-section-alt">
          <div className="container">
            <header className="hc-sec-head">
              <span className="hc-sec-no">02</span>
              <h2>Empat pemberhentian, dari daftar sampai jagung di kandang.</h2>
              <span className="hc-sec-tag">Rute Sigi ke Palu</span>
            </header>
            <ol className="hc-route-stops">
              {STOPS.map((stop) => (
                <li key={stop.no}>
                  <span className="hc-stop-marker" aria-hidden="true">
                    <i />
                  </span>
                  <span className="hc-stop-no">{stop.no}</span>
                  <div className="hc-stop-body">
                    <p className="hc-stop-place">{stop.place}</p>
                    <h3>{stop.title}</h3>
                    <p>{stop.description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 03 HARGA */}
        <section id="harga" className="hc-section">
          <div className="container">
            <header className="hc-sec-head">
              <span className="hc-sec-no">03</span>
              <h2>Tiga angka terbuka di setiap pesanan.</h2>
              <span className="hc-sec-tag">Nota yang sama untuk dua pihak</span>
            </header>
            <div className="hc-harga-grid">
              <p className="hc-harga-copy">
                Petani dan peternak memeriksa keadilan harga dari angka yang
                sama. Margin Saudagro dibatasi dan tidak pernah disembunyikan
                di dalam harga. Kalau satu angka berubah, dua pihak melihat
                perubahan yang sama.
              </p>
              <dl className="hc-big-ledger">
                <div>
                  <dt>Harga petani<small>Diterima langsung petani atau kelompok tani</small></dt>
                  <dd>Harga dasar</dd>
                </div>
                <div>
                  <dt>Margin Saudagro<small>Operasional dan konsolidasi, dibatasi terbuka</small></dt>
                  <dd>Maks. 5%</dd>
                </div>
                <div className="hc-big-total">
                  <dt>Harga jual<small>Total yang dibayar peternak</small></dt>
                  <dd>Terverifikasi</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        {/* 04 LAYANAN: pakan kolektif + kelas */}
        <section id="layanan" className="hc-section hc-section-alt">
          <div className="container">
            <header className="hc-sec-head">
              <span className="hc-sec-no">04</span>
              <h2>Pakan dibeli kolektif, komposisinya acuan terbuka.</h2>
              <span className="hc-sec-tag">15 : 35 : 50</span>
            </header>
            <div className="hc-feed-grid">
              <div>
                <p className="hc-body">
                  Saudagro mengoordinasikan pembelian pakan kolektif bagi
                  anggota peternak: jagung dari petani Sigi, dedak, dan
                  konsentrat dari luar. Perbandingannya tetap, supaya semua
                  anggota menghitung dari acuan yang sama. Ketuk satu bagian
                  untuk menyorotnya.
                </p>
                <div
                  className="ratio-bar hc-ratio"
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
              <aside className="hc-class">
                <p className="hc-class-tag">Untuk anggota</p>
                <h3>Kelas dan konsultasi gratis, tiap bulan.</h3>
                <p>
                  Petani dan peternak anggota mengikuti kelas teknis dan sesi
                  konsultasi gratis setiap bulan untuk menjaga kualitas
                  budidaya dan pakan.
                </p>
                <a
                  href="/kelas"
                  className="hc-class-link"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/kelas');
                  }}
                >
                  Lihat jadwal kelas
                  <ArrowRight size={16} aria-hidden="true" />
                </a>
              </aside>
            </div>
          </div>
        </section>

        {/* 05 MUTU */}
        <section id="mutu" className="hc-section hc-mutu">
          <div className="container">
            <header className="hc-sec-head hc-sec-head-light">
              <span className="hc-sec-no">05</span>
              <h2>Jagung yang adil harganya harus berujung telur yang segar.</h2>
              <span className="hc-sec-tag">Aturan main mitra</span>
            </header>
            <div className="hc-mutu-grid">
              <figure className="hc-photo hc-photo-egg">
                <img
                  src={PHOTO.egg}
                  alt="Telur ayam cokelat tersusun rapi dalam tray"
                  loading="lazy"
                />
                <figcaption>
                  <span>04</span> Telur peternak mitra
                  <em>Foto ilustrasi</em>
                </figcaption>
              </figure>
              <div className="hc-rules">
                <div>
                  <p className="hc-rule-num">7<span>hari</span></p>
                  <h3>Telur tidak boleh menua di gudang</h3>
                  <p>
                    Peternak mitra wajib menjaga perputaran stok telur
                    maksimal 7 hari sejak produksi.
                  </p>
                </div>
                <div>
                  <p className="hc-rule-num">3<span>hari</span></p>
                  <h3>Dana rilis otomatis</h3>
                  <p>
                    Setelah serah terima tercatat, peternak punya 3 hari
                    untuk konfirmasi. Lewat dari itu dana rilis ke petani,
                    dengan pengingat di hari ke-2.
                  </p>
                </div>
                <div>
                  <p className="hc-rule-num hc-rule-word">Sirkular</p>
                  <h3>Limbah kembali ke lahan</h3>
                  <p>
                    Kotoran ternak diolah menjadi pupuk organik. Cangkang
                    telur menjadi suplemen pakan atau tepung kalsium.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 06 HARGA MINGGUAN */}
        <section id="harga-mingguan" className="hc-section">
          <div className="container">
            <header className="hc-sec-head">
              <span className="hc-sec-no">06</span>
              <h2>Harga jagung minggu ini, terbuka.</h2>
              <span className="hc-sec-tag">
                {hargaRef ? `Berlaku dari ${formatDate(hargaRef.berlaku_dari)}` : 'Diperbarui tiap minggu'}
              </span>
            </header>
            <div className="hc-harga-grid">
              <div>
                <p className="hc-harga-copy">
                  Harga referensi ditetapkan tiap minggu dari harga petani di
                  Sigi dan harga pasar Palu, disetujui Ketua. Petani dan
                  peternak melihat angka yang sama sebelum sepakat.
                </p>
                {IS_DEMO && (
                  <p className="hc-demo-note">
                    Angka di samping adalah data contoh mode demo. Belum ada
                    uang mitra yang bergerak.
                  </p>
                )}
              </div>
              {hargaRef && harga ? (
                <dl className="hc-big-ledger">
                  <div>
                    <dt>Harga petani<small>Diterima petani per kilogram</small></dt>
                    <dd>{formatRupiah(hargaRef.harga_per_kg)}/kg</dd>
                  </div>
                  <div>
                    <dt>Margin Saudagro<small>Maksimal 5 persen, tampil terpisah</small></dt>
                    <dd>{formatRupiah(harga.marginPerKg)}/kg</dd>
                  </div>
                  <div className="hc-big-total">
                    <dt>Dibayar peternak<small>Harga petani ditambah margin</small></dt>
                    <dd>{formatRupiah(harga.hargaJualPerKg)}/kg</dd>
                  </div>
                </dl>
              ) : (
                <p className="hc-body">
                  Harga referensi minggu ini diumumkan admin kepada mitra
                  terdaftar. Tanya langsung lewat WhatsApp untuk angka
                  terbaru.
                </p>
              )}
            </div>
          </div>
        </section>

        {/* 07 FAQ */}
        <section id="faq" className="hc-section hc-section-alt">
          <div className="container">
            <header className="hc-sec-head">
              <span className="hc-sec-no">07</span>
              <h2>Yang paling sering ditanyakan calon mitra.</h2>
              <span className="hc-sec-tag">Tanya jawab</span>
            </header>
            <div className="hc-faq-grid">
              <div>
                <p className="hc-body">
                  Belum terjawab di sini? Tanya admin Saudagro langsung lewat
                  WhatsApp pada jam kerja.
                </p>
                <a className="hc-link" href={waLink} target="_blank" rel="noreferrer">
                  <MessageCircle size={17} aria-hidden="true" />
                  Tanya admin di WhatsApp
                </a>
              </div>
              <div className="hc-faq">
                {FAQ.map((item) => (
                  <details key={item.q}>
                    <summary>
                      {item.q}
                      <Plus size={18} aria-hidden="true" />
                    </summary>
                    <p>{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* PENUTUP: rute tiba di Palu */}
        <section className="hc-closing">
          <div className="container">
            <div className="hc-closing-route" aria-hidden="true">
              <span>Sigi</span>
              <i className="hc-dash" />
              <i className="hc-dot hc-dot-palu" />
              <span>Palu</span>
            </div>
            <h2>Panen berikutnya, jual dengan harga yang bisa Anda lihat.</h2>
            <p>
              Daftar sebagai mitra petani atau peternak. Tim Saudagro
              memverifikasi data Anda sebelum kemitraan aktif.
            </p>
            <div className="hc-actions hc-closing-actions">
              <button type="button" className="btn-primary hc-cta" onClick={() => onNavigate('/daftar')}>
                Daftar sebagai Mitra
                <ArrowRight size={18} aria-hidden="true" />
              </button>
              <a className="hc-link" href={waLink} target="_blank" rel="noreferrer">
                <MessageCircle size={17} aria-hidden="true" />
                Tanya admin di WhatsApp
              </a>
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
          href={waLink}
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
