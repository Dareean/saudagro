import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Droplets,
  MapPin,
  Plus,
  Search,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { formatDate, formatNumber, formatRupiah } from '../lib/format';
import { DashboardLayout, DashboardNavItem } from './DashboardLayout';
import { BusyLabel, SkeletonCards, SkeletonTable } from './Loading';

interface KomitmenRow {
  id: string;
  peternak_id: string;
  volume_kg: number;
  jadwal: string;
  spesifikasi_mutu: string;
  status: 'aktif' | 'terpenuhi' | 'batal';
  dibuat_pada: string;
}

interface LotCatalogRow {
  id: string;
  mitra_id: string;
  kode: string;
  asal: string;
  tanggal_panen: string;
  kadar_air: number;
  kuantitas_kg: number;
  sisa_kg: number;
  lokasi_gudang: string;
  jadwal_tersedia: string;
  status: 'aktif' | 'habis';
}

interface HargaRefRow {
  id: string;
  harga_per_kg: number;
  berlaku_dari: string;
}

interface PengirimanRow {
  id: string;
  tanggal_kirim: string;
  pengangkut: string;
  foto_url: string | null;
  status: string;
}

interface SerahTerimaRow {
  id: string;
  tanggal: string;
  berat_timbang_kg: number;
  berita_acara_url: string | null;
  foto_url: string | null;
  kadar_air_periksa: number | null;
  kebersihan_periksa: string | null;
}

interface DanaRow {
  id: string;
  jumlah: number;
  status: 'DITERIMA' | 'DITAHAN' | 'DILEPAS' | 'DIKEMBALIKAN';
  tanggal: string;
}

interface PesananRow {
  id: string;
  kode: string;
  komitmen_id: string | null;
  lot_id: string;
  kuantitas_kg: number;
  harga_petani: number;
  margin: number;
  harga_total: number;
  status: string;
  dibuat_pada: string;
  lot: { kode: string; asal: string } | null;
  pengiriman: PengirimanRow[];
  serah_terima: SerahTerimaRow | null;
  dana: DanaRow | null;
}

interface PeternakDashboardProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

const PETERNAK_NAV: DashboardNavItem[] = [
  { path: '/peternak', label: 'Ringkasan' },
  { path: '/peternak/komitmen', label: 'Komitmen' },
  { path: '/peternak/katalog', label: 'Katalog Lot' },
];

const TIMELINE_STEPS = ['DIBUAT', 'DITAHAN', 'DIKIRIM', 'DITERIMA', 'DILEPAS'];

function getDayTwoReminder(order: PesananRow): string | null {
  if (
    order.status !== 'DIKIRIM' ||
    order.serah_terima !== null ||
    order.pengiriman.length === 0
  ) {
    return null;
  }
  const latestShipment = order.pengiriman.reduce((latest, shipment) =>
    shipment.tanggal_kirim > latest ? shipment.tanggal_kirim : latest,
    order.pengiriman[0].tanggal_kirim
  );
  const dateParts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(latestShipment);
  if (!dateParts) return null;

  const year = Number(dateParts[1]);
  const month = Number(dateParts[2]);
  const day = Number(dateParts[3]);
  const shipmentDay = Date.UTC(year, month - 1, day);
  const parsedShipment = new Date(shipmentDay);
  if (
    parsedShipment.getUTCFullYear() !== year ||
    parsedShipment.getUTCMonth() !== month - 1 ||
    parsedShipment.getUTCDate() !== day
  ) {
    return null;
  }

  const today = new Date();
  const todayDay = Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth(),
    today.getUTCDate()
  );
  const daysSince = Math.floor((todayDay - shipmentDay) / (24 * 60 * 60 * 1000));
  if (daysSince < 2) return null;
  const remaining = 3 - daysSince;
  if (remaining > 0) {
    return `Menunggu konfirmasi — tenggat ${remaining} hari`;
  }
  if (remaining === 0) {
    return 'Menunggu konfirmasi — tenggat 0 hari';
  }
  return 'Tenggat rilis otomatis sudah terlewati. Menunggu pemrosesan otomatis.';
}

