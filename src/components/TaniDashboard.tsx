import React, { useCallback, useEffect, useState } from 'react';
import { Droplets, Edit3, Plus, Truck } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { formatDate, formatNumber, formatRupiah } from '../lib/format';
import { DashboardLayout, DashboardNavItem } from './DashboardLayout';
import { BusyLabel, SkeletonCards, SkeletonTable } from './Loading';

interface LotRow {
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

interface PengirimanRow {
  id: string;
  pesanan_id: string;
  tanggal_kirim: string;
  pengangkut: string;
  foto_url: string | null;
  status: string;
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
  kuantitas_kg: number;
  harga_petani: number;
  margin: number;
  harga_total: number;
  status: string;
  tani_konfirmasi_pada: string | null;
  dibuat_pada: string;
  lot: { kode: string; asal: string } | null;
  pengiriman: PengirimanRow[];
  dana: DanaRow | null;
}

interface TaniDashboardProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

const TANI_NAV: DashboardNavItem[] = [
  { path: '/tani', label: 'Ringkasan' },
  { path: '/tani/lot', label: 'Kelola Lot' },
  { path: '/tani/pesanan', label: 'Pesanan Masuk' },
  { path: '/tani/dana', label: 'Dana & Margin' },
];

interface LotFormState {
  kode: string;
  asal: string;
  tanggal_panen: string;
  kadar_air: string;
  kuantitas_kg: string;
  sisa_kg: string;
  lokasi_gudang: string;
  jadwal_tersedia: string;
  status: 'aktif' | 'habis';
}

const EMPTY_LOT_FORM: LotFormState = {
  kode: '',
  asal: '',
  tanggal_panen: '',
  kadar_air: '13.5',
  kuantitas_kg: '',
  sisa_kg: '',
  lokasi_gudang: '',
  jadwal_tersedia: '',
  status: 'aktif',
};

function generateLotCode(): string {
  const rand = Math.floor(100 + Math.random() * 900);
  return `LOT-${Date.now().toString().slice(-4)}${rand}`;
}

export const TaniDashboard: React.FC<TaniDashboardProps> = ({
  currentPath,
  onNavigate,
}) => {
  const { mitra } = useAuth();
  const [lots, setLots] = useState<LotRow[]>([]);
  const [orders, setOrders] = useState<PesananRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Lot form state
  const [showLotForm, setShowLotForm] = useState(false);
  const [editingLotId, setEditingLotId] = useState<string | null>(null);
  const [lotForm, setLotForm] = useState<LotFormState>(EMPTY_LOT_FORM);
  const [lotSaving, setLotSaving] = useState(false);

  // Pengiriman form state per order
  const [shippingOrderId, setShippingOrderId] = useState<string | null>(null);
  const [shipDate, setShipDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [shipCarrier, setShipCarrier] = useState('');
  const [shipPhotoUrl, setShipPhotoUrl] = useState('');
  const [orderSavingId, setOrderSavingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!mitra) return;
    setLoading(true);
    setErrorMsg(null);

    const [lotRes, orderRes] = await Promise.all([
      supabase
        .from('lot')
        .select('*')
        .eq('mitra_id', mitra.id)
        .order('dibuat_pada', { ascending: false }),
      supabase
        .from('pesanan')
        .select(
          'id, kode, kuantitas_kg, harga_petani, margin, harga_total, status, tani_konfirmasi_pada, dibuat_pada, lot:lot_id(kode, asal), pengiriman(*), dana(*)'
        )
        .eq('kelompok_tani_id', mitra.id)
        .order('dibuat_pada', { ascending: false }),
    ]);

    if (lotRes.error) {
      setErrorMsg(lotRes.error.message);
    } else {
      setLots((lotRes.data as LotRow[]) || []);
    }

    if (orderRes.error) {
      setErrorMsg(orderRes.error.message);
    } else {
      const normalized = ((orderRes.data as unknown[]) || []).map((row: any) => ({
        ...row,
        lot: Array.isArray(row.lot) ? row.lot[0] ?? null : row.lot ?? null,
        pengiriman: Array.isArray(row.pengiriman) ? row.pengiriman : [],
        dana: Array.isArray(row.dana) ? row.dana[0] ?? null : row.dana ?? null,
      }));
      setOrders(normalized as PesananRow[]);
    }

    setLoading(false);
  }, [mitra]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeLots = lots.filter((l) => l.status === 'aktif');
  const totalStockKg = activeLots.reduce((acc, l) => acc + Number(l.sisa_kg), 0);
  const pendingOrders = orders.filter(
    (o) => o.status === 'DIBUAT' || o.status === 'DITAHAN'
  );
  const waitingFunds = orders
    .filter((o) =>
      ['DITAHAN', 'DIKIRIM', 'DITERIMA', 'SENGKETA'].includes(o.status)
    )
    .reduce((acc, o) => acc + Number(o.harga_petani), 0);
  const releasedFunds = orders
    .filter((o) => o.status === 'DILEPAS')
    .reduce((acc, o) => acc + Number(o.harga_petani), 0);

  const openAddLot = () => {
    setEditingLotId(null);
    setLotForm({ ...EMPTY_LOT_FORM, kode: generateLotCode() });
    setShowLotForm(true);
    setErrorMsg(null);
  };

  const openEditLot = (lot: LotRow) => {
    setEditingLotId(lot.id);
    setLotForm({
      kode: lot.kode,
      asal: lot.asal,
      tanggal_panen: lot.tanggal_panen,
      kadar_air: String(lot.kadar_air),
      kuantitas_kg: String(lot.kuantitas_kg),
      sisa_kg: String(lot.sisa_kg),
      lokasi_gudang: lot.lokasi_gudang,
      jadwal_tersedia: lot.jadwal_tersedia,
      status: lot.status,
    });
    setShowLotForm(true);
    setErrorMsg(null);
  };

  const handleSaveLot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mitra) return;
    setErrorMsg(null);

