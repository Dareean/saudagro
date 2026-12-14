import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  hitungHarga, hitungTotalPesanan, statusAutoRilis, batasPutusanSengketa,
  sengketaLewatBatas, komposisiPakan, isValidIndonesianPhone, isPositiveNumber,
  kadarAirWajar,
} from '../src/lib/core.ts';

test('harga tiga angka: margin 5% terpisah', () => {
  const h = hitungHarga(5500);
  assert.equal(h.hargaPetaniPerKg, 5500);
  assert.equal(h.marginPerKg, 275);
  assert.equal(h.hargaJualPerKg, 5775);
});

test('margin tidak pernah lewat 5%', () => {
  assert.equal(hitungHarga(5500, 20).marginPersen, 5);
  assert.equal(hitungHarga(5500, -3).marginPersen, 0);
});

test('total pesanan konsisten petani + margin = total', () => {
  const t = hitungTotalPesanan(5500, 3000);
  assert.equal(t.hargaPetani + t.margin, t.hargaTotal);
  assert.equal(t.hargaTotal, 17325000);
});

test('kuantitas nol ditolak', () => {
  assert.throws(() => hitungTotalPesanan(5500, 0));
});

const serah = '2026-12-10T08:00:00.000Z';
test('auto-rilis: hari ke-1 menunggu', () => {
  const r = statusAutoRilis({ serahTerimaPada: serah, statusPesanan: 'DIKIRIM', adaSengketaAktif: false, sekarang: new Date('2026-12-11T08:00:00Z') });
  assert.equal(r.status, 'menunggu');
});
test('auto-rilis: hari ke-2 pengingat', () => {
  const r = statusAutoRilis({ serahTerimaPada: serah, statusPesanan: 'DIKIRIM', adaSengketaAktif: false, sekarang: new Date('2026-12-12T09:00:00Z') });
  assert.equal(r.status, 'pengingat_hari_ke_2');
});
test('auto-rilis: hari ke-3 siap rilis', () => {
  const r = statusAutoRilis({ serahTerimaPada: serah, statusPesanan: 'DIKIRIM', adaSengketaAktif: false, sekarang: new Date('2026-12-13T08:00:00Z') });
  assert.equal(r.status, 'siap_rilis');
});
test('sengketa aktif menahan dana melewati jadwal rilis', () => {
  const r = statusAutoRilis({ serahTerimaPada: serah, statusPesanan: 'SENGKETA', adaSengketaAktif: true, sekarang: new Date('2026-12-20T08:00:00Z') });
  assert.equal(r.status, 'ditahan_sengketa');
});
test('belum serah terima tidak rilis', () => {
  const r = statusAutoRilis({ serahTerimaPada: null, statusPesanan: 'DIKIRIM', adaSengketaAktif: false });
  assert.equal(r.status, 'belum_serah_terima');
});

test('batas putusan sengketa 7 hari', () => {
  assert.equal(batasPutusanSengketa('2026-12-01T00:00:00.000Z'), '2026-12-08T00:00:00.000Z');
  assert.equal(sengketaLewatBatas('2026-12-01T00:00:00Z', 'DIPROSES', new Date('2026-12-09T00:00:00Z')), true);
  assert.equal(sengketaLewatBatas('2026-12-01T00:00:00Z', 'DIPUTUS', new Date('2026-12-09T00:00:00Z')), false);
});

test('komposisi pakan 15:35:50 jumlahnya pas', () => {
  const k = komposisiPakan(1000);
  assert.deepEqual(k, { dedakKg: 150, konsentratKg: 350, jagungKg: 500 });
  const ganjil = komposisiPakan(777);
  assert.equal(ganjil.dedakKg + ganjil.konsentratKg + ganjil.jagungKg, 777);
});

test('validasi HP Indonesia', () => {
  assert.equal(isValidIndonesianPhone('081234567890'), true);
  assert.equal(isValidIndonesianPhone('+6281234567890'), true);
  assert.equal(isValidIndonesianPhone('0215551234'), false);
  assert.equal(isValidIndonesianPhone('abc'), false);
});

test('angka positif dan kadar air', () => {
  assert.equal(isPositiveNumber('12.5'), true);
  assert.equal(isPositiveNumber('0'), false);
  assert.equal(isPositiveNumber(''), false);
  assert.equal(kadarAirWajar(14.5), true);
  assert.equal(kadarAirWajar(25), false);
});
