import { CheckIcon } from '@phosphor-icons/react/dist/csr/Check';
import { DropIcon } from '@phosphor-icons/react/dist/csr/Drop';
import { PlusIcon } from '@phosphor-icons/react/dist/csr/Plus';
import { SLOTS } from '../../../shared/domain';
export function DailyCheckins({ daily, date, onEdit }) {
  const dailySlots = new Map((daily?.readings || []).map((reading) => [reading.slot, reading]));
  return (
    <section className="panel daily-slots">
      <div className="section-heading">
        <div>
          <h2>Your daily check-ins</h2>
          <span className="section-subtitle">A place for each part of your day.</span>
        </div>
        <span className="count-pill">{daily?.count || 0} of 4 complete</span>
      </div>
      <div className="checkin-grid">
        {SLOTS.map((slot, index) => {
          const reading = dailySlots.get(slot.value);
          return (
            <button
              className={`checkin-card ${reading ? 'recorded' : ''}`}
              key={slot.value}
              onClick={() => onEdit(reading || { date, slot: slot.value, value: '' })}
              aria-label={
                reading
                  ? `Edit ${slot.label} reading, ${reading.value} mg/dl`
                  : `Add ${slot.label} reading`
              }
            >
              <div className="checkin-card-top">
                <span className={`slot-symbol slot-${index}`}>
                  <DropIcon aria-hidden="true" weight="duotone" size={18} />
                </span>
                {reading ? (
                  <span className="recorded-label">
                    <CheckIcon aria-hidden="true" size={13} />
                    Recorded
                  </span>
                ) : (
                  <PlusIcon aria-hidden="true" size={17} className="muted" />
                )}
              </div>
              <h3>{slot.short}</h3>
              <p>{slot.detail}</p>
              <div className="checkin-value">
                {reading ? (
                  <>
                    {reading.value}
                    <span>mg/dl</span>
                  </>
                ) : (
                  <span className="add-slot-text">Add a reading</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
