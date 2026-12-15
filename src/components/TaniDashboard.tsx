import React, { useCallback, useEffect, useState } from 'react';
import { Droplets, Edit3, Plus, Truck } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { formatDate, formatNumber, formatRupiah } from '../lib/format';
import { DashboardLayout, DashboardNavItem } from './DashboardLayout';
import {
  ConfirmDialog,
  ConfirmState,
  DashAlert,
  DataToolbar,
  downloadCsv,
  EmptyState,
  KpiCard,
  NextStepPanel,
  StatusBadge,
  useDashToast,
} from './DashKit';
import {
  labelStatus,
  langkahPetani,
  rilisDanaPada,
  tanggalDanJarak,
  sapaanTanggal,
} from '../lib/dashflow';
import { BusyLabel, DashboardSkeleton } from './Loading';
import { CompareBars, StatusDonut, countByStatus } from './DashCharts';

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

interface SerahTerimaRow {
  id: string;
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
  serah_terima: SerahTerimaRow | null;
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
  const { showToast, toastNode } = useDashToast();
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [lotQuery, setLotQuery] = useState('');
  const [lotStatus, setLotStatus] = useState('semua');
  const [lotSort, setLotSort] = useState('sisa');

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
          'id, kode, kuantitas_kg, harga_petani, margin, harga_total, status, tani_konfirmasi_pada, dibuat_pada, lot:lot_id(kode, asal), pengiriman(*), serah_terima(*), dana(*)'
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
  // Sumbu grafik dana dalam satuan jt dengan tick bulat: 0, 10 jt, 20 jt, 30 jt, dst.
  const danaMaxJt = Math.max(10, Math.ceil(Math.max(waitingFunds, releasedFunds) / 10000000) * 10);
  const danaTicks = Array.from({ length: danaMaxJt / 10 + 1 }, (_, i) => i * 10000000);

  const openAddLot = () => {
    setEditingLotId(null);
    setLotForm({ ...EMPTY_LOT_FORM, kode: generateLotCode() });
    setShowLotForm(true);
    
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
    
  };

