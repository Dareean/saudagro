import React from 'react';
import { labelStatus } from '../lib/dashflow';
import { Bar, BarChart, Cell, LabelList, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';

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
    <Card className="shadow-none" aria-label={judul}>
      <CardHeader className="flex flex-row items-baseline justify-between pb-2">
        <CardTitle className="text-base">{judul}</CardTitle>
        <span className="text-sm text-muted-foreground">{total} pesanan tercatat</span>
      </CardHeader>
      <CardContent>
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
      </CardContent>
    </Card>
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
  const config: ChartConfig = { nilai: { label: judul, color: '#004b2b' } };
  const warna = ['#ffa000', '#004b2b', '#2c9200', '#7fae6d'];
  return (
    <Card className="shadow-none" aria-label={judul}>
      <CardHeader className="flex flex-row items-baseline justify-between pb-2">
        <CardTitle className="text-base">{judul}</CardTitle>
        <span className="text-sm text-muted-foreground">{satuan}</span>
      </CardHeader>
      <CardContent>
        <ChartContainer config={config} className="h-44 w-full">
          <BarChart data={data} layout="vertical" margin={{ left: 8, right: 72, top: 4, bottom: 4 }}>
            <XAxis type="number" hide />
            <YAxis type="category" dataKey="label" width={92} tickLine={false} axisLine={false}
              tick={{ fontSize: 13, fill: '#43594a' }} />
            <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel
              formatter={(value) => `${formatNilai(Number(value))}${satuan === 'rupiah' ? '' : ` ${satuan}`}`} />} />
            <Bar dataKey="nilai" radius={6} barSize={26} isAnimationActive={false}>
              {data.map((d, i) => <Cell key={d.label} fill={warna[i % warna.length]} />)}
              <LabelList dataKey="nilai" position="right"
                formatter={(value: unknown) => `${formatNilai(Number(value))}${satuan === 'rupiah' ? '' : ` ${satuan}`}`}
                style={{ fontSize: 13, fontWeight: 700, fill: '#17301f' }} />
            </Bar>
          </BarChart>
        </ChartContainer>
        {catatan && <p className="mt-2 text-sm text-muted-foreground">{catatan}</p>}
      </CardContent>
    </Card>
  );
};
