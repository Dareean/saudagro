import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, ArrowLeft, Clock, Plus } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { getDashboardPathForRole, useAuth } from '../context/AuthContext';
import { formatDate, formatRupiah } from '../lib/format';
import { DashboardLayout, DashboardNavItem } from './DashboardLayout';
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
    setErrorMsg(null);

    if (!selectedOrderId || !keterangan.trim() || !buktiFotoUrl.trim()) {
      setErrorMsg(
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
      setErrorMsg('Sengketa hanya dapat diajukan untuk pesanan aktif dengan dana ditahan.');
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
      setErrorMsg(insErr?.message || 'Gagal mengajukan sengketa.');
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
      setErrorMsg(orderErr?.message || 'Status pesanan berubah. Muat ulang sebelum mencoba lagi.');
      return;
    }

    setSubmitting(false);
    setShowForm(false);
    setKeterangan('');
    setBuktiFotoUrl('');
    await loadData();
    onNavigate(`/sengketa/${created.id}`);
  };

  const handleMarkDiproses = async (disputeId: string) => {
    setDeciding(true);
    setErrorMsg(null);
    const { error } = await supabase
      .from('sengketa')
      .update({ status: 'DIPROSES' })
      .eq('id', disputeId);
    setDeciding(false);
    if (error) setErrorMsg(error.message);
    else await loadData();
  };

  const handleDecideDispute = async (
    e: React.FormEvent,
    dispute: SengketaRow
  ) => {
    e.preventDefault();
    if (!mitra) return;
    setErrorMsg(null);

    if (!putusanText.trim()) {
      setErrorMsg('Isi ringkasan putusan sengketa.');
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
      setErrorMsg(sErr.message);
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
        setErrorMsg(danaErr.message);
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
      setErrorMsg(orderErr?.message || 'Status sengketa berubah. Muat ulang sebelum mencoba lagi.');
      return;
    }

    setDeciding(false);
    setPutusanText('');
    await loadData();
  };

  const detailId = currentPath.startsWith('/sengketa/')
    ? currentPath.replace('/sengketa/', '')
    : null;
  const detailDispute = detailId
    ? disputes.find((d) => d.id === detailId) ?? null
    : null;

  const backDashPath = mitra ? getDashboardPathForRole(mitra.jenis) : '/';
  const navItems: DashboardNavItem[] = [
    { path: backDashPath, label: 'Dasbor Utama' },
    { path: '/sengketa', label: 'Sengketa' },
  ];

  const isAdmin = mitra?.jenis === 'admin';

  return (
    <DashboardLayout
      currentPath="/sengketa"
      navItems={navItems}
      roleLabel={isAdmin ? 'Admin' : mitra?.jenis === 'peternak' ? 'Peternak' : 'Kelompok Tani'}
      onNavigate={onNavigate}
    >
      {errorMsg && (
        <div
          className="dash-card"
          style={{
            borderColor: 'var(--danger)',
            backgroundColor: 'var(--danger-bg)',
            color: 'var(--danger)',
            marginBottom: '16px',
          }}
        >
          {errorMsg}
        </div>
      )}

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
            <div className="dash-empty">Data sengketa tidak ditemukan.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <section className="dash-card">
                <div className="dash-header-row" style={{ marginBottom: '12px' }}>
                  <div>
                    <h1 className="dash-title">
                      Sengketa Pesanan {detailDispute.pesanan?.kode ?? '-'}
                    </h1>
                    <p className="field-hint">
                      Jenis: <strong>{detailDispute.jenis}</strong> • Diajukan{' '}
                      {formatDate(detailDispute.dibuat_pada)}
                    </p>
                  </div>
                  <span
                    className={`dash-status-badge ${
                      detailDispute.status === 'DIPUTUS' ? 'accent' : 'danger'
                    }`}
                  >
                    {detailDispute.status}
                  </span>
                </div>

                {detailDispute.status !== 'DIPUTUS' && (
                  <div
                    className="rule-banner"
                    style={{ marginBottom: '16px' }}
                  >
                    <Clock size={20} color="#FFA000" aria-hidden="true" style={{ flexShrink: 0 }} />
                    <p>
                      {getDeadlineInfo(detailDispute.dibuat_pada).label}. Dana tetap ditahan sampai ada putusan Ketua.
                    </p>
                  </div>
                )}

                <div className="summary-box" style={{ margin: 0 }}>
                  <div className="summary-row">
                    <span className="summary-key">Status pesanan</span>
                    <span className="summary-val">
                      {detailDispute.pesanan?.status ?? '-'}
                    </span>
                  </div>
                  <div className="summary-row">
                    <span className="summary-key">Status dana</span>
                    <span className="summary-val">
                      {detailDispute.pesanan?.dana?.status ?? 'DITAHAN'} (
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
                    onSubmit={(e) => handleDecideDispute(e, detailDispute)}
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
              onSubmit={handleSubmitDispute}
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
                          {o.kode} ({o.status}) — {formatRupiah(o.harga_total)}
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
            <div className="dash-empty">Belum ada sengketa yang tercatat.</div>
          ) : (
            <div className="dash-card">
              <div className="dash-table-wrap">
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>Pesanan</th>
                      <th>Jenis</th>
                      <th>Tenggat 7 Hari</th>
                      <th>Status</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {disputes.map((d) => {
                      const deadline = getDeadlineInfo(d.dibuat_pada);
                      return (
                        <tr key={d.id}>
                          <td>
                            <strong>{d.pesanan?.kode ?? '-'}</strong>
                            <div className="field-hint">
                              {formatDate(d.dibuat_pada)}
                            </div>
                          </td>
                          <td>{d.jenis}</td>
                          <td>
                            {d.status === 'DIPUTUS'
                              ? 'Selesai diputus'
                              : deadline.label}
                          </td>
                          <td>
                            <span
                              className={`dash-status-badge ${
                                d.status === 'DIPUTUS' ? 'accent' : 'danger'
                              }`}
                            >
                              {d.status}
                            </span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="dash-outline-btn"
                              onClick={() => onNavigate(`/sengketa/${d.id}`)}
                            >
                              Detail
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
};