    const qty = Number(lotForm.kuantitas_kg);
    const rem = lotForm.sisa_kg ? Number(lotForm.sisa_kg) : qty;
    const moisture = Number(lotForm.kadar_air);

    if (
      !lotForm.kode.trim() ||
      !lotForm.asal.trim() ||
      !lotForm.tanggal_panen ||
      !lotForm.lokasi_gudang.trim() ||
      !lotForm.jadwal_tersedia.trim() ||
      !(qty > 0)
    ) {
      setErrorMsg('Lengkapi seluruh data lot dengan angka kuantitas lebih dari 0.');
      return;
    }

    setLotSaving(true);
    const payload = {
      mitra_id: mitra.id,
      kode: lotForm.kode.trim(),
      asal: lotForm.asal.trim(),
      tanggal_panen: lotForm.tanggal_panen,
      kadar_air: moisture,
      kuantitas_kg: qty,
      sisa_kg: rem,
      lokasi_gudang: lotForm.lokasi_gudang.trim(),
      jadwal_tersedia: lotForm.jadwal_tersedia.trim(),
      status: lotForm.status,
    };

    const { error } = editingLotId
      ? await supabase.from('lot').update(payload).eq('id', editingLotId)
      : await supabase.from('lot').insert(payload);

    setLotSaving(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setShowLotForm(false);
    setEditingLotId(null);
    await loadData();
  };

  const handleConfirmAvailability = async (orderId: string) => {
    setOrderSavingId(orderId);
    setErrorMsg(null);
    const { data, error } = await supabase
      .from('pesanan')
      .update({ tani_konfirmasi_pada: new Date().toISOString() })
      .eq('id', orderId)
      .in('status', ['DIBUAT', 'DITAHAN'])
      .is('tani_konfirmasi_pada', null)
      .select('id')
      .maybeSingle();

    setOrderSavingId(null);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    if (!data) {
      setErrorMsg('Pesanan tidak lagi menunggu konfirmasi ketersediaan.');
      return;
    }
    await loadData();
  };

