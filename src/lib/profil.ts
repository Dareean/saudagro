// Profil mitra Saudagro: validasi dan payload simpan.
//
// Batas keamanan halaman Profil: mitra hanya boleh mengubah data dirinya
// yang memang miliknya (nama, HP/WhatsApp, wilayah, kapasitas). Email
// adalah kunci masuk OTP, sedangkan jenis/peran dan status verifikasi
// ditentukan admin, jadi ketiganya TIDAK PERNAH masuk payload di sini,
// apa pun isi formulirnya. Payload dibangun field demi field, tidak
// pernah menyebar (spread) objek formulir atau baris mitra.

import { isValidIndonesianPhone } from './core.ts';

export interface ProfilForm {
  nama: string;
  hp: string;
  kabupaten: string;
  kecamatan: string;
  desa: string;
  kapasitas: string;
}

export type ProfilField = keyof ProfilForm;

export interface ProfilPayload {
  nama: string;
  hp: string;
  kabupaten: string;
  kecamatan: string;
  desa: string | null;
  kapasitas: string | null;
}

interface MitraProfilSumber {
  nama: string;
  hp: string;
  kabupaten: string;
  kecamatan: string;
  desa: string | null;
  kapasitas: string | null;
}

/** Isi awal formulir dari baris mitra yang sedang masuk. */
export function profilDariMitra(mitra: MitraProfilSumber): ProfilForm {
  return {
    nama: mitra.nama ?? '',
    hp: mitra.hp ?? '',
    kabupaten: mitra.kabupaten ?? '',
    kecamatan: mitra.kecamatan ?? '',
    desa: mitra.desa ?? '',
    kapasitas: mitra.kapasitas ?? '',
  };
}

/** Rapikan spasi tepi tiap field; perbandingan dan simpan memakai hasil ini. */
export function rapikanProfil(form: ProfilForm): ProfilForm {
  return {
    nama: form.nama.trim(),
    hp: form.hp.trim(),
    kabupaten: form.kabupaten.trim(),
    kecamatan: form.kecamatan.trim(),
    desa: form.desa.trim(),
    kapasitas: form.kapasitas.trim(),
  };
}

export type ProfilErrors = Partial<Record<ProfilField, string>>;

/** Validasi manusiawi, pesannya sama bahasanya dengan formulir pendaftaran. */
export function validasiProfil(form: ProfilForm): ProfilErrors {
  const f = rapikanProfil(form);
  const errors: ProfilErrors = {};
  if (!f.nama) {
    errors.nama = 'Nama wajib diisi.';
  }
  if (!f.hp) {
    errors.hp = 'Nomor HP atau WhatsApp wajib diisi.';
  } else if (!isValidIndonesianPhone(f.hp)) {
    errors.hp =
      'Gunakan nomor Indonesia yang diawali 08 atau +628 (contoh: 081234567890).';
  }
  if (!f.kabupaten) {
    errors.kabupaten = 'Kabupaten atau kota wajib diisi.';
  }
  if (!f.kecamatan) {
    errors.kecamatan = 'Kecamatan wajib diisi.';
  }
  return errors;
}

/**
 * Payload update ke tabel mitra. Hanya enam field milik mitra sendiri.
 * Desa dan kapasitas kosong disimpan sebagai null, sama seperti data awal.
 */
export function payloadProfil(form: ProfilForm): ProfilPayload {
  const f = rapikanProfil(form);
  return {
    nama: f.nama,
    hp: f.hp,
    kabupaten: f.kabupaten,
    kecamatan: f.kecamatan,
    desa: f.desa || null,
    kapasitas: f.kapasitas || null,
  };
}

/** True bila isi formulir (setelah dirapikan) beda dari data tersimpan. */
export function profilBerubah(form: ProfilForm, tersimpan: ProfilForm): boolean {
  const a = rapikanProfil(form);
  const b = rapikanProfil(tersimpan);
  return (
    a.nama !== b.nama ||
    a.hp !== b.hp ||
    a.kabupaten !== b.kabupaten ||
    a.kecamatan !== b.kecamatan ||
    a.desa !== b.desa ||
    a.kapasitas !== b.kapasitas
  );
}

export interface PerubahanProfil {
  field: ProfilField;
  label: string;
  sebelum: string;
  sesudah: string;
}

const LABEL_FIELD: Record<ProfilField, string> = {
  nama: 'Nama',
  hp: 'Nomor HP / WhatsApp',
  kabupaten: 'Kabupaten / Kota',
  kecamatan: 'Kecamatan',
  desa: 'Desa / Kelurahan',
  kapasitas: 'Kapasitas',
};

/** Daftar field yang berubah, untuk ringkasan konfirmasi sebelum simpan. */
export function daftarPerubahanProfil(
  form: ProfilForm,
  tersimpan: ProfilForm
): PerubahanProfil[] {
  const a = rapikanProfil(form);
  const b = rapikanProfil(tersimpan);
  const fields: ProfilField[] = [
    'nama',
    'hp',
    'kabupaten',
    'kecamatan',
    'desa',
    'kapasitas',
  ];
  return fields
    .filter((field) => a[field] !== b[field])
    .map((field) => ({
      field,
      label: LABEL_FIELD[field],
      sebelum: b[field] || '(kosong)',
      sesudah: a[field] || '(kosong)',
    }));
}
