import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type { SalesPoint } from '@/lib/hooks/useDashboardData';
import { formatPeso } from '@/lib/utils';

export function SalesChart({ data }: { data: SalesPoint[] }) {
  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid stroke="#30363D" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="label"
            stroke="#94A3B8"
            tick={{ fill: '#94A3B8', fontSize: 12 }}
            axisLine={{ stroke: '#30363D' }}
            tickLine={false}
          />
          <YAxis
            stroke="#94A3B8"
            tick={{ fill: '#94A3B8', fontSize: 12 }}
            axisLine={{ stroke: '#30363D' }}
            tickLine={false}
            tickFormatter={(v: number) => `₱${v}`}
          />
          <Tooltip
            contentStyle={{
              background: '#161B22',
              border: '1px solid #30363D',
              borderRadius: 8,
              color: '#F8FAFC',
              fontSize: 12,
            }}
            labelStyle={{ color: '#94A3B8' }}
            formatter={(v: number) => [formatPeso(v), 'Sales']}
          />
          <Line
            type="monotone"
            dataKey="total"
            stroke="#22C55E"
            strokeWidth={2}
            dot={{ r: 3, fill: '#22C55E', strokeWidth: 0 }}
            activeDot={{ r: 5, fill: '#22C55E' }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}