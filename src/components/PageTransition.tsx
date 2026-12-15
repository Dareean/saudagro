import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { pesanLoading, LoadingRole } from '../lib/loading-copy';

/**
 * Loading "Rantai yang tersambung".
 *
 * Titik-titik muncul satu per satu lalu terhubung garis melengkung
 * membentuk lingkaran utuh: rantai pasok petani, Saudagro, dan peternak
 * yang tersambung, tanpa mengunci komoditas atau wilayah tertentu.
 * Lingkaran lalu membesar membuka halaman tujuan.
 *
 * Isinya personal: pengunjung baru dikenalkan aturan main, mitra yang
 * sudah masuk disapa sesuai waktu WITA dan perannya. Teks berganti
 * mengikuti titik yang tersambung, bukan persen karangan.
 */

export type TransitionPhase = 'idle' | 'cover' | 'hold' | 'reveal' | 'fade';

const NODES = 12;
const RADIUS = 84;
const CENTER = 100;

/**
 * Warna titik di latar terang: hijau daun dan hijau tua bergantian
 * supaya kontrasnya terbaca, satu oranye sebagai Saudagro di rantai.
 */
function nodeColor(index: number): string {
  if (index === 0) return '#FFA000';
  return index % 3 === 0 ? '#004B2B' : '#2C9200';
}

export interface PageTransitionProps {
  phase: TransitionPhase;
  nama?: string | null;
  jenis?: LoadingRole | null;
  pathname?: string;
}

export const PageTransition: React.FC<PageTransitionProps> = ({
  phase,
  nama,
  jenis,
  pathname,
}) => {
  const messages = useMemo(
    () => pesanLoading({ nama, jenis, pathname }),
    [nama, jenis, pathname]
  );
  const [messageIndex, setMessageIndex] = useState(0);

  // Teks berganti mengikuti rantai yang tersambung, sekitar tiap 400ms.
  useEffect(() => {
    if (phase === 'idle') {
      setMessageIndex(0);
      return;
    }
    const t = window.setInterval(
      () => setMessageIndex((i) => Math.min(i + 1, messages.length - 1)),
      400
    );
    return () => window.clearInterval(t);
  }, [phase, messages.length]);

  const nodes = useMemo(
    () =>
      Array.from({ length: NODES }, (_, i) => {
        const angle = (i / NODES) * Math.PI * 2 - Math.PI / 2;
        return {
          key: i,
          cx: CENTER + RADIUS * Math.cos(angle),
          cy: CENTER + RADIUS * Math.sin(angle),
          color: nodeColor(i),
          delay: i * 0.045,
        };
      }),
    []
  );

  if (phase === 'idle') return null;

  const circumference = 2 * Math.PI * RADIUS;

  return (
    <div
      className={`page-transition is-${phase}`}
      role="status"
      aria-label="Memuat halaman Saudagro"
    >
      <div className="chain-loading" aria-hidden="true">
        <div className="chain-visual">
        <svg className="chain-ring" viewBox="0 0 200 200">
          <circle
            className="chain-line"
            cx={CENTER}
            cy={CENTER}
            r={RADIUS}
            strokeDasharray={circumference}
            strokeDashoffset={circumference}
          />
          {nodes.map((node) => (
            <circle
              key={node.key}
              className="chain-node"
              cx={node.cx}
              cy={node.cy}
              r={node.key === 0 ? 7 : 5.5}
              fill={node.color}
              style={{ '--node-delay': `${node.delay}s` } as React.CSSProperties}
            />
          ))}
        </svg>
        <div className="chain-center">
          <img src="/logo/04-submark-ikon.png" alt="" />
          <span className="chain-name">Saudagro</span>
        </div>
        </div>
        <AnimatePresence mode="wait">
          <motion.p
            className="chain-message"
            key={messageIndex}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
          >
            {messages[messageIndex]}
          </motion.p>
        </AnimatePresence>
      </div>
      <span className="sr-only">Memuat halaman Saudagro…</span>
    </div>
  );
};

/**
 * Tombol kembali ke atas dengan cincin progress scroll (SVG
 * stroke-dashoffset mengikuti posisi scroll 1:1).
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
