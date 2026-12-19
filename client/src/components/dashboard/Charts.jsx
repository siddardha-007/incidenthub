import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatTrendDate } from '../../utils/formatters';

const AXIS_TICK = { fill: '#686653', fontSize: 12 };
const TOOLTIP_STYLE = { border: '1px solid #e5e3e4', borderRadius: 6, fontSize: 12, boxShadow: 'none' };

// data: incidentTrend = [{ date: 'YYYY-MM-DD', count }]
export function TrendChart({ data }) {
  return (
    <div className="h-64" role="img" aria-label="Bar chart of incidents created per day during the last seven days">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#e5e3e4" />
          <XAxis dataKey="date" tickFormatter={formatTrendDate} tickLine={false} axisLine={false} tick={AXIS_TICK} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={AXIS_TICK} />
          <Tooltip
            cursor={{ fill: '#e5e3e4', opacity: 0.4 }}
            labelFormatter={formatTrendDate}
            formatter={(value) => [value, 'Incidents created']}
            contentStyle={TOOLTIP_STYLE}
          />
          <Bar dataKey="count" fill="#047c58" radius={[3, 3, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// Horizontal bars used for both severity and status.
// data: [{ severity|status, count }], nameKey: 'severity' | 'status', colors: { label: '#hex' }
export function DistributionChart({ data, nameKey, colors, label }) {
  return (
    <div className="h-56" role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid horizontal={false} stroke="#e5e3e4" />
          <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} tick={AXIS_TICK} />
          <YAxis type="category" dataKey={nameKey} width={92} tickLine={false} axisLine={false} tick={AXIS_TICK} />
          <Tooltip cursor={{ fill: '#e5e3e4', opacity: 0.4 }} formatter={(value) => [value, 'Incidents']} contentStyle={TOOLTIP_STYLE} />
          <Bar dataKey="count" radius={[0, 3, 3, 0]} barSize={16}>
            {data.map((row) => (
              <Cell key={row[nameKey]} fill={colors[row[nameKey]]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}