  const handleDispatchOrder = async (e: React.FormEvent, orderId: string) => {
    e.preventDefault();
    const order = orders.find((item) => item.id === orderId);
    if (
      !order ||
      order.status !== 'DITAHAN' ||
      !order.tani_konfirmasi_pada
    ) {
      setErrorMsg(
        'Dana harus ditahan dan ketersediaan dikonfirmasi sebelum pengiriman.'
      );
      return;
    }
    if (!shipDate || !shipCarrier.trim()) {
      setErrorMsg('Tanggal kirim dan nama pengangkut wajib diisi.');
      return;
    }

    setOrderSavingId(orderId);
    setErrorMsg(null);

    const { error: shipErr } = await supabase.from('pengiriman').insert({
      pesanan_id: orderId,
      tanggal_kirim: shipDate,
      pengangkut: shipCarrier.trim(),
      foto_url: shipPhotoUrl.trim() || null,
      status: 'DIKIRIM',
    });

    if (shipErr) {
      setOrderSavingId(null);
      setErrorMsg(shipErr.message);
      return;
    }

    const { data: updatedOrder, error: orderErr } = await supabase
      .from('pesanan')
      .update({ status: 'DIKIRIM' })
      .eq('id', orderId)
      .eq('status', 'DITAHAN')
      .not('tani_konfirmasi_pada', 'is', null)
      .select('id')
      .maybeSingle();

    setOrderSavingId(null);
    if (orderErr) {
      setErrorMsg(orderErr.message);
      return;
    }
    if (!updatedOrder) {
      setErrorMsg('Status pesanan berubah. Muat ulang sebelum mencoba lagi.');
      return;
    }

    setShippingOrderId(null);
    setShipCarrier('');
    setShipPhotoUrl('');
    await loadData();
  };

  const activeSection =
    currentPath === '/tani/lot'
      ? 'lot'
      : currentPath === '/tani/pesanan'
      ? 'pesanan'
      : currentPath === '/tani/dana'
      ? 'dana'
      : 'ringkasan';

  return (
    <DashboardLayout
      currentPath={currentPath}
      navItems={TANI_NAV}
      roleLabel="Kelompok Tani"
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
        <><SkeletonCards label="Memuat data kelompok tani" /><SkeletonTable label="Memuat data kelompok tani…" /></>
      ) : (
        <>
          {activeSection === 'ringkasan' && (
            <div>
              <div className="dash-header-row">
                <div>
                  <h1 className="dash-title">Ringkasan Kelompok Tani</h1>
                  <p className="section-desc">
                    Pantau stok lot jagung, pesanan masuk, dan dana hasil panen.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    onNavigate('/tani/lot');
                    openAddLot();
                  }}
                >
                  <Plus size={16} aria-hidden="true" />
                  Tambah Lot Panen
                </button>
              </div>

              <div className="dash-grid-asymmetric">
                <section className="dash-card-primary">
                  <p className="section-eyebrow" style={{ color: '#FFA000' }}>
                    Stok Lot Aktif
                  </p>
                  <div className="dash-kpi-value" style={{ marginBottom: '6px' }}>
                    {formatNumber(totalStockKg)} kg
                  </div>
                  <p style={{ color: 'rgba(255,255,255,0.88)', fontSize: '0.92rem' }}>
                    Tersedia di {activeLots.length} lot aktif untuk dipesan peternak.
                  </p>
                  <div style={{ marginTop: '16px' }}>
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => onNavigate('/tani/lot')}
                    >
                      Kelola Lot Jagung
                    </button>
                  </div>
                </section>

                <section className="dash-card">
                  <p className="section-eyebrow">Dana Akan Diterima</p>
                  <div className="dash-kpi-value" style={{ marginBottom: '6px' }}>
                    {formatRupiah(waitingFunds)}
                  </div>
                  <p className="section-desc" style={{ fontSize: '0.9rem' }}>
                    Dana sudah dilepas: <strong>{formatRupiah(releasedFunds)}</strong>
                  </p>
                  <div style={{ marginTop: '16px' }}>
                    <button
                      type="button"
                      className="dash-outline-btn"
                      onClick={() => onNavigate('/tani/dana')}
                    >
                      Lihat Rincian Dana
                    </button>
                  </div>
                </section>
              </div>

