import React, { useMemo } from 'react';

/**
 * Transisi antar halaman ala HMTI UNTAD, versi Saudagro.
 *
 * Klik nav memunculkan layar penuh hijau malam (#002515) berisi blok-blok
 * piksel hijau daun (#2C9200) dan oranye panen (#FFA000) plus garis
 * progress tipis di tengah. Overlay lalu pecah: blok hilang bertahap
 * (staggered diagonal) dan halaman baru terlihat dari celahnya.
 * Bukan fade/slide halaman, bukan splash rute.
 */

export type TransitionPhase = 'idle' | 'cover' | 'hold' | 'reveal' | 'fade';

const COLS = 28;
const ROWS = 18;

/** Warna blok deterministik: mayoritas hijau malam, taburan daun + panen. */
function blockColor(index: number): string {
  const hash = (Math.imul(index + 1, 2654435761) >>> 0) % 100;
  if (hash < 6) return '#FFA000';
  if (hash < 24) return '#2C9200';
  if (hash < 42) return '#004B2B';
  return '#002515';
}

export const PageTransition: React.FC<{ phase: TransitionPhase }> = ({
  phase,
}) => {
  const blocks = useMemo(
    () =>
      Array.from({ length: COLS * ROWS }, (_, i) => {
        const col = i % COLS;
        const row = Math.floor(i / COLS);
        const jitter = ((Math.imul(i + 7, 40503) >>> 0) % 50) / 1000;
        return {
          key: i,
          color: blockColor(i),
          delay: (col + row) * 0.0045 + jitter,
        };
      }),
    []
  );

  if (phase === 'idle') return null;

  return (
    <div
      className={`page-transition is-${phase}`}
      role="status"
      aria-label="Memuat halaman…"
    >
      <div className="page-transition-grid" aria-hidden="true">
        {blocks.map((block) => (
          <span
            key={block.key}
            className="page-transition-block"
            style={
              {
                backgroundColor: block.color,
                '--block-delay': `${block.delay}s`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
      <div className="page-transition-center" aria-hidden="true">
        <img src="/logo/04-submark-ikon.png" alt="" />
        <span className="page-transition-name">Saudagro</span>
        <span className="page-transition-progress">
          <span className="page-transition-progress-bar" />
        </span>
      </div>
      <span className="sr-only">Memuat halaman…</span>
    </div>
  );
};

/**
 * Tombol kembali ke atas dengan cincin progress scroll (SVG
 * stroke-dashoffset mengikuti posisi scroll 1:1), ala HMTI.
 */
export const BackToTop: React.FC = () => {
  const [progress, setProgress] = React.useState(0);
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => {
      const max =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? window.scrollY / max : 0;
      setProgress(Math.min(1, Math.max(0, ratio)));
      setVisible(window.scrollY > 640);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  const radius = 20;
  const circumference = 2 * Math.PI * radius;

  return (
    <button
      type="button"
      className="back-to-top"
      aria-label="Kembali ke atas"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
    >
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle className="back-to-top-track" cx="24" cy="24" r={radius} />
        <circle
          className="back-to-top-ring"
          cx="24"
          cy="24"
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - progress)}
        />
      </svg>
      <span aria-hidden="true">↑</span>
    </button>
  );
};
