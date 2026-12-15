import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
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
import { DashboardLayout, PETERNAK_NAV } from './DashboardLayout';
import {
  ConfirmDialog,
  ConfirmState,
  DashAlert,
  downloadCsv,
  EmptyState,
  PapanAngka,
  NextStepPanel,
  StatusBadge,
  useDashToast,
} from './DashKit';
import { labelStatus, langkahPeternak, sapaanTanggal } from '../lib/dashflow';
import { beritaTransfer, statusPembayaran, validasiBuktiTransfer } from '../lib/pembayaran';
import { ADMIN_WA_NUMBER } from '../lib/core';
import { BusyLabel, DashboardSkeleton } from './Loading';
import { PapanStatus, countByStatus } from './DashCharts';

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
  status: string;
  tanggal: string;
  bukti_nama: string | null;
  bukti_url: string | null;
  bank_asal: string | null;
  nama_pengirim: string | null;
  tanggal_transfer: string | null;
  bukti_dicatat_pada: string | null;
  diverifikasi_pada: string | null;
  catatan_verifikasi: string | null;
}

interface AuditRow {
  id: string;
  pesanan_id: string;
  aksi: string;
  oleh_nama: string;
  catatan: string | null;
  dibuat_pada: string;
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
  const [katalogSort, setKatalogSort] = useState('sisa');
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
  const [audit, setAudit] = useState<AuditRow[]>([]);
  // Formulir bukti transfer manual
  const [buktiJumlah, setBuktiJumlah] = useState('');
  const [buktiBank, setBuktiBank] = useState('');
  const [buktiPengirim, setBuktiPengirim] = useState('');
  const [buktiTanggal, setBuktiTanggal] = useState(() => new Date().toISOString().slice(0, 10));
  const [buktiNama, setBuktiNama] = useState('');
  const [buktiUrl, setBuktiUrl] = useState('');
  const [buktiSaving, setBuktiSaving] = useState(false);
  const { showToast, toastNode } = useDashToast();
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [dialogBusy, setDialogBusy] = useState(false);

  const loadData = useCallback(async () => {
    if (!mitra) return;
    setLoading(true);
    setErrorMsg(null);

    const [komRes, lotRes, orderRes, refRes, auditRes] = await Promise.all([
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
      supabase
        .from('pembayaran_audit')
        .select('*')
        .order('dibuat_pada', { ascending: false }),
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

    if (!auditRes.error) setAudit((auditRes.data as AuditRow[]) || []);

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
    }).sort((a, b) =>
      katalogSort === 'ka'
        ? Number(a.kadar_air) - Number(b.kadar_air)
        : katalogSort === 'kode'
        ? a.kode.localeCompare(b.kode)
        : Number(b.sisa_kg) - Number(a.sisa_kg)
    );
  }, [lots, filterLokasi, filterMaxHarga, filterKadarAir, filterJadwal, refTotalPerKg, katalogSort]);

