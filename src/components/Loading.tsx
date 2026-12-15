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

/**
 * Kerangka halaman (skeleton screen) berbentuk susunan halaman tujuan,
 * bukan kotak abu generik: sapaan, panel langkah berikutnya, dua kartu
 * angka, dan daftar baris seperti dashboard aslinya.
 */
export const DashboardSkeleton: React.FC<{ label: string }> = ({ label }) => (
  <div className="page-skeleton" role="status" aria-label={label}>
    <span className="skeleton-line w30" aria-hidden="true" />
    <span className="skeleton-line w45 tall" aria-hidden="true" />
    <div className="page-skeleton-kpis" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <div className="dash-card skeleton-card" key={i}>
          <span className="skeleton-line w40" />
          <span className="skeleton-line w70 tall" />
          <span className="skeleton-line w55" />
        </div>
      ))}
    </div>
    <div className="page-skeleton-grid" aria-hidden="true">
      <div className="dash-card skeleton-card">
        <span className="skeleton-line w30" />
        <span className="skeleton-line w70 tall" />
        <span className="skeleton-line w55" />
        <span className="page-skeleton-btn" />
      </div>
      <div className="dash-card skeleton-card skeleton-chart">
        <span className="skeleton-line w40" />
        <span className="skeleton-donut" />
        <span className="skeleton-line w55" />
      </div>
    </div>
    <div className="dash-card skeleton-table" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <div className="skeleton-row" key={i}>
          <span className="skeleton-line w30" />
          <span className="skeleton-line w45" />
          <span className="skeleton-line w20" />
        </div>
      ))}
    </div>
    <p className="page-skeleton-note">
      <CornSeeds size="sm" /> {label}
    </p>
  </div>
);

/** Kerangka halaman isi: judul besar, daftar isi, dan pasal-pasal. */
export const ArticleSkeleton: React.FC<{ label: string }> = ({ label }) => (
  <div className="page-skeleton" role="status" aria-label={label}>
    <div className="page-skeleton-hero" aria-hidden="true">
      <span className="skeleton-line light w30" />
      <span className="skeleton-line light w70 tall" />
      <span className="skeleton-line light w55" />
    </div>
    <div className="page-skeleton-cards" aria-hidden="true">
      <div className="dash-card skeleton-card">
        <span className="skeleton-line w55" />
        <span className="skeleton-line w70" />
        <span className="skeleton-line w45" />
        <span className="skeleton-line w55" />
      </div>
      <div className="dash-card skeleton-card">
        <span className="skeleton-line w45 tall" />
        <span className="skeleton-line w70" />
        <span className="skeleton-line w70" />
        <span className="skeleton-line w30" />
      </div>
    </div>
    <p className="page-skeleton-note">
      <CornSeeds size="sm" /> {label}
    </p>
  </div>
);
