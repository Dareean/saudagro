import React, { useCallback, useEffect, useState } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertTriangle, ArrowLeft, Clock, Plus } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { getDashboardPathForRole, useAuth } from '../context/AuthContext';
import { formatDate, formatRupiah } from '../lib/format';
import { DashboardLayout, navForRole } from './DashboardLayout';
import {
  ConfirmDialog,
  ConfirmState,
  DashAlert,
  EmptyState,
  StatusBadge,
  useDashToast,
} from './DashKit';
import { batasPutusanPada, labelStatus, tanggalDanJarak } from '../lib/dashflow';
import { BusyLabel, SkeletonTable } from './Loading';

type SengketaJenis = 'mutu' | 'jumlah' | 'keterlambatan';
type SengketaStatus = 'DIAJUKAN' | 'DIPROSES' | 'DIPUTUS';
type PutusanDana = 'DILEPAS' | 'DIKEMBALIKAN';

interface PesananOption {
  id: string;
  kode: string;
  harga_total: number;
  status: string;
  dana: { id: string; status: string } | null;
}

interface SengketaRow {
  id: string;
  pesanan_id: string;
  diajukan_oleh: string;
  jenis: SengketaJenis;
  keterangan: string | null;
  bukti_foto_url: string | null;
  status: SengketaStatus;
  putusan: string | null;
  diputus_oleh: string | null;
  tanggal_putusan: string | null;
  dibuat_pada: string;
  pesanan: {
    id: string;
    kode: string;
    harga_total: number;
    status: string;
    dana: { id: string; status: string } | null;
  } | null;
}

interface SengketaPageProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function getDeadlineInfo(createdIso: string): {
  remainingDays: number;
  label: string;
  isOverdue: boolean;
} {
  const created = new Date(createdIso).getTime();
  const deadline = created + SEVEN_DAYS_MS;
  const diffMs = deadline - Date.now();
  const remainingDays = Math.ceil(diffMs / (24 * 60 * 60 * 1000));

  if (remainingDays < 0) {
    return {
      remainingDays,
      label: `Melewati tenggat 7 hari (${Math.abs(remainingDays)} hari)`,
      isOverdue: true,
    };
  }
  if (remainingDays === 0) {
    return {
      remainingDays: 0,
      label: 'Tenggat berakhir hari ini (maks 7 hari)',
      isOverdue: false,
    };
  }
  return {
    remainingDays,
    label: `Sisa ${remainingDays} hari dari tenggat 7 hari kalender`,
    isOverdue: false,
  };
}

