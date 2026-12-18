import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import { summarize } from '../../../shared/domain';
import { formatDate } from '../lib/format';
export function TrendChart({ report }) {
  const grouped = new Map();
  for (const reading of report?.readings || []) {
    if (!grouped.has(reading.date)) grouped.set(reading.date, []);
    grouped.get(reading.date).push(reading);
  }
  const points = [...grouped].map(([date, readings]) => ({
    date,
    average: summarize(readings).average,
  }));
  if (!points.length)
    return (
      <div className="chart-empty">
        <span>No readings in this range yet.</span>
        <p>Add a reading to start seeing your pattern.</p>
      </div>
    );
  return (
    <div
      className="chart"
      role="img"
      aria-label={`Line chart of daily averages for ${points.length} days. Values are also available in the reading history.`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 16, right: 20, bottom: 0, left: -15 }}>
          <CartesianGrid strokeDasharray="3 5" vertical={false} stroke="#e8ece6" />
          <XAxis
            dataKey="date"
            tickFormatter={(date) => formatDate(date, { day: 'numeric', month: 'short' })}
            tickLine={false}
            axisLine={false}
            minTickGap={45}
            tick={{ fontSize: 12, fill: '#7a827c' }}
            dy={12}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            domain={['auto', 'auto']}
            tick={{ fontSize: 12, fill: '#7a827c' }}
          />
          <Tooltip
            labelFormatter={(date) => formatDate(date)}
            formatter={(value) => [`${value} mg/dl`, 'Daily average']}
            contentStyle={{ borderRadius: 12, border: '1px solid #e2e7df' }}
          />
          <Line
            type="monotone"
            dataKey="average"
            stroke="#326b53"
            strokeWidth={2.5}
            dot={points.length < 3 ? { r: 4, fill: '#326b53' } : false}
            activeDot={{ r: 5, stroke: '#fff', strokeWidth: 3 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
