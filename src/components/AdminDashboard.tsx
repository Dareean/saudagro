import React, { useCallback, useEffect, useState } from 'react';
import { Check, Truck, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { formatDate, formatNumber, formatRupiah } from '../lib/format';
import { DashboardLayout, DashboardNavItem } from './DashboardLayout';
import { BusyLabel, SkeletonCards, SkeletonTable } from './Loading';

interface MitraRow {
  id: string;
  jenis: 'kelompok_tani' | 'peternak' | 'admin';
  nama: string;
  hp: string;
  kabupaten: string;
  kecamatan: string;
  status_verifikasi: 'menunggu' | 'terverifikasi' | 'ditolak';
  kapasitas: string | null;
  alasan_penolakan: string | null;
  diverifikasi_oleh: string | null;
  diverifikasi_pada: string | null;
  dibuat_pada: string;
}

interface LotRow {
  id: string;
  mitra_id: string;
  kode: string;
  asal: string;
  kadar_air: number;
  kuantitas_kg: number;
  sisa_kg: number;
  jadwal_tersedia: string;
  status: 'aktif' | 'habis';
}

interface KomitmenRow {
  id: string;
  peternak_id: string;
  volume_kg: number;
  jadwal: string;
  spesifikasi_mutu: string;
  status: 'aktif' | 'terpenuhi' | 'batal';
}

interface HargaRefRow {
  id: string;
  harga_per_kg: number;
  berlaku_dari: string;
}

interface PengirimanRow {
  id: string;
  pesanan_id: string;
  tanggal_kirim: string;
  pengangkut: string;
  status: string;
  diputuskan_oleh: string | null;
  diputuskan_pada: string | null;
}

interface SerahTerimaRow {
  id: string;
  tanggal: string;
}

interface DanaRow {
  id: string;
  pesanan_id: string;
  jumlah: number;
  status: 'DITERIMA' | 'DITAHAN' | 'DILEPAS' | 'DIKEMBALIKAN';
  tanggal: string;
}

interface PesananRow {
  id: string;
  kode: string;
  komitmen_id: string | null;
  lot_id: string;
  peternak_id: string;
  kelompok_tani_id: string;
  kuantitas_kg: number;
  harga_petani: number;
  margin: number;
  harga_total: number;
  status: string;
  dibuat_pada: string;
  dana: DanaRow | null;
  pengiriman: PengirimanRow[];
  serah_terima: SerahTerimaRow | null;
}

interface SengketaRow {
  id: string;
  pesanan_id: string;
  jenis: 'mutu' | 'jumlah' | 'keterlambatan';
  status: 'DIAJUKAN' | 'DIPROSES' | 'DIPUTUS';
  dibuat_pada: string;
  pesanan: { kode: string; harga_total: number } | null;
}

interface AdminDashboardProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

const ADMIN_NAV: DashboardNavItem[] = [
  { path: '/admin', label: 'Ringkasan' },
  { path: '/admin/konsolidasi', label: 'Papan Konsolidasi' },
  { path: '/admin/verifikasi', label: 'Verifikasi Mitra' },
  { path: '/admin/dana', label: 'Monitor Dana' },
  { path: '/admin/harga', label: 'Harga Referensi' },
  { path: '/admin/indikator', label: 'Indikator' },
  { path: '/sengketa', label: 'Sengketa' },
];

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  currentPath,
  onNavigate,
}) => {
  const { mitra } = useAuth();
  const [mitras, setMitras] = useState<MitraRow[]>([]);
  const [lots, setLots] = useState<LotRow[]>([]);
  const [commitments, setCommitments] = useState<KomitmenRow[]>([]);
  const [orders, setOrders] = useState<PesananRow[]>([]);
  const [disputes, setDisputes] = useState<SengketaRow[]>([]);
  const [latestPrice, setLatestPrice] = useState<HargaRefRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Verifikasi reject reason state
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  // Konsolidasi form state
  const [selKomitmenId, setSelKomitmenId] = useState('');
  const [selLotId, setSelLotId] = useState('');
  const [schedQtyKg, setSchedQtyKg] = useState('');
  const [schedDate, setSchedDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [schedCarrier, setSchedCarrier] = useState('');
  const [schedSaving, setSchedSaving] = useState(false);

  // Dana manual release state
  const [releasingId, setReleasingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);

    const [mRes, lRes, kRes, pRes, sRes, hRes] = await Promise.all([
      supabase.from('mitra').select('*').order('dibuat_pada', { ascending: false }),
      supabase.from('lot').select('*').order('dibuat_pada', { ascending: false }),
      supabase.from('komitmen').select('*').order('dibuat_pada', { ascending: false }),
      supabase
        .from('pesanan')
        .select('*, dana(*), pengiriman(*), serah_terima(*)')
        .order('dibuat_pada', { ascending: false }),
      supabase
        .from('sengketa')
        .select('*, pesanan:pesanan_id(kode, harga_total)')
        .order('dibuat_pada', { ascending: false }),
      supabase
        .from('harga_referensi')
        .select('id, harga_per_kg, berlaku_dari')
        .order('berlaku_dari', { ascending: false })
        .order('dibuat_pada', { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    if (mRes.error) setErrorMsg(mRes.error.message);
    else setMitras((mRes.data as MitraRow[]) || []);

    if (lRes.error) setErrorMsg(lRes.error.message);
    else setLots((lRes.data as LotRow[]) || []);

    if (kRes.error) setErrorMsg(kRes.error.message);
    else setCommitments((kRes.data as KomitmenRow[]) || []);

    if (pRes.error) {
      setErrorMsg(pRes.error.message);
    } else {
      const normalized = ((pRes.data as unknown[]) || []).map((row: any) => ({
        ...row,
        dana: Array.isArray(row.dana) ? row.dana[0] ?? null : row.dana ?? null,
        pengiriman: Array.isArray(row.pengiriman) ? row.pengiriman : [],
        serah_terima: Array.isArray(row.serah_terima)
          ? row.serah_terima[0] ?? null
          : row.serah_terima ?? null,
      }));
      setOrders(normalized as PesananRow[]);
    }

    if (sRes.error) {
      setErrorMsg(sRes.error.message);
    } else {
      const normalizedDisputes = ((sRes.data as unknown[]) || []).map((d: any) => ({
        ...d,
        pesanan: Array.isArray(d.pesanan) ? d.pesanan[0] ?? null : d.pesanan ?? null,
      }));
      setDisputes(normalizedDisputes as SengketaRow[]);
    }

    if (hRes.error) setErrorMsg(hRes.error.message);
    else setLatestPrice((hRes.data as HargaRefRow | null) ?? null);

    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const mitraMap = new Map(mitras.map((m) => [m.id, m]));
  const activeCommitments = commitments.filter((c) => c.status === 'aktif');
  const activeLots = lots.filter((l) => l.status === 'aktif' && Number(l.sisa_kg) > 0);
  const totalNeedKg = activeCommitments.reduce(
    (acc, c) => acc + Number(c.volume_kg),
    0
  );
  const totalStockKg = activeLots.reduce((acc, l) => acc + Number(l.sisa_kg), 0);
  const pendingMitras = mitras.filter((m) => m.status_verifikasi === 'menunggu');
  const openDisputes = disputes.filter((d) => d.status !== 'DIPUTUS');

  const handleApproveMitra = async (id: string) => {
    if (!mitra) return;
    setVerifyingId(id);
    setErrorMsg(null);
    const { error } = await supabase
      .from('mitra')
      .update({
        status_verifikasi: 'terverifikasi',
        alasan_penolakan: null,
        diverifikasi_oleh: mitra.id,
        diverifikasi_pada: new Date().toISOString(),
      })
      .eq('id', id);
    setVerifyingId(null);
    if (error) setErrorMsg(error.message);
    else await loadData();
  };

  const handleRejectMitra = async (e: React.FormEvent, id: string) => {
    e.preventDefault();
    if (!mitra) return;
    if (!rejectReason.trim()) {
      setErrorMsg('Alasan penolakan wajib diisi.');
      return;
    }
    setVerifyingId(id);
    setErrorMsg(null);
    const { error } = await supabase
      .from('mitra')
      .update({
        status_verifikasi: 'ditolak',
        alasan_penolakan: rejectReason.trim(),
        diverifikasi_oleh: mitra.id,
        diverifikasi_pada: new Date().toISOString(),
      })
      .eq('id', id);
    setVerifyingId(null);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setRejectId(null);
    setRejectReason('');
    await loadData();
  };

  const handleCreateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mitra) return;
    setErrorMsg(null);

    const kom = activeCommitments.find((c) => c.id === selKomitmenId);
    const lot = activeLots.find((l) => l.id === selLotId);
    const qty = Number(schedQtyKg);

    if (!kom || !lot || !(qty > 0) || !schedDate || !schedCarrier.trim()) {
      setErrorMsg(
        'Pilih komitmen, lot, kuantitas (> 0), tanggal kirim, dan nama pengangkut.'
      );
      return;
    }

    if (qty > Number(lot.sisa_kg)) {
      setErrorMsg(`Kuantitas melebihi sisa stok lot (${formatNumber(lot.sisa_kg)} kg).`);
      return;
    }

    if (!latestPrice) {
      setErrorMsg('Tetapkan harga referensi terlebih dahulu di /admin/harga.');
      return;
    }

    const hargaPetani = Math.round(qty * Number(latestPrice.harga_per_kg));
    const margin = Math.round(hargaPetani * 0.05);
    const hargaTotal = hargaPetani + margin;
    const kode = `PSN-${Date.now().toString().slice(-6)}`;

    setSchedSaving(true);
    const { data: createdOrder, error: oErr } = await supabase
      .from('pesanan')
      .insert({
        kode,
        komitmen_id: kom.id,
        lot_id: lot.id,
        peternak_id: kom.peternak_id,
        kelompok_tani_id: lot.mitra_id,
        harga_referensi_id: latestPrice.id,
        kuantitas_kg: qty,
        harga_petani: hargaPetani,
        margin,
        harga_total: hargaTotal,
        status: 'DIBUAT',
      })
      .select('id')
      .single();

    if (oErr || !createdOrder) {
      setSchedSaving(false);
      setErrorMsg(oErr?.message || 'Gagal membuat pesanan konsolidasi.');
      return;
    }

    await supabase.from('pengiriman').insert({
      pesanan_id: createdOrder.id,
      tanggal_kirim: schedDate,
      pengangkut: schedCarrier.trim(),
      status: 'DIJADWALKAN',
      diputuskan_oleh: mitra.id,
      diputuskan_pada: new Date().toISOString(),
    });

    const nextSisa = Number(lot.sisa_kg) - qty;
    await supabase
      .from('lot')
      .update({
        sisa_kg: nextSisa,
        status: nextSisa <= 0 ? 'habis' : 'aktif',
      })
      .eq('id', lot.id);

    setSchedSaving(false);
    setSelKomitmenId('');
    setSelLotId('');
    setSchedQtyKg('');
    setSchedCarrier('');
    await loadData();
  };

  const handleManualRelease = async (order: PesananRow) => {
    if (order.status !== 'DITERIMA' || order.dana?.status !== 'DITAHAN') {
      setErrorMsg('Rilis manual hanya tersedia untuk dana ditahan setelah pesanan diterima.');
      return;
    }
    setReleasingId(order.id);
    setErrorMsg(null);

    const { error: dErr } = await supabase
      .from('dana')
      .update({ status: 'DILEPAS' })
      .eq('id', order.dana.id)
      .eq('status', 'DITAHAN');

    if (dErr) {
      setReleasingId(null);
      setErrorMsg(dErr.message);
      return;
    }

    const { data: updatedOrder, error: oErr } = await supabase
      .from('pesanan')
      .update({ status: 'DILEPAS' })
      .eq('id', order.id)
      .eq('status', 'DITERIMA')
      .select('id')
      .maybeSingle();

    if (oErr) {
      setReleasingId(null);
      setErrorMsg(oErr.message);
      return;
    }
    if (!updatedOrder) {
      setReleasingId(null);
      setErrorMsg('Status pesanan berubah. Muat ulang sebelum mencoba lagi.');
      return;
    }

    setReleasingId(null);
    await loadData();
  };

  // Compute 6 real indicators from database
  const nonCancelledOrders = orders.filter((o) => o.status !== 'BATAL');
  const totalOrderKg = nonCancelledOrders.reduce(
    (acc, o) => acc + Number(o.kuantitas_kg),
    0
  );
  const totalOrderValue = nonCancelledOrders.reduce(
    (acc, o) => acc + Number(o.harga_total),
    0
  );
  const effectiveFeedPrice =
    totalOrderKg > 0 ? Math.round(totalOrderValue / totalOrderKg) : null;
  const baselineTotalPrice = latestPrice
    ? Math.round(Number(latestPrice.harga_per_kg) * 1.05)
    : null;

  const fillRatePct =
    totalNeedKg > 0 ? Math.min(100, Math.round((totalOrderKg / totalNeedKg) * 100)) : null;

  const deliveredWithSt = orders.filter((o) => o.serah_terima !== null);
  const onTimeCount = deliveredWithSt.filter((o) => {
    const start = new Date(o.dibuat_pada).getTime();
    const end = new Date(o.serah_terima!.tanggal).getTime();
    return end - start <= 7 * 24 * 60 * 60 * 1000;
  }).length;
  const onTimePct =
    deliveredWithSt.length > 0
      ? Math.round((onTimeCount / deliveredWithSt.length) * 100)
      : null;

  const ordersByPeternak = new Map<string, number>();
  for (const o of nonCancelledOrders) {
    ordersByPeternak.set(
      o.peternak_id,
      (ordersByPeternak.get(o.peternak_id) || 0) + 1
    );
  }
  const uniqueBuyers = ordersByPeternak.size;
  const repeatBuyers = Array.from(ordersByPeternak.values()).filter(
    (c) => c > 1
  ).length;
  const repeatOrderPct =
    uniqueBuyers > 0 ? Math.round((repeatBuyers / uniqueBuyers) * 100) : null;

  const unrecordedDeliveries = nonCancelledOrders.filter(
    (o) =>
      ['DITERIMA', 'DILEPAS'].includes(o.status) &&
      o.pengiriman.length === 0 &&
      o.serah_terima === null
  ).length;
  const unrecordedPct =
    nonCancelledOrders.length > 0
      ? Math.round((unrecordedDeliveries / nonCancelledOrders.length) * 100)
      : null;

  const releasedOrders = orders.filter(
    (o) => o.dana?.status === 'DILEPAS' || o.status === 'DILEPAS'
  );
  const avgCycleDays =
    releasedOrders.length > 0
      ? Number(
          (
            releasedOrders.reduce((acc, o) => {
              const start = new Date(o.dibuat_pada).getTime();
              const end = new Date(o.dana?.tanggal ?? o.dibuat_pada).getTime();
              return acc + Math.max(0, (end - start) / (24 * 60 * 60 * 1000));
            }, 0) / releasedOrders.length
          ).toFixed(1)
        )
      : null;

  const disputeByType = {
    mutu: disputes.filter((d) => d.jenis === 'mutu').length,
    jumlah: disputes.filter((d) => d.jenis === 'jumlah').length,
    keterlambatan: disputes.filter((d) => d.jenis === 'keterlambatan').length,
  };

  const activeSection =
    currentPath === '/admin/verifikasi'
      ? 'verifikasi'
      : currentPath === '/admin/konsolidasi'
      ? 'konsolidasi'
      : currentPath === '/admin/dana'
      ? 'dana'
      : currentPath === '/admin/indikator'
      ? 'indikator'
      : 'ringkasan';

  return (
    <DashboardLayout
      currentPath={currentPath}
      navItems={ADMIN_NAV}
      roleLabel="Admin Saudagro"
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
        <><SkeletonCards label="Memuat data admin" /><SkeletonTable label="Memuat data admin…" /></>
      ) : (
        <>
          {activeSection === 'ringkasan' && (
            <div>
              <div className="dash-header-row">
                <div>
                  <h1 className="dash-title">Ringkasan Admin Saudagro</h1>
                  <p className="section-desc">
                    Pantau konsolidasi pasokan jagung, antrean verifikasi mitra, dana ditahan, dan indikator uji coba.
                  </p>
                </div>
              </div>

              <div className="dash-grid-asymmetric">
                <section className="dash-card-primary">
                  <p className="section-eyebrow" style={{ color: '#FFA000' }}>
                    Papan Konsolidasi Utama
                  </p>
                  <div className="dash-kpi-value" style={{ marginBottom: '8px' }}>
                    {formatNumber(totalNeedKg)} kg kebutuhan vs {formatNumber(totalStockKg)} kg stok
                  </div>
                  <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.94rem' }}>
                    {activeCommitments.length} komitmen aktif peternak dan {activeLots.length} lot aktif kelompok tani siap dijadwalkan.
                  </p>
                  <div style={{ marginTop: '18px' }}>
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => onNavigate('/admin/konsolidasi')}
                    >
                      Buka Papan Konsolidasi
                    </button>
                  </div>
                </section>

                <section className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div>
                    <p className="section-eyebrow">Antrean & Pengawasan</p>
                    <div style={{ marginTop: '6px' }}>
                      Mitra menunggu verifikasi: <strong>{pendingMitras.length}</strong>
                    </div>
                    <div>
                      Sengketa terbuka (menahan dana): <strong>{openDisputes.length}</strong>
                    </div>
                    <div>
                      Total pesanan tercatat: <strong>{orders.length}</strong>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: 'auto' }}>
                    <button
                      type="button"
                      className="dash-outline-btn"
                      onClick={() => onNavigate('/admin/verifikasi')}
                    >
                      Verifikasi Mitra
                    </button>
                    <button
                      type="button"
                      className="dash-outline-btn"
                      onClick={() => onNavigate('/admin/dana')}
                    >
                      Monitor Dana
                    </button>
                  </div>
                </section>
              </div>
            </div>
          )}

          {activeSection === 'verifikasi' && (
            <div>
              <div className="dash-header-row">
                <div>
                  <h1 className="dash-title">Verifikasi Mitra</h1>
                  <p className="section-desc">
                    Setujui atau tolak pendaftaran kelompok tani dan peternak. Setiap keputusan mencatat verifikator dan waktu.
                  </p>
                </div>
              </div>

              <div className="dash-card">
                <div className="dash-table-wrap">
                  <table className="dash-table">
                    <thead>
                      <tr>
                        <th>Nama & Peran</th>
                        <th>HP & Lokasi</th>
                        <th>Kapasitas</th>
                        <th>Status</th>
                        <th>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {mitras
                        .filter((m) => m.jenis !== 'admin')
                        .map((m) => (
                          <tr key={m.id}>
                            <td>
                              <strong>{m.nama}</strong>
                              <div className="field-hint">{m.jenis}</div>
                            </td>
                            <td>
                              <div>{m.hp}</div>
                              <div className="field-hint">
                                Kec. {m.kecamatan}, {m.kabupaten}
                              </div>
                            </td>
                            <td>{m.kapasitas || '-'}</td>
                            <td>
                              <span
                                className={`dash-status-badge ${
                                  m.status_verifikasi === 'terverifikasi'
                                    ? 'accent'
                                    : m.status_verifikasi === 'ditolak'
                                    ? 'danger'
                                    : 'highlight'
                                }`}
                              >
                                {m.status_verifikasi}
                              </span>
                              {m.diverifikasi_pada && (
                                <div className="field-hint" style={{ marginTop: '4px' }}>
                                  Oleh {mitraMap.get(m.diverifikasi_oleh || '')?.nama || 'Admin'} ({formatDate(m.diverifikasi_pada)})
                                </div>
                              )}
                              {m.alasan_penolakan && (
                                <div className="field-hint" style={{ color: 'var(--danger)' }}>
                                  Alasan: {m.alasan_penolakan}
                                </div>
                              )}
                            </td>
                            <td>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                  <button
                                    type="button"
                                    className="btn-primary"
                                    style={{ padding: '6px 12px', fontSize: '0.82rem' }}
                                    disabled={verifyingId === m.id}
                                    onClick={() => handleApproveMitra(m.id)}
                                  >
                                    <Check size={14} aria-hidden="true" />
                                    Setujui
                                  </button>
                                  <button
                                    type="button"
                                    className="dash-outline-btn"
                                    style={{ padding: '6px 12px', fontSize: '0.82rem' }}
                                    disabled={verifyingId === m.id}
                                    onClick={() => {
                                      setRejectId(m.id);
                                      setRejectReason('');
                                    }}
                                  >
                                    <X size={14} aria-hidden="true" />
                                    Tolak
                                  </button>
                                </div>

                                {rejectId === m.id && (
                                  <form
                                    onSubmit={(e) => handleRejectMitra(e, m.id)}
                                    style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '6px' }}
                                  >
                                    <input
                                      type="text"
                                      className="field-input"
                                      placeholder="Alasan penolakan *"
                                      value={rejectReason}
                                      onChange={(e) => setRejectReason(e.target.value)}
                                    />
                                    <div style={{ display: 'flex', gap: '6px' }}>
                                      <button
                                        type="submit"
                                        className="btn-primary"
                                        style={{ padding: '6px 12px', fontSize: '0.82rem' }}
                                      >
                                        Simpan Penolakan
                                      </button>
                                      <button
                                        type="button"
                                        className="dash-outline-btn"
                                        style={{ padding: '6px 10px', fontSize: '0.82rem' }}
                                        onClick={() => setRejectId(null)}
                                      >
                                        Batal
                                      </button>
                                    </div>
                                  </form>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeSection === 'konsolidasi' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div className="dash-header-row" style={{ marginBottom: 0 }}>
                <div>
                  <h1 className="dash-title">Papan Konsolidasi Pasokan</h1>
                  <p className="section-desc">
                    Padankan total kebutuhan peternak dengan stok lot kelompok tani lalu susun jadwal pengiriman.
                  </p>
                </div>
              </div>

              {/* Dominant consolidation summary */}
              <section className="dash-card-primary">
                <div className="dash-grid-asymmetric" style={{ marginBottom: 0, alignItems: 'center' }}>
                  <div>
                    <p className="section-eyebrow" style={{ color: '#FFA000' }}>
                      Neraca Kebutuhan vs Stok Aktif
                    </p>
                    <div className="dash-kpi-value" style={{ marginBottom: '6px' }}>
                      Kebutuhan {formatNumber(totalNeedKg)} kg • Stok {formatNumber(totalStockKg)} kg
                    </div>
                    <p style={{ color: 'rgba(255,255,255,0.88)', fontSize: '0.92rem' }}>
                      Selisih stok terhadap kebutuhan:{' '}
                      <strong>
                        {totalStockKg - totalNeedKg >= 0 ? '+' : ''}
                        {formatNumber(totalStockKg - totalNeedKg)} kg
                      </strong>
                    </p>
                  </div>
                  <div style={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.92rem' }}>
                    <div>Komitmen aktif: <strong>{activeCommitments.length}</strong></div>
                    <div>Lot aktif tersedia: <strong>{activeLots.length}</strong></div>
                    <div>
                      Harga referensi berlaku:{' '}
                      <strong>
                        {latestPrice
                          ? `${formatRupiah(latestPrice.harga_per_kg)} / kg`
                          : 'Belum ditetapkan'}
                      </strong>
                    </div>
                  </div>
                </div>
              </section>

              {/* Schedule Builder */}
              <form onSubmit={handleCreateSchedule} className="dash-card">
                <h2 style={{ fontSize: '1.2rem', marginBottom: '14px' }}>
                  Susun Jadwal Pengiriman Baru
                </h2>
                <div className="form-grid">
                  <div className="form-row-2">
                    <div className="field-group">
                      <label htmlFor="k-kom" className="field-label">
                        Komitmen Peternak *
                      </label>
                      <select
                        id="k-kom"
                        className="field-input"
                        value={selKomitmenId}
                        onChange={(e) => {
                          setSelKomitmenId(e.target.value);
                          const chosen = activeCommitments.find(
                            (c) => c.id === e.target.value
                          );
                          if (chosen && !schedQtyKg) {
                            setSchedQtyKg(String(chosen.volume_kg));
                          }
                        }}
                      >
                        <option value="">-- Pilih komitmen aktif --</option>
                        {activeCommitments.map((c) => (
                          <option key={c.id} value={c.id}>
                            {mitraMap.get(c.peternak_id)?.nama || 'Peternak'} —{' '}
                            {formatNumber(c.volume_kg)} kg ({c.jadwal})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="field-group">
                      <label htmlFor="k-lot" className="field-label">
                        Lot Kelompok Tani *
                      </label>
                      <select
                        id="k-lot"
                        className="field-input"
                        value={selLotId}
                        onChange={(e) => setSelLotId(e.target.value)}
                      >
                        <option value="">-- Pilih lot aktif --</option>
                        {activeLots.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.kode} ({mitraMap.get(l.mitra_id)?.nama || 'Tani'}) — sisa{' '}
                            {formatNumber(l.sisa_kg)} kg
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="form-row-2">
                    <div className="field-group">
                      <label htmlFor="k-qty" className="field-label">
                        Kuantitas Terjadwal (kg) *
                      </label>
                      <input
                        id="k-qty"
                        type="number"
                        min="1"
                        className="field-input"
                        value={schedQtyKg}
                        onChange={(e) => setSchedQtyKg(e.target.value)}
                      />
                    </div>

                    <div className="field-group">
                      <label htmlFor="k-tgl" className="field-label">
                        Tanggal Pengiriman *
                      </label>
                      <input
                        id="k-tgl"
                        type="date"
                        className="field-input"
                        value={schedDate}
                        onChange={(e) => setSchedDate(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="field-group">
                    <label htmlFor="k-carrier" className="field-label">
                      Pengangkut / Armada *
                    </label>
                    <input
                      id="k-carrier"
                      type="text"
                      className="field-input"
                      placeholder="Contoh: Truk Konsolidasi Sigi"
                      value={schedCarrier}
                      onChange={(e) => setSchedCarrier(e.target.value)}
                    />
                  </div>

                  <div>
                    <button
                      type="submit"
                      className="btn-primary"
                      disabled={schedSaving}
                    >
                      <Truck size={16} aria-hidden="true" />
                      {schedSaving ? <BusyLabel text="Menyimpan jadwal…" /> : 'Tetapkan Jadwal Pengiriman'}
                    </button>
                  </div>
                </div>
              </form>

              {/* Scheduled deliveries log */}
              <section className="dash-card">
                <h2 style={{ fontSize: '1.15rem', marginBottom: '14px' }}>
                  Jadwal Pengiriman Tercatat
                </h2>
                <div className="dash-table-wrap">
                  <table className="dash-table">
                    <thead>
                      <tr>
                        <th>Pesanan</th>
                        <th>Peternak & Tani</th>
                        <th>Kuantitas</th>
                        <th>Pengiriman</th>
                        <th>Diputuskan Oleh</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((o) => {
                        const ship = o.pengiriman[0];
                        return (
                          <tr key={o.id}>
                            <td>
                              <strong>{o.kode}</strong>
                              <div className="field-hint">{o.status}</div>
                            </td>
                            <td>
                              <div>{mitraMap.get(o.peternak_id)?.nama || '-'}</div>
                              <div className="field-hint">
                                dari {mitraMap.get(o.kelompok_tani_id)?.nama || '-'}
                              </div>
                            </td>
                            <td>{formatNumber(o.kuantitas_kg)} kg</td>
                            <td>
                              {ship ? (
                                <>
                                  <div>{ship.pengangkut}</div>
                                  <div className="field-hint">
                                    {formatDate(ship.tanggal_kirim)} ({ship.status})
                                  </div>
                                </>
                              ) : (
                                '-'
                              )}
                            </td>
                            <td>
                              {ship?.diputuskan_oleh
                                ? `${mitraMap.get(ship.diputuskan_oleh)?.nama || 'Admin'} (${formatDate(ship.diputuskan_pada)})`
                                : '-'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {activeSection === 'dana' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div className="dash-header-row" style={{ marginBottom: 0 }}>
                <div>
                  <h1 className="dash-title">Monitor Dana per Pesanan</h1>
                  <p className="section-desc">
                    Pantau status dana (diterima, ditahan, dilepas, dikembalikan) dan lakukan rilis manual jika memenuhi syarat.
                  </p>
                </div>
              </div>

              {openDisputes.length > 0 && (
                <section className="dash-card" style={{ borderColor: 'var(--danger)' }}>
                  <h2 style={{ fontSize: '1.1rem', color: 'var(--danger)', marginBottom: '10px' }}>
                    Sengketa yang Sedang Menahan Dana ({openDisputes.length})
                  </h2>
                  <div className="dash-table-wrap">
                    <table className="dash-table">
                      <thead>
                        <tr>
                          <th>Pesanan</th>
                          <th>Jenis Sengketa</th>
                          <th>Status</th>
                          <th>Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {openDisputes.map((d) => (
                          <tr key={d.id}>
                            <td>
                              <strong>{d.pesanan?.kode ?? '-'}</strong>
                            </td>
                            <td>{d.jenis}</td>
                            <td>
                              <span className="dash-status-badge danger">{d.status}</span>
                            </td>
                            <td>
                              <button
                                type="button"
                                className="dash-outline-btn"
                                onClick={() => onNavigate(`/sengketa/${d.id}`)}
                              >
                                Putus Sengketa
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              <section className="dash-card">
                <div className="dash-table-wrap">
                  <table className="dash-table">
                    <thead>
                      <tr>
                        <th>Pesanan</th>
                        <th>Rincian Dana</th>
                        <th>Status Pesanan</th>
                        <th>Status Dana</th>
                        <th>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((o) => {
                        const dStatus = o.dana?.status ?? 'BELUM_ADA';
                        const canManualRelease =
                          o.status === 'DITERIMA' && dStatus === 'DITAHAN';
                        return (
                          <tr key={o.id}>
                            <td>
                              <strong>{o.kode}</strong>
                              <div className="field-hint">{formatDate(o.dibuat_pada)}</div>
                            </td>
                            <td>
                              <div>Petani: {formatRupiah(o.harga_petani)}</div>
                              <div className="field-hint">
                                Margin: {formatRupiah(o.margin)} • Total:{' '}
                                {formatRupiah(o.harga_total)}
                              </div>
                            </td>
                            <td>
                              <span className="dash-status-badge highlight">
                                {o.status}
                              </span>
                            </td>
                            <td>
                              <span
                                className={`dash-status-badge ${
                                  dStatus === 'DILEPAS'
                                    ? 'accent'
                                    : o.status === 'SENGKETA'
                                    ? 'danger'
                                    : ''
                                }`}
                              >
                                {dStatus}
                              </span>
                            </td>
                            <td>
                              {canManualRelease ? (
                                <button
                                  type="button"
                                  className="btn-primary"
                                  style={{ padding: '6px 12px', fontSize: '0.82rem' }}
                                  disabled={releasingId === o.id}
                                  onClick={() => handleManualRelease(o)}
                                >
                                  {releasingId === o.id
                                    ? 'Memproses...'
                                    : 'Tandai Rilis Manual'}
                                </button>
                              ) : o.status === 'SENGKETA' ? (
                                <span className="field-hint" style={{ color: 'var(--danger)' }}>
                                  Ditahan sengketa
                                </span>
                              ) : (
                                '-'
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {activeSection === 'indikator' && (
            <div>
              <div className="dash-header-row">
                <div>
                  <h1 className="dash-title">Enam Indikator Uji Coba Tahap 1</h1>
                  <p className="section-desc">
                    Seluruh angka dihitung langsung dari data transaksi di database tanpa perkiraan.
                  </p>
                </div>
              </div>

              <div className="dash-card">
                <div className="dash-table-wrap">
                  <table className="dash-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Indikator</th>
                        <th>Nilai Saat Ini</th>
                        <th>Pembanding / Catatan Data</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>1</td>
                        <td><strong>Harga efektif pakan/kg vs baseline</strong></td>
                        <td>
                          {effectiveFeedPrice !== null
                            ? `${formatRupiah(effectiveFeedPrice)} / kg`
                            : 'Belum ada pesanan'}
                        </td>
                        <td>
                          Baseline referensi:{' '}
                          {baselineTotalPrice !== null
                            ? `${formatRupiah(baselineTotalPrice)} / kg`
                            : 'Belum ditetapkan'}
                        </td>
                      </tr>
                      <tr>
                        <td>2</td>
                        <td><strong>Fill rate komitmen & ketepatan 7 hari</strong></td>
                        <td>
                          Fill rate: {fillRatePct !== null ? `${fillRatePct}%` : '-'}
                        </td>
                        <td>
                          Ketepatan ≤ 7 hari:{' '}
                          {onTimePct !== null
                            ? `${onTimePct}% (${onTimeCount}/${deliveredWithSt.length} serah terima)`
                            : 'Belum ada serah terima'}
                        </td>
                      </tr>
                      <tr>
                        <td>3</td>
                        <td><strong>Proporsi repeat order</strong></td>
                        <td>
                          {repeatOrderPct !== null ? `${repeatOrderPct}%` : '-'}
                        </td>
                        <td>
                          {repeatBuyers} dari {uniqueBuyers} peternak memesan lebih dari 1 kali
                        </td>
                      </tr>
                      <tr>
                        <td>4</td>
                        <td><strong>Proporsi transaksi di luar pencatatan</strong></td>
                        <td>
                          {unrecordedPct !== null ? `${unrecordedPct}%` : '-'}
                        </td>
                        <td>
                          {unrecordedDeliveries} dari {nonCancelledOrders.length} pesanan selesai tanpa bukti kirim/terima
                        </td>
                      </tr>
                      <tr>
                        <td>5</td>
                        <td><strong>Waktu siklus pesanan hingga dana rilis</strong></td>
                        <td>
                          {avgCycleDays !== null ? `${avgCycleDays} hari` : '-'}
                        </td>
                        <td>
                          Dihitung dari {releasedOrders.length} pesanan yang dananya telah dilepas
                        </td>
                      </tr>
                      <tr>
                        <td>6</td>
                        <td><strong>Jumlah & jenis sengketa</strong></td>
                        <td>{disputes.length} sengketa</td>
                        <td>
                          Mutu: {disputeByType.mutu} • Jumlah: {disputeByType.jumlah} • Keterlambatan: {disputeByType.keterlambatan}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  );
};
