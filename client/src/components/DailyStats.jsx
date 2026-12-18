import { Activity, ArrowDownLeft, ArrowUpRight, Droplet } from 'lucide-react';
import { SLOTS } from '../../../shared/domain';
function StatCard({ label, value, icon: Icon, tone, average }) {
  return (
    <div className={`stat-card ${tone || ''}`}>
      <div className="stat-top">
        <span>{label}</span>
        <Icon size={19} />
      </div>
      <div className="stat-value">
        {value === null || value === undefined ? '—' : average ? value.toFixed(1) : value}
        <span>mg/dl</span>
      </div>
    </div>
  );
}

export function DailyStats({ daily }) {
  return (
    <div className="stats-grid">
      <StatCard
        label="Average glucose"
        value={daily?.average}
        icon={Activity}
        tone="stat-featured"
        average
      />
      <StatCard label="Highest reading" value={daily?.highest} icon={ArrowUpRight} />
      <StatCard label="Lowest reading" value={daily?.lowest} icon={ArrowDownLeft} />
      <div className="stat-card">
        <div className="stat-top">
          <span>Readings recorded</span>
          <Droplet size={19} />
        </div>
        <div className="stat-value">
          {daily?.count || 0}
          <span>of 4 readings</span>
        </div>
        <div className="progress-bars">
          {SLOTS.map((slot, index) => (
            <span key={slot.value} className={index < daily?.count ? 'filled' : ''} />
          ))}
        </div>
      </div>
    </div>
  );
}
