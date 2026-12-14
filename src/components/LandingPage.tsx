import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, MessageCircle, Plus } from 'lucide-react';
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

  /* Panel harga: antarmuka produk yang benar-benar dipakai mitra,
     bukan ilustrasi. Tiga angka terbuka, margin tampil terpisah. */
  const pricePanel = (
    <div className="md-price-panel">
      <div className="md-price-head">
        <div>
          <p className="md-price-title">Harga referensi jagung</p>
          <p className="md-price-sub">
            {hargaRef
              ? `Berlaku dari ${formatDate(hargaRef.berlaku_dari)} · diperbarui tiap minggu`
              : 'Diperbarui tiap minggu'}
          </p>
        </div>
        {IS_DEMO && <span className="md-demo-chip">Data contoh</span>}
      </div>

      {hargaRef && harga ? (
        <>
          <p className="md-price-giant">
            {formatRupiah(hargaRef.harga_per_kg)}
            <span>/kg diterima petani</span>
          </p>
          <dl className="md-price-rows">
            <div>
              <dt>
                Harga petani
                <span className="md-bar"><span style={{ width: '95%' }} /></span>
              </dt>
              <dd>{formatRupiah(hargaRef.harga_per_kg)}</dd>
            </div>
            <div>
              <dt>
                Margin Saudagro, maks. 5%
                <span className="md-bar md-bar-margin"><span style={{ width: '5%' }} /></span>
              </dt>
              <dd>+{formatRupiah(harga.marginPerKg)}</dd>
            </div>
            <div className="md-price-total">
              <dt>Dibayar peternak</dt>
              <dd>{formatRupiah(harga.hargaJualPerKg)}/kg</dd>
            </div>
          </dl>
        </>
      ) : hargaLoading ? (
        <SkeletonPrice />
      ) : (
        <p className="md-price-empty">
          Harga referensi minggu ini diumumkan admin kepada mitra terdaftar.
          Tanya langsung lewat WhatsApp untuk angka terbaru.
        </p>
      )}

      <div className="md-route" aria-label="Rute jagung dari petani Sigi ke peternak Palu">
        <span className="md-route-point">
          <span className="md-route-dot is-sigi" />
          <strong>Sigi</strong>
          <small>Petani jagung</small>
        </span>
        <span className="md-route-line" aria-hidden="true" />
        <span className="md-route-point is-end">
          <span className="md-route-dot is-palu" />
          <strong>Palu</strong>
          <small>Peternak ayam petelur</small>
        </span>
      </div>
    </div>
  );

  return (
    <div className="page-shell md-landing">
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
        <section className="hero-section md-hero niaga-hero">
          <img
            className="niaga-hero-bg"
            src="https://images.pexels.com/photos/8411350/pexels-photo-8411350.jpeg?auto=compress&cs=tinysrgb&w=1600"
            alt=""
            aria-hidden="true"
            loading="eager"
          />
          <div className="niaga-hero-shade" aria-hidden="true" />
          <span className="niaga-photo-chip">Foto ilustrasi</span>
          <div className="container md-hero-grid niaga-hero-grid">
            <div className="md-hero-copy">
              <p className="md-status niaga-status">
                <span className="md-status-dot" aria-hidden="true" />
                Uji coba terbatas Tahap 1 · Sigi dan Palu
              </p>
              <h1>
                Jagung petani <em>Sigi</em>, sampai ke kandang peternak <em>Palu</em>.
              </h1>
              <p className="md-lede">
                Saudagro mempertemukan petani jagung dan peternak ayam
                petelur dalam satu kemitraan. Harga tiga angka, terbuka.
                Margin kami <strong>maksimal 5 persen</strong> dan tampil
                terpisah di setiap pesanan.
              </p>
              <div className="md-hero-actions">
                <button
                  type="button"
                  className="btn-primary md-cta"
                  onClick={() => onNavigate('/daftar')}
                >
                  Daftar sebagai Mitra
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
                <a
                  href="/#cara-kerja"
                  className="md-ghost-btn niaga-ghost"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/#cara-kerja');
                  }}
                >
                  Lihat cara kerja
                </a>
              </div>
              <ul className="md-hero-points niaga-points">
                <li><Check size={16} aria-hidden="true" /> Harga tiga angka terbuka</li>
                <li><Check size={16} aria-hidden="true" /> Kelas gratis tiap bulan</li>
                <li><Check size={16} aria-hidden="true" /> Serah terima tercatat</li>
              </ul>
            </div>
            <div className="niaga-hero-panel">{pricePanel}</div>
          </div>
        </section>

        <div className="niaga-ticker" aria-label="Ringkasan Saudagro">
          <div className="niaga-ticker-track">
            {[0, 1].map((copy) => (
              <span className="niaga-ticker-row" key={copy} aria-hidden={copy === 1}>
                <span>Harga referensi diperbarui tiap minggu</span>
                <span>Margin Saudagro maksimal 5%</span>
                <span>Dana rilis otomatis 3 hari</span>
                <span>Kelas gratis tiap bulan</span>
                <span>Sigi ke Palu, tanpa potongan tersembunyi</span>
                <span>Telur segar maksimal 7 hari</span>
              </span>
            ))}
          </div>
        </div>

        <section id="apa-itu" className="md-section" aria-label="Apa itu Saudagro">
          <div className="container md-split">
            <div className="md-split-head">
              <h2>Apa itu Saudagro?</h2>
              <p>
                Rantai jagung dari Sigi ke Palu panjang, dan setiap mata
                rantai mengambil potongan yang tidak pernah ditampilkan.
                Petani menerima harga di bawah pasar. Peternak membayar di
                atasnya. Dua-duanya menebak.
              </p>
              <p>
                Saudagro memotong tebakan itu. Petani menjual panennya lewat
                satu kemitraan, peternak membeli jagung yang sama untuk
                pakan, dan harga referensinya dilihat dua pihak sebelum
                sepakat.
              </p>
            </div>
            <dl className="md-facts">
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
          <div className="container md-duo-photo">
            <figure>
              <img
                src="https://images.pexels.com/photos/37924359/pexels-photo-37924359.jpeg?auto=compress&cs=tinysrgb&w=900"
                alt="Tongkol jagung matang berwarna oranye dengan kelobot terbuka"
                loading="lazy"
              />
              <figcaption>
                <strong>Sisi petani Sigi.</strong> Panen jagung dijual dengan harga yang terlihat.
                <span>Foto ilustrasi.</span>
              </figcaption>
            </figure>
            <figure>
              <img
                src="https://images.pexels.com/photos/2255459/pexels-photo-2255459.jpeg?auto=compress&cs=tinysrgb&w=900"
                alt="Ayam petelur cokelat berkumpul di area kandang"
                loading="lazy"
              />
              <figcaption>
                <strong>Sisi peternak Palu.</strong> Jagung yang sama menjadi pakan ayam petelur.
                <span>Foto ilustrasi.</span>
              </figcaption>
            </figure>
          </div>
        </section>

        <section id="cara-kerja" className="md-section md-section-tint">
          <div className="container">
            <div className="md-section-head">
              <h2>Empat langkah, dari daftar sampai jagung di kandang.</h2>
            </div>
            <ol className="md-steps">
              {STEPS.map((step) => (
                <li key={step.number}>
                  <span className="md-step-no" aria-hidden="true">{step.number}</span>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="harga" className="md-section">
          <div className="container md-split">
            <div className="md-split-head">
              <h2>Tiga angka terbuka di setiap pesanan.</h2>
              <p>
                Petani dan peternak memeriksa keadilan harga dari angka yang
                sama. Margin Saudagro dibatasi dan tidak pernah disembunyikan
                di dalam harga.
              </p>
            </div>
            <dl className="md-ledger">
              <div>
                <dt>Harga petani<small>Nilai yang diterima langsung petani atau kelompok tani</small></dt>
                <dd>Harga dasar</dd>
              </div>
              <div>
                <dt>Margin Saudagro<small>Biaya operasional dan konsolidasi, dibatasi terbuka</small></dt>
                <dd>Maks. 5%</dd>
              </div>
              <div className="md-ledger-total">
                <dt>Harga jual<small>Total yang dibayar peternak, sesuai rincian di atas</small></dt>
                <dd>Terverifikasi</dd>
              </div>
            </dl>
          </div>
        </section>

        <section id="layanan" className="md-section md-section-tint">
          <div className="container">
            <div className="md-feed-grid">
              <div>
                <h2>Pakan dibeli kolektif, komposisinya acuan terbuka.</h2>
                <p className="md-body">
                  Saudagro mengoordinasikan pembelian pakan kolektif bagi
                  anggota peternak: jagung dari petani Sigi, dedak, dan
                  konsentrat dari luar. Perbandingannya tetap, supaya semua
                  anggota menghitung dari acuan yang sama.
                </p>
                <div
                  className="ratio-bar md-ratio"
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
              <aside className="md-class-panel">
                <h3>Kelas dan konsultasi gratis, tiap bulan.</h3>
                <p>
                  Petani dan peternak anggota mengikuti kelas teknis dan sesi
                  konsultasi gratis setiap bulan untuk menjaga kualitas
                  budidaya dan pakan.
                </p>
                <a
                  href="/kelas"
                  className="md-text-link"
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

        <section id="mutu" className="md-section md-dark">
          <div className="container">
            <div className="md-dark-head">
              <h2 className="md-dark-title">
                Jagung yang adil harganya harus berujung telur yang segar.
              </h2>
              <figure className="md-egg-photo">
                <img
                  src="https://images.pexels.com/photos/10276378/pexels-photo-10276378.jpeg?auto=compress&cs=tinysrgb&w=900"
                  alt="Telur ayam cokelat tersusun rapi dalam tray"
                  loading="lazy"
                />
                <figcaption>Foto ilustrasi telur segar.</figcaption>
              </figure>
            </div>
            <div className="md-rules">
              <div>
                <p className="md-rule-num">7<span>hari</span></p>
                <h3>Telur tidak boleh menua di gudang</h3>
                <p>
                  Peternak mitra wajib menjaga perputaran stok telur maksimal
                  7 hari sejak produksi.
                </p>
              </div>
              <div>
                <p className="md-rule-num">3<span>hari</span></p>
                <h3>Dana rilis otomatis</h3>
                <p>
                  Setelah serah terima tercatat, peternak punya 3 hari untuk
                  konfirmasi. Lewat dari itu dana rilis ke petani, dengan
                  pengingat di hari ke-2.
                </p>
              </div>
              <div>
                <p className="md-rule-num md-rule-num-word">Sirkular</p>
                <h3>Limbah kembali ke lahan</h3>
                <p>
                  Kotoran ternak diolah menjadi pupuk organik. Cangkang telur
                  menjadi suplemen pakan atau tepung kalsium.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="harga-mingguan" className="md-section">
          <div className="container md-split">
            <div className="md-split-head">
              <h2>Harga jagung minggu ini, terbuka.</h2>
              <p>
                Harga referensi ditetapkan tiap minggu dari harga petani di
                Sigi dan harga pasar Palu, disetujui Ketua. Petani dan
                peternak melihat angka yang sama sebelum sepakat.
              </p>
              {IS_DEMO && (
                <p className="md-demo-note">Angka di samping adalah data contoh mode demo.</p>
              )}
            </div>
            <div>
              {hargaRef && harga ? (
                <dl className="md-ledger">
                  <div>
                    <dt>Harga petani<small>Berlaku dari {formatDate(hargaRef.berlaku_dari)}</small></dt>
                    <dd>{formatRupiah(hargaRef.harga_per_kg)}/kg</dd>
                  </div>
                  <div>
                    <dt>Margin Saudagro<small>Maksimal 5 persen, tampil terpisah</small></dt>
                    <dd>{formatRupiah(harga.marginPerKg)}/kg</dd>
                  </div>
                  <div className="md-ledger-total">
                    <dt>Dibayar peternak<small>Harga petani ditambah margin</small></dt>
                    <dd>{formatRupiah(harga.hargaJualPerKg)}/kg</dd>
                  </div>
                </dl>
              ) : (
                <p className="md-body">
                  Harga referensi minggu ini diumumkan admin kepada mitra
                  terdaftar. Tanya langsung lewat WhatsApp untuk angka terbaru.
                </p>
              )}
            </div>
          </div>
        </section>

        <section id="faq" className="md-section md-section-tint">
          <div className="container md-split">
            <div className="md-split-head">
              <h2>Yang paling sering ditanyakan calon mitra.</h2>
              <p>
                Belum terjawab di sini? Tanya admin Saudagro langsung lewat
                WhatsApp pada jam kerja.
              </p>
              <a className="md-text-link" href={waLink} target="_blank" rel="noreferrer">
                <MessageCircle size={17} aria-hidden="true" />
                Tanya admin di WhatsApp
              </a>
            </div>
            <div className="md-faq">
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
        </section>

        <section className="md-closing">
          <div className="container">
            <h2>Panen berikutnya, jual dengan harga yang bisa Anda lihat.</h2>
            <p>
              Daftar sebagai mitra petani atau peternak. Tim Saudagro
              memverifikasi data Anda sebelum kemitraan aktif.
            </p>
            <div className="md-hero-actions md-closing-actions">
              <button type="button" className="btn-primary md-cta" onClick={() => onNavigate('/daftar')}>
                Daftar sebagai Mitra
                <ArrowRight size={18} aria-hidden="true" />
              </button>
              <a className="md-ghost-btn" href={waLink} target="_blank" rel="noreferrer">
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
