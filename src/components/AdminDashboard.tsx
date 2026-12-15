import React, { useCallback, useEffect, useState } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Check, Truck, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { formatDate, formatNumber, formatRupiah } from '../lib/format';
import { ADMIN_NAV, DashboardLayout } from './DashboardLayout';
import {
  ConfirmDialog,
  ConfirmState,
  DashAlert,
  DataToolbar,
  downloadCsv,
  EmptyState,
  PapanAngka,
  NextStepPanel,
  StatusBadge,
  useDashToast,
} from './DashKit';
import {
  batasPutusanPada,
  labelStatus,
  langkahAdmin,
  rilisDanaPada,
  selisihHari,
  tanggalDanJarak,
  sapaanTanggal,
} from '../lib/dashflow';
import { BusyLabel, DashboardSkeleton } from './Loading';
import { statusPembayaran } from '../lib/pembayaran';
import { NeracaAngka, PapanStatus, countByStatus } from './DashCharts';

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
  const [audit, setAudit] = useState<AuditRow[]>([]);
  const [buktiBusyId, setBuktiBusyId] = useState<string | null>(null);
  const [catatanTolak, setCatatanTolak] = useState<Record<string, string>>({});
  const { showToast, toastNode } = useDashToast();
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [mitraQuery, setMitraQuery] = useState('');
  const [mitraStatus, setMitraStatus] = useState('semua');
  const [mitraSort, setMitraSort] = useState('antrean');

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);

    const [mRes, lRes, kRes, pRes, sRes, hRes, auditRes] = await Promise.all([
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
      supabase
        .from('pembayaran_audit')
        .select('*')
        .order('dibuat_pada', { ascending: false }),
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

    if (!auditRes.error) setAudit((auditRes.data as AuditRow[]) || []);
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
    if (error) showToast('gagal', error.message);
    else {
      setConfirm(null);
      const nama = mitras.find((m) => m.id === id)?.nama ?? 'Mitra';
      showToast('berhasil', `${nama} terverifikasi dan bisa mulai bertransaksi.`);
      await loadData();
    }
  };

  const handleRejectMitra = async (e: React.FormEvent, id: string) => {
    e.preventDefault();
    if (!mitra) return;
    if (!rejectReason.trim()) {
      showToast('gagal', 'Alasan penolakan wajib diisi.');
      return;
    }
    setVerifyingId(id);
    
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
      showToast('gagal', error.message);
      return;
    }
    setRejectId(null);
    setRejectReason('');
    setConfirm(null);
    showToast('berhasil', 'Pendaftaran ditolak dan alasannya tercatat untuk mitra.');
    await loadData();
  };

  const handleCreateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mitra) return;
    

    const kom = activeCommitments.find((c) => c.id === selKomitmenId);
    const lot = activeLots.find((l) => l.id === selLotId);
    const qty = Number(schedQtyKg);

    if (!kom || !lot || !(qty > 0) || !schedDate || !schedCarrier.trim()) {
      showToast('gagal', 
        'Pilih komitmen, lot, kuantitas (> 0), tanggal kirim, dan nama pengangkut.'
      );
      return;
    }

    if (qty > Number(lot.sisa_kg)) {
      showToast('gagal', `Kuantitas melebihi sisa stok lot (${formatNumber(lot.sisa_kg)} kg).`);
      return;
    }

    if (!latestPrice) {
      showToast('gagal', 'Tetapkan harga referensi terlebih dahulu di /admin/harga.');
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
      showToast('gagal', oErr?.message || 'Gagal membuat pesanan konsolidasi.');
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
    setConfirm(null);
    showToast(
      'berhasil',
      `Jadwal pengiriman ${kode} ditetapkan: ${formatNumber(qty)} kg pada ${formatDate(schedDate)} dengan ${schedCarrier.trim()}.`
    );
    setSelKomitmenId('');
    setSelLotId('');
    setSchedQtyKg('');
    setSchedCarrier('');
    await loadData();
  };

  const buktiMenunggu = orders.filter(
    (o) => o.dana?.status === 'MENUNGGU_VERIFIKASI'
  );

  const handleVerifikasiBukti = async (order: PesananRow, terima: boolean) => {
    if (!mitra || !order.dana) return;
    const catatan = (catatanTolak[order.id] ?? '').trim();
    if (!terima && !catatan) {
      showToast('gagal', 'Isi catatan penolakan dulu supaya peternak tahu yang harus diperbaiki.');
      return;
    }
    setBuktiBusyId(order.id);
    const sekarang = new Date().toISOString();
    const { data: danaBaru, error: dErr } = await supabase
      .from('dana')
      .update({
        status: terima ? 'DITAHAN' : 'BUKTI_DITOLAK',
        diverifikasi_oleh: mitra.id,
        diverifikasi_pada: sekarang,
        catatan_verifikasi: terima ? null : catatan,
      })
      .eq('id', order.dana.id)
      .eq('status', 'MENUNGGU_VERIFIKASI')
      .select('id')
      .maybeSingle();
    if (dErr || !danaBaru) {
      setBuktiBusyId(null);
      showToast('gagal', dErr?.message || 'Bukti sudah berubah. Muat ulang sebelum mencoba lagi.');
      return;
    }
    if (terima) {
      const { data: pesananBaru, error: pErr } = await supabase
        .from('pesanan')
        .update({ status: 'DITAHAN' })
        .eq('id', order.id)
        .eq('status', 'DIBUAT')
        .select('id')
        .maybeSingle();
      if (pErr || !pesananBaru) {
        setBuktiBusyId(null);
        showToast('gagal', pErr?.message || 'Status pesanan berubah. Muat ulang sebelum mencoba lagi.');
        return;
      }
    }
    await supabase.from('pembayaran_audit').insert({
      pesanan_id: order.id,
      dana_id: order.dana.id,
      aksi: terima ? 'BUKTI_TERVERIFIKASI' : 'BUKTI_DITOLAK',
      oleh_id: mitra.id,
      oleh_nama: mitra.nama,
      catatan: terima
        ? `Bukti transfer ${formatRupiah(order.harga_total)} terverifikasi, dana ditahan.`
        : `Bukti transfer ditolak: ${catatan}`,
    });
    setBuktiBusyId(null);
    setConfirm(null);
    showToast(
      'berhasil',
      terima
        ? `Bukti ${order.kode} terverifikasi. Dana ${formatRupiah(order.harga_total)} ditahan, kelompok tani bisa mengirim.`
        : `Bukti ${order.kode} ditolak. Peternak diminta mengunggah ulang dengan catatan Anda.`
    );
    await loadData();
  };

  const handleManualRelease = async (order: PesananRow) => {
    if (order.status !== 'DITERIMA' || order.dana?.status !== 'DITAHAN') {
      showToast('gagal', 'Rilis manual hanya tersedia untuk dana ditahan setelah pesanan diterima.');
      return;
    }
    setReleasingId(order.id);
    

    const { error: dErr } = await supabase
      .from('dana')
      .update({ status: 'DILEPAS' })
      .eq('id', order.dana.id)
      .eq('status', 'DITAHAN');

    if (dErr) {
      setReleasingId(null);
      showToast('gagal', dErr.message);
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
      showToast('gagal', oErr.message);
      return;
    }
    if (!updatedOrder) {
      setReleasingId(null);
      showToast('gagal', 'Status pesanan berubah. Muat ulang sebelum mencoba lagi.');
      return;
    }

    setReleasingId(null);
    setConfirm(null);
    showToast(
      'berhasil',
      `Dana ${order.kode} dilepas ke kelompok tani (${formatRupiah(order.harga_petani)}).`
    );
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

  const langkah = langkahAdmin({
    buktiMenunggu: buktiMenunggu.map((o) => ({
      kodePesanan: o.kode,
      jumlah: Number(o.harga_total),
      dicatatPada: o.dana?.bukti_dicatat_pada ?? o.dibuat_pada,
    })),
    mitraMenunggu: [...pendingMitras]
      .sort((a, b) => a.dibuat_pada.localeCompare(b.dibuat_pada))
      .map((m) => ({ nama: m.nama, dibuatPada: m.dibuat_pada })),
    sengketaTerbuka: openDisputes.map((d) => ({
      id: d.id,
      kodePesanan: d.pesanan?.kode ?? '-',
      jenis: d.jenis,
      dibuatPada: d.dibuat_pada,
      hargaTotal: Number(d.pesanan?.harga_total ?? 0),
    })),
    danaRilis: orders
      .filter(
        (o) =>
          o.dana?.status === 'DITAHAN' &&
          ['DIKIRIM', 'DITERIMA'].includes(o.status) &&
          o.serah_terima?.tanggal
      )
      .map((o) => ({
        kode: o.kode,
        jumlah: Number(o.harga_petani),
        serahTerimaPada: o.serah_terima!.tanggal,
      })),
    kebutuhanKg: totalNeedKg,
    stokKg: totalStockKg,
  });
  const hariIni = sapaanTanggal();

  const mitraTampil = mitras
    .filter((m) => m.jenis !== 'admin')
    .filter((m) => mitraStatus === 'semua' || m.status_verifikasi === mitraStatus)
    .filter((m) => {
      const q = mitraQuery.trim().toLowerCase();
      return !q || `${m.nama} ${m.kecamatan} ${m.kabupaten} ${m.hp}`.toLowerCase().includes(q);
    })
    .sort((a, b) => {
      if (mitraSort === 'nama') return a.nama.localeCompare(b.nama);
      if (mitraSort === 'terbaru') return b.dibuat_pada.localeCompare(a.dibuat_pada);
      const urut = { menunggu: 0, ditolak: 1, terverifikasi: 2 };
      return urut[a.status_verifikasi] - urut[b.status_verifikasi] || a.dibuat_pada.localeCompare(b.dibuat_pada);
    });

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
      navItems={ADMIN_NAV.map((i) =>
        i.path === '/admin/verifikasi'
          ? { ...i, badge: pendingMitras.length }
          : i.path === '/sengketa'
          ? { ...i, badge: openDisputes.length }
          : i.path === '/admin/dana'
          ? { ...i, badge: buktiMenunggu.length }
          : i
      )}
      roleLabel="Admin Saudagro"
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
        busy={verifyingId !== null || releasingId !== null || schedSaving || buktiBusyId !== null}
        onTutup={() => setConfirm(null)}
      />

      {loading ? (
        <DashboardSkeleton label="Menyiapkan verifikasi, dana, dan sengketa yang menunggu…" />
      ) : (
        <>
          {activeSection === 'ringkasan' && (
            <div>
              <div className="dash-hello">
                <p className="dash-hello-date">{hariIni}</p>
                <h1 className="dash-title">Ringkasan admin</h1>
                <p className="section-desc">
                  Antrean yang menunggu keputusan Anda, lalu keadaan pasokan
                  dan dana hari ini.
                </p>
              </div>

              <PapanAngka
                utama={{
                  label: 'Keputusan yang menunggu Anda',
                  nilai: `${pendingMitras.length + openDisputes.length + buktiMenunggu.length}`,
                  konteks: `${buktiMenunggu.length} bukti transfer, ${pendingMitras.length} verifikasi mitra, dan ${openDisputes.length} sengketa terbuka. Kerjakan yang paling lama menunggu lebih dulu.`,
                  labelAksi: 'Buka verifikasi mitra',
                  onAksi: () => onNavigate('/admin/verifikasi'),
                }}
                pendukung={[
                  {
                    label: 'Stok lot aktif',
                    nilai: `${formatNumber(totalStockKg)} kg`,
                    konteks: `Dari ${activeLots.length} lot aktif kelompok tani`,
                    labelAksi: 'Papan konsolidasi',
                    onAksi: () => onNavigate('/admin/konsolidasi'),
                  },
                  {
                    label: 'Kebutuhan peternak',
                    nilai: `${formatNumber(totalNeedKg)} kg`,
                    konteks: `Dari ${activeCommitments.length} komitmen aktif`,
                    labelAksi: 'Lihat konsolidasi',
                    onAksi: () => onNavigate('/admin/konsolidasi'),
                  },
                  {
                    label: 'Harga acuan petani',
                    nilai: latestPrice ? `${formatRupiah(latestPrice.harga_per_kg)}/kg` : 'Belum ditetapkan',
                    konteks: latestPrice ? `Berlaku sejak ${formatDate(latestPrice.berlaku_dari)}` : 'Tetapkan harga referensi minggu ini',
                    labelAksi: 'Harga referensi',
                    onAksi: () => onNavigate('/admin/harga'),
                  },
                ]}
              />

              <div className="dash-summary-grid">
                <NextStepPanel langkah={langkah} onNavigate={onNavigate} />
                <PapanStatus data={countByStatus(orders)} judul="Pesanan menurut keadaannya" />
              </div>

              <div className="dash-summary-grid">
                <NeracaAngka
                  judul="Kebutuhan melawan stok aktif"
                  satuan="kg"
                  formatNilai={(n) => formatNumber(n)}
                  catatan={totalStockKg >= totalNeedKg ? `Stok aktif menutup kebutuhan. Sisa ${formatNumber(totalStockKg - totalNeedKg)} kg belum terikat komitmen.` : `Stok aktif kurang ${formatNumber(totalNeedKg - totalStockKg)} kg dari kebutuhan komitmen.`}
                  data={[
                    { label: 'Kebutuhan', nilai: totalNeedKg },
                    { label: 'Stok aktif', nilai: totalStockKg },
                  ]}
                />
                <section className="dash-board" aria-label="Antrean tindakan">
                  <div className="dash-board-head">
                    <h2>Antrean tindakan</h2>
                    <span>{orders.length} pesanan tercatat</span>
                  </div>
                  <ul className="dash-queue-list">
                    <li>
                      <span>Verifikasi mitra menunggu</span>
                      <strong>{pendingMitras.length}</strong>
                      <button type="button" className="dash-outline-btn" onClick={() => onNavigate('/admin/verifikasi')}>Kerjakan</button>
                    </li>
                    <li>
                      <span>Bukti transfer menunggu verifikasi</span>
                      <strong>{buktiMenunggu.length}</strong>
                      <button type="button" className="dash-outline-btn" onClick={() => onNavigate('/admin/dana')}>Kerjakan</button>
                    </li>
                    <li>
                      <span>Sengketa menunggu putusan</span>
                      <strong>{openDisputes.length}</strong>
                      <button type="button" className="dash-outline-btn" onClick={() => onNavigate('/sengketa')}>Kerjakan</button>
                    </li>
                    <li>
                      <span>Dana menunggu rilis</span>
                      <strong>{orders.filter((o) => o.dana?.status === 'DITAHAN').length}</strong>
                      <button type="button" className="dash-outline-btn" onClick={() => onNavigate('/admin/dana')}>Pantau</button>
                    </li>
                  </ul>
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

              {mitras.filter((m) => m.jenis !== 'admin').length === 0 ? (
                <EmptyState
                  judul="Belum ada mitra terdaftar"
                  isi="Pendaftaran kelompok tani dan peternak yang masuk akan antre di sini untuk diverifikasi."
                />
              ) : (
              <div className="dash-card">
                <DataToolbar
                  query={mitraQuery} onQuery={setMitraQuery} placeholder="Cari nama, kecamatan, HP…"
                  status={mitraStatus} onStatus={setMitraStatus}
                  statusOptions={[
                    { value: 'semua', label: 'Semua status' },
                    { value: 'menunggu', label: 'Menunggu' },
                    { value: 'terverifikasi', label: 'Terverifikasi' },
                    { value: 'ditolak', label: 'Ditolak' },
                  ]}
                  sort={mitraSort} onSort={setMitraSort}
                  sortOptions={[
                    { value: 'antrean', label: 'Antrean dulu' },
                    { value: 'terbaru', label: 'Terbaru daftar' },
                    { value: 'nama', label: 'Nama A-Z' },
                  ]}
                  jumlahTampil={mitraTampil.length}
                  jumlahTotal={mitras.filter((m) => m.jenis !== 'admin').length}
                  onExport={() => downloadCsv('mitra-saudagro.csv',
                    ['Nama', 'Peran', 'HP', 'Kecamatan', 'Kabupaten', 'Kapasitas', 'Status'],
                    mitraTampil.map((m) => [m.nama, labelStatus(m.jenis), m.hp, m.kecamatan, m.kabupaten, m.kapasitas, labelStatus(m.status_verifikasi)]))}
                />
                {mitraTampil.length === 0 && (
                  <EmptyState judul="Tidak ada mitra yang cocok" isi="Ubah kata pencarian atau saringan status untuk melihat mitra lain." />
                )}
                <div className="dash-table-wrap">
                  <Table className="dash-table dash-table-mitra">
                    <colgroup>
                      <col style={{ width: '24%' }} />
                      <col style={{ width: '20%' }} />
                      <col style={{ width: '19%' }} />
                      <col style={{ width: '16%' }} />
                      <col style={{ width: '21%' }} />
                    </colgroup>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nama & Peran</TableHead>
                        <TableHead>HP & Lokasi</TableHead>
                        <TableHead>Kapasitas</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Aksi</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {mitraTampil.map((m) => (
                          <TableRow key={m.id}>
                            <TableCell data-label="Nama & Peran">
                              <strong>{m.nama}</strong>
                              <div className="field-hint">
                                {labelStatus(m.jenis)} • daftar{' '}
                                {tanggalDanJarak(m.dibuat_pada)}
                              </div>
                            </TableCell>
                            <TableCell data-label="HP & Lokasi">
                              <div>{m.hp}</div>
                              <div className="field-hint">
                                Kec. {m.kecamatan}, {m.kabupaten}
                              </div>
                            </TableCell>
                            <TableCell data-label="Kapasitas">{m.kapasitas || '-'}</TableCell>
                            <TableCell data-label="Status">
                              <StatusBadge status={m.status_verifikasi} />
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
                            </TableCell>
                            <TableCell data-label="Aksi">
                              {m.status_verifikasi !== 'menunggu' ? (
                                <span className="field-hint">—</span>
                              ) : (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <div className="dash-row-actions">
                                  <button
                                    type="button"
                                    className="btn-primary"
                                    disabled={verifyingId === m.id}
                                    onClick={() =>
                                      setConfirm({
                                        judul: `Setujui ${m.nama}?`,
                                        isi: (
                                          <>
                                            <p>
                                              {labelStatus(m.jenis)} dari Kec.{' '}
                                              {m.kecamatan}, {m.kabupaten} ini
                                              akan bisa bertransaksi di
                                              Saudagro.
                                            </p>
                                            <div className="dash-dialog-summary">
                                              <div>
                                                <span>Kapasitas</span>
                                                <strong>{m.kapasitas || '-'}</strong>
                                              </div>
                                              <div>
                                                <span>HP</span>
                                                <strong>{m.hp}</strong>
                                              </div>
                                            </div>
                                            <p>
                                              Keputusan mencatat nama Anda dan
                                              waktunya.
                                            </p>
                                          </>
                                        ),
                                        labelKonfirmasi: 'Ya, setujui mitra',
                                        onKonfirmasi: () =>
                                          handleApproveMitra(m.id),
                                      })
                                    }
                                  >
                                    <Check size={14} aria-hidden="true" />
                                    Setujui
                                  </button>
                                  <button
                                    type="button"
                                    className="dash-outline-btn"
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
                                    onSubmit={(e) => {
                                      e.preventDefault();
                                      if (!rejectReason.trim()) {
                                        showToast(
                                          'gagal',
                                          'Alasan penolakan wajib diisi.'
                                        );
                                        return;
                                      }
                                      setConfirm({
                                        judul: `Tolak ${m.nama}?`,
                                        isi: (
                                          <>
                                            <p>
                                              Pendaftaran {labelStatus(m.jenis).toLowerCase()}{' '}
                                              ini ditolak dengan alasan:
                                            </p>
                                            <div className="dash-dialog-summary">
                                              <div>
                                                <span>Alasan</span>
                                                <strong>
                                                  {rejectReason.trim()}
                                                </strong>
                                              </div>
                                            </div>
                                            <p>
                                              Alasan ini tercatat dan bisa
                                              dibaca mitra.
                                            </p>
                                          </>
                                        ),
                                        labelKonfirmasi: 'Ya, tolak pendaftaran',
                                        nada: 'bahaya',
                                        onKonfirmasi: () =>
                                          handleRejectMitra(
                                            { preventDefault: () => {} } as React.FormEvent,
                                            m.id
                                          ),
                                      });
                                    }}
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
                                      <button type="submit" className="btn-primary">
                                        Simpan Penolakan
                                      </button>
                                      <button
                                        type="button"
                                        className="dash-outline-btn"
                                        onClick={() => setRejectId(null)}
                                      >
                                        Batal
                                      </button>
                                    </div>
                                  </form>
                                )}
                              </div>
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

          {activeSection === 'konsolidasi' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '40px' }}>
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
                    <h2 className="dash-consolidation-title">Neraca kebutuhan melawan stok aktif</h2>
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
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const kom = activeCommitments.find((c) => c.id === selKomitmenId);
                  const lot = activeLots.find((l) => l.id === selLotId);
                  const qty = Number(schedQtyKg);
                  if (!kom || !lot || !(qty > 0) || !schedDate || !schedCarrier.trim()) {
                    showToast(
                      'gagal',
                      'Pilih komitmen, lot, kuantitas (lebih dari 0), tanggal kirim, dan nama pengangkut.'
                    );
                    return;
                  }
                  if (qty > Number(lot.sisa_kg)) {
                    showToast(
                      'gagal',
                      `Kuantitas melebihi sisa stok lot (${formatNumber(lot.sisa_kg)} kg).`
                    );
                    return;
                  }
                  if (!latestPrice) {
                    showToast(
                      'gagal',
                      'Tetapkan harga referensi terlebih dahulu di halaman Harga Referensi.'
                    );
                    return;
                  }
                  const hargaPetani = Math.round(qty * Number(latestPrice.harga_per_kg));
                  const margin = Math.round(hargaPetani * 0.05);
                  setConfirm({
                    judul: 'Tetapkan jadwal pengiriman ini?',
                    isi: (
                      <>
                        <p>
                          Pesanan baru dibuat dari komitmen{' '}
                          <strong>
                            {mitraMap.get(kom.peternak_id)?.nama || 'Peternak'}
                          </strong>{' '}
                          dan lot <strong>{lot.kode}</strong>, stok lot
                          berkurang {formatNumber(qty)} kg.
                        </p>
                        <div className="dash-dialog-summary">
                          <div>
                            <span>Kuantitas</span>
                            <strong>{formatNumber(qty)} kg</strong>
                          </div>
                          <div>
                            <span>Tanggal kirim</span>
                            <strong>{formatDate(schedDate)}</strong>
                          </div>
                          <div>
                            <span>Pengangkut</span>
                            <strong>{schedCarrier.trim()}</strong>
                          </div>
                          <div>
                            <span>Harga petani</span>
                            <strong>{formatRupiah(hargaPetani)}</strong>
                          </div>
                          <div>
                            <span>Margin (maks 5%)</span>
                            <strong>{formatRupiah(margin)}</strong>
                          </div>
                          <div>
                            <span>Total peternak</span>
                            <strong>{formatRupiah(hargaPetani + margin)}</strong>
                          </div>
                        </div>
                      </>
                    ),
                    labelKonfirmasi: 'Ya, tetapkan jadwal',
                    onKonfirmasi: () =>
                      handleCreateSchedule({
                        preventDefault: () => {},
                      } as React.FormEvent),
                  });
                }}
                className="dash-card"
              >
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
                  <Table className="dash-table">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Pesanan</TableHead>
                        <TableHead>Peternak & Tani</TableHead>
                        <TableHead>Kuantitas</TableHead>
                        <TableHead>Pengiriman</TableHead>
                        <TableHead>Diputuskan Oleh</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {orders.map((o) => {
                        const ship = o.pengiriman[0];
                        return (
                          <TableRow key={o.id}>
                            <TableCell data-label="Pesanan">
                              <strong>{o.kode}</strong>
                              <div className="field-hint">
                                {labelStatus(o.status)}
                              </div>
                            </TableCell>
                            <TableCell data-label="Peternak & Tani">
                              <div>{mitraMap.get(o.peternak_id)?.nama || '-'}</div>
                              <div className="field-hint">
                                dari {mitraMap.get(o.kelompok_tani_id)?.nama || '-'}
                              </div>
                            </TableCell>
                            <TableCell data-label="Kuantitas">{formatNumber(o.kuantitas_kg)} kg</TableCell>
                            <TableCell data-label="Pengiriman">
                              {ship ? (
                                <>
                                  <div>{ship.pengangkut}</div>
                                  <div className="field-hint">
                                    {formatDate(ship.tanggal_kirim)} ({labelStatus(ship.status)})
                                  </div>
                                </>
                              ) : (
                                '-'
                              )}
                            </TableCell>
                            <TableCell data-label="Diputuskan Oleh">
                              {ship?.diputuskan_oleh
                                ? `${mitraMap.get(ship.diputuskan_oleh)?.nama || 'Admin'} (${formatDate(ship.diputuskan_pada)})`
                                : '-'}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </section>
            </div>
          )}

          {activeSection === 'dana' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '40px' }}>
              <div className="dash-header-row" style={{ marginBottom: 0 }}>
                <div>
                  <h1 className="dash-title">Monitor dana</h1>
                  <p className="section-desc">
                    Bukti transfer yang menunggu verifikasi, dana siapa
                    ditahan, kapan rilisnya, dan mana yang menunggu putusan
                    sengketa. Rilis manual hanya untuk pesanan yang sudah
                    diterima peternak.
                  </p>
                </div>
              </div>

              {openDisputes.length > 0 && (
                <section>
                  <h2 className="dash-section-title" style={{ marginBottom: '6px' }}>
                    Sengketa menahan dana ({openDisputes.length})
                  </h2>
                  <p className="section-desc" style={{ fontSize: '0.9rem', marginBottom: '14px' }}>
                    Putusan Ketua maks 7 hari sejak sengketa diajukan. Urut
                    dari tenggat terdekat.
                  </p>
                  <div className="dash-list">
                    {[...openDisputes]
                      .sort((a, b) => a.dibuat_pada.localeCompare(b.dibuat_pada))
                      .map((d) => {
                        const batas = batasPutusanPada(d.dibuat_pada);
                        const sisa = batas ? selisihHari(batas) : null;
                        return (
                          <article key={d.id} className="dash-row-card">
                            <div className="dash-row-top">
                              <span className="dash-row-code">
                                {d.pesanan?.kode ?? '-'}
                              </span>
                              <StatusBadge status={d.status} />
                            </div>
                            <p className="dash-row-meta">
                              {labelStatus(d.jenis)} • dana ditahan{' '}
                              {formatRupiah(d.pesanan?.harga_total ?? 0)} •
                              diajukan {tanggalDanJarak(d.dibuat_pada)}
                            </p>
                            {batas && (
                              <p
                                className={
                                  sisa !== null && sisa <= 2
                                    ? 'dash-urgent-note'
                                    : 'dash-row-meta'
                                }
                              >
                                {sisa !== null && sisa < 0
                                  ? `Melewati tenggat putusan (${tanggalDanJarak(batas)}). Segera putus.`
                                  : `Batas putusan ${tanggalDanJarak(batas)}.`}
                              </p>
                            )}
                            <div className="dash-row-actions">
                              <button
                                type="button"
                                className="btn-primary"
                                onClick={() => onNavigate(`/sengketa/${d.id}`)}
                              >
                                Putus sengketa ini
                              </button>
                            </div>
                          </article>
                        );
                      })}
                  </div>
                </section>
              )}

              {buktiMenunggu.length > 0 && (
                <section>
                  <h2 className="dash-section-title" style={{ marginBottom: '6px' }}>
                    Bukti transfer menunggu verifikasi ({buktiMenunggu.length})
                  </h2>
                  <p className="section-desc" style={{ fontSize: '0.9rem', marginBottom: '14px' }}>
                    Periksa nominal persis, nama pengirim, dan tanggalnya
                    terhadap mutasi rekening. Dana ditahan dan jagung bisa
                    dikirim begitu bukti terverifikasi.
                  </p>
                  <div className="dash-list">
                    {buktiMenunggu.map((o) => (
                      <article key={o.id} className="dash-row-card">
                        <div className="dash-row-top">
                          <span className="dash-row-code">{o.kode}</span>
                          <StatusBadge status="MENUNGGU_VERIFIKASI" />
                        </div>
                        <p className="dash-row-meta">
                          Petani {formatRupiah(o.harga_petani)} • Margin {formatRupiah(o.margin)} •{' '}
                          <strong>Total {formatRupiah(o.harga_total)}</strong>
                        </p>
                        <p className="dash-row-meta">
                          Pengirim {o.dana?.nama_pengirim ?? '-'} lewat {o.dana?.bank_asal ?? '-'}
                          {o.dana?.tanggal_transfer ? `, transfer ${formatDate(o.dana.tanggal_transfer)}` : ''}
                          {o.dana?.bukti_dicatat_pada ? `, dicatat ${formatDate(o.dana.bukti_dicatat_pada)}` : ''}
                        </p>
                        {o.dana?.bukti_url?.startsWith('data:image') ? (
                          <img src={o.dana.bukti_url} alt={`Bukti transfer ${o.kode}`} style={{ maxWidth: '320px', width: '100%', borderRadius: '12px', margin: '10px 0' }} />
                        ) : o.dana?.bukti_url ? (
                          <p className="dash-row-meta">
                            Bukti:{' '}
                            {o.dana.bukti_url.startsWith('http') ? (
                              <a href={o.dana.bukti_url} target="_blank" rel="noreferrer">{o.dana.bukti_nama ?? o.dana.bukti_url}</a>
                            ) : (
                              <span>{o.dana.bukti_nama ?? o.dana.bukti_url}</span>
                            )}
                          </p>
                        ) : (
                          <p className="dash-row-meta">Berkas bukti: {o.dana?.bukti_nama ?? '-'}</p>
                        )}
                        <div className="field-group" style={{ margin: '10px 0' }}>
                          <label htmlFor={`catatan-tolak-${o.id}`} className="field-label">
                            Catatan bila ditolak
                          </label>
                          <input
                            id={`catatan-tolak-${o.id}`}
                            type="text"
                            className="field-input"
                            placeholder="Contoh: nominal kurang Rp1.000, unggah bukti yang benar"
                            value={catatanTolak[o.id] ?? ''}
                            onChange={(e) => setCatatanTolak((prev) => ({ ...prev, [o.id]: e.target.value }))}
                          />
                        </div>
                        <div className="dash-row-actions" style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn-primary"
                            disabled={buktiBusyId === o.id}
                            onClick={() =>
                              setConfirm({
                                judul: `Verifikasi bukti transfer ${o.kode}?`,
                                isi: (
                                  <>
                                    <p>Anda menyatakan nominal dan pengirimnya cocok dengan mutasi. Dana langsung berstatus ditahan dan kelompok tani bisa mengirim jagungnya.</p>
                                    <div className="dash-dialog-summary">
                                      <div><span>Harga petani</span><strong>{formatRupiah(o.harga_petani)}</strong></div>
                                      <div><span>Margin (maks 5%)</span><strong>{formatRupiah(o.margin)}</strong></div>
                                      <div><span>Total ditahan</span><strong>{formatRupiah(o.harga_total)}</strong></div>
                                      <div><span>Pengirim</span><strong>{o.dana?.nama_pengirim ?? '-'} ({o.dana?.bank_asal ?? '-'})</strong></div>
                                    </div>
                                  </>
                                ),
                                labelKonfirmasi: 'Ya, bukti cocok',
                                onKonfirmasi: () => handleVerifikasiBukti(o, true),
                              })
                            }
                          >
                            Verifikasi bukti
                          </button>
                          <button
                            type="button"
                            className="dash-outline-btn"
                            disabled={buktiBusyId === o.id}
                            onClick={() => {
                              if (!(catatanTolak[o.id] ?? '').trim()) {
                                showToast('gagal', 'Isi catatan penolakan dulu supaya peternak tahu yang harus diperbaiki.');
                                return;
                              }
                              setConfirm({
                                judul: `Tolak bukti transfer ${o.kode}?`,
                                isi: (
                                  <p>
                                    Peternak diminta mengunggah ulang dengan catatan: {(catatanTolak[o.id] ?? '').trim()}
                                  </p>
                                ),
                                labelKonfirmasi: 'Ya, tolak bukti',
                                nada: 'bahaya',
                                onKonfirmasi: () => handleVerifikasiBukti(o, false),
                              });
                            }}
                          >
                            Tolak bukti
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              )}

              <section className="dash-card">
                <h2 className="dash-section-title" style={{ marginBottom: '14px' }}>
                  Dana per pesanan
                </h2>
                {orders.length === 0 ? (
                  <EmptyState
                    judul="Belum ada pesanan"
                    isi="Monitor dana terisi setelah pesanan pertama dibuat dan transfernya tercatat."
                  />
                ) : (
                  <div className="dash-table-wrap">
                    <Table className="dash-table">
                      <TableHeader>
                        <TableRow>
                          <TableHead>Pesanan</TableHead>
                          <TableHead>Rincian Dana</TableHead>
                          <TableHead>Status Pesanan</TableHead>
                          <TableHead>Status Dana</TableHead>
                          <TableHead>Rilis / Tenggat</TableHead>
                          <TableHead>Aksi</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {orders.map((o) => {
                          const dStatus = o.dana?.status ?? 'BELUM_ADA';
                          const canManualRelease =
                            o.status === 'DITERIMA' && dStatus === 'DITAHAN';
                          const rilis =
                            dStatus === 'DITAHAN' && o.serah_terima?.tanggal
                              ? rilisDanaPada(o.serah_terima.tanggal)
                              : null;
                          return (
                            <TableRow key={o.id}>
                              <TableCell data-label="Pesanan">
                                <strong>{o.kode}</strong>
                                <div className="field-hint">
                                  {formatDate(o.dibuat_pada)}
                                </div>
                              </TableCell>
                              <TableCell data-label="Rincian Dana">
                                <div>Petani: {formatRupiah(o.harga_petani)}</div>
                                <div className="field-hint">
                                  Margin: {formatRupiah(o.margin)} • Total:{' '}
                                  {formatRupiah(o.harga_total)}
                                </div>
                              </TableCell>
                              <TableCell data-label="Status Pesanan">
                                <StatusBadge status={o.status} />
                              </TableCell>
                              <TableCell data-label="Status Dana">
                                <StatusBadge status={statusPembayaran(o.status, o.dana?.status)} />
                              </TableCell>
                              <TableCell data-label="Rilis / Tenggat">
                                {o.status === 'SENGKETA'
                                  ? 'Menunggu putusan Ketua'
                                  : rilis
                                  ? `Rilis ${tanggalDanJarak(rilis)}`
                                  : dStatus === 'DILEPAS'
                                  ? 'Sudah rilis'
                                  : dStatus === 'DIKEMBALIKAN'
                                  ? 'Dikembalikan ke peternak'
                                  : dStatus === 'MENUNGGU_VERIFIKASI'
                                  ? 'Menunggu verifikasi admin'
                                  : dStatus === 'BUKTI_DITOLAK'
                                  ? 'Menunggu unggah ulang'
                                  : dStatus === 'BELUM_ADA'
                                  ? 'Menunggu bukti peternak'
                                  : 'Setelah serah terima'}
                              </TableCell>
                              <TableCell data-label="Aksi">
                                {canManualRelease ? (
                                  <button
                                    type="button"
                                    className="btn-primary"
                                    disabled={releasingId === o.id}
                                    onClick={() =>
                                      setConfirm({
                                        judul: `Rilis dana ${o.kode} sekarang?`,
                                        isi: (
                                          <>
                                            <p>
                                              Pesanan sudah diterima peternak.
                                              Dana dilepas manual ke kelompok
                                              tani tanpa menunggu jadwal
                                              otomatis.
                                            </p>
                                            <div className="dash-dialog-summary">
                                              <div>
                                                <span>Bagian petani</span>
                                                <strong>
                                                  {formatRupiah(o.harga_petani)}
                                                </strong>
                                              </div>
                                              <div>
                                                <span>Total dana ditahan</span>
                                                <strong>
                                                  {formatRupiah(o.harga_total)}
                                                </strong>
                                              </div>
                                            </div>
                                          </>
                                        ),
                                        labelKonfirmasi: 'Ya, rilis dana',
                                        onKonfirmasi: () =>
                                          handleManualRelease(o),
                                      })
                                    }
                                  >
                                    {releasingId === o.id
                                      ? 'Memproses…'
                                      : 'Rilis manual'}
                                  </button>
                                ) : o.status === 'SENGKETA' ? (
                                  <span className="field-hint" style={{ color: 'var(--danger)' }}>
                                    Ditahan sengketa
                                  </span>
                                ) : (
                                  '-'
                                )}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </section>
              {audit.length > 0 && (
                <section className="dash-card">
                  <h2 className="dash-section-title" style={{ marginBottom: '14px' }}>
                    Riwayat pembayaran
                  </h2>
                  <ul style={{ margin: 0, paddingLeft: '18px', lineHeight: 1.8, color: 'var(--text-muted)' }}>
                    {audit.slice(0, 20).map((a) => (
                      <li key={a.id}>
                        {formatDate(a.dibuat_pada)} — {a.oleh_nama}: {a.catatan ?? a.aksi}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}

          {activeSection === 'indikator' && (
            <div>
              <div className="dash-header-row">
                <div>
                  <h1 className="dash-title">Enam Indikator Kemitraan</h1>
                  <p className="section-desc">
                    Seluruh angka dihitung langsung dari data transaksi di database tanpa perkiraan.
                  </p>
                </div>
              </div>

              <div className="dash-card">
                <div className="dash-table-wrap">
                  <Table className="dash-table">
                    <TableHeader>
                      <TableRow>
                        <TableHead>#</TableHead>
                        <TableHead>Indikator</TableHead>
                        <TableHead>Nilai Saat Ini</TableHead>
                        <TableHead>Pembanding / Catatan Data</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <TableRow>
                        <TableCell data-label="#">1</TableCell>
                        <TableCell data-label="Indikator"><strong>Harga efektif pakan/kg vs baseline</strong></TableCell>
                        <TableCell data-label="Nilai Saat Ini">
                          {effectiveFeedPrice !== null
                            ? `${formatRupiah(effectiveFeedPrice)} / kg`
                            : 'Belum ada pesanan'}
                        </TableCell>
                        <TableCell data-label="Pembanding / Catatan Data">
                          Baseline referensi:{' '}
                          {baselineTotalPrice !== null
                            ? `${formatRupiah(baselineTotalPrice)} / kg`
                            : 'Belum ditetapkan'}
                        </TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell data-label="#">2</TableCell>
                        <TableCell data-label="Indikator"><strong>Fill rate komitmen & ketepatan 7 hari</strong></TableCell>
                        <TableCell data-label="Nilai Saat Ini">
                          Fill rate: {fillRatePct !== null ? `${fillRatePct}%` : '-'}
                        </TableCell>
                        <TableCell data-label="Pembanding / Catatan Data">
                          Ketepatan ≤ 7 hari:{' '}
                          {onTimePct !== null
                            ? `${onTimePct}% (${onTimeCount}/${deliveredWithSt.length} serah terima)`
                            : 'Belum ada serah terima'}
                        </TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell data-label="#">3</TableCell>
                        <TableCell data-label="Indikator"><strong>Proporsi repeat order</strong></TableCell>
                        <TableCell data-label="Nilai Saat Ini">
                          {repeatOrderPct !== null ? `${repeatOrderPct}%` : '-'}
                        </TableCell>
                        <TableCell data-label="Pembanding / Catatan Data">
                          {repeatBuyers} dari {uniqueBuyers} peternak memesan lebih dari 1 kali
                        </TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell data-label="#">4</TableCell>
                        <TableCell data-label="Indikator"><strong>Proporsi transaksi di luar pencatatan</strong></TableCell>
                        <TableCell data-label="Nilai Saat Ini">
                          {unrecordedPct !== null ? `${unrecordedPct}%` : '-'}
                        </TableCell>
                        <TableCell data-label="Pembanding / Catatan Data">
                          {unrecordedDeliveries} dari {nonCancelledOrders.length} pesanan selesai tanpa bukti kirim/terima
                        </TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell data-label="#">5</TableCell>
                        <TableCell data-label="Indikator"><strong>Waktu siklus pesanan hingga dana rilis</strong></TableCell>
                        <TableCell data-label="Nilai Saat Ini">
                          {avgCycleDays !== null ? `${avgCycleDays} hari` : '-'}
                        </TableCell>
                        <TableCell data-label="Pembanding / Catatan Data">
                          Dihitung dari {releasedOrders.length} pesanan yang dananya telah dilepas
                        </TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell data-label="#">6</TableCell>
                        <TableCell data-label="Indikator"><strong>Jumlah & jenis sengketa</strong></TableCell>
                        <TableCell data-label="Nilai Saat Ini">{disputes.length} sengketa</TableCell>
                        <TableCell data-label="Pembanding / Catatan Data">
                          Mutu: {disputeByType.mutu} • Jumlah: {disputeByType.jumlah} • Keterlambatan: {disputeByType.keterlambatan}
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  );
};
