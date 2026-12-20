import { PencilSimpleIcon } from '@phosphor-icons/react/dist/csr/PencilSimple';
import { TrashIcon } from '@phosphor-icons/react/dist/csr/Trash';
import { SLOTS } from '../../../shared/domain';
import { formatDate } from '../lib/format';
export function ReadingTable({ readings, onEdit, onDelete, showDate = false }) {
  if (!readings.length)
    return (
      <div className="empty-state">
        <h3>A fresh page for your readings.</h3>
        <p>Add your first reading to see it here.</p>
      </div>
    );
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            {showDate && <th>Date</th>}
            <th>Time slot</th>
            <th>
              Glucose <span className="muted">(mg/dl)</span>
            </th>
            <th>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {readings.map((reading) => (
            <tr key={reading.id}>
              {showDate && <td>{formatDate(reading.date)}</td>}
              <td>
                <span className={`slot-indicator ${reading.slot}`} />
                {SLOTS.find((slot) => slot.value === reading.slot)?.label}
              </td>
              <td className="reading-number">{reading.value}</td>
              <td className="table-actions">
                <button
                  className="icon-button"
                  aria-label={`Edit ${reading.slot} reading on ${reading.date}`}
                  onClick={() => onEdit(reading)}
                >
                  <PencilSimpleIcon aria-hidden="true" size={16} />
                </button>
                <button
                  className="icon-button delete-button"
                  aria-label={`Delete ${reading.slot} reading on ${reading.date}`}
                  onClick={() => onDelete(reading)}
                >
                  <TrashIcon aria-hidden="true" size={16} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