  const handleSaveLot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mitra) return;
    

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
      showToast('gagal', 'Lengkapi seluruh data lot dengan angka kuantitas lebih dari 0.');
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
      showToast('gagal', error.message);
      return;
    }

    setShowLotForm(false);
    setEditingLotId(null);
    showToast(
      'berhasil',
      editingLotId
        ? `Lot ${payload.kode} diperbarui.`
        : `Lot ${payload.kode} terdaftar dan siap dipesan peternak.`
    );
    await loadData();
  };

  const handleConfirmAvailability = async (orderId: string) => {
    setOrderSavingId(orderId);
    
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
      showToast('gagal', error.message);
      return;
    }
    if (!data) {
      showToast('gagal', 'Pesanan tidak lagi menunggu konfirmasi ketersediaan.');
      return;
    }
    setConfirm(null);
    showToast('berhasil', 'Ketersediaan lot terkonfirmasi. Pesanan siap lanjut.');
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
      showToast('gagal', 
        'Dana harus ditahan dan ketersediaan dikonfirmasi sebelum pengiriman.'
      );
      return;
    }
    if (!shipDate || !shipCarrier.trim()) {
      showToast('gagal', 'Tanggal kirim dan nama pengangkut wajib diisi.');
      return;
    }

    setOrderSavingId(orderId);
    

    const { error: shipErr } = await supabase.from('pengiriman').insert({
      pesanan_id: orderId,
      tanggal_kirim: shipDate,
      pengangkut: shipCarrier.trim(),
      foto_url: shipPhotoUrl.trim() || null,
      status: 'DIKIRIM',
    });

    if (shipErr) {
      setOrderSavingId(null);
      showToast('gagal', shipErr.message);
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
      showToast('gagal', orderErr.message);
      return;
    }
    if (!updatedOrder) {
      showToast('gagal', 'Status pesanan berubah. Muat ulang sebelum mencoba lagi.');
      return;
    }

    setShippingOrderId(null);
    setShipCarrier('');
    setShipPhotoUrl('');
    setConfirm(null);
    showToast(
      'berhasil',
      `Pesanan ${order.kode} tercatat terkirim. Peternak tinggal konfirmasi terima.`
    );
    await loadData();
  };

  const langkah = langkahPetani(
    orders.map((o) => ({
      kode: o.kode,
      status: o.status,
      kuantitasKg: Number(o.kuantitas_kg),
      hargaPetani: Number(o.harga_petani),
      taniKonfirmasiPada: o.tani_konfirmasi_pada,
      danaStatus: o.dana?.status ?? null,
      serahTerimaPada: o.serah_terima?.tanggal ?? null,
    })),
    lots.map((l) => ({ kode: l.kode, status: l.status, sisaKg: Number(l.sisa_kg) }))
  );
  const hariIni = sapaanTanggal();

  const lotTampil = lots
    .filter((l) => lotStatus === 'semua' || l.status === lotStatus)
    .filter((l) => {
      const q = lotQuery.trim().toLowerCase();
      return !q || `${l.kode} ${l.asal} ${l.lokasi_gudang}`.toLowerCase().includes(q);
    })
    .sort((a, b) =>
      lotSort === 'panen'
        ? b.tanggal_panen.localeCompare(a.tanggal_panen)
        : lotSort === 'kode'
        ? a.kode.localeCompare(b.kode)
        : Number(b.sisa_kg) - Number(a.sisa_kg)
    );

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
      navItems={TANI_NAV.map((i) => (i.path === '/tani/pesanan' ? { ...i, badge: pendingOrders.length } : i))}
      roleLabel="Kelompok Tani"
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
        busy={orderSavingId !== null}
        onTutup={() => setConfirm(null)}
      />

      {loading ? (
        <DashboardSkeleton label="Menyiapkan lot, pesanan, dan dana kelompok Anda…" />
      ) : (
        <>
          {activeSection === 'ringkasan' && (
            <div>
              <div className="dash-hello">
                <p className="dash-hello-date">{hariIni}</p>
                <h1 className="dash-title">
                  Halo{mitra ? `, ${mitra.nama}` : ''}
                </h1>
                <p className="section-desc">
                  Ini keadaan lot, pesanan, dan dana kelompok Anda hari ini.
                </p>
              </div>

              <div className="dash-kpi-row">
                <KpiCard
                  label="Stok siap dipesan"
                  nilai={`${formatNumber(totalStockKg)} kg`}
                  konteks={activeLots.length > 0 ? `Di ${activeLots.length} lot aktif, tampil di katalog peternak` : 'Belum ada lot aktif'}
                  nada={activeLots.length > 0 ? 'baik' : 'perhatian'}
                  labelAksi="Tambah lot panen"
                  onAksi={() => { onNavigate('/tani/lot'); openAddLot(); }}
                />
                <KpiCard
                  label="Pesanan menunggu Anda"
                  nilai={`${pendingOrders.length}`}
                  konteks="Perlu konfirmasi ketersediaan atau pengiriman"
                  nada={pendingOrders.length > 0 ? 'perhatian' : 'baik'}
                  labelAksi="Buka pesanan masuk"
                  onAksi={() => onNavigate('/tani/pesanan')}
                />
                <KpiCard
                  label="Dana menunggu rilis"
                  nilai={formatRupiah(waitingFunds)}
                  konteks="Rilis 3 hari setelah serah terima tercatat"
                  labelAksi="Rincian dana"
                  onAksi={() => onNavigate('/tani/dana')}
                />
                <KpiCard
                  label="Dana sudah dilepas"
                  nilai={formatRupiah(releasedFunds)}
                  konteks={`Dari ${orders.length} pesanan tercatat`}
                  nada="baik"
                  labelAksi="Dana dan margin"
                  onAksi={() => onNavigate('/tani/dana')}
                />
              </div>

              <div className="dash-summary-grid">
                <NextStepPanel langkah={langkah} onNavigate={onNavigate} />
                <StatusDonut data={countByStatus(orders)} judul="Pesanan per status" />
              </div>

              <div className="dash-summary-grid dash-summary-grid-single">
                <CompareBars
                  judul="Dana menunggu vs sudah dilepas"
                  satuan="rupiah"
                  formatNilai={(n) => formatRupiah(n)}
                  formatSumbu={(n) => (n === 0 ? '0' : `${(n / 1000000).toLocaleString('id-ID', { maximumFractionDigits: 0 })} jt`)}
                  ticksSumbu={danaTicks}
                  domainSumbu={[0, danaMaxJt * 1000000]}
                  data={[
                    { label: 'Menunggu rilis', nilai: waitingFunds },
                    { label: 'Sudah dilepas', nilai: releasedFunds },
                  ]}
                />
              </div>

              <section>
                <div className="dash-header-row" style={{ marginBottom: '14px' }}>
                  <div>
                    <h2 className="dash-section-title">Pesanan yang menunggu Anda</h2>
                    <p className="section-desc" style={{ fontSize: '0.9rem' }}>
                      {pendingOrders.length === 0
                        ? 'Tidak ada pesanan yang menunggu konfirmasi atau pengiriman.'
                        : `${pendingOrders.length} pesanan perlu konfirmasi ketersediaan atau pengiriman.`}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="dash-outline-btn"
                    onClick={() => onNavigate('/tani/pesanan')}
                  >
                    Semua pesanan
                  </button>
                </div>

                {pendingOrders.length === 0 ? (
                  <EmptyState
                    judul="Tidak ada pesanan menunggu"
                    isi="Pesanan baru dari peternak akan muncul di sini dan jadi langkah berikutnya Anda."
                    labelAksi="Lihat semua pesanan"
                    onAksi={() => onNavigate('/tani/pesanan')}
                  />
                ) : (
                  <div className="dash-list">
                    {pendingOrders.map((order) => (
                      <article key={order.id} className="dash-row-card">
                        <div className="dash-row-top">
                          <span className="dash-row-code">{order.kode}</span>
                          <StatusBadge status={order.status} />
                        </div>
                        <p className="dash-row-meta">
                          Lot {order.lot?.kode ?? '-'} •{' '}
                          {formatNumber(order.kuantitas_kg)} kg • bagian kelompok
                          Anda {formatRupiah(order.harga_petani)} •{' '}
                          {order.tani_konfirmasi_pada
                            ? 'ketersediaan sudah dikonfirmasi, tinggal kirim'
                            : 'menunggu konfirmasi ketersediaan'}
                        </p>
                        <div className="dash-row-actions">
                          <button
                            type="button"
                            className="btn-primary"
                            onClick={() => onNavigate('/tani/pesanan')}
                          >
                            {order.tani_konfirmasi_pada
                              ? 'Catat pengiriman'
                              : 'Konfirmasi ketersediaan'}
                          </button>
                        </div>
                      </article>
                    ))}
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
                <EmptyState
                  judul="Belum ada lot terdaftar"
                  isi="Peternak hanya bisa memesan dari lot yang terdaftar. Tambahkan batch panen pertama lengkap dengan kadar air dan gudangnya."
                  labelAksi="Tambah lot pertama"
                  onAksi={openAddLot}
                />
              ) : (
                <div className="dash-card">
                  <DataToolbar
                    query={lotQuery} onQuery={setLotQuery} placeholder="Cari kode, asal, gudang…"
                    status={lotStatus} onStatus={setLotStatus}
                    statusOptions={[
                      { value: 'semua', label: 'Semua status' },
                      { value: 'aktif', label: 'Aktif' },
                      { value: 'habis', label: 'Habis' },
                    ]}
                    sort={lotSort} onSort={setLotSort}
                    sortOptions={[
                      { value: 'sisa', label: 'Sisa terbanyak' },
                      { value: 'panen', label: 'Panen terbaru' },
                      { value: 'kode', label: 'Kode A-Z' },
                    ]}
                    jumlahTampil={lotTampil.length}
                    jumlahTotal={lots.length}
                    onExport={() => downloadCsv('lot-jagung.csv',
                      ['Kode', 'Asal', 'Tanggal panen', 'Kadar air %', 'Sisa kg', 'Total kg', 'Gudang', 'Status'],
                      lotTampil.map((l) => [l.kode, l.asal, l.tanggal_panen, l.kadar_air, l.sisa_kg, l.kuantitas_kg, l.lokasi_gudang, labelStatus(l.status)]))}
                  />
                  {lotTampil.length === 0 && (
                    <EmptyState judul="Tidak ada lot yang cocok" isi="Ubah kata pencarian atau saringan status untuk melihat lot lain." />
                  )}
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
                        {lotTampil.map((lot) => (
                          <tr key={lot.id}>
                            <td data-label="Kode & Asal">
                              <strong>{lot.kode}</strong>
                              <div className="field-hint">{lot.asal}</div>
                            </td>
                            <td data-label="Panen & KA">
                              <div>{formatDate(lot.tanggal_panen)}</div>
                              <div className="field-hint" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                <Droplets size={13} aria-hidden="true" />
                                KA {lot.kadar_air}%
                              </div>
                            </td>
                            <td data-label="Stok">
                              <strong>{formatNumber(lot.sisa_kg)} kg</strong>
                              <div className="field-hint">
                                dari {formatNumber(lot.kuantitas_kg)} kg
                              </div>
                            </td>
                            <td data-label="Gudang & Jadwal">
                              <div>{lot.lokasi_gudang}</div>
                              <div className="field-hint">{lot.jadwal_tersedia}</div>
                            </td>
                            <td data-label="Status">
                              <StatusBadge status={lot.status} />
                            </td>
                            <td data-label="Aksi">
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
                <EmptyState
                  judul="Belum ada pesanan masuk"
                  isi="Bila peternak memesan lot Anda, pesanannya muncul di sini untuk dikonfirmasi lalu dikirim."
                  labelAksi="Periksa lot aktif"
                  onAksi={() => onNavigate('/tani/lot')}
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {orders.map((order) => (
                    <article key={order.id} className="dash-card">
                      <div className="dash-header-row" style={{ marginBottom: '12px' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                            <strong style={{ fontSize: '1.05rem' }}>{order.kode}</strong>
                            <StatusBadge status={order.status} />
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
                              onClick={() =>
                                setConfirm({
                                  judul: `Konfirmasi pesanan ${order.kode}?`,
                                  isi: (
                                    <>
                                      <p>
                                        Anda menyatakan lot{' '}
                                        <strong>{order.lot?.kode ?? '-'}</strong>{' '}
                                        tersedia sebanyak{' '}
                                        <strong>
                                          {formatNumber(order.kuantitas_kg)} kg
                                        </strong>{' '}
                                        untuk pesanan ini.
                                      </p>
                                      <div className="dash-dialog-summary">
                                        <div>
                                          <span>Bagian kelompok Anda</span>
                                          <strong>
                                            {formatRupiah(order.harga_petani)}
                                          </strong>
                                        </div>
                                        <div>
                                          <span>Status dana</span>
                                          <strong>
                                            {labelStatus(order.dana?.status ?? order.status)}
                                          </strong>
                                        </div>
                                      </div>
                                      <p>
                                        Sesudah ini pesanan lanjut ke pengiriman
                                        begitu dana tercatat ditahan.
                                      </p>
                                    </>
                                  ),
                                  labelKonfirmasi: 'Ya, lot tersedia',
                                  onKonfirmasi: () =>
                                    handleConfirmAvailability(order.id),
                                })
                              }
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
                              {formatDate(p.tanggal_kirim)} ({labelStatus(p.status)})
                              {p.foto_url ? ` • Foto: ${p.foto_url}` : ''}
                            </div>
                          ))}
                        </div>
                      )}

                      {shippingOrderId === order.id && (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (!shipDate || !shipCarrier.trim()) {
                              showToast(
                                'gagal',
                                'Tanggal kirim dan nama pengangkut wajib diisi.'
                              );
                              return;
                            }
                            setConfirm({
                              judul: `Tandai ${order.kode} terkirim?`,
                              isi: (
                                <>
                                  <p>
                                    Pengiriman{' '}
                                    <strong>
                                      {formatNumber(order.kuantitas_kg)} kg
                                    </strong>{' '}
                                    dicatat dan status pesanan berubah jadi
                                    sedang dikirim.
                                  </p>
                                  <div className="dash-dialog-summary">
                                    <div>
                                      <span>Tanggal kirim</span>
                                      <strong>{formatDate(shipDate)}</strong>
                                    </div>
                                    <div>
                                      <span>Pengangkut</span>
                                      <strong>{shipCarrier.trim()}</strong>
                                    </div>
                                    <div>
                                      <span>Dana ditahan</span>
                                      <strong>
                                        {formatRupiah(order.harga_total)}
                                      </strong>
                                    </div>
                                  </div>
                                  <p>
                                    Dana rilis ke kelompok Anda setelah
                                    peternak konfirmasi terima, atau otomatis
                                    3 hari setelah serah terima tercatat.
                                  </p>
                                </>
                              ),
                              labelKonfirmasi: 'Ya, tandai terkirim',
                              onKonfirmasi: () =>
                                handleDispatchOrder(
                                  { preventDefault: () => {} } as React.FormEvent,
                                  order.id
                                ),
                            });
                          }}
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
                  <h1 className="dash-title">Dana kelompok Anda</h1>
                  <p className="section-desc">
                    Kapan dana rilis dan berapa, per pesanan. Harga petani,
                    margin Saudagro maksimal 5%, dan harga total selalu tampil
                    terpisah.
                  </p>
                </div>
              </div>

              <div className="dash-facts">
                <section className="dash-card-primary">
                  <p className="dash-fact-label">Menunggu rilis</p>
                  <div className="dash-fact-value">{formatRupiah(waitingFunds)}</div>
                  <p className="dash-fact-context">
                    {(() => {
                      const berikut = orders
                        .filter(
                          (o) =>
                            o.dana?.status === 'DITAHAN' &&
                            ['DIKIRIM', 'DITERIMA'].includes(o.status) &&
                            o.serah_terima?.tanggal
                        )
                        .map((o) => ({
                          o,
                          pada: rilisDanaPada(o.serah_terima!.tanggal)!,
                        }))
                        .sort((a, b) => a.pada.localeCompare(b.pada))[0];
                      return berikut
                        ? `Rilis terdekat: ${formatRupiah(berikut.o.harga_petani)} dari ${berikut.o.kode}, ${tanggalDanJarak(berikut.pada)} (3 hari setelah serah terima).`
                        : waitingFunds > 0
                        ? 'Dana masih ditahan sampai pengiriman dan serah terima tercatat, atau sampai sengketa diputus.'
                        : 'Tidak ada dana yang sedang ditahan.';
                    })()}
                  </p>
                </section>

                <section className="dash-card">
                  <p className="dash-fact-label">Sudah diterima</p>
                  <div className="dash-fact-value">{formatRupiah(releasedFunds)}</div>
                  <p className="dash-fact-context">
                    Total bagian kelompok Anda dari pesanan yang dananya sudah
                    dilepas.
                  </p>
                </section>
              </div>

              <section className="dash-card">
                <h2 className="dash-section-title" style={{ marginBottom: '14px' }}>
                  Rincian per pesanan
                </h2>
                {orders.length === 0 ? (
                  <EmptyState
                    judul="Belum ada transaksi"
                    isi="Rincian dana muncul setelah pesanan pertama masuk dan dananya tercatat."
                  />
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
                          <th>Perkiraan Rilis</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.map((order) => {
                          const rilis =
                            order.dana?.status === 'DITAHAN' &&
                            order.serah_terima?.tanggal
                              ? rilisDanaPada(order.serah_terima.tanggal)
                              : null;
                          return (
                            <tr key={order.id}>
                              <td data-label="Kode Pesanan">
                                <strong>{order.kode}</strong>
                                <div className="field-hint">
                                  {formatNumber(order.kuantitas_kg)} kg
                                </div>
                              </td>
                              <td data-label="Harga Petani">{formatRupiah(order.harga_petani)}</td>
                              <td data-label="Margin (maks 5%)">{formatRupiah(order.margin)}</td>
                              <td data-label="Harga Total">
                                <strong>{formatRupiah(order.harga_total)}</strong>
                              </td>
                              <td data-label="Status Dana">
                                <StatusBadge
                                  status={order.dana?.status ?? order.status}
                                />
                              </td>
                              <td data-label="Perkiraan Rilis">
                                {order.status === 'SENGKETA'
                                  ? 'Menunggu putusan sengketa'
                                  : rilis
                                  ? tanggalDanJarak(rilis)
                                  : order.dana?.status === 'DILEPAS'
                                  ? 'Sudah rilis'
                                  : 'Setelah serah terima'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  );
};