              <section className="dash-card">
                <div className="dash-header-row" style={{ marginBottom: '14px' }}>
                  <div>
                    <h2 style={{ fontSize: '1.15rem' }}>
                      Pesanan Menunggu Konfirmasi atau Pengiriman
                    </h2>
                    <p className="section-desc" style={{ fontSize: '0.88rem' }}>
                      {pendingOrders.length} pesanan memerlukan tindak lanjut kelompok tani.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="dash-outline-btn"
                    onClick={() => onNavigate('/tani/pesanan')}
                  >
                    Buka Daftar Pesanan
                  </button>
                </div>

                {pendingOrders.length === 0 ? (
                  <div className="dash-empty">
                    Belum ada pesanan yang menunggu konfirmasi atau pengiriman.
                  </div>
                ) : (
                  <div className="dash-table-wrap">
                    <table className="dash-table">
                      <thead>
                        <tr>
                          <th>Kode</th>
                          <th>Lot</th>
                          <th>Kuantitas</th>
                          <th>Harga Petani</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pendingOrders.map((order) => (
                          <tr key={order.id}>
                            <td>
                              <strong>{order.kode}</strong>
                            </td>
                            <td>{order.lot?.kode ?? '-'}</td>
                            <td>{formatNumber(order.kuantitas_kg)} kg</td>
                            <td>{formatRupiah(order.harga_petani)}</td>
                            <td>
                              <span className="dash-status-badge highlight">
                                {order.status}
                              </span>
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

          {activeSection === 'lot' && (
            <div>
              <div className="dash-header-row">
                <div>
                  <h1 className="dash-title">Kelola Lot Jagung</h1>
                  <p className="section-desc">
                    Satu lot mewakili satu batch panen yang dapat dilacak hingga serah terima.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={openAddLot}
                >
                  <Plus size={16} aria-hidden="true" />
                  Tambah Lot
                </button>
              </div>

              {showLotForm && (
                <form
                  onSubmit={handleSaveLot}
                  className="dash-card"
                  style={{ marginBottom: '24px' }}
                >
                  <h2 style={{ fontSize: '1.15rem', marginBottom: '16px' }}>
                    {editingLotId ? 'Edit Lot Jagung' : 'Tambah Lot Jagung Baru'}
                  </h2>

                  <div className="form-grid">
                    <div className="form-row-2">
                      <div className="field-group">
                        <label htmlFor="lot-kode" className="field-label">
                          Kode Lot *
                        </label>
                        <input
                          id="lot-kode"
                          type="text"
                          className="field-input"
                          value={lotForm.kode}
                          onChange={(e) =>
                            setLotForm((f) => ({ ...f, kode: e.target.value }))
                          }
                        />
                      </div>

                      <div className="field-group">
                        <label htmlFor="lot-asal" className="field-label">
                          Asal Desa / Kecamatan *
                        </label>
                        <input
                          id="lot-asal"
                          type="text"
                          className="field-input"
                          placeholder="Contoh: Lolu, Sigi Biromaru"
                          value={lotForm.asal}
                          onChange={(e) =>
                            setLotForm((f) => ({ ...f, asal: e.target.value }))
                          }
                        />
                      </div>
                    </div>

                    <div className="form-row-2">
                      <div className="field-group">
                        <label htmlFor="lot-panen" className="field-label">
                          Tanggal Panen *
                        </label>
                        <input
                          id="lot-panen"
                          type="date"
                          className="field-input"
                          value={lotForm.tanggal_panen}
                          onChange={(e) =>
                            setLotForm((f) => ({
                              ...f,
                              tanggal_panen: e.target.value,
                            }))
                          }
                        />
                      </div>

                      <div className="field-group">
                        <label htmlFor="lot-ka" className="field-label">
                          Kadar Air (%) *
                        </label>
                        <input
                          id="lot-ka"
                          type="number"
                          step="0.1"
                          min="0"
                          max="100"
                          className="field-input"
                          value={lotForm.kadar_air}
                          onChange={(e) =>
                            setLotForm((f) => ({ ...f, kadar_air: e.target.value }))
                          }
                        />
                      </div>
                    </div>

                    <div className="form-row-2">
                      <div className="field-group">
                        <label htmlFor="lot-qty" className="field-label">
                          Kuantitas Total (kg) *
                        </label>
                        <input
                          id="lot-qty"
                          type="number"
                          min="1"
                          className="field-input"
                          value={lotForm.kuantitas_kg}
                          onChange={(e) =>
                            setLotForm((f) => ({
                              ...f,
                              kuantitas_kg: e.target.value,
                              sisa_kg: editingLotId ? f.sisa_kg : e.target.value,
                            }))
                          }
                        />
                      </div>

                      <div className="field-group">
                        <label htmlFor="lot-sisa" className="field-label">
                          Sisa Stok Tersedia (kg) *
                        </label>
                        <input
                          id="lot-sisa"
                          type="number"
                          min="0"
                          className="field-input"
                          value={lotForm.sisa_kg}
                          onChange={(e) =>
                            setLotForm((f) => ({ ...f, sisa_kg: e.target.value }))
                          }
                        />
                      </div>
                    </div>

                    <div className="form-row-2">
                      <div className="field-group">
                        <label htmlFor="lot-gudang" className="field-label">
                          Lokasi Gudang *
                        </label>
                        <input
                          id="lot-gudang"
                          type="text"
                          className="field-input"
                          placeholder="Contoh: Gudang Biromaru"
                          value={lotForm.lokasi_gudang}
                          onChange={(e) =>
                            setLotForm((f) => ({
                              ...f,
                              lokasi_gudang: e.target.value,
                            }))
                          }
                        />
                      </div>

                      <div className="field-group">
                        <label htmlFor="lot-jadwal" className="field-label">
                          Jadwal Tersedia *
                        </label>
                        <input
                          id="lot-jadwal"
                          type="text"
                          className="field-input"
                          placeholder="Contoh: Minggu ke-3 Desember 2026"
                          value={lotForm.jadwal_tersedia}
                          onChange={(e) =>
                            setLotForm((f) => ({
                              ...f,
                              jadwal_tersedia: e.target.value,
                            }))
                          }
                        />
                      </div>
                    </div>

                    <div className="field-group" style={{ maxWidth: '220px' }}>
                      <label htmlFor="lot-status" className="field-label">
                        Status Lot
                      </label>
                      <select
                        id="lot-status"
                        className="field-input"
                        value={lotForm.status}
                        onChange={(e) =>
                          setLotForm((f) => ({
                            ...f,
                            status: e.target.value as 'aktif' | 'habis',
                          }))
                        }
                      >
                        <option value="aktif">Aktif</option>
                        <option value="habis">Habis</option>
                      </select>
                    </div>

                    <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                      <button
                        type="submit"
                        className="btn-primary"
                        disabled={lotSaving}
                      >
                        {lotSaving ? <BusyLabel text="Menyimpan lot…" /> : 'Simpan Lot'}
                      </button>
                      <button
                        type="button"
                        className="dash-outline-btn"
                        onClick={() => setShowLotForm(false)}
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {lots.length === 0 ? (
                <div className="dash-empty">
                  Belum ada lot terdaftar. Tambahkan lot panen pertama Anda.
                </div>
              ) : (
                <div className="dash-card">
                  <div className="dash-table-wrap">
                    <table className="dash-table">
                      <thead>
                        <tr>
                          <th>Kode & Asal</th>
                          <th>Panen & KA</th>
                          <th>Stok</th>
                          <th>Gudang & Jadwal</th>
                          <th>Status</th>
                          <th>Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {lots.map((lot) => (
                          <tr key={lot.id}>
                            <td>
                              <strong>{lot.kode}</strong>
                              <div className="field-hint">{lot.asal}</div>
                            </td>
                            <td>
                              <div>{formatDate(lot.tanggal_panen)}</div>
                              <div className="field-hint" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                <Droplets size={13} aria-hidden="true" />
                                KA {lot.kadar_air}%
                              </div>
                            </td>
                            <td>
                              <strong>{formatNumber(lot.sisa_kg)} kg</strong>
                              <div className="field-hint">
                                dari {formatNumber(lot.kuantitas_kg)} kg
                              </div>
                            </td>
                            <td>
                              <div>{lot.lokasi_gudang}</div>
                              <div className="field-hint">{lot.jadwal_tersedia}</div>
                            </td>
                            <td>
                              <span
                                className={`dash-status-badge ${
                                  lot.status === 'aktif' ? 'accent' : ''
                                }`}
                              >
                                {lot.status}
                              </span>
                            </td>
                            <td>
                              <button
                                type="button"
                                className="dash-outline-btn"
                                onClick={() => openEditLot(lot)}
                              >
                                <Edit3 size={14} aria-hidden="true" />
                                Edit
                              </button>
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

          {activeSection === 'pesanan' && (
            <div>
              <div className="dash-header-row">
                <div>
                  <h1 className="dash-title">Pesanan Masuk</h1>
                  <p className="section-desc">
                    Konfirmasi ketersediaan lot dan catat pengiriman sesuai alur dana.
                  </p>
                </div>
              </div>

              {orders.length === 0 ? (
                <div className="dash-empty">
                  Belum ada pesanan masuk untuk kelompok tani Anda.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {orders.map((order) => (
                    <article key={order.id} className="dash-card">
                      <div className="dash-header-row" style={{ marginBottom: '12px' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                            <strong style={{ fontSize: '1.05rem' }}>{order.kode}</strong>
                            <span className="dash-status-badge highlight">
                              {order.status}
                            </span>
                          </div>
                          <p className="field-hint" style={{ marginTop: '4px' }}>
                            Lot: {order.lot?.kode ?? '-'} ({order.lot?.asal ?? '-'}) •{' '}
                            {formatNumber(order.kuantitas_kg)} kg •{' '}
                            {formatDate(order.dibuat_pada)}
                          </p>
                        </div>

                        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                          {['DIBUAT', 'DITAHAN'].includes(order.status) &&
                            !order.tani_konfirmasi_pada && (
                            <button
                              type="button"
                              className="btn-primary"
                              disabled={orderSavingId === order.id}
                              onClick={() => handleConfirmAvailability(order.id)}
                            >
                              {orderSavingId === order.id
                                ? 'Memproses...'
                                : 'Konfirmasi Ketersediaan'}
                            </button>
                          )}

                          {order.status === 'DITAHAN' &&
                            order.tani_konfirmasi_pada && (
                            <button
                              type="button"
                              className="btn-primary"
                              onClick={() => {
                                setShippingOrderId(order.id);
                                setErrorMsg(null);
                              }}
                            >
                              <Truck size={15} aria-hidden="true" />
                              Input Pengiriman
                            </button>
                          )}
                        </div>
                      </div>
                      {order.tani_konfirmasi_pada && (
                        <p className="field-hint">
                          Ketersediaan dikonfirmasi {formatDate(order.tani_konfirmasi_pada)}.
                        </p>
                      )}

                      <div className="dash-price-triple">
                        <span>
                          Harga petani: <strong>{formatRupiah(order.harga_petani)}</strong>
                        </span>
                        <span>
                          Margin (maks 5%): <strong>{formatRupiah(order.margin)}</strong>
                        </span>
                        <span>
                          Harga total: <strong>{formatRupiah(order.harga_total)}</strong>
                        </span>
                      </div>

                      {order.pengiriman.length > 0 && (
                        <div
                          style={{
                            marginTop: '12px',
                            paddingTop: '12px',
                            borderTop: '1px solid var(--border-color)',
                            fontSize: '0.88rem',
                          }}
                        >
                          {order.pengiriman.map((p) => (
                            <div key={p.id}>
                              Pengiriman: <strong>{p.pengangkut}</strong> •{' '}
                              {formatDate(p.tanggal_kirim)} ({p.status})
                              {p.foto_url ? ` • Foto: ${p.foto_url}` : ''}
                            </div>
                          ))}
                        </div>
                      )}

                      {shippingOrderId === order.id && (
                        <form
                          onSubmit={(e) => handleDispatchOrder(e, order.id)}
                          style={{
                            marginTop: '16px',
                            paddingTop: '16px',
                            borderTop: '1px solid var(--border-color)',
                          }}
                        >
                          <div className="form-grid">
                            <div className="form-row-2">
                              <div className="field-group">
                                <label className="field-label">Tanggal Kirim *</label>
                                <input
                                  type="date"
                                  className="field-input"
                                  value={shipDate}
                                  onChange={(e) => setShipDate(e.target.value)}
                                />
                              </div>
                              <div className="field-group">
                                <label className="field-label">Pengangkut *</label>
                                <input
                                  type="text"
                                  className="field-input"
                                  placeholder="Contoh: Truk Sigi / Sopir Rahman"
                                  value={shipCarrier}
                                  onChange={(e) => setShipCarrier(e.target.value)}
                                />
                              </div>
                            </div>
                            <div className="field-group">
                              <label className="field-label">
                                Tautan / Nama Foto Muat (opsional)
                              </label>
                              <input
                                type="text"
                                className="field-input"
                                placeholder="https://... atau nama berkas foto"
                                value={shipPhotoUrl}
                                onChange={(e) => setShipPhotoUrl(e.target.value)}
                              />
                            </div>
                            <div style={{ display: 'flex', gap: '10px' }}>
                              <button
                                type="submit"
                                className="btn-primary"
                                disabled={orderSavingId === order.id}
                              >
                                {orderSavingId === order.id
                                  ? 'Menyimpan...'
                                  : 'Tandai Terkirim'}
                              </button>
                              <button
                                type="button"
                                className="dash-outline-btn"
                                onClick={() => setShippingOrderId(null)}
                              >
                                Batal
                              </button>
                            </div>
                          </div>
                        </form>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeSection === 'dana' && (
            <div>
              <div className="dash-header-row">
                <div>
                  <h1 className="dash-title">Dana & Riwayat Margin</h1>
                  <p className="section-desc">
                    Setiap pesanan menampilkan harga petani, margin Saudagro maksimal 5%, dan harga total secara terpisah.
                  </p>
                </div>
              </div>

              <div className="dash-grid-asymmetric">
                <div className="dash-card-primary">
                  <p className="section-eyebrow" style={{ color: '#FFA000' }}>
                    Dana Sudah Diterima (Dilepas)
                  </p>
                  <div className="dash-kpi-value">{formatRupiah(releasedFunds)}</div>
                </div>

                <div className="dash-card">
                  <p className="section-eyebrow">Dana Menunggu Rilis</p>
                  <div className="dash-kpi-value">{formatRupiah(waitingFunds)}</div>
                </div>
              </div>

              <div className="dash-card">
                <h2 style={{ fontSize: '1.15rem', marginBottom: '14px' }}>
                  Riwayat Margin per Pesanan
                </h2>
                {orders.length === 0 ? (
                  <div className="dash-empty">Belum ada riwayat transaksi.</div>
                ) : (
                  <div className="dash-table-wrap">
                    <table className="dash-table">
                      <thead>
                        <tr>
                          <th>Kode Pesanan</th>
                          <th>Harga Petani</th>
                          <th>Margin (maks 5%)</th>
                          <th>Harga Total</th>
                          <th>Status Dana</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.map((order) => (
                          <tr key={order.id}>
                            <td>
                              <strong>{order.kode}</strong>
                              <div className="field-hint">
                                {formatNumber(order.kuantitas_kg)} kg
                              </div>
                            </td>
                            <td>{formatRupiah(order.harga_petani)}</td>
                            <td>{formatRupiah(order.margin)}</td>
                            <td>
                              <strong>{formatRupiah(order.harga_total)}</strong>
                            </td>
                            <td>
                              <span className="dash-status-badge">
                                {order.dana?.status ?? order.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  );
};
