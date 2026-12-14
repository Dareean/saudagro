import React from 'react';
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { formatRupiah } from '../lib/format';

export interface HargaPoint { berlaku_dari: string; harga_per_kg: number; }

const fmtTanggal = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime()) ? iso
    : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
};

/** Grafik harga referensi mingguan (Recharts). Data demo tetap berlabel contoh oleh pemanggil. */
export const HargaChart: React.FC<{ data: HargaPoint[]; demo?: boolean }> = ({ data, demo }) => {
  const rows = [...data]
    .sort((a, b) => a.berlaku_dari.localeCompare(b.berlaku_dari))
    .map((d) => ({ tanggal: fmtTanggal(d.berlaku_dari), harga: d.harga_per_kg }));
  if (rows.length < 2) {
    return <p className="ag-body">Grafik muncul setelah ada minimal dua harga referensi mingguan tercatat.</p>;
  }
  return (
    <figure className="ag-chart" aria-label={`Grafik harga referensi jagung mingguan${demo ? ', data contoh mode demo' : ''}`}>
      <figcaption>
        <strong>Harga referensi mingguan</strong>
        <span>{demo ? 'Data contoh mode demo, bukan harga pasar nyata' : 'Harga petani per kilogram, diperbarui tiap minggu'}</span>
      </figcaption>
      <ResponsiveContainer width="100%" height={260}>
        <AreaChart data={rows} margin={{ top: 12, right: 12, bottom: 0, left: 4 }}>
          <defs>
            <linearGradient id="agHargaFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2C9200" stopOpacity={0.32} />
              <stop offset="100%" stopColor="#2C9200" stopOpacity={0.03} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 6" stroke="rgba(0,75,43,.14)" vertical={false} />
          <XAxis dataKey="tanggal" tick={{ fontSize: 12, fill: '#42604d' }} axisLine={false} tickLine={false} />
          <YAxis
            domain={['dataMin - 200', 'dataMax + 200']}
            tickFormatter={(v: number) => `Rp${(v / 1000).toLocaleString('id-ID', { maximumFractionDigits: 1 })}rb`}
            tick={{ fontSize: 12, fill: '#42604d' }} axisLine={false} tickLine={false} width={64}
          />
          <Tooltip
            formatter={(value) => [`${formatRupiah(Number(value ?? 0))}/kg`, 'Harga petani']}
            labelFormatter={(label) => `Berlaku dari ${label}`}
            contentStyle={{ borderRadius: 16, border: '1px solid rgba(0,75,43,.16)', fontFamily: 'inherit' }}
          />
          <Area type="monotone" dataKey="harga" stroke="#004B2B" strokeWidth={3}
            fill="url(#agHargaFill)" dot={{ r: 4, fill: '#FFA000', stroke: '#004B2B', strokeWidth: 2 }}
            activeDot={{ r: 6 }} />
        </AreaChart>
      </ResponsiveContainer>
    </figure>
  );
};
export default HargaChart;