  const handleSaveKomitmen = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mitra) return;
    
    const vol = Number(komVolume);
    if (!(vol > 0) || !komJadwal.trim() || !komMutu.trim()) {
      showToast('gagal', 'Volume (lebih dari 0), jadwal, dan spesifikasi mutu wajib diisi.');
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
      showToast('gagal', error.message);
      return;
    }

    setKomVolume('');
    setKomJadwal('');
    setShowKomitmenForm(false);
    showToast(
      'berhasil',
      `Komitmen ${formatNumber(vol)} kg tercatat. Admin dan kelompok tani bisa menyiapkan pasokannya.`
    );
    await loadData();
  };

  const handleCancelKomitmen = async (id: string) => {
    
    const { error } = await supabase
      .from('komitmen')
      .update({ status: 'batal' })
      .eq('id', id);
    if (error) {
      showToast('gagal', error.message);
      return;
    }
    setConfirm(null);
    showToast('berhasil', 'Komitmen dibatalkan.');
    await loadData();
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mitra || !orderingLot) return;
    

    const qty = Number(orderQtyKg);
    if (!(qty > 0) || qty > Number(orderingLot.sisa_kg)) {
      showToast('gagal', 
        `Kuantitas harus antara 1 kg dan ${formatNumber(orderingLot.sisa_kg)} kg.`
      );
      return;
    }

    if (!latestRefPrice || !(refFarmerPerKg > 0)) {
      showToast('gagal', 'Harga referensi belum ditetapkan oleh admin.');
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
      showToast('gagal', orderErr?.message || 'Gagal membuat pesanan.');
      return;
    }

    setOrderCreating(false);
    setConfirm(null);
    showToast(
      'berhasil',
      `Pesanan ${orderCode} dibuat. Transfer lalu unggah buktinya agar admin bisa memverifikasi dan dana ditahan.`
    );
    setOrderingLot(null);
    setOrderQtyKg('');
    setOrderKomitmenId('');
    await loadData();
    onNavigate(`/peternak/pesanan/${createdOrder.id}`);
  };

  const handleKirimBukti = async (order: PesananRow) => {
    if (!mitra) return;
    if (order.status !== 'DIBUAT') {
      showToast('gagal', 'Bukti transfer hanya dapat dicatat untuk pesanan yang baru dibuat.');
      return;
    }
    const masalah = validasiBuktiTransfer({
      jumlahTransfer: Number(buktiJumlah),
      jumlahSeharusnya: Number(order.harga_total),
      bankAsal: buktiBank,
      namaPengirim: buktiPengirim,
      tanggalTransfer: buktiTanggal,
      buktiNama,
      buktiUrl,
    });
    if (masalah) {
      showToast('gagal', masalah);
      return;
    }
    setBuktiSaving(true);
    const sekarang = new Date().toISOString();
    const payload = {
      pesanan_id: order.id,
      jumlah: Number(order.harga_total),
      status: 'MENUNGGU_VERIFIKASI',
      bukti_nama: buktiNama.trim() || null,
      bukti_url: buktiUrl.trim() || null,
      bank_asal: buktiBank.trim(),
      nama_pengirim: buktiPengirim.trim(),
      tanggal_transfer: buktiTanggal,
      bukti_dicatat_pada: sekarang,
      bukti_dicatat_oleh: mitra.id,
      diverifikasi_oleh: null,
      diverifikasi_pada: null,
      catatan_verifikasi: null,
    };
    const danaResult = order.dana
      ? await supabase
          .from('dana')
          .update(payload)
          .eq('id', order.dana.id)
          .eq('status', 'BUKTI_DITOLAK')
          .select('id')
          .maybeSingle()
      : await supabase.from('dana').insert(payload).select('id').single();
    if (danaResult.error || !danaResult.data) {
      setBuktiSaving(false);
      showToast('gagal', danaResult.error?.message || 'Bukti tidak dapat dicatat. Muat ulang sebelum mencoba lagi.');
      return;
    }
    await supabase.from('pembayaran_audit').insert({
      pesanan_id: order.id,
      dana_id: (danaResult.data as { id: string }).id,
      aksi: 'BUKTI_DICATAT',
      oleh_id: mitra.id,
      oleh_nama: mitra.nama,
      catatan: `Bukti transfer ${formatRupiah(order.harga_total)} dari ${buktiBank.trim()} atas nama ${buktiPengirim.trim()} dicatat, menunggu verifikasi admin.`,
    });
    setBuktiSaving(false);
    setConfirm(null);
    showToast(
      'berhasil',
      `Bukti transfer ${order.kode} tercatat. Admin memverifikasinya di monitor dana; dana ditahan begitu bukti terverifikasi.`
    );
    await loadData();
  };

  const handleConfirmReceipt = async (e: React.FormEvent, order: PesananRow) => {
    e.preventDefault();
    
    const weight = Number(beratTimbang);

    if (order.status !== 'DIKIRIM' || order.dana?.status !== 'DITAHAN') {
      showToast('gagal', 'Konfirmasi terima hanya tersedia setelah pengiriman dan dana ditahan.');
      return;
    }

    if (!(weight > 0) || !fotoTerimaUrl.trim() || !beritaAcaraUrl.trim()) {
      showToast('gagal', 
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
      showToast('gagal', stErr.message);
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
      showToast('gagal', oErr.message);
      return;
    }
    if (!updatedOrder) {
      setConfirmSaving(false);
      showToast('gagal', 'Status pesanan berubah. Muat ulang sebelum mencoba lagi.');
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
        showToast('gagal', danaErr.message);
        return;
      }
    }

    setConfirmSaving(false);
    setConfirm(null);
    showToast(
      'berhasil',
      `Penerimaan ${order.kode} terkonfirmasi. Dana dilepas ke kelompok tani.`
    );
    setBeratTimbang('');
    setFotoTerimaUrl('');
    setBeritaAcaraUrl('');
    setKadarAirPeriksa('');
    await loadData();
  };

  const langkah = langkahPeternak(
    orders.map((o) => ({
      id: o.id,
      kode: o.kode,
      status: o.status,
      kuantitasKg: Number(o.kuantitas_kg),
      hargaTotal: Number(o.harga_total),
      danaStatus: o.dana?.status ?? null,
      tanggalKirimTerakhir:
        o.pengiriman.length > 0
          ? o.pengiriman.reduce(
              (a, b) => (b.tanggal_kirim > a ? b.tanggal_kirim : a),
              o.pengiriman[0].tanggal_kirim
            )
          : null,
    })),
    { jumlah: activeCommitments.length, totalKg: activeCommitmentKg }
  );
  const hariIni = sapaanTanggal();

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
      navItems={PETERNAK_NAV.map((i) => (i.path === '/peternak' ? { ...i, badge: runningOrders.length } : i))}
      roleLabel="Peternak"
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
        busy={dialogBusy || confirmSaving || orderCreating}
        onTutup={() => setConfirm(null)}
      />

      {loading ? (
        <DashboardSkeleton label="Menyiapkan komitmen, pesanan, dan harga kandang Anda…" />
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
                  Ini keadaan komitmen, pesanan, dan harga jagung kandang Anda
                  hari ini.
                </p>
              </div>

              <PapanAngka
                utama={{
                  label: 'Kebutuhan jagung yang sudah Anda ikat',
                  nilai: `${formatNumber(activeCommitmentKg)} kg`,
                  konteks: activeCommitments.length > 0 ? `Dalam ${activeCommitments.length} komitmen aktif. Pasokan disiapkan mengikuti jadwal komitmen itu.` : 'Belum ada komitmen aktif. Buat komitmen supaya pasokan disiapkan untuk kandang Anda.',
                  labelAksi: 'Kelola komitmen',
                  onAksi: () => onNavigate('/peternak/komitmen'),
                }}
                pendukung={[
                  {
                    label: 'Pesanan berjalan',
                    nilai: `${runningOrders.length}`,
                    konteks: `Dari ${orders.length} total pesanan kandang Anda`,
                    labelAksi: 'Lihat pesanan',
                    onAksi: () => onNavigate('/peternak'),
                  },
                  {
                    label: 'Harga efektif bulan ini',
                    nilai: effectivePricePerKg !== null ? `${formatRupiah(effectivePricePerKg)}/kg` : 'Belum ada transaksi',
                    konteks: `Dari ${formatNumber(monthTotalKg)} kg pesanan bulan ini`,
                    labelAksi: 'Katalog lot',
                    onAksi: () => onNavigate('/peternak/katalog'),
                  },
                  {
                    label: 'Harga acuan total',
                    nilai: refTotalPerKg > 0 ? `${formatRupiah(refTotalPerKg)}/kg` : 'Belum ditetapkan',
                    konteks: refTotalPerKg > 0 ? `Petani ${formatRupiah(refFarmerPerKg)} ditambah margin ${formatRupiah(refMarginPerKg)}` : 'Menunggu ketetapan admin',
                    labelAksi: 'Lihat katalog',
                    onAksi: () => onNavigate('/peternak/katalog'),
                  },
                ]}
              />

              <div className="dash-summary-grid">
                <NextStepPanel langkah={langkah} onNavigate={onNavigate} />
                <PapanStatus data={countByStatus(orders)} judul="Pesanan menurut keadaannya" />
              </div>

              <section>
                <div className="dash-header-row" style={{ marginBottom: '14px' }}>
                  <div>
                    <h2 className="dash-section-title">Pesanan Anda</h2>
                    <p className="section-desc" style={{ fontSize: '0.9rem' }}>
                      {orders.length === 0
                        ? 'Belum ada pesanan.'
                        : `${runningOrders.length} pesanan berjalan dari ${orders.length} total pesanan.`}
                    </p>
                  </div>
                </div>

                {orders.length === 0 ? (
                  <EmptyState
                    judul="Belum ada pesanan"
                    isi="Buka katalog lot untuk memesan jagung. Harga petani, margin, dan harga total tampil terpisah sebelum Anda sepakat."
                    labelAksi="Buka katalog lot"
                    onAksi={() => onNavigate('/peternak/katalog')}
                  />
                ) : (
                  <div className="dash-list">
                    {orders.map((order) => (
                      <article key={order.id} className="dash-row-card">
                        <div className="dash-row-top">
                          <span className="dash-row-code">{order.kode}</span>
                          <StatusBadge status={order.status} />
                        </div>
                        <p className="dash-row-meta">
                          Lot {order.lot?.kode ?? '-'} •{' '}
                          {formatNumber(order.kuantitas_kg)} kg • total{' '}
                          {formatRupiah(order.harga_total)} (petani{' '}
                          {formatRupiah(order.harga_petani)} + margin{' '}
                          {formatRupiah(order.margin)})
                        </p>
                        {getDayTwoReminder(order) && (
                          <p className="dash-urgent-note">
                            {getDayTwoReminder(order)}. Konfirmasi terima
                            sebelum dana rilis otomatis.
                          </p>
                        )}
                        <div className="dash-row-actions">
                          <button
                            type="button"
                            className={
                              order.status === 'DIKIRIM' ||
                              order.status === 'DIBUAT'
                                ? 'btn-primary'
                                : 'dash-outline-btn'
                            }
                            onClick={() =>
                              onNavigate(`/peternak/pesanan/${order.id}`)
                            }
                          >
                            {order.status === 'DIKIRIM'
                              ? 'Konfirmasi terima'
                              : order.status === 'DIBUAT'
                              ? 'Selesaikan pembayaran'
                              : 'Lihat detail'}
                          </button>
                        </div>
                      </article>
                    ))}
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
                <EmptyState
                  judul="Belum ada komitmen"
                  isi="Komitmen memberi tahu admin dan kelompok tani berapa jagung yang Anda butuhkan dan kapan, supaya pasokan disiapkan."
                  labelAksi="Buat komitmen pertama"
                  onAksi={() => setShowKomitmenForm(true)}
                />
              ) : (
                <div className="dash-card">
                  <div className="dash-table-wrap">
                    <Table className="dash-table">
                      <TableHeader>
                        <TableRow>
                          <TableHead>Volume</TableHead>
                          <TableHead>Jadwal</TableHead>
                          <TableHead>Spesifikasi Mutu</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Aksi</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {commitments.map((k) => (
                          <TableRow key={k.id}>
                            <TableCell data-label="Volume">
                              <strong>{formatNumber(k.volume_kg)} kg</strong>
                            </TableCell>
                            <TableCell data-label="Jadwal">{k.jadwal}</TableCell>
                            <TableCell data-label="Spesifikasi Mutu">{k.spesifikasi_mutu}</TableCell>
                            <TableCell data-label="Status">
                              <StatusBadge status={k.status} />
                            </TableCell>
                            <TableCell data-label="Aksi">
                              {k.status === 'aktif' && (
                                <button
                                  type="button"
                                  className="dash-outline-btn"
                                  onClick={() =>
                                    setConfirm({
                                      judul: 'Batalkan komitmen ini?',
                                      isi: (
                                        <p>
                                          Komitmen{' '}
                                          <strong>
                                            {formatNumber(k.volume_kg)} kg
                                          </strong>{' '}
                                          ({k.jadwal}) tidak lagi dihitung
                                          sebagai kebutuhan aktif. Pesanan yang
                                          sudah dibuat tidak ikut batal.
                                        </p>
                                      ),
                                      labelKonfirmasi: 'Ya, batalkan',
                                      nada: 'bahaya',
                                      onKonfirmasi: async () => {
                                        setDialogBusy(true);
                                        await handleCancelKomitmen(k.id);
                                        setDialogBusy(false);
                                      },
                                    })
                                  }
                                >
                                  Batalkan
                                </button>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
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

              <div className="dash-toolbar">
                <label className="dash-toolbar-field">
                  <span>Urutkan katalog</span>
                  <select value={katalogSort} onChange={(e) => setKatalogSort(e.target.value)} aria-label="Urutkan katalog">
                    <option value="sisa">Sisa terbanyak</option>
                    <option value="ka">Kadar air terendah</option>
                    <option value="kode">Kode A-Z</option>
                  </select>
                </label>
                <span className="dash-toolbar-count">{filteredLots.length} lot tampil</span>
                <button
                  type="button"
                  className="dash-outline-btn"
                  onClick={() => downloadCsv('katalog-lot.csv',
                    ['Kode', 'Asal', 'Gudang', 'Kadar air %', 'Sisa kg', 'Jadwal'],
                    filteredLots.map((l) => [l.kode, l.asal, l.lokasi_gudang, l.kadar_air, l.sisa_kg, l.jadwal_tersedia]))}
                >
                  Ekspor CSV
                </button>
              </div>

              {orderingLot && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const qty = Number(orderQtyKg);
                    if (!(qty > 0) || qty > Number(orderingLot.sisa_kg)) {
                      showToast(
                        'gagal',
                        `Kuantitas harus antara 1 kg dan ${formatNumber(orderingLot.sisa_kg)} kg.`
                      );
                      return;
                    }
                    const hargaPetani = Math.round(qty * refFarmerPerKg);
                    const margin = Math.round(hargaPetani * 0.05);
                    setConfirm({
                      judul: `Pesan ${formatNumber(qty)} kg dari ${orderingLot.kode}?`,
                      isi: (
                        <>
                          <p>
                            Harga tiga angka pesanan ini, terbuka sebelum Anda
                            sepakat:
                          </p>
                          <div className="dash-dialog-summary">
                            <div>
                              <span>Harga petani</span>
                              <strong>{formatRupiah(hargaPetani)}</strong>
                            </div>
                            <div>
                              <span>Margin Saudagro (maks 5%)</span>
                              <strong>{formatRupiah(margin)}</strong>
                            </div>
                            <div>
                              <span>Total yang Anda bayar</span>
                              <strong>
                                {formatRupiah(hargaPetani + margin)}
                              </strong>
                            </div>
                          </div>
                          <p>
                            Sesudah pesanan dibuat, transfer dicatat dan dana
                            ditahan sampai jagung Anda terima.
                          </p>
                        </>
                      ),
                      labelKonfirmasi: 'Ya, buat pesanan',
                      onKonfirmasi: () =>
                        handleCreateOrder({
                          preventDefault: () => {},
                        } as React.FormEvent),
                    });
                  }}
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
                <EmptyState
                  judul="Tidak ada lot yang cocok"
                  isi="Tidak ada lot aktif yang sesuai filter saat ini. Longgarkan filter lokasi, jadwal, atau kadar air untuk melihat pilihan lain."
                  labelAksi="Hapus semua filter"
                  onAksi={() => {
                    setFilterLokasi('');
                    setFilterJadwal('');
                    setFilterMaxHarga('');
                    setFilterKadarAir('all');
                  }}
                />
              ) : (
                <div className="dash-catalog-grid">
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
                <EmptyState
                  judul="Pesanan tidak ditemukan"
                  isi="Pesanan ini mungkin sudah berubah atau tautannya tidak tepat. Kembali ke ringkasan untuk melihat daftar pesanan Anda."
                  labelAksi="Kembali ke ringkasan"
                  onAksi={() => onNavigate('/peternak')}
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '40px' }}>
                  <section className="dash-card">
                    <div className="dash-header-row" style={{ marginBottom: '12px' }}>
                      <div>
                        <h1 className="dash-title">{detailOrder.kode}</h1>
                        <p className="field-hint">
                          Lot {detailOrder.lot?.kode ?? '-'} ({detailOrder.lot?.asal ?? '-'}) •{' '}
                          {formatNumber(detailOrder.kuantitas_kg)} kg
                        </p>
                      </div>
                      <StatusBadge status={detailOrder.status} />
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
                            {labelStatus(step)}
                          </span>
                        );
                      })}
                      {(detailOrder.status === 'SENGKETA' ||
                        detailOrder.status === 'BATAL') && (
                        <StatusBadge status={detailOrder.status} />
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

                    <div style={{ marginTop: '24px', borderTop: '1px solid var(--border, #e3e8dd)', paddingTop: '20px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                        <h2 style={{ fontSize: '1.15rem', margin: 0 }}>Pembayaran transfer manual</h2>
                        <StatusBadge status={statusPembayaran(detailOrder.status, detailOrder.dana?.status)} />
                      </div>

                      {detailOrder.status === 'DIBUAT' && detailOrder.dana?.status !== 'MENUNGGU_VERIFIKASI' && (
                        <>
                          {detailOrder.dana?.status === 'BUKTI_DITOLAK' && (
                            <div className="rule-banner" style={{ margin: '16px 0' }}>
                              <AlertTriangle size={18} color="#FFA000" aria-hidden="true" style={{ flexShrink: 0 }} />
                              <p>
                                Bukti sebelumnya ditolak admin
                                {detailOrder.dana.catatan_verifikasi ? `: ${detailOrder.dana.catatan_verifikasi}` : '.'}{' '}
                                Unggah bukti yang benar di bawah ini.
                              </p>
                            </div>
                          )}
                          <ol style={{ margin: '16px 0', paddingLeft: '20px', lineHeight: 1.7, color: 'var(--text-muted)' }}>
                            <li>
                              Minta nomor rekening tujuan ke admin lewat{' '}
                              <a href={`https://wa.me/${ADMIN_WA_NUMBER}?text=${encodeURIComponent(`Halo admin Saudagro, saya mau transfer untuk pesanan ${detailOrder.kode} sebesar ${formatRupiah(detailOrder.harga_total)}. Mohon nomor rekening tujuannya.`)}`} target="_blank" rel="noreferrer">
                                WhatsApp admin
                              </a>
                              . Rekening tidak ditampilkan di web agar tidak disalahgunakan.
                            </li>
                            <li>
                              Transfer <strong style={{ color: 'var(--text)' }}>{formatRupiah(detailOrder.harga_total)}</strong> persis,
                              dengan berita transfer <strong style={{ color: 'var(--text)' }}>{beritaTransfer(detailOrder.kode)}</strong>.
                              Jumlah itu terdiri dari harga petani {formatRupiah(detailOrder.harga_petani)} dan margin Saudagro {formatRupiah(detailOrder.margin)}.
                            </li>
                            <li>Unggah bukti transfernya di formulir ini. Admin memverifikasi nominal dan pengirimnya.</li>
                            <li>Begitu terverifikasi, dana berstatus ditahan dan kelompok tani bisa mengirim jagungnya. Dana rilis ke petani 3 hari setelah serah terima tercatat, dan sengketa yang berjalan menahan rilis itu.</li>
                          </ol>

                          <form
                            className="form-grid"
                            onSubmit={(e) => {
                              e.preventDefault();
                              const masalah = validasiBuktiTransfer({
                                jumlahTransfer: Number(buktiJumlah),
                                jumlahSeharusnya: Number(detailOrder.harga_total),
                                bankAsal: buktiBank,
                                namaPengirim: buktiPengirim,
                                tanggalTransfer: buktiTanggal,
                                buktiNama,
                                buktiUrl,
                              });
                              if (masalah) {
                                showToast('gagal', masalah);
                                return;
                              }
                              setConfirm({
                                judul: `Kirim bukti transfer ${detailOrder.kode}?`,
                                isi: (
                                  <>
                                    <p>Bukti ini masuk antrean verifikasi admin. Dana belum ditahan sebelum admin memverifikasinya.</p>
                                    <div className="dash-dialog-summary">
                                      <div><span>Harga petani</span><strong>{formatRupiah(detailOrder.harga_petani)}</strong></div>
                                      <div><span>Margin (maks 5%)</span><strong>{formatRupiah(detailOrder.margin)}</strong></div>
                                      <div><span>Jumlah transfer</span><strong>{formatRupiah(detailOrder.harga_total)}</strong></div>
                                      <div><span>Pengirim</span><strong>{buktiPengirim} ({buktiBank})</strong></div>
                                    </div>
                                  </>
                                ),
                                labelKonfirmasi: 'Ya, kirim bukti',
                                onKonfirmasi: async () => {
                                  setDialogBusy(true);
                                  await handleKirimBukti(detailOrder);
                                  setDialogBusy(false);
                                },
                              });
                            }}
                          >
                            <div className="form-row-2">
                              <div className="field-group">
                                <label htmlFor="bukti-jumlah" className="field-label">Jumlah transfer (Rp) *</label>
                                <input id="bukti-jumlah" type="number" min="1" className="field-input" placeholder={String(detailOrder.harga_total)} value={buktiJumlah} onChange={(e) => setBuktiJumlah(e.target.value)} />
                                <p className="field-hint">Harus persis {formatRupiah(detailOrder.harga_total)}.</p>
                              </div>
                              <div className="field-group">
                                <label htmlFor="bukti-tanggal" className="field-label">Tanggal transfer *</label>
                                <input id="bukti-tanggal" type="date" className="field-input" value={buktiTanggal} onChange={(e) => setBuktiTanggal(e.target.value)} />
                              </div>
                            </div>
                            <div className="form-row-2">
                              <div className="field-group">
                                <label htmlFor="bukti-bank" className="field-label">Bank / e-wallet asal *</label>
                                <input id="bukti-bank" type="text" className="field-input" placeholder="Contoh: BRI" value={buktiBank} onChange={(e) => setBuktiBank(e.target.value)} />
                              </div>
                              <div className="field-group">
                                <label htmlFor="bukti-pengirim" className="field-label">Nama pengirim *</label>
                                <input id="bukti-pengirim" type="text" className="field-input" placeholder="Nama di rekening pengirim" value={buktiPengirim} onChange={(e) => setBuktiPengirim(e.target.value)} />
                              </div>
                            </div>
                            <div className="form-row-2">
                              <div className="field-group">
                                <label htmlFor="bukti-berkas" className="field-label">Berkas bukti transfer</label>
                                <input
                                  id="bukti-berkas"
                                  type="file"
                                  accept="image/*,.pdf"
                                  className="field-input"
                                  onChange={(e) => {
                                    const berkas = e.target.files?.[0];
                                    if (!berkas) return;
                                    setBuktiNama(berkas.name);
                                    if (berkas.type.startsWith('image/') && berkas.size <= 1200000) {
                                      const pembaca = new FileReader();
                                      pembaca.onload = () => setBuktiUrl(String(pembaca.result ?? ''));
                                      pembaca.readAsDataURL(berkas);
                                    }
                                  }}
                                />
                                <p className="field-hint">{buktiNama ? `Berkas: ${buktiNama}` : 'Foto atau tangkapan layar bukti transfer.'}</p>
                              </div>
                              <div className="field-group">
                                <label htmlFor="bukti-tautan" className="field-label">Atau tautan / nomor referensi</label>
                                <input id="bukti-tautan" type="text" className="field-input" placeholder="https://... atau nomor referensi bank" value={buktiUrl.startsWith('data:') ? '' : buktiUrl} onChange={(e) => setBuktiUrl(e.target.value)} />
                              </div>
                            </div>
                            <div>
                              <button type="submit" className="btn-primary" disabled={buktiSaving}>
                                {buktiSaving ? 'Mengirim bukti…' : 'Kirim Bukti untuk Diverifikasi'}
                              </button>
                            </div>
                          </form>
                        </>
                      )}

                      {detailOrder.dana?.status === 'MENUNGGU_VERIFIKASI' && (
                        <p className="section-desc" style={{ marginTop: '12px' }}>
                          Bukti transfer {formatRupiah(detailOrder.harga_total)} dari {detailOrder.dana.nama_pengirim ?? '-'} ({detailOrder.dana.bank_asal ?? '-'})
                          {detailOrder.dana.bukti_dicatat_pada ? ` dicatat ${formatDate(detailOrder.dana.bukti_dicatat_pada)}` : ''} dan
                          sedang menunggu verifikasi admin. Dana ditahan begitu bukti terverifikasi, lalu kelompok tani bisa mengirim jagungnya.
                        </p>
                      )}

                      {detailOrder.dana?.status === 'DITAHAN' && detailOrder.status !== 'SENGKETA' && (
                        <p className="section-desc" style={{ marginTop: '12px' }}>
                          Bukti terverifikasi, dana {formatRupiah(detailOrder.harga_total)} ditahan.
                          Dana rilis ke petani 3 hari setelah serah terima tercatat.
                        </p>
                      )}

                      {detailOrder.status === 'SENGKETA' && (
                        <p className="section-desc" style={{ marginTop: '12px' }}>
                          Dana {formatRupiah(detailOrder.harga_total)} ditahan selama sengketa berjalan,
                          melewati jadwal rilis hari ke-3 sekalipun, sampai Ketua memutuskan maks 7 hari sejak sengketa diajukan.
                        </p>
                      )}

                      {audit.filter((a) => a.pesanan_id === detailOrder.id).length > 0 && (
                        <div style={{ marginTop: '20px' }}>
                          <h3 style={{ fontSize: '1rem', marginBottom: '8px' }}>Riwayat pembayaran</h3>
                          <ul style={{ margin: 0, paddingLeft: '18px', lineHeight: 1.7, color: 'var(--text-muted)' }}>
                            {audit
                              .filter((a) => a.pesanan_id === detailOrder.id)
                              .map((a) => (
                                <li key={a.id}>
                                  {formatDate(a.dibuat_pada)} — {a.oleh_nama}: {a.catatan ?? a.aksi}
                                </li>
                              ))}
                          </ul>
                        </div>
                      )}
                    </div>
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
                        onSubmit={(e) => {
                          e.preventDefault();
                          const weight = Number(beratTimbang);
                          if (
                            !(weight > 0) ||
                            !fotoTerimaUrl.trim() ||
                            !beritaAcaraUrl.trim()
                          ) {
                            showToast(
                              'gagal',
                              'Berat timbang, foto serah terima, dan berita acara wajib diisi.'
                            );
                            return;
                          }
                          setConfirm({
                            judul: `Konfirmasi terima ${detailOrder.kode}?`,
                            isi: (
                              <>
                                <p>
                                  Anda menyatakan jagung diterima dengan berat
                                  timbang{' '}
                                  <strong>{formatNumber(weight)} kg</strong>.
                                  Dana yang ditahan langsung dilepas ke
                                  kelompok tani.
                                </p>
                                <div className="dash-dialog-summary">
                                  <div>
                                    <span>Dana dilepas (total)</span>
                                    <strong>
                                      {formatRupiah(detailOrder.harga_total)}
                                    </strong>
                                  </div>
                                  <div>
                                    <span>Bagian petani</span>
                                    <strong>
                                      {formatRupiah(detailOrder.harga_petani)}
                                    </strong>
                                  </div>
                                </div>
                                <p>
                                  Bila mutu atau jumlah tidak sesuai, jangan
                                  konfirmasi dulu. Ajukan sengketa supaya dana
                                  tetap ditahan.
                                </p>
                              </>
                            ),
                            labelKonfirmasi: 'Ya, jagung diterima',
                            onKonfirmasi: () =>
                              handleConfirmReceipt(
                                { preventDefault: () => {} } as React.FormEvent,
                                detailOrder
                              ),
                          });
                        }}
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
