import React, { useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { labelStatus } from '../lib/dashflow';
import {
  daftarPerubahanProfil,
  payloadProfil,
  profilBerubah,
  profilDariMitra,
  rapikanProfil,
  validasiProfil,
  type ProfilErrors,
  type ProfilField,
  type ProfilForm,
} from '../lib/profil';
import { DashboardLayout, navForRole } from './DashboardLayout';
import { ConfirmDialog, StatusBadge, useDashToast, type ConfirmState } from './DashKit';
import { BusyLabel } from './Loading';

interface ProfilPageProps {
  onNavigate: (to: string) => void;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
}

/**
 * Menu Profil untuk ketiga peran. Mitra mengubah data dirinya sendiri;
 * email (kunci masuk OTP), peran, dan status verifikasi tampil terkunci
 * dan tidak pernah ikut terkirim saat simpan (lihat lib/profil.ts).
 */
export const ProfilPage: React.FC<ProfilPageProps> = ({ onNavigate }) => {
  const { mitra, refreshMitra } = useAuth();
  const { showToast, toastNode } = useDashToast();
  const [form, setForm] = useState<ProfilForm>(() =>
    mitra
      ? profilDariMitra(mitra)
      : { nama: '', hp: '', kabupaten: '', kecamatan: '', desa: '', kapasitas: '' }
  );
  const [tersimpan, setTersimpan] = useState<ProfilForm>(form);
  const [errors, setErrors] = useState<ProfilErrors>({});
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);

  const berubah = useMemo(() => profilBerubah(form, tersimpan), [form, tersimpan]);
  const perubahan = useMemo(
    () => daftarPerubahanProfil(form, tersimpan),
    [form, tersimpan]
  );

  if (!mitra) return null;

  const isAdmin = mitra.jenis === 'admin';
  const labelNama = isAdmin
    ? 'Nama'
    : mitra.jenis === 'kelompok_tani'
      ? 'Nama kelompok tani'
      : 'Nama kandang / usaha';
  const hintKapasitas =
    mitra.jenis === 'kelompok_tani'
      ? 'Tulis seperti saat mendaftar, contoh: 12 ha / 30000 kg per musim.'
      : 'Tulis seperti saat mendaftar, contoh: 2000 ekor / 6000 kg per bulan.';
  const labelPeran = isAdmin
    ? 'Admin Saudagro'
    : mitra.jenis === 'kelompok_tani'
      ? 'Kelompok Tani'
      : 'Peternak';

  const ubahField = (field: ProfilField, value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field]) {
      setErrors((e) => ({ ...e, [field]: undefined }));
    }
  };

  const batalkan = () => {
    setForm(tersimpan);
    setErrors({});
  };

  const simpan = async () => {
    setSaving(true);
    const { data, error } = await supabase
      .from('mitra')
      .update(payloadProfil(form))
      .eq('id', mitra.id)
      .select('id');
    setSaving(false);
    setConfirm(null);
    if (error) {
      showToast('gagal', `Profil belum tersimpan: ${error.message}`);
      return;
    }
    if (!data || (Array.isArray(data) && data.length === 0)) {
      showToast(
        'gagal',
        'Profil belum tersimpan. Muat ulang halaman lalu coba lagi, atau hubungi admin Saudagro.'
      );
      return;
    }
    const rapi = rapikanProfil(form);
    setForm(rapi);
    setTersimpan(rapi);
    setErrors({});
    await refreshMitra();
    showToast('berhasil', 'Profil tersimpan. Data baru langsung dipakai di dashboard Anda.');
  };

  const mintaSimpan = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!berubah || saving) return;
    const hasilValidasi = validasiProfil(form);
    if (Object.keys(hasilValidasi).length > 0) {
      setErrors(hasilValidasi);
      showToast('gagal', 'Ada isian yang belum benar. Periksa tanda merah di formulir.');
      const pertama = Object.keys(hasilValidasi)[0] as ProfilField;
      document.getElementById(`profil-${pertama}`)?.focus();
      return;
    }
    setErrors({});
    setConfirm({
      judul: 'Simpan perubahan profil?',
      isi: (
        <>
          <p>Perubahan berikut akan langsung dipakai sebagai data mitra Anda:</p>
          <div className="dash-dialog-summary profil-dialog-summary">
            {perubahan.map((p) => (
              <div key={p.field}>
                <span>{p.label}</span>
                <strong>
                  {p.sebelum} → {p.sesudah}
                </strong>
              </div>
            ))}
          </div>
        </>
      ),
      labelKonfirmasi: 'Ya, simpan profil',
      onKonfirmasi: simpan,
    });
  };

  const fieldError = (field: ProfilField) =>
    errors[field] ? (
      <p className="field-error" id={`profil-${field}-error`}>
        {errors[field]}
      </p>
    ) : null;

  const inputProps = (field: ProfilField) => ({
    id: `profil-${field}`,
    className: `field-input${errors[field] ? ' error' : ''}`,
    value: form[field],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      ubahField(field, e.target.value),
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? `profil-${field}-error` : undefined,
  });

  return (
    <DashboardLayout
      currentPath="/profil"
      navItems={navForRole(mitra.jenis)}
      roleLabel={labelPeran}
      onNavigate={onNavigate}
    >
      {toastNode}
      <ConfirmDialog state={confirm} busy={saving} onTutup={() => setConfirm(null)} />
      <div>
        <div className="dash-hello">
          <h1 className="dash-title">Profil</h1>
          <p className="section-desc">
            {isAdmin
              ? 'Perbarui nama, nomor WhatsApp, dan wilayah Anda di sini.'
              : 'Perbarui nama, nomor WhatsApp, wilayah, dan kapasitas usaha Anda di sini.'}{' '}
            Saudagro memakai data ini untuk menghubungi Anda dan menampilkan mitra
            di dashboard.
          </p>
        </div>

        <div className="profil-grid">
          <form className="profil-form" onSubmit={mintaSimpan} noValidate>
            <section aria-labelledby="profil-data-judul">
              <h2 id="profil-data-judul" className="profil-section-title">
                Data diri dan usaha
              </h2>
              <div className="form-grid">
                <div className="field-group">
                  <label htmlFor="profil-nama" className="field-label">
                    {labelNama} *
                  </label>
                  <input
                    type="text"
                    autoComplete="organization"
                    placeholder={
                      isAdmin
                        ? 'Nama Anda'
                        : mitra.jenis === 'kelompok_tani'
                          ? 'Contoh: Poktan Lembah Sigi'
                          : 'Contoh: Kandang Mamboro'
                    }
                    {...inputProps('nama')}
                  />
                  {fieldError('nama')}
                </div>
                <div className="field-group">
                  <label htmlFor="profil-hp" className="field-label">
                    Nomor HP / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="081234567890 atau +6281234567890"
                    {...inputProps('hp')}
                  />
                  {fieldError('hp')}
                  {!errors.hp && (
                    <p className="field-hint">
                      Nomor aktif yang bisa dihubungi admin dan mitra transaksi Anda.
                    </p>
                  )}
                </div>
              </div>
            </section>

            <section aria-labelledby="profil-wilayah-judul">
              <h2 id="profil-wilayah-judul" className="profil-section-title">
                Wilayah
              </h2>
              <div className="form-grid">
                <div className="form-row-2">
                  <div className="field-group">
                    <label htmlFor="profil-kabupaten" className="field-label">
                      Kabupaten / Kota *
                    </label>
                    <input
                      type="text"
                      placeholder="Contoh: Kabupaten Sigi"
                      {...inputProps('kabupaten')}
                    />
                    {fieldError('kabupaten')}
                  </div>
                  <div className="field-group">
                    <label htmlFor="profil-kecamatan" className="field-label">
                      Kecamatan *
                    </label>
                    <input
                      type="text"
                      placeholder="Contoh: Sigi Biromaru"
                      {...inputProps('kecamatan')}
                    />
                    {fieldError('kecamatan')}
                  </div>
                </div>
                <div className="field-group">
                  <label htmlFor="profil-desa" className="field-label">
                    Desa / Kelurahan
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Lolu"
                    {...inputProps('desa')}
                  />
                </div>
              </div>
            </section>

            {!isAdmin && (
              <section aria-labelledby="profil-kapasitas-judul">
                <h2 id="profil-kapasitas-judul" className="profil-section-title">
                  Kapasitas
                </h2>
                <div className="field-group">
                  <label htmlFor="profil-kapasitas" className="field-label">
                    {mitra.jenis === 'kelompok_tani'
                      ? 'Luas lahan dan perkiraan panen'
                      : 'Jumlah ayam dan kebutuhan jagung'}
                  </label>
                  <input type="text" {...inputProps('kapasitas')} />
                  <p className="field-hint">{hintKapasitas}</p>
                </div>
              </section>
            )}

            <div className="profil-savebar">
              <p
                className={`profil-save-state${berubah ? ' berubah' : ''}`}
                aria-live="polite"
              >
                <span aria-hidden="true" />
                {berubah
                  ? 'Ada perubahan yang belum disimpan'
                  : 'Semua perubahan sudah tersimpan'}
              </p>
              <div className="profil-save-actions">
                <button
                  type="button"
                  className="dash-outline-btn"
                  disabled={!berubah || saving}
                  onClick={batalkan}
                >
                  Batalkan perubahan
                </button>
                <button
                  type="submit"
                  className="profil-save-btn"
                  disabled={!berubah || saving}
                >
                  {saving ? <BusyLabel text="Menyimpan profil…" /> : 'Simpan Profil'}
                </button>
              </div>
            </div>
          </form>

          <aside className="profil-akun" aria-labelledby="profil-akun-judul">
            <div className="profil-akun-head">
              <span className="profil-avatar" aria-hidden="true">
                {initials(mitra.nama)}
              </span>
              <div>
                <h2 id="profil-akun-judul">{mitra.nama}</h2>
                <p>{labelPeran}</p>
              </div>
            </div>
            <dl className="profil-akun-list">
              <div>
                <dt>Email masuk</dt>
                <dd className="profil-email">{mitra.email || '-'}</dd>
              </div>
              <div>
                <dt>Peran</dt>
                <dd>{labelStatus(mitra.jenis)}</dd>
              </div>
              <div>
                <dt>Status verifikasi</dt>
                <dd>
                  <StatusBadge status={mitra.status_verifikasi} />
                </dd>
              </div>
            </dl>
            <p className="profil-akun-note">
              <Lock size={16} aria-hidden="true" />
              <span>
                Email adalah kunci masuk Anda: kode OTP dikirim ke alamat ini, jadi
                email tidak bisa diganti sendiri di sini. Peran dan status verifikasi
                juga ditentukan admin. Bila email perlu diganti, hubungi admin
                Saudagro lewat WhatsApp.
              </span>
            </p>
          </aside>
        </div>
      </div>
    </DashboardLayout>
  );
};