export const SengketaPage: React.FC<SengketaPageProps> = ({
  currentPath,
  onNavigate,
}) => {
  const { mitra } = useAuth();
  const [disputes, setDisputes] = useState<SengketaRow[]>([]);
  const [orders, setOrders] = useState<PesananOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // New dispute form
  const preselectedOrderId =
    new URLSearchParams(window.location.search).get('pesanan') || '';
  const [showForm, setShowForm] = useState<boolean>(Boolean(preselectedOrderId));
  const [selectedOrderId, setSelectedOrderId] = useState(preselectedOrderId);
  const [jenis, setJenis] = useState<SengketaJenis>('mutu');
  const [keterangan, setKeterangan] = useState('');
  const [buktiFotoUrl, setBuktiFotoUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Admin decision state
  const [putusanText, setPutusanText] = useState('');
  const [putusanDana, setPutusanDana] = useState<PutusanDana>('DILEPAS');
  const [deciding, setDeciding] = useState(false);
  const { showToast, toastNode } = useDashToast();
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);

  const loadData = useCallback(async () => {
    if (!mitra) return;
    setLoading(true);
    setErrorMsg(null);

    const [dispRes, ordRes] = await Promise.all([
      supabase
        .from('sengketa')
        .select(
          '*, pesanan:pesanan_id(id, kode, harga_total, status, dana(*))'
        )
        .order('dibuat_pada', { ascending: false }),
      supabase
        .from('pesanan')
        .select('id, kode, harga_total, status, dana(*)')
        .in('status', ['DITAHAN', 'DIKIRIM'])
        .order('dibuat_pada', { ascending: false }),
    ]);

    if (dispRes.error) {
      setErrorMsg(dispRes.error.message);
    } else {
      const normalized = ((dispRes.data as unknown[]) || []).map((row: any) => {
        const p = Array.isArray(row.pesanan) ? row.pesanan[0] ?? null : row.pesanan ?? null;
        return {
          ...row,
          pesanan: p
            ? {
                ...p,
                dana: Array.isArray(p.dana) ? p.dana[0] ?? null : p.dana ?? null,
              }
            : null,
        };
      });
      setDisputes(normalized as SengketaRow[]);
    }

    if (ordRes.error) {
      setErrorMsg(ordRes.error.message);
    } else {
      const normalizedOrds = ((ordRes.data as unknown[]) || []).map((p: any) => ({
        ...p,
        dana: Array.isArray(p.dana) ? p.dana[0] ?? null : p.dana ?? null,
      }));
      setOrders(
        (normalizedOrds as PesananOption[]).filter(
          (order) => order.dana?.status === 'DITAHAN'
        )
      );
    }

    setLoading(false);
  }, [mitra]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmitDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mitra) return;
    

    if (!selectedOrderId || !keterangan.trim() || !buktiFotoUrl.trim()) {
      showToast('gagal', 
        'Pilih pesanan, isi keterangan sengketa, dan lampirkan bukti foto.'
      );
      return;
    }

    const targetOrder = orders.find((o) => o.id === selectedOrderId);
    if (
      !targetOrder ||
      !['DITAHAN', 'DIKIRIM'].includes(targetOrder.status) ||
      targetOrder.dana?.status !== 'DITAHAN'
    ) {
      showToast('gagal', 'Sengketa hanya dapat diajukan untuk pesanan aktif dengan dana ditahan.');
      return;
    }

    setSubmitting(true);

    const { data: created, error: insErr } = await supabase
      .from('sengketa')
      .insert({
        pesanan_id: selectedOrderId,
        diajukan_oleh: mitra.id,
        jenis,
        keterangan: keterangan.trim(),
        bukti_foto_url: buktiFotoUrl.trim(),
        status: 'DIAJUKAN',
      })
      .select('id')
      .single();

    if (insErr || !created) {
      setSubmitting(false);
      showToast('gagal', insErr?.message || 'Gagal mengajukan sengketa.');
      return;
    }

    const { data: updatedOrder, error: orderErr } = await supabase
      .from('pesanan')
      .update({ status: 'SENGKETA' })
      .eq('id', selectedOrderId)
      .eq('status', targetOrder.status)
      .select('id')
      .maybeSingle();

    if (orderErr || !updatedOrder) {
      setSubmitting(false);
      showToast('gagal', orderErr?.message || 'Status pesanan berubah. Muat ulang sebelum mencoba lagi.');
      return;
    }

    setSubmitting(false);
    setConfirm(null);
    showToast(
      'berhasil',
      'Sengketa terkirim. Dana tetap ditahan sampai Ketua memutus, maks 7 hari.'
    );
    setShowForm(false);
    setKeterangan('');
    setBuktiFotoUrl('');
    await loadData();
    onNavigate(`/sengketa/${created.id}`);
  };

  const handleMarkDiproses = async (disputeId: string) => {
    setDeciding(true);
    
    const { error } = await supabase
      .from('sengketa')
      .update({ status: 'DIPROSES' })
      .eq('id', disputeId);
    setDeciding(false);
    if (error) showToast('gagal', error.message);
    else {
      showToast('berhasil', 'Sengketa ditandai sedang diproses.');
      await loadData();
    }
  };

  const handleDecideDispute = async (
    e: React.FormEvent,
    dispute: SengketaRow
  ) => {
    e.preventDefault();
    if (!mitra) return;
    

    if (!putusanText.trim()) {
      showToast('gagal', 'Isi ringkasan putusan sengketa.');
      return;
    }

    setDeciding(true);
    const { error: sErr } = await supabase
      .from('sengketa')
      .update({
        status: 'DIPUTUS',
        putusan: putusanText.trim(),
        diputus_oleh: mitra.id,
        tanggal_putusan: new Date().toISOString(),
      })
      .eq('id', dispute.id);

    if (sErr) {
      setDeciding(false);
      showToast('gagal', sErr.message);
      return;
    }

    if (dispute.pesanan?.dana) {
      const { error: danaErr } = await supabase
        .from('dana')
        .update({ status: putusanDana })
        .eq('id', dispute.pesanan.dana.id)
        .eq('status', 'DITAHAN');
      if (danaErr) {
        setDeciding(false);
        showToast('gagal', danaErr.message);
        return;
      }
    }

    const nextPesananStatus = putusanDana === 'DILEPAS' ? 'DILEPAS' : 'BATAL';
    const { data: updatedOrder, error: orderErr } = await supabase
      .from('pesanan')
      .update({ status: nextPesananStatus })
      .eq('id', dispute.pesanan_id)
      .eq('status', 'SENGKETA')
      .select('id')
      .maybeSingle();
    if (orderErr || !updatedOrder) {
      setDeciding(false);
      showToast('gagal', orderErr?.message || 'Status sengketa berubah. Muat ulang sebelum mencoba lagi.');
      return;
    }

    setDeciding(false);
    setConfirm(null);
    showToast(
      'berhasil',
      putusanDana === 'DILEPAS'
        ? 'Putusan ditetapkan: dana dilepas ke kelompok tani.'
        : 'Putusan ditetapkan: dana dikembalikan ke peternak.'
    );
    setPutusanText('');
    await loadData();
  };

  const detailId = currentPath.startsWith('/sengketa/')
    ? currentPath.replace('/sengketa/', '')
    : null;
  const detailDispute = detailId
    ? disputes.find((d) => d.id === detailId) ?? null
    : null;

  const navItems = navForRole(mitra?.jenis);

  const isAdmin = mitra?.jenis === 'admin';

  return (
    <DashboardLayout
      currentPath="/sengketa"
      navItems={navItems}
      roleLabel={isAdmin ? 'Admin Saudagro' : mitra?.jenis === 'peternak' ? 'Peternak' : 'Kelompok Tani'}
      onNavigate={onNavigate}
    >
      {errorMsg && (
        <DashAlert
          pesan={`Data belum bisa dimuat: ${errorMsg}`}
          onRetry={loadData}
          onTutup={() => setErrorMsg(null)}
        />
      )}
      {toastNode}
      <ConfirmDialog
        state={confirm}
        busy={deciding || submitting}
        onTutup={() => setConfirm(null)}
      />

      {loading ? (
        <SkeletonTable label="Memuat data sengketa…" />
      ) : detailId ? (
        <div>
          <a
            href="/sengketa"
            className="back-link"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/sengketa');
            }}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Kembali ke daftar sengketa
          </a>

          {!detailDispute ? (
            <EmptyState
              judul="Sengketa tidak ditemukan"
              isi="Data sengketa ini mungkin sudah berubah. Kembali ke daftar untuk melihat sengketa yang tercatat."
              labelAksi="Kembali ke daftar sengketa"
              onAksi={() => onNavigate('/sengketa')}
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '40px' }}>
              <section className="dash-card">
                <div className="dash-header-row" style={{ marginBottom: '12px' }}>
                  <div>
                    <h1 className="dash-title">
                      Sengketa Pesanan {detailDispute.pesanan?.kode ?? '-'}
                    </h1>
                    <p className="field-hint">
                      Jenis: <strong>{labelStatus(detailDispute.jenis)}</strong>{' '}
                      • Diajukan {tanggalDanJarak(detailDispute.dibuat_pada)}
                    </p>
                  </div>
                  <StatusBadge status={detailDispute.status} />
                </div>

                {detailDispute.status !== 'DIPUTUS' && (
                  <div
                    className="rule-banner"
                    style={{ marginBottom: '16px' }}
                  >
                    <Clock size={20} color="#FFA000" aria-hidden="true" style={{ flexShrink: 0 }} />
                    <p>
                      {getDeadlineInfo(detailDispute.dibuat_pada).label}
                      {(() => {
                        const batas = batasPutusanPada(detailDispute.dibuat_pada);
                        return batas
                          ? `, batas putusan ${tanggalDanJarak(batas)}`
                          : '';
                      })()}
                      . Dana {formatRupiah(detailDispute.pesanan?.harga_total ?? 0)}{' '}
                      tetap ditahan sampai ada putusan Ketua.
                    </p>
                  </div>
                )}

                <div className="summary-box" style={{ margin: 0 }}>
                  <div className="summary-row">
                    <span className="summary-key">Status pesanan</span>
                    <span className="summary-val">
                      {labelStatus(detailDispute.pesanan?.status)}
                    </span>
                  </div>
                  <div className="summary-row">
                    <span className="summary-key">Status dana</span>
                    <span className="summary-val">
                      {labelStatus(detailDispute.pesanan?.dana?.status ?? 'DITAHAN')} (
                      {formatRupiah(detailDispute.pesanan?.harga_total ?? 0)})
                    </span>
                  </div>
                  <div className="summary-row">
                    <span className="summary-key">Keterangan</span>
                    <span className="summary-val">
                      {detailDispute.keterangan || '-'}
                    </span>
                  </div>
                  <div className="summary-row">
                    <span className="summary-key">Bukti foto</span>
                    <span className="summary-val">
                      {detailDispute.bukti_foto_url || '-'}
                    </span>
                  </div>
                  {detailDispute.putusan && (
                    <div className="summary-row">
                      <span className="summary-key">Putusan Ketua</span>
                      <span className="summary-val">
                        {detailDispute.putusan} ({formatDate(detailDispute.tanggal_putusan)})
                      </span>
                    </div>
                  )}
                </div>
              </section>

              {isAdmin && detailDispute.status !== 'DIPUTUS' && (
                <section className="dash-card">
                  <h2 style={{ fontSize: '1.15rem', marginBottom: '10px' }}>
                    Proses & Putusan Sengketa (Ketua / Admin)
                  </h2>

                  {detailDispute.status === 'DIAJUKAN' && (
                    <div style={{ marginBottom: '16px' }}>
                      <button
                        type="button"
                        className="dash-outline-btn"
                        disabled={deciding}
                        onClick={() => handleMarkDiproses(detailDispute.id)}
                      >
                        Tandai Sedang Diproses
                      </button>
                    </div>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!putusanText.trim()) {
                        showToast('gagal', 'Isi ringkasan putusan sengketa.');
                        return;
                      }
                      setConfirm({
                        judul: 'Tetapkan putusan ini?',
                        isi: (
                          <>
                            <p>
                              {putusanDana === 'DILEPAS'
                                ? 'Dana dilepas ke kelompok tani dan pesanan ditutup sebagai selesai.'
                                : 'Dana dikembalikan ke peternak dan pesanan dibatalkan.'}{' '}
                              Putusan ini final untuk sengketa{' '}
                              {detailDispute.pesanan?.kode ?? '-'}.
                            </p>
                            <div className="dash-dialog-summary">
                              <div>
                                <span>Dana yang diputus</span>
                                <strong>
                                  {formatRupiah(
                                    detailDispute.pesanan?.harga_total ?? 0
                                  )}
                                </strong>
                              </div>
                              <div>
                                <span>Arah dana</span>
                                <strong>{labelStatus(putusanDana)}</strong>
                              </div>
                              <div>
                                <span>Ringkasan</span>
                                <strong>{putusanText.trim()}</strong>
                              </div>
                            </div>
                          </>
                        ),
                        labelKonfirmasi: 'Ya, tetapkan putusan',
                        nada: putusanDana === 'DIKEMBALIKAN' ? 'bahaya' : 'biasa',
                        onKonfirmasi: () =>
                          handleDecideDispute(
                            { preventDefault: () => {} } as React.FormEvent,
                            detailDispute
                          ),
                      });
                    }}
                    className="form-grid"
                  >
                    <div className="field-group">
                      <label htmlFor="putusan-dana" className="field-label">
                        Arah Penyelesaian Dana *
                      </label>
                      <select
                        id="putusan-dana"
                        className="field-input"
                        value={putusanDana}
                        onChange={(e) =>
                          setPutusanDana(e.target.value as PutusanDana)
                        }
                      >
                        <option value="DILEPAS">
                          Lepas dana ke kelompok tani (DILEPAS)
                        </option>
                        <option value="DIKEMBALIKAN">
                          Kembalikan dana ke peternak (DIKEMBALIKAN)
                        </option>
                      </select>
                    </div>

                    <div className="field-group">
                      <label htmlFor="putusan-text" className="field-label">
                        Ringkasan Putusan *
                      </label>
                      <textarea
                        id="putusan-text"
                        rows={3}
                        className="field-textarea"
                        placeholder="Tuliskan hasil verifikasi bukti dan putusan Ketua."
                        value={putusanText}
                        onChange={(e) => setPutusanText(e.target.value)}
                      />
                    </div>

                    <div>
                      <button
                        type="submit"
                        className="btn-primary"
                        disabled={deciding}
                      >
                        {deciding ? <BusyLabel text="Menyimpan putusan…" /> : 'Tetapkan Putusan'}
                      </button>
                    </div>
                  </form>
                </section>
              )}
            </div>
          )}
        </div>
      ) : (
        <div>
          <div className="dash-header-row">
            <div>
              <h1 className="dash-title">Daftar Sengketa</h1>
              <p className="section-desc">
                Sengketa menahan rilis dana sampai Ketua menetapkan putusan maksimal 7 hari kalender.
              </p>
            </div>
            {!isAdmin && (
              <button
                type="button"
                className="btn-primary"
                onClick={() => setShowForm((v) => !v)}
              >
                <Plus size={16} aria-hidden="true" />
                Ajukan Sengketa
              </button>
            )}
          </div>

          {showForm && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!selectedOrderId || !keterangan.trim() || !buktiFotoUrl.trim()) {
                  showToast(
                    'gagal',
                    'Pilih pesanan, isi keterangan sengketa, dan lampirkan bukti foto.'
                  );
                  return;
                }
                const target = orders.find((o) => o.id === selectedOrderId);
                setConfirm({
                  judul: `Ajukan sengketa ${target?.kode ?? ''}?`,
                  isi: (
                    <>
                      <p>
                        Dana{' '}
                        <strong>{formatRupiah(target?.harga_total ?? 0)}</strong>{' '}
                        tetap ditahan selama sengketa berjalan. Ketua memutus
                        maks 7 hari sejak diajukan, lalu dana mengikuti putusan.
                      </p>
                      <div className="dash-dialog-summary">
                        <div>
                          <span>Jenis</span>
                          <strong>{labelStatus(jenis)}</strong>
                        </div>
                        <div>
                          <span>Keterangan</span>
                          <strong>{keterangan.trim()}</strong>
                        </div>
                        <div>
                          <span>Bukti foto</span>
                          <strong>{buktiFotoUrl.trim()}</strong>
                        </div>
                      </div>
                    </>
                  ),
                  labelKonfirmasi: 'Ya, kirim sengketa',
                  onKonfirmasi: () =>
                    handleSubmitDispute({
                      preventDefault: () => {},
                    } as React.FormEvent),
                });
              }}
              className="dash-card"
              style={{ marginBottom: '24px' }}
            >
              <h2 style={{ fontSize: '1.15rem', marginBottom: '16px' }}>
                Ajukan Sengketa Baru
              </h2>
              <div className="form-grid">
                <div className="form-row-2">
                  <div className="field-group">
                    <label htmlFor="sq-order" className="field-label">
                      Pilih Pesanan *
                    </label>
                    <select
                      id="sq-order"
                      className="field-input"
                      value={selectedOrderId}
                      onChange={(e) => setSelectedOrderId(e.target.value)}
                    >
                      <option value="">-- Pilih pesanan --</option>
                      {orders.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.kode} ({labelStatus(o.status)}) — {formatRupiah(o.harga_total)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field-group">
                    <label htmlFor="sq-jenis" className="field-label">
                      Jenis Sengketa *
                    </label>
                    <select
                      id="sq-jenis"
                      className="field-input"
                      value={jenis}
                      onChange={(e) =>
                        setJenis(e.target.value as SengketaJenis)
                      }
                    >
                      <option value="mutu">Mutu jagung</option>
                      <option value="jumlah">Jumlah / berat kurang</option>
                      <option value="keterlambatan">Keterlambatan kirim</option>
                    </select>
                  </div>
                </div>

                <div className="field-group">
                  <label htmlFor="sq-ket" className="field-label">
                    Keterangan *
                  </label>
                  <textarea
                    id="sq-ket"
                    rows={3}
                    className="field-textarea"
                    placeholder="Jelaskan ketidaksesuaian yang ditemukan."
                    value={keterangan}
                    onChange={(e) => setKeterangan(e.target.value)}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="sq-foto" className="field-label">
                    Bukti Foto (URL / nama berkas) *
                  </label>
                  <input
                    id="sq-foto"
                    type="text"
                    className="field-input"
                    placeholder="https://... atau bukti-sengketa.jpg"
                    value={buktiFotoUrl}
                    onChange={(e) => setBuktiFotoUrl(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={submitting}
                  >
                    <AlertTriangle size={15} aria-hidden="true" />
                    {submitting ? <BusyLabel text="Mengirim sengketa…" /> : 'Kirim Sengketa'}
                  </button>
                  <button
                    type="button"
                    className="dash-outline-btn"
                    onClick={() => setShowForm(false)}
                  >
                    Batal
                  </button>
                </div>
              </div>
            </form>
          )}

          {disputes.length === 0 ? (
            <EmptyState
              judul="Belum ada sengketa"
              isi={
                isAdmin
                  ? 'Sengketa yang diajukan mitra akan antre di sini dengan tenggat putusan 7 hari.'
                  : 'Bila jagung tidak sesuai mutu atau jumlah, ajukan sengketa dari pesanan yang dananya masih ditahan, lengkap dengan bukti foto.'
              }
              labelAksi={isAdmin ? undefined : 'Ajukan sengketa'}
              onAksi={isAdmin ? undefined : () => setShowForm(true)}
            />
          ) : (
            <div className="dash-card">
              <div className="dash-table-wrap">
                <Table className="dash-table">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Pesanan</TableHead>
                      <TableHead>Jenis</TableHead>
                      <TableHead>Tenggat 7 Hari</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {disputes.map((d) => {
                      const deadline = getDeadlineInfo(d.dibuat_pada);
                      return (
                        <TableRow key={d.id}>
                          <TableCell data-label="Pesanan">
                            <strong>{d.pesanan?.kode ?? '-'}</strong>
                            <div className="field-hint">
                              {formatDate(d.dibuat_pada)}
                            </div>
                          </TableCell>
                          <TableCell data-label="Jenis">{labelStatus(d.jenis)}</TableCell>
                          <TableCell data-label="Tenggat 7 Hari">
                            {d.status === 'DIPUTUS'
                              ? 'Selesai diputus'
                              : `${deadline.label}${(() => {
                                  const batas = batasPutusanPada(d.dibuat_pada);
                                  return batas
                                    ? ` (batas ${tanggalDanJarak(batas)})`
                                    : '';
                                })()}`}
                          </TableCell>
                          <TableCell data-label="Status">
                            <StatusBadge status={d.status} />
                          </TableCell>
                          <TableCell data-label="Aksi">
                            <button
                              type="button"
                              className="dash-outline-btn"
                              onClick={() => onNavigate(`/sengketa/${d.id}`)}
                            >
                              Detail
                            </button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
};
