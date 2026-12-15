import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { labelStatus } from '../lib/dashflow';

export interface StatusSlice {
  status: string;
  jumlah: number;
}

const COLORS = ['#004b2b', '#2c9200', '#ffa000', '#7fb069', '#c96f2e', '#5d6f61', '#b42318'];

/** Hitung pesanan per status dari data nyata; status kosong tidak ditampilkan. */
export function countByStatus(rows: { status: string }[]): StatusSlice[] {
  const map = new Map<string, number>();
  for (const r of rows) map.set(r.status, (map.get(r.status) ?? 0) + 1);
  return [...map.entries()]
    .map(([status, jumlah]) => ({ status, jumlah }))
    .sort((a, b) => b.jumlah - a.jumlah);
}

/** Donat pesanan per status dengan legenda kata + angka, bukan warna saja. */
export const StatusDonut: React.FC<{ data: StatusSlice[]; judul: string }> = ({
  data,
  judul,
}) => {
  const total = data.reduce((a, d) => a + d.jumlah, 0);
  return (
    <section className="dash-card dash-chart-card" aria-label={judul}>
      <div className="dash-chart-head">
        <h2>{judul}</h2>
        <span>{total} total</span>
      </div>
      {total === 0 ? (
        <p className="dash-chart-empty">Belum ada data untuk ditampilkan.</p>
      ) : (
        <div className="dash-chart-body">
          <ResponsiveContainer width="100%" height={190}>
            <PieChart>
              <Pie
                data={data}
                dataKey="jumlah"
                nameKey="status"
                innerRadius={52}
                outerRadius={78}
                paddingAngle={2}
                isAnimationActive={false}
                stroke="#fff"
                strokeWidth={2}
              >
                {data.map((d, i) => (
                  <Cell key={d.status} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value, name) => [
                  `${value} pesanan`,
                  labelStatus(String(name)),
                ]}
              />
            </PieChart>
          </ResponsiveContainer>
          <ul className="dash-chart-legend">
            {data.map((d, i) => (
              <li key={d.status}>
                <span
                  className="dash-legend-dot"
                  style={{ background: COLORS[i % COLORS.length] }}
                  aria-hidden="true"
                />
                <span>{labelStatus(d.status)}</span>
                <strong>{d.jumlah}</strong>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};

export interface BarPoint {
  label: string;
  nilai: number;
}

/** Batang perbandingan dua angka nyata, misalnya kebutuhan vs stok. */
export const CompareBars: React.FC<{
  judul: string;
  satuan: string;
  data: BarPoint[];
  formatNilai: (n: number) => string;
  formatSumbu?: (n: number) => string;
  ticksSumbu?: number[];
  domainSumbu?: [number, number];
}> = ({ judul, satuan, data, formatNilai, formatSumbu, ticksSumbu, domainSumbu }) => (
  <section className="dash-card dash-chart-card" aria-label={judul}>
    <div className="dash-chart-head">
      <h2>{judul}</h2>
      <span>{satuan}</span>
    </div>
    <ResponsiveContainer width="100%" height={190}>
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e3ead9" />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 12, fill: '#43594a' }}
          axisLine={{ stroke: '#d7e2cf' }}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 12, fill: '#43594a' }}
          axisLine={false}
          tickLine={false}
          width={64}
          ticks={ticksSumbu}
          domain={domainSumbu}
          tickFormatter={(v: number) => (formatSumbu ?? formatNilai)(v)}
        />
        <Tooltip
          formatter={(value) => [`${formatNilai(Number(value))} ${satuan}`, judul]}
          cursor={{ fill: 'rgba(44,146,0,0.07)' }}
        />
        <Bar dataKey="nilai" radius={[6, 6, 0, 0]} maxBarSize={72} isAnimationActive={false}>
          {data.map((d, i) => (
            <Cell key={d.label} fill={i === 0 ? '#ffa000' : '#004b2b'} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  </section>
);
