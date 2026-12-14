import React from 'react';

/**
 * Indikator loading bernuansa Saudagro: tiga biji jagung yang memantul
 * bergantian. Dipakai di tombol sibuk, panel memuat, dan skeleton.
 * Animasi CSS murni di index.css; prefers-reduced-motion membuatnya statis.
 */
export const CornSeeds: React.FC<{ size?: 'sm' | 'md' }> = ({ size = 'md' }) => (
  <span className={`corn-seeds corn-seeds-${size}`} aria-hidden="true">
    <span className="corn-seed" />
    <span className="corn-seed" />
    <span className="corn-seed" />
  </span>
);

/** Panel memuat: biji jagung + teks status jelas, diumumkan ke screen reader. */
export const LoadingState: React.FC<{ text: string }> = ({ text }) => (
  <div className="dash-card loading-state" role="status" aria-live="polite">
    <CornSeeds />
    <p>{text}</p>
  </div>
);

/** Isi tombol saat sibuk: biji jagung kecil + label aksi yang sedang jalan. */
export const BusyLabel: React.FC<{ text: string }> = ({ text }) => (
  <span className="busy-label">
    <CornSeeds size="sm" />
    <span>{text}</span>
  </span>
);

/** Skeleton kartu (harga, KPI) saat data dimuat async. */
export const SkeletonCards: React.FC<{ count?: number; label: string }> = ({
  count = 3,
  label,
}) => (
  <div className="skeleton-grid" role="status" aria-label={label}>
    {Array.from({ length: count }, (_, i) => (
      <div className="dash-card skeleton-card" key={i} aria-hidden="true">
        <span className="skeleton-line w40" />
        <span className="skeleton-line w70 tall" />
        <span className="skeleton-line w55" />
      </div>
    ))}
  </div>
);

/** Skeleton tabel dashboard saat data dimuat async. */
export const SkeletonTable: React.FC<{ rows?: number; label: string }> = ({
  rows = 5,
  label,
}) => (
  <div className="dash-card skeleton-table" role="status" aria-label={label}>
    <div className="skeleton-table-head" aria-hidden="true">
      <CornSeeds size="sm" />
      <span>{label}</span>
    </div>
    {Array.from({ length: rows }, (_, i) => (
      <div className="skeleton-row" key={i} aria-hidden="true">
        <span className="skeleton-line w30" />
        <span className="skeleton-line w45" />
        <span className="skeleton-line w20" />
      </div>
    ))}
  </div>
);

/** Skeleton panel harga hero landing saat harga referensi dimuat. */
export const SkeletonPrice: React.FC = () => (
  <div className="skeleton-price" role="status" aria-label="Memuat harga referensi minggu ini">
    <span className="skeleton-line light w55 tall" aria-hidden="true" />
    <span className="skeleton-line light w40" aria-hidden="true" />
    <span className="skeleton-price-note">
      <CornSeeds size="sm" />
      Memuat harga referensi minggu ini…
    </span>
  </div>
);
