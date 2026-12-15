import React from 'react';
import { labelStatus } from '../lib/dashflow';

export interface StatusSlice {
  status: string;
  jumlah: number;
}

/** Hitung pesanan per status dari data nyata; status kosong tidak ditampilkan. */
export function countByStatus(rows: { status: string }[]): StatusSlice[] {
  const map = new Map<string, number>();
  for (const r of rows) map.set(r.status, (map.get(r.status) ?? 0) + 1);
  return [...map.entries()]
    .map(([status, jumlah]) => ({ status, jumlah }))
    .sort((a, b) => b.jumlah - a.jumlah);
}

/**
 * Papan status pesanan sebagai baris buku kerja.
 * Tiap status satu baris: nama, batang sebanding jumlahnya, lalu angkanya.
 * Kata status selalu terbaca, warna hanya penegas.
 */
export const PapanStatus: React.FC<{ data: StatusSlice[]; judul: string }> = ({
  data,
  judul,
}) => {
  const total = data.reduce((a, d) => a + d.jumlah, 0);
  const terbanyak = Math.max(1, ...data.map((d) => d.jumlah));
  return (
    <section className="dash-board" aria-label={judul}>
      <div className="dash-board-head">
        <h2>{judul}</h2>
        <span>{total} pesanan tercatat</span>
      </div>
      {total === 0 ? (
        <p className="dash-board-empty">Belum ada pesanan tercatat.</p>
      ) : (
        <ul className="dash-status-rows">
          {data.map((d) => (
            <li key={d.status}>
              <span className="dash-status-name">{labelStatus(d.status)}</span>
              <span className="dash-status-track" aria-hidden="true">
                <span
                  className={`dash-status-fill dash-status-fill-${d.status.toLowerCase()}`}
                  style={{ width: `${Math.max(8, (d.jumlah / terbanyak) * 100)}%` }}
                />
              </span>
              <strong>{d.jumlah}</strong>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export interface BarPoint {
  label: string;
  nilai: number;
}

/**
 * Neraca dua angka kerja, misalnya kebutuhan melawan stok aktif.
 * Baris mendatar sebanding nilai, angka aslinya tertulis di kanan.
 */
export const NeracaAngka: React.FC<{
  judul: string;
  satuan: string;
  data: BarPoint[];
  formatNilai: (n: number) => string;
  catatan?: string;
}> = ({ judul, satuan, data, formatNilai, catatan }) => {
  const terbesar = Math.max(1, ...data.map((d) => d.nilai));
  return (
    <section className="dash-board" aria-label={judul}>
      <div className="dash-board-head">
        <h2>{judul}</h2>
        <span>{satuan}</span>
      </div>
      <ul className="dash-balance-rows">
        {data.map((d, i) => (
          <li key={d.label}>
            <span className="dash-balance-name">{d.label}</span>
            <span className="dash-balance-track" aria-hidden="true">
              <span
                className={i === 0 ? 'dash-balance-fill dash-balance-fill-need' : 'dash-balance-fill'}
                style={{ width: `${Math.max(2, (d.nilai / terbesar) * 100)}%` }}
              />
            </span>
            <strong>
              {formatNilai(d.nilai)} {satuan === 'rupiah' ? '' : satuan}
            </strong>
          </li>
        ))}
      </ul>
      {catatan && <p className="dash-board-note">{catatan}</p>}
    </section>
  );
};
