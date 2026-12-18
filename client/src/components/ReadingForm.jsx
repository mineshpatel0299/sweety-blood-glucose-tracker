import { useState } from 'react';
import { SLOTS, validateReading } from '../../../shared/domain.js';
export function ReadingForm({ initial, today, onSubmit, onCancel }) {
  const [values, setValues] = useState(initial || { date: today, slot: 'fasting', value: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const change = (event) => {
    setValues((previous) => ({ ...previous, [event.target.name]: event.target.value }));
    setErrors((previous) => ({ ...previous, [event.target.name]: undefined }));
    setError('');
  };
  async function submit(event) {
    event.preventDefault();
    const nextErrors = validateReading(values, today);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setSaving(true);
    setError('');
    try {
      await onSubmit(values);
    } catch (failure) {
      setError(failure.message);
      setErrors(failure.fields || {});
    } finally {
      setSaving(false);
    }
  }
  return (
    <form onSubmit={submit} noValidate className="reading-form">
      <label htmlFor="reading-value">
        Glucose value <span className="muted">(mg/dl)</span>
      </label>
      <input
        autoFocus
        id="reading-value"
        className="value-input"
        name="value"
        type="number"
        inputMode="numeric"
        min="40"
        max="600"
        step="1"
        placeholder="e.g. 120"
        value={values.value}
        onChange={change}
        aria-invalid={Boolean(errors.value)}
        aria-describedby={errors.value ? 'value-error' : undefined}
      />
      {errors.value && (
        <div className="field-error" id="value-error" role="alert">
          {errors.value}
        </div>
      )}
      <label htmlFor="reading-date">Date</label>
      <input
        id="reading-date"
        name="date"
        type="date"
        max={today}
        value={values.date}
        onChange={change}
        aria-invalid={Boolean(errors.date)}
        aria-describedby={errors.date ? 'date-error' : undefined}
      />
      {errors.date && (
        <div className="field-error" id="date-error" role="alert">
          {errors.date}
        </div>
      )}
      <fieldset>
        <legend>Time slot</legend>
        <div className="slot-options">
          {SLOTS.map((slot) => (
            <label
              className={`slot-option ${values.slot === slot.value ? 'selected' : ''}`}
              key={slot.value}
            >
              <input
                type="radio"
                name="slot"
                value={slot.value}
                checked={values.slot === slot.value}
                onChange={change}
              />
              <span>{slot.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {errors.slot && (
        <div className="field-error" role="alert">
          {errors.slot}
        </div>
      )}
      {error && (
        <div className="error-banner" role="alert">
          {error}
        </div>
      )}
      <div className="form-actions">
        <button type="button" className="button secondary" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
        <button className="button primary" disabled={saving}>
          {saving ? 'Saving…' : initial?.id ? 'Save changes' : 'Save reading'}
        </button>
      </div>
    </form>
  );
}
