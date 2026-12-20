import { lazy, Suspense } from 'react';
import { CalendarBlankIcon } from '@phosphor-icons/react/dist/csr/CalendarBlank';
import { formatRange } from '../lib/format';
const TrendChart = lazy(() =>
  import('./TrendChart').then((module) => ({ default: module.TrendChart })),
);
export function ReportPanels({ report: selectedReport, period, setPeriod }) {
  return (
    <div className="report-layout">
      <section className="panel trend-panel">
        <div className="section-heading">
          <div>
            <h2>Glucose over time</h2>
            <span className="section-subtitle">Daily averages · mg/dl</span>
          </div>
          <div className="segmented-control" aria-label="Chart date range">
            {[
              ['mtd', 'This month'],
              ['monthly', 'Last month'],
            ].map(([value, label]) => (
              <button
                key={value}
                className={period === value ? 'selected' : ''}
                aria-pressed={period === value}
                onClick={() => setPeriod(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <Suspense
          fallback={
            <div className="chart loading-state" role="status">
              Loading chart…
            </div>
          }
        >
          <TrendChart report={selectedReport} />
        </Suspense>
        <div className="chart-footer">
          <span>
            <span className="legend-dot" />
            Daily average
          </span>
          <span>{formatRange(selectedReport)}</span>
        </div>
      </section>
      <section className="panel summary-panel">
        <div className="section-heading">
          <h2>{period === 'mtd' ? 'Month to date' : 'Previous month'}</h2>
          <CalendarBlankIcon aria-hidden="true" size={19} className="muted" />
        </div>
        <p className="section-subtitle">{formatRange(selectedReport)}</p>
        {selectedReport?.count ? (
          <>
            <div className="month-average">
              {selectedReport.average.toFixed(1)}
              <span>mg/dl average</span>
            </div>
            <div className="summary-row">
              <span>Highest</span>
              <strong>
                {selectedReport.highest}
                <small>mg/dl</small>
              </strong>
            </div>
            <div className="summary-row">
              <span>Lowest</span>
              <strong>
                {selectedReport.lowest}
                <small>mg/dl</small>
              </strong>
            </div>
            <div className="summary-row">
              <span>Total readings</span>
              <strong>{selectedReport.count}</strong>
            </div>
          </>
        ) : (
          <div className="empty-state compact">
            <p>No readings in this range yet.</p>
          </div>
        )}
      </section>
    </div>
  );
}
