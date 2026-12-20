import { HeartbeatIcon } from '@phosphor-icons/react/dist/csr/Heartbeat';
import { ArrowDownLeftIcon } from '@phosphor-icons/react/dist/csr/ArrowDownLeft';
import { ArrowUpRightIcon } from '@phosphor-icons/react/dist/csr/ArrowUpRight';
import { DropIcon } from '@phosphor-icons/react/dist/csr/Drop';
import { SLOTS } from '../../../shared/domain';
function StatCard({ label, value, icon: Icon, tone, average }) {
  return (
    <div className={`stat-card ${tone || ''}`}>
      <div className="stat-top">
        <span>{label}</span>
        <Icon aria-hidden="true" size={19} />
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
        icon={HeartbeatIcon}
        tone="stat-featured"
        average
      />
      <StatCard label="Highest reading" value={daily?.highest} icon={ArrowUpRightIcon} />
      <StatCard label="Lowest reading" value={daily?.lowest} icon={ArrowDownLeftIcon} />
      <div className="stat-card">
        <div className="stat-top">
          <span>Readings recorded</span>
          <DropIcon aria-hidden="true" size={19} />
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
