import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, ArrowRight, CheckCircle2, Leaf, X } from 'lucide-react';
import { kelasStatus, labelStatus, LangkahBerikutnya } from '../lib/dashflow';
import { BusyLabel } from './Loading';

/** Badge status: kata manusiawi selalu tampil, warna hanya penegas. */
export const StatusBadge: React.FC<{ status: string | null | undefined }> = ({
  status,
}) => (
  <span className={`dash-status-badge ${kelasStatus(status)}`}>
    {labelStatus(status)}
  </span>
);

/** Panel satu fokus: langkah berikutnya yang dihitung dari data nyata. */
export const NextStepPanel: React.FC<{
  langkah: LangkahBerikutnya;
  onNavigate: (to: string) => void;
}> = ({ langkah, onNavigate }) => (
  <section
    className={`dash-next dash-next-${langkah.nada}`}
    aria-label="Langkah berikutnya"
  >
    <div className="dash-next-main">
      <p className="dash-next-eyebrow">
        {langkah.nada === 'mendesak' ? (
          <AlertTriangle size={15} aria-hidden="true" />
        ) : (
          <Leaf size={15} aria-hidden="true" />
        )}
        Langkah berikutnya
      </p>
      <h2 className="dash-next-title">{langkah.judul}</h2>
      <p className="dash-next-body">{langkah.isi}</p>
      <button
        type="button"
        className="dash-next-action"
        onClick={() => onNavigate(langkah.tujuan)}
      >
        {langkah.labelAksi}
        <ArrowRight size={17} aria-hidden="true" />
      </button>
    </div>
    {langkah.juga.length > 0 && (
      <div className="dash-next-also">
        <p className="dash-next-also-title">Juga perlu diketahui</p>
        <ul>
          {langkah.juga.map((j) => (
            <li key={j}>{j}</li>
          ))}
        </ul>
      </div>
    )}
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
      <button type="button" className="dash-outline-btn" onClick={onAksi}>
        {labelAksi}
      </button>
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
