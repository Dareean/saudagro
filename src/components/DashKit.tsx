import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Download, Search, X } from 'lucide-react';
import { kelasStatus, labelStatus, LangkahBerikutnya } from '../lib/dashflow';
import { BusyLabel } from './Loading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';

/** Badge status: kata manusiawi selalu tampil, warna hanya penegas. */
export const StatusBadge: React.FC<{ status: string | null | undefined }> = ({
  status,
}) => (
  <Badge variant="secondary" className={`dash-status-badge ${kelasStatus(status)}`}>
    {labelStatus(status)}
  </Badge>
);

/**
 * Pekerjaan pertama hari ini, dihitung dari data nyata.
 * Judul langsung tanpa label kapital, tombol bernama tindakannya.
 */
export const NextStepPanel: React.FC<{
  langkah: LangkahBerikutnya;
  onNavigate: (to: string) => void;
}> = ({ langkah, onNavigate }) => (
  <Card className="border-[#f0dfb2] bg-[#fffaf0] shadow-none" aria-label="Pekerjaan pertama">
    <CardHeader className="pb-2">
      <CardTitle className="text-xl leading-snug">{langkah.judul}</CardTitle>
      <CardDescription className="text-[15px] leading-relaxed">{langkah.isi}</CardDescription>
    </CardHeader>
    <CardContent className="flex flex-col gap-4">
      <div>
        <Button type="button" className="bg-[#ffa000] font-semibold text-[#002515] hover:bg-[#f08c00]"
          onClick={() => onNavigate(langkah.tujuan)}>
          {langkah.labelAksi}
        </Button>
      </div>
      {langkah.juga.length > 0 && (
        <>
          <Separator />
          <div>
            <h3 className="text-sm font-semibold">Catatan lain hari ini</h3>
            <ul className="mt-2 flex flex-col gap-1.5 text-sm text-muted-foreground">
              {langkah.juga.map((j) => (
                <li key={j} className="flex gap-2">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-[#2c9200]" aria-hidden="true" />
                  <span>{j}</span>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </CardContent>
  </Card>
);

export interface AngkaPendukung {
  label: string;
  nilai: string;
  konteks: string;
  labelAksi?: string;
  onAksi?: () => void;
}

/**
 * Papan angka buku kerja. Satu angka utama mendapat ruang terbesar.
 * Angka pendukung jadi baris buku kas yang tidak sama rata, bukan kartu identik.
 */
export const PapanAngka: React.FC<{
  utama: AngkaPendukung;
  pendukung: AngkaPendukung[];
}> = ({ utama, pendukung }) => (
  <section className="grid gap-4 lg:grid-cols-5" aria-label="Angka hari ini">
    <Card className="shadow-none lg:col-span-2">
      <CardHeader className="pb-2">
        <CardDescription>{utama.label}</CardDescription>
        <CardTitle className="text-4xl font-bold tabular-nums tracking-tight">{utama.nilai}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-start gap-3">
        <p className="text-sm leading-relaxed text-muted-foreground">{utama.konteks}</p>
        {utama.labelAksi && utama.onAksi && (
          <Button type="button" className="bg-[#ffa000] font-semibold text-[#002515] hover:bg-[#f08c00]" onClick={utama.onAksi}>
            {utama.labelAksi}
          </Button>
        )}
      </CardContent>
    </Card>
    <Card className="shadow-none lg:col-span-3">
      <CardContent className="p-0">
        <dl>
          {pendukung.map((a, i) => (
            <div key={a.label}>
              {i > 0 && <Separator />}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-6 py-4">
                <div className="min-w-44 flex-1">
                  <dt className="text-sm font-semibold">{a.label}</dt>
                  <dd className="text-sm text-muted-foreground">{a.konteks}</dd>
                </div>
                <dd className="text-xl font-bold tabular-nums">{a.nilai}</dd>
                {a.labelAksi && a.onAksi && (
                  <Button type="button" variant="link" className="h-auto p-0 font-semibold" onClick={a.onAksi}>
                    {a.labelAksi}
                  </Button>
                )}
              </div>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  </section>
);

/** Keadaan kosong yang menjelaskan apa yang terjadi dan jalan keluarnya. */
export const EmptyState: React.FC<{
  judul: string;
  isi: string;
  labelAksi?: string;
  onAksi?: () => void;
}> = ({ judul, isi, labelAksi, onAksi }) => (
  <div className="dash-empty">
    <strong>{judul}</strong>
    <p>{isi}</p>
    {labelAksi && onAksi && (
      <Button type="button" variant="outline" onClick={onAksi}>{labelAksi}</Button>
    )}
  </div>
);

/** Banner galat muat data, dengan jalan coba lagi. */
export const DashAlert: React.FC<{
  pesan: string;
  onRetry?: () => void;
  onTutup?: () => void;
}> = ({ pesan, onRetry, onTutup }) => (
  <div className="dash-alert" role="alert">
    <AlertTriangle size={19} aria-hidden="true" />
    <p>{pesan}</p>
    <div className="dash-alert-actions">
      {onRetry && (
        <button type="button" className="dash-outline-btn" onClick={onRetry}>
          Coba lagi
        </button>
      )}
      {onTutup && (
        <button
          type="button"
          className="dash-alert-close"
          onClick={onTutup}
          aria-label="Tutup pemberitahuan"
        >
          <X size={17} aria-hidden="true" />
        </button>
      )}
    </div>
  </div>
);

export interface ConfirmState {
  judul: string;
  isi: React.ReactNode;
  labelKonfirmasi: string;
  nada?: 'biasa' | 'bahaya';
  onKonfirmasi: () => void | Promise<void>;
}

/**
 * Dialog konfirmasi sebelum aksi yang mengubah dana/status.
 * Bukan window.confirm: ringkasan aksi terbaca, fokus aman di tombol batal,
 * Esc dan ketuk latar membatalkan.
 */
export const ConfirmDialog: React.FC<{
  state: ConfirmState | null;
  busy: boolean;
  onTutup: () => void;
}> = ({ state, busy, onTutup }) => {
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!state) return;
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onTutup();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [state, busy, onTutup]);

  return (
    <AnimatePresence>
      {state && (
        <motion.div
          className="dash-dialog-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={() => {
            if (!busy) onTutup();
          }}
        >
          <motion.div
            className="dash-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="dash-dialog-judul"
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.2, 0.7, 0.2, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="dash-dialog-judul">{state.judul}</h2>
            <div className="dash-dialog-body">{state.isi}</div>
            <div className="dash-dialog-actions">
              <button
                ref={cancelRef}
                type="button"
                className="dash-outline-btn"
                disabled={busy}
                onClick={onTutup}
              >
                Batal
              </button>
              <button
                type="button"
                className={`btn-primary${state.nada === 'bahaya' ? ' dash-btn-danger' : ''}`}
                disabled={busy}
                onClick={() => state.onKonfirmasi()}
              >
                {busy ? (
                  <BusyLabel text="Memproses…" />
                ) : (
                  state.labelKonfirmasi
                )}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export interface ToastItem {
  id: number;
  nada: 'berhasil' | 'gagal';
  pesan: string;
}

/** Toast berhasil/gagal; hilang sendiri, bisa ditutup manual. */
export function useDashToast() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const counter = useRef(0);

  const tutupToast = useCallback((id: number) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const showToast = useCallback(
    (nada: ToastItem['nada'], pesan: string) => {
      counter.current += 1;
      const id = counter.current;
      setToasts((t) => [...t.slice(-2), { id, nada, pesan }]);
      window.setTimeout(() => tutupToast(id), nada === 'gagal' ? 7000 : 4500);
    },
    [tutupToast]
  );

  const toastNode = (
    <div className="dash-toasts" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            className={`dash-toast dash-toast-${t.nada}`}
            role={t.nada === 'gagal' ? 'alert' : 'status'}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2, ease: [0.2, 0.7, 0.2, 1] }}
          >
            {t.nada === 'berhasil' ? (
              <CheckCircle2 size={19} aria-hidden="true" />
            ) : (
              <AlertTriangle size={19} aria-hidden="true" />
            )}
            <p>{t.pesan}</p>
            <button
              type="button"
              onClick={() => tutupToast(t.id)}
              aria-label="Tutup pemberitahuan"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );

  return { showToast, toastNode };
}

/**
 * Unduh CSV yang terbuka rapi per kolom di Excel Indonesia maupun umum.
 * Baris sep=; memberi tahu Excel pemisahnya titik koma, BOM UTF-8 menjaga
 * aksara Indonesia, kutip hanya bila isi mengandung pemisah/kutip/baris baru,
 * dan nomor HP berawalan nol ditulis sebagai teks ="08..." supaya nol depannya utuh.
 */
export function buildCsv(headers: string[], rows: (string | number | null | undefined)[][]): string {
  const esc = (v: string | number | null | undefined) => {
    if (v === null || v === undefined) return '';
    if (typeof v === 'number') return String(v);
    const text = String(v);
    if (/^0\d[\d\s-]{6,}$/.test(text.trim())) return `="${text.trim()}"`;
    return /[;"\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return ['sep=;', headers.map(esc).join(';'), ...rows.map((r) => r.map(esc).join(';'))].join('\r\n');
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number | null | undefined)[][]) {
  const url = URL.createObjectURL(new Blob(['\ufeff' + buildCsv(headers, rows)], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

export interface ToolbarOption { value: string; label: string }

/** Bilah alat tabel: cari, saring status, urutkan, ekspor CSV. */
export const DataToolbar: React.FC<{
  query: string; onQuery: (v: string) => void; placeholder: string;
  status: string; onStatus: (v: string) => void; statusOptions: ToolbarOption[];
  sort: string; onSort: (v: string) => void; sortOptions: ToolbarOption[];
  jumlahTampil: number; jumlahTotal: number;
  onExport: () => void;
}> = (t) => (
  <div className="dash-toolbar ref-toolbar">
    <div className="ref-tabs" role="tablist" aria-label="Saring status">
      {t.statusOptions.map((o) => (
        <button key={o.value} type="button" role="tab"
          aria-selected={t.status === o.value}
          className={t.status === o.value ? 'active' : ''}
          onClick={() => t.onStatus(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
    <label className="dash-toolbar-search relative">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <Input type="search" value={t.query} placeholder={t.placeholder} className="pl-9"
        aria-label={t.placeholder} onChange={(e) => t.onQuery(e.target.value)} />
    </label>
    <label className="dash-toolbar-field">
      <span>Urutkan</span>
      <select value={t.sort} onChange={(e) => t.onSort(e.target.value)} aria-label="Urutkan data">
        {t.sortOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
    <span className="dash-toolbar-count">{t.jumlahTampil} dari {t.jumlahTotal} tampil</span>
    <Button type="button" variant="outline" onClick={t.onExport}>
      <Download data-icon="inline-start" aria-hidden="true" /> Ekspor CSV
    </Button>
  </div>
);
