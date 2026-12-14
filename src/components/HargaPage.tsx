import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { IS_DEMO } from '../lib/supabase';
const HargaChart = lazy(() => import('./HargaChart'));
import { Plus } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { getDashboardPathForRole, useAuth } from '../context/AuthContext';
import { formatDate, formatRupiah } from '../lib/format';
import { DashboardLayout, DashboardNavItem } from './DashboardLayout';
import {
  ConfirmDialog,
  ConfirmState,
  DashAlert,
  EmptyState,
  useDashToast,
} from './DashKit';
import { BusyLabel, SkeletonCards, SkeletonTable } from './Loading';

interface HargaHistoryRow {
  id: string;
  harga_per_kg: number;
  berlaku_dari: string;
  ditetapkan_oleh: string;
  ditetapkan_nama: string;
  disetujui_oleh: string | null;
  disetujui_nama: string;
  dibuat_pada: string;
}

interface AdminOption {
  id: string;
  nama: string;
}

interface HargaPageProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

export const HargaPage: React.FC<HargaPageProps> = ({
  currentPath,
  onNavigate,
}) => {
  const { mitra } = useAuth();
  const [history, setHistory] = useState<HargaHistoryRow[]>([]);
  const [admins, setAdmins] = useState<AdminOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [hargaPerKg, setHargaPerKg] = useState('');
  const [berlakuDari, setBerlakuDari] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [disetujuiOleh, setDisetujuiOleh] = useState('');
  const [saving, setSaving] = useState(false);
  const { showToast, toastNode } = useDashToast();
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);

  const isAdmin = mitra?.jenis === 'admin';
  const isAdminRoute = currentPath === '/admin/harga';

  const loadData = useCallback(async () => {
    if (!mitra) return;
    setLoading(true);
    setErrorMsg(null);

    const { data: histData, error: histErr } = await supabase.rpc(
      'list_harga_referensi'
    );

    if (histErr) {
      setErrorMsg(histErr.message);
    } else {
      setHistory((histData as HargaHistoryRow[]) || []);
    }

    if (mitra.jenis === 'admin') {
      const { data: admData } = await supabase
        .from('mitra')
        .select('id, nama')
        .eq('jenis', 'admin')
        .order('nama');
      const list = (admData as AdminOption[]) || [];
      setAdmins(list);
      if (!disetujuiOleh) {
        const other = list.find((a) => a.id !== mitra.id);
        if (other) setDisetujuiOleh(other.id);
      }
    }

    setLoading(false);
  }, [mitra, disetujuiOleh]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateHarga = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mitra || !isAdmin) return;
    

    const price = Number(hargaPerKg);
    if (!(price > 0) || !berlakuDari) {
      showToast('gagal', 'Masukkan harga per kg (lebih dari 0) dan tanggal berlaku.');
      return;
    }

    if (!disetujuiOleh || disetujuiOleh === mitra.id) {
      showToast('gagal', 'Penyetuju harga harus pengurus lain, bukan penetap sendiri.');
      return;
    }

    setSaving(true);
    const { error } = await supabase.from('harga_referensi').insert({
      harga_per_kg: price,
      berlaku_dari: berlakuDari,
      ditetapkan_oleh: mitra.id,
      disetujui_oleh: disetujuiOleh,
    });

    setSaving(false);
    if (error) {
      showToast('gagal', error.message);
      return;
    }

    setHargaPerKg('');
    setConfirm(null);
    showToast(
      'berhasil',
      `Harga referensi ${formatRupiah(price)} / kg berlaku mulai ${formatDate(berlakuDari)} untuk pesanan baru.`
    );
    await loadData();
  };

  const currentPrice = history[0] ?? null;
  const farmerPerKg = Number(currentPrice?.harga_per_kg ?? 0);
  const marginPerKg = Math.round(farmerPerKg * 0.05);
  const totalPerKg = farmerPerKg + marginPerKg;

  const backDashPath = mitra ? getDashboardPathForRole(mitra.jenis) : '/';
  const navItems: DashboardNavItem[] = isAdmin
    ? [
        { path: '/admin', label: 'Ringkasan' },
        { path: '/admin/harga', label: 'Tetapkan Harga' },
        { path: '/harga', label: 'Riwayat Harga' },
      ]
    : [
        { path: backDashPath, label: 'Dasbor Utama' },
        { path: '/harga', label: 'Harga Referensi' },
      ];

  return (
    <DashboardLayout
      currentPath={currentPath}
      navItems={navItems}
      roleLabel={
        isAdmin
          ? 'Admin'
          : mitra?.jenis === 'peternak'
          ? 'Peternak'
          : 'Kelompok Tani'
      }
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
        busy={saving}
        onTutup={() => setConfirm(null)}
      />

      {loading ? (
        <><SkeletonCards label="Memuat data harga referensi" /><SkeletonTable label="Memuat data harga referensi…" /></>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="dash-header-row" style={{ marginBottom: 0 }}>
            <div>
              <h1 className="dash-title">
                {isAdminRoute
                  ? 'Tetapkan Harga Referensi Mingguan'
                  : 'Harga Referensi Jagung'}
              </h1>
              <p className="section-desc">
                Harga acuan mingguan dari harga petani mitra dan harga pasar wilayah kemitraan untuk pesanan baru. Pada awal Tahap 1, acuannya harga petani Sigi dan pasar Palu. Pesanan yang sudah dibuat tetap memakai harga saat pesanan dibuat.
              </p>
            </div>
            {isAdmin && !isAdminRoute && (
              <button
                type="button"
                className="btn-primary"
                onClick={() => onNavigate('/admin/harga')}
              >
                <Plus size={16} aria-hidden="true" />
                Tetapkan Harga Baru
              </button>
            )}
          </div>

          {/* Current active reference price */}
          <div className="dash-grid-asymmetric" style={{ marginBottom: 0 }}>
            <section className="dash-card-primary">
              <p className="section-eyebrow">
                Harga Referensi Berlaku (Petani)
              </p>
              <div className="dash-kpi-value" style={{ marginBottom: '8px' }}>
                {currentPrice
                  ? `${formatRupiah(farmerPerKg)} / kg`
                  : 'Belum ditetapkan'}
              </div>
              {currentPrice && (
                <p style={{ color: 'rgba(255,255,255,0.88)', fontSize: '0.9rem' }}>
                  Berlaku mulai {formatDate(currentPrice.berlaku_dari)} •
                  Ditetapkan oleh {currentPrice.ditetapkan_nama} • Disetujui oleh{' '}
                  {currentPrice.disetujui_nama}
                </p>
              )}
            </section>

            <section className="dash-card">
              <p className="section-eyebrow">Acuan 3 Angka Katalog</p>
              {currentPrice ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
                  <div>
                    Harga petani: <strong>{formatRupiah(farmerPerKg)} / kg</strong>
                  </div>
                  <div>
                    Margin (maks 5%): <strong>{formatRupiah(marginPerKg)} / kg</strong>
                  </div>
                  <div>
                    Harga total peternak:{' '}
                    <strong style={{ color: 'var(--brand-primary)' }}>
                      {formatRupiah(totalPerKg)} / kg
                    </strong>
                  </div>
                </div>
              ) : (
                <p className="section-desc">Belum ada acuan harga aktif.</p>
              )}
            </section>
          </div>

          <section className="dash-card">
            <Suspense fallback={null}>
              <HargaChart data={history} demo={IS_DEMO} />
            </Suspense>
          </section>

          {isAdmin && isAdminRoute && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const price = Number(hargaPerKg);
                if (!(price > 0) || !berlakuDari) {
                  showToast(
                    'gagal',
                    'Masukkan harga per kg (lebih dari 0) dan tanggal berlaku.'
                  );
                  return;
                }
                if (!disetujuiOleh || disetujuiOleh === mitra?.id) {
                  showToast(
                    'gagal',
                    'Penyetuju harga harus pengurus lain, bukan penetap sendiri.'
                  );
                  return;
                }
                const marginBaru = Math.round(price * 0.05);
                const penyetuju =
                  admins.find((a) => a.id === disetujuiOleh)?.nama ?? '-';
                setConfirm({
                  judul: 'Tetapkan harga referensi baru?',
                  isi: (
                    <>
                      <p>
                        Harga ini berlaku untuk pesanan baru mulai{' '}
                        <strong>{formatDate(berlakuDari)}</strong>. Pesanan
                        yang sudah dibuat tetap memakai harga saat pesanan
                        dibuat.
                      </p>
                      <div className="dash-dialog-summary">
                        <div>
                          <span>Harga petani</span>
                          <strong>{formatRupiah(price)} / kg</strong>
                        </div>
                        <div>
                          <span>Margin (maks 5%)</span>
                          <strong>{formatRupiah(marginBaru)} / kg</strong>
                        </div>
                        <div>
                          <span>Harga total peternak</span>
                          <strong>{formatRupiah(price + marginBaru)} / kg</strong>
                        </div>
                        <div>
                          <span>Disetujui oleh</span>
                          <strong>{penyetuju}</strong>
                        </div>
                      </div>
                    </>
                  ),
                  labelKonfirmasi: 'Ya, tetapkan harga',
                  onKonfirmasi: () =>
                    handleCreateHarga({
                      preventDefault: () => {},
                    } as React.FormEvent),
                });
              }}
              className="dash-card"
            >
              <h2 style={{ fontSize: '1.15rem', marginBottom: '14px' }}>
                Input Harga Referensi Baru
              </h2>
              <div className="form-grid">
                <div className="form-row-2">
                  <div className="field-group">
                    <label htmlFor="ref-harga" className="field-label">
                      Harga Petani (Rp/kg) *
                    </label>
                    <input
                      id="ref-harga"
                      type="number"
                      min="1"
                      className="field-input"
                      placeholder="Contoh: 5200"
                      value={hargaPerKg}
                      onChange={(e) => setHargaPerKg(e.target.value)}
                    />
                  </div>

                  <div className="field-group">
                    <label htmlFor="ref-date" className="field-label">
                      Berlaku Mulai Tanggal *
                    </label>
                    <input
                      id="ref-date"
                      type="date"
                      className="field-input"
                      value={berlakuDari}
                      onChange={(e) => setBerlakuDari(e.target.value)}
                    />
                  </div>
                </div>

                <div className="field-group" style={{ maxWidth: '340px' }}>
                  <label htmlFor="ref-approve" className="field-label">
                    Disetujui Oleh (Ketua / Admin) *
                  </label>
                  <select
                    id="ref-approve"
                    className="field-input"
                    value={disetujuiOleh}
                    onChange={(e) => setDisetujuiOleh(e.target.value)}
                  >
                    {admins.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.nama}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={saving}
                  >
                    {saving ? <BusyLabel text="Menyimpan harga…" /> : 'Simpan Harga Referensi'}
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* History table */}
          <section className="dash-card">
            <h2 style={{ fontSize: '1.15rem', marginBottom: '14px' }}>
              Riwayat Harga Referensi
            </h2>
            {history.length === 0 ? (
              <EmptyState
                judul="Belum ada harga referensi"
                isi="Admin menetapkan harga petani mingguan dari harga petani mitra dan harga pasar wilayah kemitraan. Harga itu jadi acuan katalog dan pesanan baru."
              />
            ) : (
              <div className="dash-table-wrap">
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>Berlaku Dari</th>
                      <th>Harga Petani</th>
                      <th>Ditetapkan Oleh</th>
                      <th>Disetujui Oleh</th>
                      <th>Waktu Catat</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((row, idx) => (
                      <tr key={row.id}>
                        <td data-label="Berlaku Dari">
                          <strong>{formatDate(row.berlaku_dari)}</strong>
                          {idx === 0 && (
                            <span
                              className="dash-status-badge accent"
                              style={{ marginLeft: '8px' }}
                            >
                              Berlaku
                            </span>
                          )}
                        </td>
                        <td data-label="Harga Petani">
                          <strong>{formatRupiah(row.harga_per_kg)} / kg</strong>
                        </td>
                        <td data-label="Ditetapkan Oleh">{row.ditetapkan_nama}</td>
                        <td data-label="Disetujui Oleh">{row.disetujui_nama}</td>
                        <td data-label="Waktu Catat">{formatDate(row.dibuat_pada)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </DashboardLayout>
  );
};
