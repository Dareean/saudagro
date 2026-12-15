import React from 'react';
import { Skeleton } from '@/components/ui/skeleton';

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
 * Kerangka dashboard berbentuk susunan buku kerjanya: satu angka utama
 * besar, baris buku kas di sampingnya, lalu daftar pekerjaan.
 */
export const DashboardSkeleton: React.FC<{ label: string }> = ({ label }) => (
  <div className="flex flex-col gap-4" role="status" aria-label={label}>
    <Skeleton className="h-4 w-40" aria-hidden="true" />
    <Skeleton className="h-9 w-72 max-w-full" aria-hidden="true" />
    <div className="grid gap-4 lg:grid-cols-5" aria-hidden="true">
      <div className="flex flex-col gap-3 rounded-xl border bg-card p-6 lg:col-span-2">
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-11 w-2/3" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-10 w-40" />
      </div>
      <div className="flex flex-col justify-between gap-4 rounded-xl border bg-card p-6 lg:col-span-3">
        {[0, 1, 2].map((i) => (
          <div className="flex items-center justify-between gap-6" key={i}>
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-6 w-24" />
          </div>
        ))}
      </div>
    </div>
    <div className="grid gap-4 lg:grid-cols-2" aria-hidden="true">
      <div className="flex flex-col gap-3 rounded-xl border bg-card p-6">
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-10 w-44" />
      </div>
      <div className="flex flex-col gap-4 rounded-xl border bg-card p-6">
        {[0, 1, 2].map((i) => <Skeleton className="h-5 w-full" key={i} />)}
      </div>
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
