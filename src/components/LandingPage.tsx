import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { supabase, IS_DEMO } from '../lib/supabase';
import { ADMIN_WA_NUMBER, hitungHarga, hitungTotalPesanan } from '../lib/core';
import { formatRupiah, formatDate, formatNumber } from '../lib/format';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';
import { ScaleDial } from './ScaleDial';
import { BackToTop } from './PageTransition';

interface LandingPageProps { onNavigate: (to: string) => void; }

type Role = 'petani' | 'peternak';

/**
 * Landing "Jarum Terbuka" (arah taste dari Claude, 14 Des 2026).
 * Gambar utamanya aturan harga itu sendiri: muka timbangan 100 garis,
 * satu putaran = harga dibayar peternak, busur hijau diterima petani,
 * irisan oranye margin Saudagro. Oranye hanya berarti potongan Saudagro.
 * Margin maks. 5% dari harga petani, jadi irisan oranye sekitar 4,76
 * dari 100 garis, dihitung dari data, bukan digambar tetap.
 */
export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  const [hargaRef, setHargaRef] = useState<{ harga_per_kg: number; berlaku_dari: string } | null>(null);
  const [hargaLoading, setHargaLoading] = useState(true);
  const [role, setRole] = useState<Role>('petani');
  const [kg, setKg] = useState(1000);
  const [pastHero, setPastHero] = useState(false);
  const [showToc, setShowToc] = useState(false);
  const [activeSection, setActiveSection] = useState('hitung');
  const [disputeOpen, setDisputeOpen] = useState(false);
  const heroRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let active = true;
    supabase.from('harga_referensi').select('harga_per_kg, berlaku_dari')
      .order('berlaku_dari', { ascending: true }).limit(12)
      .then(({ data }) => {
        if (!active) return;
        const rows = (data as { harga_per_kg: number; berlaku_dari: string }[]) || [];
        if (rows.length) setHargaRef(rows[rows.length - 1]);
        setHargaLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const past = !entry.isIntersecting && entry.boundingClientRect.top < 0;
        setPastHero(past);
        setShowToc(past);
      },
      { rootMargin: '-72px 0px 0px 0px' },
    );
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const ids = ['hitung', 'cara-kerja', 'pakan', 'aturan', 'kelas'];
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) setActiveSection(e.target.id); }),
      { rootMargin: '-30% 0px -60% 0px' },
    );
    ids.forEach((id) => { const el = document.getElementById(id); if (el) observer.observe(el); });
    return () => observer.disconnect();
  }, []);

  const harga = hargaRef ? hitungHarga(hargaRef.harga_per_kg) : null;
  const farmerShare = harga ? harga.hargaPetaniPerKg / harga.hargaJualPerKg : 0;
  const marginShare = harga ? harga.marginPerKg / harga.hargaJualPerKg : 0;
  const marginLines = (marginShare * 100).toFixed(2).replace('.', ',');
  const total = hargaRef && kg > 0 ? hitungTotalPesanan(hargaRef.harga_per_kg, kg) : null;
  const waLink = `https://wa.me/${ADMIN_WA_NUMBER}?text=${encodeURIComponent('Halo Admin Saudagro, saya mau bertanya soal kemitraan.')}`;
  const go = (to: string) => (e: React.MouseEvent) => { e.preventDefault(); onNavigate(to); };
  const daftarLabel = role === 'petani' ? 'Daftar sebagai petani mitra' : 'Daftar sebagai peternak mitra';

  const dialLabel = harga && hargaRef
    ? `Muka timbangan 100 garis. Satu putaran penuh adalah ${formatRupiah(harga.hargaJualPerKg)} per kg yang dibayar peternak. Bagian hijau ${formatRupiah(hargaRef.harga_per_kg)} diterima petani. Irisan oranye ${formatRupiah(harga.marginPerKg)}, yaitu margin Saudagro maksimal 5 persen dari harga petani, sekitar ${marginLines} dari 100 garis.`
    : 'Muka timbangan dengan jarum di nol. Harga acuan minggu ini belum diumumkan.';

  return (
    <div className="page-shell jarum-landing">
      <SiteHeader
        currentPath="/" onNavigate={onNavigate} showLogin
        variant="jarum" pastHero={pastHero}
        hargaAcuan={harga && hargaRef ? {
          label: `${formatRupiah(harga.hargaJualPerKg)}/kg`,
          farmerShare, marginShare,
        } : null}
        tocVisible={showToc} tocActiveId={activeSection}
        tocItems={[
          { id: 'hitung', label: 'Hitung punyamu' },
          { id: 'cara-kerja', label: 'Cara kerja' },
          { id: 'pakan', label: 'Pakan bareng' },
          { id: 'aturan', label: 'Aturan main' },
          { id: 'kelas', label: 'Kelas gratis' },
        ]}
      />
      <main>
        {/* 1. HERO: judul, pilihan peran, timbangan, tiga angka, satu tombol */}
        <section className="jarum-hero" ref={heroRef}>
          <div className="jarum-wrap jarum-hero-grid">
            <div className="jarum-hero-copy">
              <h1>Jagung dari petani, langsung ke peternak ayam petelur</h1>
              <div className="jarum-role" role="radiogroup" aria-label="Saya datang sebagai">
                <button
                  type="button" role="radio" aria-checked={role === 'petani'}
                  className={role === 'petani' ? 'on' : ''}
                  onClick={() => setRole('petani')}
                >
                  Saya jual jagung
                </button>
                <button
                  type="button" role="radio" aria-checked={role === 'peternak'}
                  className={role === 'peternak' ? 'on' : ''}
                  onClick={() => setRole('peternak')}
                >
                  Saya beli pakan
                </button>
              </div>
              {harga && hargaRef ? (
                <>
                  <dl className="jarum-three">
                    <div className="jarum-three-farmer">
                      <dt>Diterima petani</dt>
                      <dd>{formatRupiah(hargaRef.harga_per_kg)}<span>/kg</span></dd>
                    </div>
                    <div className="jarum-three-margin">
                      <dt>Margin Saudagro, maks. 5% dari harga petani</dt>
                      <dd>{formatRupiah(harga.marginPerKg)}<span>/kg</span></dd>
                    </div>
                    <div className="jarum-three-total">
                      <dt>Dibayar peternak</dt>
                      <dd>{formatRupiah(harga.hargaJualPerKg)}<span>/kg</span></dd>
                    </div>
                  </dl>
                  <p className="jarum-price-date">
                    Harga acuan, berlaku {formatDate(hargaRef.berlaku_dari)}.
                    {IS_DEMO ? ' Data contoh mode demo.' : ''}
                  </p>
                </>
              ) : (
                <p className="jarum-price-date" aria-live="polite">
                  {hargaLoading
                    ? 'Memuat harga acuan minggu ini…'
                    : 'Harga minggu ini belum diumumkan. Tanya admin lewat WhatsApp untuk angka terbaru.'}
                </p>
              )}
              <button type="button" className="jarum-cta" onClick={() => onNavigate('/daftar')}>
                {daftarLabel} <ArrowRight size={18} aria-hidden="true" />
              </button>
            </div>
            <figure className="jarum-hero-dial">
              <ScaleDial
                farmerShare={farmerShare}
                marginShare={marginShare}
                label={dialLabel}
                swingKey={role}
                centerTop={harga ? 'Dibayar peternak' : undefined}
                centerMain={harga ? formatRupiah(harga.hargaJualPerKg) : undefined}
              />
              <figcaption>
                {harga
                  ? <>Satu putaran penuh adalah harga dibayar peternak. Hijau diterima petani.
                    Irisan oranye adalah margin Saudagro, sekitar <strong>{marginLines} dari 100 garis</strong>.
                    Hitung sendiri garisnya.</>
                  : 'Jarum di nol sampai harga acuan minggu ini diumumkan.'}
              </figcaption>
            </figure>
          </div>
          <svg className="jarum-hero-arc" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0,90 L0,90 Q720,-70 1440,90 Z" />
          </svg>
        </section>

        {/* 2. KALKULATOR */}
        <section id="hitung" className="jarum-section">
          <div className="jarum-wrap jarum-calc-grid">
            <div>
              <h2>Hitung punyamu</h2>
              <p className="jarum-lede">
                Isi berapa kilo jagungnya. Keluar rupiah untuk ketiga pihak,
                termasuk potongan Saudagro dalam rupiah, bukan cuma persen.
              </p>
              <label className="jarum-kg-label" htmlFor="jarum-kg">Jumlah jagung (kg)</label>
              <div className="jarum-kg-row">
                <input
                  id="jarum-kg" type="number" inputMode="numeric" min={1} max={100000}
                  value={kg}
                  onChange={(e) => setKg(Math.max(0, Math.min(100000, Number(e.target.value) || 0)))}
                />
                <span>kg</span>
              </div>
              <input
                type="range" min={100} max={10000} step={100} value={Math.min(10000, Math.max(100, kg))}
                aria-label="Geser jumlah jagung dalam kilogram"
                onChange={(e) => setKg(Number(e.target.value))}
                className="jarum-range"
              />
              <div className="jarum-range-scale" aria-hidden="true"><span>100 kg</span><span>10.000 kg</span></div>
            </div>
            <div className="jarum-calc-result" aria-live="polite">
              {total && hargaRef ? (
                <>
                  <p className="jarum-calc-for">
                    Untuk {formatNumber(kg)} kg pada harga acuan {formatDate(hargaRef.berlaku_dari)}
                    {IS_DEMO ? ' (data contoh)' : ''}:
                  </p>
                  <dl className="jarum-three jarum-three-big">
                    <div className="jarum-three-farmer">
                      <dt>Diterima petani</dt><dd>{formatRupiah(total.hargaPetani)}</dd>
                    </div>
                    <div className="jarum-three-margin">
                      <dt>Margin Saudagro, maks. 5% dari harga petani</dt><dd>{formatRupiah(total.margin)}</dd>
                    </div>
                    <div className="jarum-three-total">
                      <dt>Dibayar peternak</dt><dd>{formatRupiah(total.hargaTotal)}</dd>
                    </div>
                  </dl>
                  <ScaleDial
                    mini farmerShare={farmerShare} marginShare={marginShare}
                    label={dialLabel} swingKey={kg} className="jarum-calc-dial"
                  />
                </>
              ) : (
                <p className="jarum-lede">
                  Harga minggu ini belum diumumkan, jadi hitungannya belum bisa
                  ditampilkan. Jarum tetap di nol, kami tidak mengarang angka.
                </p>
              )}
            </div>
          </div>
        </section>

        {/* 3. CARA KERJA: garis hari, petani kiri, peternak kanan */}
        <section id="cara-kerja" className="jarum-section jarum-work">
          <div className="jarum-wrap">
            <h2>Cara kerja, dari pesan sampai dana cair</h2>
            <p className="jarum-lede">
              Petani di kiri garis, peternak di kanan. Jarak antar hari
              mengikuti waktu nyata: tiga hari dari serah terima ke dana cair.
            </p>
            <div className="jarum-timeline">
              <div className="jarum-tl-head" aria-hidden="true">
                <span>Petani</span><span>Peternak</span>
              </div>

              <div className="jarum-tl-row right">
                <div className="jarum-tl-card">
                  <h3>Pesan, tiga angka terlihat</h3>
                  <p>
                    Peternak mengajukan kebutuhan jagung, petani mendaftarkan lot
                    siap panen. Harga petani, margin Saudagro maksimal 5 persen
                    dari harga petani, dan harga dibayar peternak dilihat dua
                    pihak sebelum sepakat.
                  </p>
                </div>
              </div>

              <div className="jarum-tl-h0">
                <p className="jarum-tl-day">H0</p>
                <h3>Serah terima: ditimbang dan difoto</h3>
                <p>
                  Jagung diantar ke kandang. Di titik ini dua pihak bertemu:
                  hasil timbang dan foto serah terima dicatat, lalu dana
                  peternak ditahan sampai jagung diterima.
                </p>
                <figure className="jarum-tl-photo">
                  <img
                    src="https://images.pexels.com/photos/8411350/pexels-photo-8411350.jpeg?auto=compress&cs=tinysrgb&w=900"
                    alt="Ladang jagung hijau di lahan petani" loading="lazy"
                  />
                  <figcaption>Foto ilustrasi, akan diganti foto serah terima mitra.</figcaption>
                </figure>
                <button
                  type="button" className="jarum-dispute-toggle"
                  aria-expanded={disputeOpen}
                  onClick={() => setDisputeOpen((v) => !v)}
                >
                  Ada yang tidak cocok? {disputeOpen ? 'Tutup' : 'Lihat jalurnya'}
                </button>
                {disputeOpen && (
                  <div className="jarum-dispute">
                    <p>
                      Peternak mengajukan sengketa dari halaman pesanan dan
                      mengirim bukti timbang, foto, dan catatan serah terima.
                    </p>
                    <p>
                      <strong>Sengketa aktif menahan dana.</strong> Dana tidak
                      rilis pada jadwal hari ketiga selama sengketa berjalan.
                      Ketua Saudagro memutuskan maksimal 7 hari sejak sengketa
                      diajukan lengkap dengan buktinya, dan dana mengikuti
                      putusan itu.
                    </p>
                  </div>
                )}
              </div>

              <div className="jarum-tl-row left">
                <div className="jarum-tl-card">
                  <p className="jarum-tl-day">H+1</p>
                  <h3>Menunggu konfirmasi</h3>
                  <p>Peternak memeriksa jagung yang diterima. Dana masih ditahan.</p>
                </div>
              </div>

              <div className="jarum-tl-row right">
                <div className="jarum-tl-card">
                  <p className="jarum-tl-day">H+2</p>
                  <h3>Pengingat dikirim</h3>
                  <p>Belum ada konfirmasi, pengingat dikirim supaya tidak ada yang lupa.</p>
                </div>
              </div>

              <div className="jarum-tl-row left jarum-tl-final">
                <div className="jarum-tl-card">
                  <p className="jarum-tl-day">H+3</p>
                  <h3>Dana cair ke petani</h3>
                  <p>
                    Bila peternak belum konfirmasi dalam 3 hari setelah serah
                    terima tercatat, dana rilis otomatis ke petani, kecuali
                    ada sengketa aktif yang menahannya.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. PAKAN BARENG: 20 blok @5 kg */}
        <section id="pakan" className="jarum-section">
          <div className="jarum-wrap">
            <h2>Pakan bareng, 100 kg dihitung dengan mata</h2>
            <p className="jarum-lede">
              Pakan dibeli kolektif dengan komposisi acuan 15 dedak, 35
              konsentrat, 50 jagung. Di bawah ini 100 kg sebagai 20 blok,
              satu blok 5 kg. Hitung bloknya.
            </p>
            <div
              className="jarum-blocks" role="img"
              aria-label="Komposisi acuan pakan 100 kilogram: 3 blok dedak sama dengan 15 kilogram, 7 blok konsentrat sama dengan 35 kilogram, 10 blok jagung sama dengan 50 kilogram."
            >
              {Array.from({ length: 20 }, (_, i) => (
                <span
                  key={i} aria-hidden="true"
                  className={`jarum-block ${i < 3 ? 'dedak' : i < 10 ? 'konsentrat' : 'jagung'}`}
                >
                  5
                </span>
              ))}
            </div>
            <ul className="jarum-blocks-legend">
              <li><i className="dedak" /> Dedak, 3 blok, 15 kg</li>
              <li><i className="konsentrat" /> Konsentrat, 7 blok, 35 kg</li>
              <li><i className="jagung" /> Jagung dari petani mitra, 10 blok, 50 kg</li>
            </ul>
            <p className="jarum-note">Komposisi acuan, dasar hitung yang sama untuk semua anggota.</p>
          </div>
        </section>

        {/* 5. ATURAN MAIN: tiga kalimat besar */}
        <section id="aturan" className="jarum-section jarum-rules">
          <div className="jarum-wrap">
            <h2>Aturan main yang bisa ditagih</h2>
            <ol className="jarum-rules-list">
              <li>
                <span aria-hidden="true">1</span>
                <p>
                  Telur tidak dibeli lewat Saudagro. Aturan 7 hari adalah
                  aturan mutu peternak mitra: perputaran stok telur maksimal
                  7 hari sejak produksi, supaya telur tetap segar.
                </p>
              </li>
              <li>
                <span aria-hidden="true">2</span>
                <p>
                  Setiap serah terima ditimbang dan difoto. Catatannya bisa
                  diperiksa petani dan peternak.
                </p>
              </li>
              <li>
                <span aria-hidden="true">3</span>
                <p>
                  Sengketa menahan dana dan diputuskan ketua maksimal 7 hari
                  berdasarkan bukti. Dana mengikuti putusan.
                </p>
              </li>
            </ol>
          </div>
        </section>

        {/* 6. KELAS GRATIS */}
        <section id="kelas" className="jarum-section jarum-class">
          <div className="jarum-wrap jarum-class-grid">
            <div>
              <h2>Kelas gratis tiap bulan</h2>
              <p className="jarum-lede">
                Kelas teknis dan konsultasi untuk petani dan peternak mitra,
                tanpa biaya. Alasan datang tanpa harus transaksi dulu.
              </p>
            </div>
            <div className="jarum-class-next">
              <p className="jarum-class-when">Jadwal berikutnya belum diumumkan.</p>
              <p>
                Jadwal resmi diumumkan admin. Lihat halaman kelas, atau tanya
                langsung lewat WhatsApp.
              </p>
              <p className="jarum-class-links">
                <a href="/kelas" onClick={go('/kelas')}>Lihat kelas gratis <ArrowRight size={16} aria-hidden="true" /></a>
                <a href={waLink} target="_blank" rel="noreferrer">
                  <MessageCircle size={16} aria-hidden="true" /> Tanya admin di WhatsApp
                </a>
              </p>
            </div>
          </div>
        </section>

        {/* 7. AJAKAN DAFTAR: pilihan peran terbawa dari hero */}
        <section className="jarum-section jarum-join">
          <div className="jarum-wrap">
            <h2>
              {role === 'petani'
                ? 'Jual jagung dengan potongan yang bisa Anda hitung sendiri.'
                : 'Beli pakan dengan potongan yang bisa Anda hitung sendiri.'}
            </h2>
            <p className="jarum-lede">
              Mitra bisa berasal dari wilayah mana saja. Uji coba Tahap 1
              dimulai di Sigi dan Palu sebagai wilayah awal, bukan batas
              kemitraan. Data Anda diverifikasi tim Saudagro sebelum
              kemitraan aktif.
            </p>
            <div className="jarum-role" role="radiogroup" aria-label="Saya datang sebagai">
              <button
                type="button" role="radio" aria-checked={role === 'petani'}
                className={role === 'petani' ? 'on' : ''}
                onClick={() => setRole('petani')}
              >
                Saya jual jagung
              </button>
              <button
                type="button" role="radio" aria-checked={role === 'peternak'}
                className={role === 'peternak' ? 'on' : ''}
                onClick={() => setRole('peternak')}
              >
                Saya beli pakan
              </button>
            </div>
            <button type="button" className="jarum-cta" onClick={() => onNavigate('/daftar')}>
              {daftarLabel} <ArrowRight size={18} aria-hidden="true" />
            </button>
          </div>
        </section>
      </main>

      <BackToTop />
      <SiteFooter
        onNavigate={onNavigate}
        variant="jarum"
        hargaAcuan={harga && hargaRef ? {
          label: `${formatRupiah(harga.hargaJualPerKg)}/kg dibayar peternak, berlaku ${formatDate(hargaRef.berlaku_dari)}${IS_DEMO ? ' (data contoh)' : ''}`,
        } : null}
      />
    </div>
  );
};
