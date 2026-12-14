import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

/**
 * Muka timbangan jarum "Jarum Terbuka".
 * Satu putaran penuh (100 garis) = harga yang dibayar peternak per kg.
 * Busur hijau = bagian diterima petani, irisan oranye = margin Saudagro.
 * Proporsi selalu dihitung dari data harga, tidak digambar tetap:
 * margin maks. 5% dari harga petani berarti irisan oranye sekitar
 * 4,76 dari 100 garis (275 / 5.775 pada harga petani Rp5.500).
 */

interface ScaleDialProps {
  /** Bagian petani dari total, 0..1. Nol berarti jarum di nol. */
  farmerShare: number;
  /** Bagian margin Saudagro dari total, 0..1. */
  marginShare: number;
  /** Teks alternatif wajib: timbangan adalah informasi, bukan hiasan. */
  label: string;
  centerTop?: string;
  centerMain?: string;
  centerBottom?: string;
  /** Mini: tanpa angka garis dan tanpa teks tengah (navbar/footer). */
  mini?: boolean;
  /** Ganti nilai ini untuk memutar ulang ayunan jarum. */
  swingKey?: string | number;
  className?: string;
}

const C = 160;
const R_ARC = 140;

function polar(radius: number, deg: number): [number, number] {
  const rad = ((deg - 90) * Math.PI) / 180;
  return [C + radius * Math.cos(rad), C + radius * Math.sin(rad)];
}

function arcPath(radius: number, fromDeg: number, toDeg: number): string {
  const sweep = toDeg - fromDeg;
  if (sweep <= 0) return '';
  if (sweep >= 359.99) {
    const [x1, y1] = polar(radius, fromDeg);
    const [x2, y2] = polar(radius, fromDeg + 180);
    return `M ${x1} ${y1} A ${radius} ${radius} 0 1 1 ${x2} ${y2} A ${radius} ${radius} 0 1 1 ${x1} ${y1}`;
  }
  const [x1, y1] = polar(radius, fromDeg);
  const [x2, y2] = polar(radius, toDeg);
  return `M ${x1} ${y1} A ${radius} ${radius} 0 ${sweep > 180 ? 1 : 0} 1 ${x2} ${y2}`;
}

export const ScaleDial: React.FC<ScaleDialProps> = ({
  farmerShare,
  marginShare,
  label,
  centerTop,
  centerMain,
  centerBottom,
  mini = false,
  swingKey = 0,
  className,
}) => {
  const reduceMotion = useReducedMotion();
  const hasPrice = farmerShare > 0;
  const farmerDeg = Math.min(360, Math.max(0, farmerShare * 360));
  const marginDeg = Math.min(360 - farmerDeg, Math.max(0, marginShare * 360));
  // Jarum menunjuk batas antara bagian petani dan irisan Saudagro.
  const needleDeg = hasPrice ? farmerDeg : 0;

  const ticks = Array.from({ length: 100 }, (_, i) => {
    const deg = i * 3.6;
    const major = i % 10 === 0;
    const [x1, y1] = polar(major ? 108 : 114, deg);
    const [x2, y2] = polar(124, deg);
    const inMargin = hasPrice && deg > farmerDeg && deg < farmerDeg + marginDeg;
    return (
      <line
        key={i}
        x1={x1} y1={y1} x2={x2} y2={y2}
        stroke={inMargin ? '#d98a00' : major ? '#004b2b' : 'rgba(0,75,43,.38)'}
        strokeWidth={major ? 2.6 : 1.4}
        strokeLinecap="round"
      />
    );
  });

  const numbers = mini ? null : Array.from({ length: 10 }, (_, i) => {
    const [x, y] = polar(92, i * 36);
    return (
      <text
        key={i} x={x} y={y}
        textAnchor="middle" dominantBaseline="central"
        className="jarum-dial-num"
      >
        {i * 10}
      </text>
    );
  });

  return (
    <svg
      viewBox="0 0 320 320"
      role="img"
      aria-label={label}
      className={`jarum-dial${mini ? ' jarum-dial-mini' : ''}${className ? ` ${className}` : ''}`}
    >
      <circle cx={C} cy={C} r={154} className="jarum-dial-face" />
      {/* Rel lingkaran penuh: satu putaran = harga dibayar peternak */}
      <circle cx={C} cy={C} r={R_ARC} className="jarum-dial-track" />
      {hasPrice && (
        <>
          <path d={arcPath(R_ARC, 0, farmerDeg)} className="jarum-arc-farmer" />
          {marginDeg > 0 && (
            <path d={arcPath(R_ARC, farmerDeg, farmerDeg + marginDeg)} className="jarum-arc-margin" />
          )}
        </>
      )}
      {ticks}
      {numbers}
      <motion.g
        key={String(swingKey)}
        style={{ originX: '160px', originY: '160px' }}
        initial={reduceMotion ? { rotate: needleDeg } : { rotate: needleDeg - 64 }}
        animate={reduceMotion
          ? { rotate: needleDeg }
          : { rotate: [needleDeg - 64, needleDeg + 9, needleDeg - 4, needleDeg] }}
        transition={reduceMotion
          ? { duration: 0 }
          : { duration: 1.5, times: [0, 0.55, 0.8, 1], ease: ['easeOut', 'easeInOut', 'easeOut'] }}
      >
        <polygon points="160,52 166,160 154,160" className="jarum-needle" />
        <polygon points="160,188 165,160 155,160" className="jarum-needle-tail" />
      </motion.g>
      <circle cx={C} cy={C} r={13} className="jarum-hub" />
      <circle cx={C} cy={C} r={5} className="jarum-hub-dot" />
      {!mini && centerMain && (
        <>
          {centerTop && (
            <text x={C} y={196} textAnchor="middle" className="jarum-center-top">{centerTop}</text>
          )}
          <text x={C} y={226} textAnchor="middle" className="jarum-center-main">{centerMain}</text>
          {centerBottom && (
            <text x={C} y={248} textAnchor="middle" className="jarum-center-bottom">{centerBottom}</text>
          )}
        </>
      )}
    </svg>
  );
};