export const PeternakDashboard: React.FC<PeternakDashboardProps> = ({
  currentPath,
  onNavigate,
}) => {
  const { mitra } = useAuth();
  const [commitments, setCommitments] = useState<KomitmenRow[]>([]);
  const [lots, setLots] = useState<LotCatalogRow[]>([]);
  const [orders, setOrders] = useState<PesananRow[]>([]);
  const [latestRefPrice, setLatestRefPrice] = useState<HargaRefRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Komitmen form state
  const [showKomitmenForm, setShowKomitmenForm] = useState(false);
  const [komVolume, setKomVolume] = useState('');
  const [komJadwal, setKomJadwal] = useState('');
  const [komMutu, setKomMutu] = useState('Kadar air maks 14%, pipil kering bersih');
  const [komSaving, setKomSaving] = useState(false);

  // Catalog filter state
  const [filterLokasi, setFilterLokasi] = useState('');
  const [filterMaxHarga, setFilterMaxHarga] = useState('');
  const [filterKadarAir, setFilterKadarAir] = useState<'all' | 'standar' | 'atas14'>('all');
  const [filterJadwal, setFilterJadwal] = useState('');

  // Order creation modal/inline state
  const [orderingLot, setOrderingLot] = useState<LotCatalogRow | null>(null);
  const [orderQtyKg, setOrderQtyKg] = useState('');
  const [orderKomitmenId, setOrderKomitmenId] = useState('');
  const [orderCreating, setOrderCreating] = useState(false);

  // Konfirmasi Terima form state
  const [beratTimbang, setBeratTimbang] = useState('');
  const [fotoTerimaUrl, setFotoTerimaUrl] = useState('');
  const [beritaAcaraUrl, setBeritaAcaraUrl] = useState('');
  const [kadarAirPeriksa, setKadarAirPeriksa] = useState('');
  const [kebersihanPeriksa, setKebersihanPeriksa] = useState('Bersih, tanpa jamur');
  const [confirmSaving, setConfirmSaving] = useState(false);

  const loadData = useCallback(async () => {
    if (!mitra) return;
    setLoading(true);
    setErrorMsg(null);

    const [komRes, lotRes, orderRes, refRes] = await Promise.all([
      supabase
        .from('komitmen')
        .select('*')
        .eq('peternak_id', mitra.id)
        .order('dibuat_pada', { ascending: false }),
      supabase
        .from('lot')
        .select('*')
        .eq('status', 'aktif')
        .gt('sisa_kg', 0)
        .order('dibuat_pada', { ascending: false }),
      supabase
        .from('pesanan')
        .select(
          'id, kode, komitmen_id, lot_id, kuantitas_kg, harga_petani, margin, harga_total, status, dibuat_pada, lot:lot_id(kode, asal), pengiriman(*), serah_terima(*), dana(*)'
        )
        .eq('peternak_id', mitra.id)
        .order('dibuat_pada', { ascending: false }),
      supabase
        .from('harga_referensi')
        .select('id, harga_per_kg, berlaku_dari')
        .order('berlaku_dari', { ascending: false })
        .order('dibuat_pada', { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    if (komRes.error) setErrorMsg(komRes.error.message);
    else setCommitments((komRes.data as KomitmenRow[]) || []);

    if (lotRes.error) setErrorMsg(lotRes.error.message);
    else setLots((lotRes.data as LotCatalogRow[]) || []);

    if (refRes.error) setErrorMsg(refRes.error.message);
    else setLatestRefPrice((refRes.data as HargaRefRow | null) ?? null);

    if (orderRes.error) {
      setErrorMsg(orderRes.error.message);
    } else {
      const normalized = ((orderRes.data as unknown[]) || []).map((row: any) => ({
        ...row,
        lot: Array.isArray(row.lot) ? row.lot[0] ?? null : row.lot ?? null,
        pengiriman: Array.isArray(row.pengiriman) ? row.pengiriman : [],
        serah_terima: Array.isArray(row.serah_terima)
          ? row.serah_terima[0] ?? null
          : row.serah_terima ?? null,
        dana: Array.isArray(row.dana) ? row.dana[0] ?? null : row.dana ?? null,
      }));
      setOrders(normalized as PesananRow[]);
    }

    setLoading(false);
  }, [mitra]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Price breakdown per kg from latest harga_referensi
  const refFarmerPerKg = Number(latestRefPrice?.harga_per_kg ?? 0);
  const refMarginPerKg = Math.round(refFarmerPerKg * 0.05);
  const refTotalPerKg = refFarmerPerKg + refMarginPerKg;

  const activeCommitments = commitments.filter((c) => c.status === 'aktif');
  const activeCommitmentKg = activeCommitments.reduce(
    (acc, c) => acc + Number(c.volume_kg),
    0
  );
  const runningOrders = orders.filter(
    (o) => !['DILEPAS', 'BATAL'].includes(o.status)
  );

  // Effective feed price this month from real orders
  const now = new Date();
  const thisMonthOrders = orders.filter((o) => {
    if (o.status === 'BATAL') return false;
    const d = new Date(o.dibuat_pada);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
  const monthTotalKg = thisMonthOrders.reduce(
    (acc, o) => acc + Number(o.kuantitas_kg),
    0
  );
  const monthTotalSpent = thisMonthOrders.reduce(
    (acc, o) => acc + Number(o.harga_total),
    0
  );
  const effectivePricePerKg =
    monthTotalKg > 0 ? Math.round(monthTotalSpent / monthTotalKg) : null;

  const filteredLots = useMemo(() => {
    return lots.filter((lot) => {
      const qLoc = filterLokasi.trim().toLowerCase();
      const matchLoc =
        !qLoc ||
        lot.asal.toLowerCase().includes(qLoc) ||
        lot.lokasi_gudang.toLowerCase().includes(qLoc);

      const maxP = Number(filterMaxHarga);
      const matchPrice =
        !filterMaxHarga || !(maxP > 0) || refTotalPerKg <= maxP;

      const matchKa =
        filterKadarAir === 'all' ||
        (filterKadarAir === 'standar' && Number(lot.kadar_air) <= 14) ||
        (filterKadarAir === 'atas14' && Number(lot.kadar_air) > 14);

      const qJadwal = filterJadwal.trim().toLowerCase();
      const matchJadwal =
        !qJadwal || lot.jadwal_tersedia.toLowerCase().includes(qJadwal);

      return matchLoc && matchPrice && matchKa && matchJadwal;
    });
  }, [lots, filterLokasi, filterMaxHarga, filterKadarAir, filterJadwal, refTotalPerKg]);

  const handleSaveKomitmen = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mitra) return;
    setErrorMsg(null);
    const vol = Number(komVolume);
    if (!(vol > 0) || !komJadwal.trim() || !komMutu.trim()) {
      setErrorMsg('Volume (lebih dari 0), jadwal, dan spesifikasi mutu wajib diisi.');
      return;
    }

    setKomSaving(true);
    const { error } = await supabase.from('komitmen').insert({
      peternak_id: mitra.id,
      volume_kg: vol,
      jadwal: komJadwal.trim(),
      spesifikasi_mutu: komMutu.trim(),
      status: 'aktif',
    });
    setKomSaving(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setKomVolume('');
    setKomJadwal('');
    setShowKomitmenForm(false);
    await loadData();
  };

  const handleCancelKomitmen = async (id: string) => {
    setErrorMsg(null);
    const { error } = await supabase
      .from('komitmen')
      .update({ status: 'batal' })
      .eq('id', id);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    await loadData();
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mitra || !orderingLot) return;
    setErrorMsg(null);

    const qty = Number(orderQtyKg);
    if (!(qty > 0) || qty > Number(orderingLot.sisa_kg)) {
      setErrorMsg(
        `Kuantitas harus antara 1 kg dan ${formatNumber(orderingLot.sisa_kg)} kg.`
      );
      return;
    }

    if (!latestRefPrice || !(refFarmerPerKg > 0)) {
      setErrorMsg('Harga referensi belum ditetapkan oleh admin.');
      return;
    }

    const hargaPetani = Math.round(qty * refFarmerPerKg);
    const margin = Math.round(hargaPetani * 0.05);
    const hargaTotal = hargaPetani + margin;
    const orderCode = `PSN-${Date.now().toString().slice(-6)}`;

    setOrderCreating(true);
    const { data: createdOrder, error: orderErr } = await supabase
      .from('pesanan')
      .insert({
        kode: orderCode,
        komitmen_id: orderKomitmenId || null,
        lot_id: orderingLot.id,
        peternak_id: mitra.id,
        kelompok_tani_id: orderingLot.mitra_id,
        harga_referensi_id: latestRefPrice.id,
        kuantitas_kg: qty,
        harga_petani: hargaPetani,
        margin,
        harga_total: hargaTotal,
        status: 'DIBUAT',
      })
      .select('id')
      .single();

    if (orderErr || !createdOrder) {
      setOrderCreating(false);
      setErrorMsg(orderErr?.message || 'Gagal membuat pesanan.');
      return;
    }

    setOrderCreating(false);
    setOrderingLot(null);
    setOrderQtyKg('');
    setOrderKomitmenId('');
    await loadData();
    onNavigate(`/peternak/pesanan/${createdOrder.id}`);
  };

  const handleRecordTransfer = async (order: PesananRow) => {
    setErrorMsg(null);
    if (order.status !== 'DIBUAT') {
      setErrorMsg('Transfer hanya dapat dicatat untuk pesanan yang baru dibuat.');
      return;
    }

    const danaResult = order.dana
      ? await supabase
          .from('dana')
          .update({ status: 'DITAHAN' })
          .eq('id', order.dana.id)
          .in('status', ['DITERIMA', 'DITAHAN'])
          .select('id')
          .maybeSingle()
      : await supabase
          .from('dana')
          .insert({
            pesanan_id: order.id,
            jumlah: order.harga_total,
            status: 'DITAHAN',
          })
          .select('id')
          .single();

    if (danaResult.error) {
      setErrorMsg(danaResult.error.message);
      return;
    }
    if (!danaResult.data) {
      setErrorMsg('Dana tidak dapat ditahan. Muat ulang sebelum mencoba lagi.');
      return;
    }

    const { data: updatedOrder, error: oErr } = await supabase
      .from('pesanan')
      .update({ status: 'DITAHAN' })
      .eq('id', order.id)
      .eq('status', 'DIBUAT')
      .select('id')
      .maybeSingle();
    if (oErr) {
      setErrorMsg(oErr.message);
      return;
    }
    if (!updatedOrder) {
      setErrorMsg('Status pesanan berubah. Muat ulang sebelum mencoba lagi.');
      return;
    }

    await loadData();
  };

  const handleConfirmReceipt = async (e: React.FormEvent, order: PesananRow) => {
    e.preventDefault();
    setErrorMsg(null);
    const weight = Number(beratTimbang);

    if (order.status !== 'DIKIRIM' || order.dana?.status !== 'DITAHAN') {
      setErrorMsg('Konfirmasi terima hanya tersedia setelah pengiriman dan dana ditahan.');
      return;
    }

    if (!(weight > 0) || !fotoTerimaUrl.trim() || !beritaAcaraUrl.trim()) {
      setErrorMsg(
        'Berat timbang, foto serah terima, dan berita acara wajib diisi.'
      );
      return;
    }

    setConfirmSaving(true);
    const { error: stErr } = await supabase.from('serah_terima').insert({
      pesanan_id: order.id,
      berat_timbang_kg: weight,
      foto_url: fotoTerimaUrl.trim(),
      berita_acara_url: beritaAcaraUrl.trim(),
      kadar_air_periksa: kadarAirPeriksa ? Number(kadarAirPeriksa) : null,
      kebersihan_periksa: kebersihanPeriksa.trim() || null,
    });

    if (stErr) {
      setConfirmSaving(false);
      setErrorMsg(stErr.message);
      return;
    }

    const { data: updatedOrder, error: oErr } = await supabase
      .from('pesanan')
      .update({ status: 'DITERIMA' })
      .eq('id', order.id)
      .eq('status', 'DIKIRIM')
      .select('id')
      .maybeSingle();

    if (oErr) {
      setConfirmSaving(false);
      setErrorMsg(oErr.message);
      return;
    }
    if (!updatedOrder) {
      setConfirmSaving(false);
      setErrorMsg('Status pesanan berubah. Muat ulang sebelum mencoba lagi.');
      return;
    }

    if (order.dana) {
      const { error: danaErr } = await supabase
        .from('dana')
        .update({ status: 'DILEPAS' })
        .eq('id', order.dana.id)
        .eq('status', 'DITAHAN');
      if (danaErr) {
        setConfirmSaving(false);
        setErrorMsg(danaErr.message);
        return;
      }
    }

    setConfirmSaving(false);
    setBeratTimbang('');
    setFotoTerimaUrl('');
    setBeritaAcaraUrl('');
    setKadarAirPeriksa('');
    await loadData();
  };

  const detailOrderId = currentPath.startsWith('/peternak/pesanan/')
    ? currentPath.replace('/peternak/pesanan/', '')
    : null;
  const detailOrder = detailOrderId
    ? orders.find((o) => o.id === detailOrderId) ?? null
    : null;

  const activeSection = detailOrderId
    ? 'detail_pesanan'
    : currentPath === '/peternak/komitmen'
    ? 'komitmen'
    : currentPath === '/peternak/katalog'
    ? 'katalog'
    : 'ringkasan';

  return (
    <DashboardLayout
      currentPath={detailOrderId ? '/peternak' : currentPath}
      navItems={PETERNAK_NAV}
      roleLabel="Peternak"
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
        <><SkeletonCards label="Memuat data peternak" /><SkeletonTable label="Memuat data peternak…" /></>
      ) : (
        <>
          {activeSection === 'ringkasan' && (
            <div>
              <div className="dash-header-row">
                <div>
                  <h1 className="dash-title">Ringkasan Peternak</h1>
                  <p className="section-desc">
                    Pantau komitmen kebutuhan jagung, pesanan berjalan, dan harga efektif bulan ini.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => onNavigate('/peternak/katalog')}
                >
                  Lihat Katalog Lot
                </button>
              </div>

              <div className="dash-grid-asymmetric">
                <section className="dash-card-primary">
                  <p className="section-eyebrow" style={{ color: '#FFA000' }}>
                    Komitmen Aktif
                  </p>
                  <div className="dash-kpi-value" style={{ marginBottom: '6px' }}>
                    {formatNumber(activeCommitmentKg)} kg
                  </div>
                  <p style={{ color: 'rgba(255,255,255,0.88)', fontSize: '0.92rem' }}>
                    Tercatat dalam {activeCommitments.length} komitmen aktif.
                  </p>
                  <div style={{ marginTop: '16px' }}>
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => onNavigate('/peternak/komitmen')}
                    >
                      Kelola Komitmen
                    </button>
                  </div>
                </section>

                <section className="dash-card">
                  <p className="section-eyebrow">Harga Efektif Bulan Ini vs Baseline</p>
                  <div className="dash-kpi-value" style={{ marginBottom: '6px' }}>
                    {effectivePricePerKg !== null
                      ? `${formatRupiah(effectivePricePerKg)} / kg`
                      : 'Belum ada transaksi'}
                  </div>
                  <p className="section-desc" style={{ fontSize: '0.9rem' }}>
                    Acuan baseline referensi:{' '}
                    <strong>
                      {refTotalPerKg > 0
                        ? `${formatRupiah(refTotalPerKg)} / kg`
                        : 'Belum ditetapkan'}
                    </strong>
                  </p>
                </section>
              </div>

              <section className="dash-card">
                <div className="dash-header-row" style={{ marginBottom: '14px' }}>
                  <div>
                    <h2 style={{ fontSize: '1.15rem' }}>Pesanan Berjalan</h2>
                    <p className="section-desc" style={{ fontSize: '0.88rem' }}>
                      {runningOrders.length} pesanan aktif dari {orders.length} total pesanan.
                    </p>
                  </div>
                </div>

                {orders.length === 0 ? (
                  <div className="dash-empty">
                    Belum ada pesanan. Buka katalog lot untuk membuat pesanan jagung.
                  </div>
                ) : (
                  <div className="dash-table-wrap">
                    <table className="dash-table">
                      <thead>
                        <tr>
                          <th>Kode</th>
                          <th>Lot</th>
                          <th>Kuantitas</th>
                          <th>Rincian Harga</th>
                          <th>Status</th>
                          <th>Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.map((order) => (
                          <tr key={order.id}>
                            <td>
                              <strong>{order.kode}</strong>
                            </td>
                            <td>{order.lot?.kode ?? '-'}</td>
                            <td>{formatNumber(order.kuantitas_kg)} kg</td>
                            <td>
                              <div>Petani: {formatRupiah(order.harga_petani)}</div>
                              <div className="field-hint">
                                Margin: {formatRupiah(order.margin)} • Total:{' '}
                                {formatRupiah(order.harga_total)}
                              </div>
                            </td>
                            <td>
                              <span className="dash-status-badge highlight">
                                {order.status}
                              </span>
                              {getDayTwoReminder(order) && (
                                <div
                                  className="field-hint"
                                  style={{
                                    color: 'var(--danger)',
                                    fontWeight: 600,
                                    marginTop: '4px',
                                  }}
                                >
                                  {getDayTwoReminder(order)}
                                </div>
                              )}
                            </td>
                            <td>
                              <button
                                type="button"
                                className="dash-outline-btn"
                                onClick={() =>
                                  onNavigate(`/peternak/pesanan/${order.id}`)
                                }
                              >
                                Detail
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}

          {activeSection === 'komitmen' && (
            <div>
              <div className="dash-header-row">
                <div>
                  <h1 className="dash-title">Komitmen Pesanan Jagung</h1>
                  <p className="section-desc">
                    Buat komitmen kebutuhan agar admin dan kelompok tani dapat mengonsolidasikan pasokan.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setShowKomitmenForm((v) => !v)}
                >
                  <Plus size={16} aria-hidden="true" />
                  Buat Komitmen
                </button>
              </div>

              {showKomitmenForm && (
                <form
                  onSubmit={handleSaveKomitmen}
                  className="dash-card"
                  style={{ marginBottom: '24px' }}
                >
                  <h2 style={{ fontSize: '1.15rem', marginBottom: '16px' }}>
                    Komitmen Kebutuhan Baru
                  </h2>
                  <div className="form-grid">
                    <div className="form-row-2">
                      <div className="field-group">
                        <label htmlFor="kom-vol" className="field-label">
                          Volume Kebutuhan (kg) *
                        </label>
                        <input
                          id="kom-vol"
                          type="number"
                          min="1"
                          className="field-input"
                          placeholder="Contoh: 1000"
                          value={komVolume}
                          onChange={(e) => setKomVolume(e.target.value)}
                        />
                      </div>
                      <div className="field-group">
                        <label htmlFor="kom-jadwal" className="field-label">
                          Jadwal Pengiriman *
                        </label>
                        <input
                          id="kom-jadwal"
                          type="text"
                          className="field-input"
                          placeholder="Contoh: Minggu ke-3 Desember 2026"
                          value={komJadwal}
                          onChange={(e) => setKomJadwal(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="field-group">
                      <label htmlFor="kom-mutu" className="field-label">
                        Spesifikasi Mutu *
                      </label>
                      <input
                        id="kom-mutu"
                        type="text"
                        className="field-input"
                        value={komMutu}
                        onChange={(e) => setKomMutu(e.target.value)}
                      />
                    </div>

                    <div style={{ display: 'flex', gap: '10px' }}>
                      <button
                        type="submit"
                        className="btn-primary"
                        disabled={komSaving}
                      >
                        {komSaving ? <BusyLabel text="Menyimpan komitmen…" /> : 'Simpan Komitmen'}
                      </button>
                      <button
                        type="button"
                        className="dash-outline-btn"
                        onClick={() => setShowKomitmenForm(false)}
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {commitments.length === 0 ? (
                <div className="dash-empty">Belum ada komitmen yang dibuat.</div>
              ) : (
                <div className="dash-card">
                  <div className="dash-table-wrap">
                    <table className="dash-table">
                      <thead>
                        <tr>
                          <th>Volume</th>
                          <th>Jadwal</th>
                          <th>Spesifikasi Mutu</th>
                          <th>Status</th>
                          <th>Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {commitments.map((k) => (
                          <tr key={k.id}>
                            <td>
                              <strong>{formatNumber(k.volume_kg)} kg</strong>
                            </td>
                            <td>{k.jadwal}</td>
                            <td>{k.spesifikasi_mutu}</td>
                            <td>
                              <span
                                className={`dash-status-badge ${
                                  k.status === 'aktif' ? 'accent' : ''
                                }`}
                              >
                                {k.status}
                              </span>
                            </td>
                            <td>
                              {k.status === 'aktif' && (
                                <button
                                  type="button"
                                  className="dash-outline-btn"
                                  onClick={() => handleCancelKomitmen(k.id)}
                                >
                                  Batalkan
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeSection === 'katalog' && (
            <div>
              <div className="dash-header-row">
                <div>
                  <h1 className="dash-title">Katalog Lot Jagung</h1>
                  <p className="section-desc">
                    Setiap penawaran menampilkan harga petani, margin Saudagro maksimal 5%, dan harga total secara terpisah.
                  </p>
                </div>
              </div>

              {/* Filter Bar */}
              <div className="dash-card" style={{ marginBottom: '20px' }}>
                <div className="form-row-2">
                  <div className="field-group">
                    <label htmlFor="f-lokasi" className="field-label">
                      Filter Lokasi
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Search
                        size={15}
                        aria-hidden="true"
                        style={{
                          position: 'absolute',
                          left: '12px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          color: 'var(--text-muted)',
                        }}
                      />
                      <input
                        id="f-lokasi"
                        type="text"
                        className="field-input"
                        style={{ paddingLeft: '36px' }}
                        placeholder="Cari desa atau gudang (mis. Biromaru)"
                        value={filterLokasi}
                        onChange={(e) => setFilterLokasi(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="field-group">
                    <label htmlFor="f-jadwal" className="field-label">
                      Filter Jadwal
                    </label>
                    <input
                      id="f-jadwal"
                      type="text"
                      className="field-input"
                      placeholder="Contoh: Desember"
                      value={filterJadwal}
                      onChange={(e) => setFilterJadwal(e.target.value)}
                    />
                  </div>

                  <div className="field-group">
                    <label htmlFor="f-ka" className="field-label">
                      Filter Kadar Air
                    </label>
                    <select
                      id="f-ka"
                      className="field-input"
                      value={filterKadarAir}
                      onChange={(e) =>
                        setFilterKadarAir(
                          e.target.value as 'all' | 'standar' | 'atas14'
                        )
                      }
                    >
                      <option value="all">Semua kadar air</option>
                      <option value="standar">≤ 14% (Standar pakan)</option>
                      <option value="atas14">&gt; 14%</option>
                    </select>
                  </div>

                  <div className="field-group">
                    <label htmlFor="f-harga" className="field-label">
                      Maks. Harga Total (Rp/kg)
                    </label>
                    <input
                      id="f-harga"
                      type="number"
                      min="0"
                      className="field-input"
                      placeholder="Contoh: 5500"
                      value={filterMaxHarga}
                      onChange={(e) => setFilterMaxHarga(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {orderingLot && (
                <form
                  onSubmit={handleCreateOrder}
                  className="dash-card"
                  style={{
                    marginBottom: '20px',
                    borderColor: 'var(--brand-primary)',
                  }}
                >
                  <h2 style={{ fontSize: '1.15rem', marginBottom: '12px' }}>
                    Buat Pesanan dari Lot {orderingLot.kode}
                  </h2>
                  <p className="field-hint" style={{ marginBottom: '14px' }}>
                    Stok tersedia: {formatNumber(orderingLot.sisa_kg)} kg • Acuan harga total:{' '}
                    {formatRupiah(refTotalPerKg)} / kg
                  </p>

                  <div className="form-grid">
                    <div className="form-row-2">
                      <div className="field-group">
                        <label htmlFor="order-qty" className="field-label">
                          Kuantitas Pesanan (kg) *
                        </label>
                        <input
                          id="order-qty"
                          type="number"
                          min="1"
                          max={orderingLot.sisa_kg}
                          className="field-input"
                          value={orderQtyKg}
                          onChange={(e) => setOrderQtyKg(e.target.value)}
                        />
                      </div>

                      <div className="field-group">
                        <label htmlFor="order-kom" className="field-label">
                          Tautkan ke Komitmen (opsional)
                        </label>
                        <select
                          id="order-kom"
                          className="field-input"
                          value={orderKomitmenId}
                          onChange={(e) => setOrderKomitmenId(e.target.value)}
                        >
                          <option value="">Tidak ditautkan</option>
                          {activeCommitments.map((k) => (
                            <option key={k.id} value={k.id}>
                              {formatNumber(k.volume_kg)} kg — {k.jadwal}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {Number(orderQtyKg) > 0 && refFarmerPerKg > 0 && (
                      <div className="dash-price-triple">
                        <span>
                          Harga petani:{' '}
                          <strong>
                            {formatRupiah(Number(orderQtyKg) * refFarmerPerKg)}
                          </strong>
                        </span>
                        <span>
                          Margin (maks 5%):{' '}
                          <strong>
                            {formatRupiah(
                              Math.round(Number(orderQtyKg) * refFarmerPerKg * 0.05)
                            )}
                          </strong>
                        </span>
                        <span>
                          Harga total:{' '}
                          <strong>
                            {formatRupiah(
                              Math.round(Number(orderQtyKg) * refFarmerPerKg) +
                                Math.round(Number(orderQtyKg) * refFarmerPerKg * 0.05)
                            )}
                          </strong>
                        </span>
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: '10px' }}>
                      <button
                        type="submit"
                        className="btn-primary"
                        disabled={orderCreating}
                      >
                        {orderCreating ? 'Membuat Pesanan...' : 'Buat Pesanan'}
                      </button>
                      <button
                        type="button"
                        className="dash-outline-btn"
                        onClick={() => setOrderingLot(null)}
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {filteredLots.length === 0 ? (
                <div className="dash-empty">
                  Tidak ada lot aktif yang sesuai filter.
                </div>
              ) : (
                <div className="steps-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}>
                  {filteredLots.map((lot) => (
                    <article key={lot.id} className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                        <div>
                          <strong style={{ fontSize: '1.05rem', color: 'var(--brand-primary)' }}>
                            {lot.kode}
                          </strong>
                          <div className="field-hint" style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                            <MapPin size={13} aria-hidden="true" />
                            {lot.asal} ({lot.lokasi_gudang})
                          </div>
                        </div>
                        <span className="dash-status-badge accent">
                          <Droplets size={12} aria-hidden="true" style={{ marginRight: '4px', verticalAlign: 'middle' }} />
                          KA {lot.kadar_air}%
                        </span>
                      </div>

                      <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                        <div>Tersedia: <strong>{formatNumber(lot.sisa_kg)} kg</strong></div>
                        <div>Panen: {formatDate(lot.tanggal_panen)}</div>
                        <div>Jadwal: {lot.jadwal_tersedia}</div>
                      </div>

                      <div className="dash-price-triple">
                        <span>
                          Harga petani: <strong>{formatRupiah(refFarmerPerKg)}/kg</strong>
                        </span>
                        <span>
                          Margin (maks 5%): <strong>{formatRupiah(refMarginPerKg)}/kg</strong>
                        </span>
                        <span>
                          Harga total: <strong>{formatRupiah(refTotalPerKg)}/kg</strong>
                        </span>
                      </div>

                      <button
                        type="button"
                        className="btn-primary"
                        style={{ marginTop: 'auto' }}
                        onClick={() => {
                          setOrderingLot(lot);
                          setOrderQtyKg(String(Math.min(500, lot.sisa_kg)));
                          setErrorMsg(null);
                        }}
                      >
                        Pesan Lot Ini
                      </button>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeSection === 'detail_pesanan' && (
            <div>
              <a
                href="/peternak"
                className="back-link"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/peternak');
                }}
              >
                <ArrowLeft size={16} aria-hidden="true" />
                Kembali ke ringkasan
              </a>

              {!detailOrder ? (
                <div className="dash-empty">Pesanan tidak ditemukan.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  <section className="dash-card">
                    <div className="dash-header-row" style={{ marginBottom: '12px' }}>
                      <div>
                        <h1 className="dash-title">{detailOrder.kode}</h1>
                        <p className="field-hint">
                          Lot {detailOrder.lot?.kode ?? '-'} ({detailOrder.lot?.asal ?? '-'}) •{' '}
                          {formatNumber(detailOrder.kuantitas_kg)} kg
                        </p>
                      </div>
                      <span className="dash-status-badge highlight">
                        {detailOrder.status}
                      </span>
                    </div>

                    {/* State machine timeline */}
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '8px',
                        margin: '16px 0',
                      }}
                    >
                      {TIMELINE_STEPS.map((step) => {
                        const isCurrent = detailOrder.status === step;
                        const currentIdx = TIMELINE_STEPS.indexOf(detailOrder.status);
                        const stepIdx = TIMELINE_STEPS.indexOf(step);
                        const isDone = currentIdx >= stepIdx && currentIdx !== -1;
                        return (
                          <span
                            key={step}
                            className={`dash-status-badge ${
                              isCurrent ? 'highlight' : isDone ? 'accent' : ''
                            }`}
                          >
                            {step}
                          </span>
                        );
                      })}
                      {(detailOrder.status === 'SENGKETA' ||
                        detailOrder.status === 'BATAL') && (
                        <span className="dash-status-badge danger">
                          {detailOrder.status}
                        </span>
                      )}
                    </div>

                    {getDayTwoReminder(detailOrder) && (
                      <div className="rule-banner" style={{ marginBottom: '16px' }}>
                        <AlertTriangle size={18} color="#FFA000" aria-hidden="true" style={{ flexShrink: 0 }} />
                        <p>
                          {getDayTwoReminder(detailOrder)}. Dana akan dirilis otomatis 3 hari setelah pengiriman jika belum ada konfirmasi terima.
                        </p>
                      </div>
                    )}

                    <div className="dash-price-triple">
                      <span>
                        Harga petani:{' '}
                        <strong>{formatRupiah(detailOrder.harga_petani)}</strong>
                      </span>
                      <span>
                        Margin (maks 5%):{' '}
                        <strong>{formatRupiah(detailOrder.margin)}</strong>
                      </span>
                      <span>
                        Harga total:{' '}
                        <strong>{formatRupiah(detailOrder.harga_total)}</strong>
                      </span>
                    </div>

                    {detailOrder.status === 'DIBUAT' && (
                      <div style={{ marginTop: '16px' }}>
                        <button
                          type="button"
                          className="btn-primary"
                          onClick={() => handleRecordTransfer(detailOrder)}
                        >
                          Catat Transfer Manual (Tahan Dana)
                        </button>
                      </div>
                    )}
                  </section>

                  {/* Konfirmasi Terima form */}
                  {detailOrder.status === 'DIKIRIM' && (
                    <section className="dash-card">
                      <h2 style={{ fontSize: '1.15rem', marginBottom: '8px' }}>
                        Konfirmasi Terima Jagung
                      </h2>
                      <p className="section-desc" style={{ marginBottom: '16px', fontSize: '0.9rem' }}>
                        Isi berat timbang, tautan foto serah terima, dan berita acara untuk mengonfirmasi penerimaan dan memicu rilis dana.
                      </p>

                      <form
                        onSubmit={(e) => handleConfirmReceipt(e, detailOrder)}
                        className="form-grid"
                      >
                        <div className="form-row-2">
                          <div className="field-group">
                            <label htmlFor="st-berat" className="field-label">
                              Berat Timbang Diterima (kg) *
                            </label>
                            <input
                              id="st-berat"
                              type="number"
                              step="any"
                              min="1"
                              className="field-input"
                              placeholder={String(detailOrder.kuantitas_kg)}
                              value={beratTimbang}
                              onChange={(e) => setBeratTimbang(e.target.value)}
                            />
                          </div>

                          <div className="field-group">
                            <label htmlFor="st-ka" className="field-label">
                              Kadar Air Periksa (%)
                            </label>
                            <input
                              id="st-ka"
                              type="number"
                              step="0.1"
                              className="field-input"
                              placeholder="13.5"
                              value={kadarAirPeriksa}
                              onChange={(e) => setKadarAirPeriksa(e.target.value)}
                            />
                          </div>
                        </div>

                        <div className="form-row-2">
                          <div className="field-group">
                            <label htmlFor="st-foto" className="field-label">
                              Foto Serah Terima (URL / nama berkas) *
                            </label>
                            <input
                              id="st-foto"
                              type="text"
                              className="field-input"
                              placeholder="https://... atau foto-terima.jpg"
                              value={fotoTerimaUrl}
                              onChange={(e) => setFotoTerimaUrl(e.target.value)}
                            />
                          </div>

                          <div className="field-group">
                            <label htmlFor="st-ba" className="field-label">
                              Berita Acara (URL / nomor dokumen) *
                            </label>
                            <input
                              id="st-ba"
                              type="text"
                              className="field-input"
                              placeholder="BA-2026-001 atau https://..."
                              value={beritaAcaraUrl}
                              onChange={(e) => setBeritaAcaraUrl(e.target.value)}
                            />
                          </div>
                        </div>

                        <div className="field-group">
                          <label htmlFor="st-bersih" className="field-label">
                            Catatan Kebersihan
                          </label>
                          <input
                            id="st-bersih"
                            type="text"
                            className="field-input"
                            value={kebersihanPeriksa}
                            onChange={(e) => setKebersihanPeriksa(e.target.value)}
                          />
                        </div>

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                          <button
                            type="submit"
                            className="btn-primary"
                            disabled={confirmSaving}
                          >
                            <CheckCircle2 size={16} aria-hidden="true" />
                            {confirmSaving ? <BusyLabel text="Menyimpan konfirmasi…" /> : 'Konfirmasi Terima'}
                          </button>

                          <button
                            type="button"
                            className="dash-outline-btn"
                            onClick={() =>
                              onNavigate(`/sengketa?pesanan=${detailOrder.id}`)
                            }
                          >
                            <AlertTriangle size={15} aria-hidden="true" />
                            Ajukan Sengketa
                          </button>
                        </div>
                      </form>
                    </section>
                  )}

                  {detailOrder.serah_terima && (
                    <section className="dash-card">
                      <h2 style={{ fontSize: '1.1rem', marginBottom: '10px' }}>
                        Catatan Serah Terima
                      </h2>
                      <div className="summary-box" style={{ margin: 0 }}>
                        <div className="summary-row">
                          <span className="summary-key">Berat timbang</span>
                          <span className="summary-val">
                            {formatNumber(detailOrder.serah_terima.berat_timbang_kg)} kg
                          </span>
                        </div>
                        <div className="summary-row">
                          <span className="summary-key">Berita acara</span>
                          <span className="summary-val">
                            {detailOrder.serah_terima.berita_acara_url || '-'}
                          </span>
                        </div>
                        <div className="summary-row">
                          <span className="summary-key">Foto serah terima</span>
                          <span className="summary-val">
                            {detailOrder.serah_terima.foto_url || '-'}
                          </span>
                        </div>
                      </div>
                    </section>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  );
};
