import { ReportPanels } from './components/ReportPanels';
import { DailyCheckins } from './components/DailyCheckins';
import { DailyStats } from './components/DailyStats';
import { Sidebar } from './components/Sidebar';
import { useEffect, useState } from 'react';
import { CalendarBlankIcon } from '@phosphor-icons/react/dist/csr/CalendarBlank';
import { CheckIcon } from '@phosphor-icons/react/dist/csr/Check';
import { CaretLeftIcon } from '@phosphor-icons/react/dist/csr/CaretLeft';
import { CaretRightIcon } from '@phosphor-icons/react/dist/csr/CaretRight';
import { DropIcon } from '@phosphor-icons/react/dist/csr/Drop';
import { PlusIcon } from '@phosphor-icons/react/dist/csr/Plus';
import { XIcon } from '@phosphor-icons/react/dist/csr/X';
import { todayInTimezone, SLOTS } from '../../shared/domain';
import { api, send } from './lib/api';
import { formatDate, formatRange } from './lib/format';
import { ReadingForm } from './components/ReadingForm';
import { Modal } from './components/Modal';
import { ReadingTable } from './components/ReadingTable';
export default function Dashboard({ user, onLogout, timezone }) {
  const today = todayInTimezone(timezone);
  const [date, setDate] = useState(today);
  const [tab, setTab] = useState('Overview');
  const [period, setPeriod] = useState('mtd');
  const [data, setData] = useState(null);
  const [history, setHistory] = useState({ readings: [], pagination: { total: 0 } });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [toast, setToast] = useState('');
  const [refresh, setRefresh] = useState(0);
  const notify = (message) => {
    setToast(message);
    setRefresh((value) => value + 1);
  };
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 4000);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const promise =
      tab === 'History' ? api(`/readings?page=${page}&limit=12`) : api(`/reports?date=${date}`);
    promise
      .then((result) => {
        if (!active) return;
        if (tab === 'History') setHistory(result);
        else setData(result);
      })
      .catch((failure) => {
        if (!active) return;
        if (failure.status === 401) onLogout();
        else setError(failure.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [date, tab, page, refresh, onLogout]);
  async function save(values) {
    await api(
      editing?.id ? `/readings/${editing.id}` : '/readings',
      send(editing?.id ? 'PUT' : 'POST', values),
    );
    setEditing(null);
    notify(editing?.id ? 'Reading updated.' : 'Reading added.');
  }
  async function remove() {
    setDeletingBusy(true);
    try {
      await api(`/readings/${deleting.id}`, { method: 'DELETE' });
      setDeleting(null);
      if (history.readings.length === 1 && page > 1) setPage(page - 1);
      notify('Reading deleted.');
    } catch (failure) {
      setError(failure.message);
      setDeleting(null);
    } finally {
      setDeletingBusy(false);
    }
  }
  const daily = data?.daily;
  const selectedReport = data?.[period];
  const dailySlots = new Map((daily?.readings || []).map((reading) => [reading.slot, reading]));
  return (
    <div className="app-shell">
      <Sidebar user={user} tab={tab} setTab={setTab} onLogout={onLogout} onError={setError} />
      <div className="main-wrap">
        <header className="topbar">
          <span>Blood glucose journal</span>
          <span className="topbar-date">
            {formatDate(today, { day: 'numeric', month: 'long', year: 'numeric' })}
          </span>
        </header>
        <main id="main-content">
          <div className="page-heading">
            <div>
              <h1>
                {tab === 'Overview'
                  ? `Your daily overview, ${user.name.split(' ')[0]}.`
                  : tab === 'Reports'
                    ? 'Your glucose reports.'
                    : 'Your reading history.'}
              </h1>
              <p>
                {tab === 'Overview'
                  ? 'Record your readings and follow your daily patterns.'
                  : tab === 'Reports'
                    ? 'See the patterns in your daily and monthly readings.'
                    : 'Every check-in, all in one place.'}
              </p>
            </div>
            <button
              className="button primary"
              onClick={() =>
                setEditing({
                  date,
                  slot: SLOTS.find((slot) => !dailySlots.has(slot.value))?.value || 'fasting',
                  value: '',
                })
              }
            >
              <PlusIcon aria-hidden="true" size={19} />
              Add reading
            </button>
          </div>
          <div className="date-bar">
            <div className="tab-label">
              <span className="status-dot" />
              {tab === 'History'
                ? 'All your readings'
                : date === today
                  ? 'Today’s overview'
                  : formatDate(date)}
            </div>
            {tab !== 'History' && (
              <label className="date-control">
                <CalendarBlankIcon aria-hidden="true" size={17} />
                <span className="sr-only">Selected report date</span>
                <input
                  aria-label="Selected report date"
                  type="date"
                  value={date}
                  max={today}
                  onChange={(event) => {
                    if (event.target.value) setDate(event.target.value);
                  }}
                />
              </label>
            )}
          </div>
          {error && (
            <div className="error-banner" role="alert">
              {error}
              <button className="text-button" onClick={() => setRefresh((value) => value + 1)}>
                Try again
              </button>
            </div>
          )}
          {loading ? (
            <div className="loading-state" role="status">
              <span className="spinner" />
              Loading your readings…
            </div>
          ) : (
            !error && (
              <>
                {tab === 'History' ? (
                  <section className="panel">
                    <div className="section-heading">
                      <h2>All readings</h2>
                      <span className="muted">{history.pagination.total} total</span>
                    </div>
                    <ReadingTable
                      readings={history.readings}
                      showDate
                      onEdit={setEditing}
                      onDelete={setDeleting}
                    />
                    <div className="pagination">
                      <span>
                        Page {page} of {Math.max(1, Math.ceil(history.pagination.total / 12))}
                      </span>
                      <div>
                        <button
                          className="button secondary"
                          disabled={page === 1}
                          onClick={() => setPage(page - 1)}
                        >
                          <CaretLeftIcon aria-hidden="true" size={16} />
                          Previous
                        </button>
                        <button
                          className="button secondary"
                          disabled={page * 12 >= history.pagination.total}
                          onClick={() => setPage(page + 1)}
                        >
                          Next
                          <CaretRightIcon aria-hidden="true" size={16} />
                        </button>
                      </div>
                    </div>
                  </section>
                ) : (
                  <>
                    <DailyStats daily={daily} />
                    {tab === 'Overview' && (
                      <DailyCheckins daily={daily} date={date} onEdit={setEditing} />
                    )}
                    <ReportPanels report={selectedReport} period={period} setPeriod={setPeriod} />
                    <section className="panel readings-panel">
                      <div className="section-heading">
                        <h2>{date === today ? 'Today’s readings' : 'Daily readings'}</h2>
                        <span className="muted">{formatDate(date)}</span>
                      </div>
                      <ReadingTable
                        readings={daily?.readings || []}
                        onEdit={setEditing}
                        onDelete={setDeleting}
                      />
                    </section>
                    {tab === 'Reports' && (
                      <section className="panel report-comparison">
                        <div className="section-heading">
                          <h2>Report comparison</h2>
                        </div>
                        <div className="table-scroll">
                          <table>
                            <thead>
                              <tr>
                                <th>Report period</th>
                                <th>Highest</th>
                                <th>Lowest</th>
                                <th>Average</th>
                                <th>Count</th>
                              </tr>
                            </thead>
                            <tbody>
                              {[
                                ['daily', 'Daily'],
                                ['mtd', 'Month to date'],
                                ['monthly', 'Previous month'],
                              ].map(([key, label]) => (
                                <tr key={key}>
                                  <td>
                                    <strong>{label}</strong>
                                    <span className="table-date">{formatRange(data[key])}</span>
                                  </td>
                                  <td>{data[key].highest ?? '—'}</td>
                                  <td>{data[key].lowest ?? '—'}</td>
                                  <td>{data[key].average?.toFixed(1) ?? '—'}</td>
                                  <td>{data[key].count}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </section>
                    )}
                  </>
                )}
              </>
            )
          )}
          <footer className="page-footer">
            <span>
              <DropIcon aria-hidden="true" size={14} /> A little care, every day.
            </span>
            <span>Sweety records your readings. Your care team guides your treatment.</span>
          </footer>
        </main>
      </div>
      {editing && (
        <Modal
          title={editing.id ? 'Edit reading' : 'Add a reading'}
          onClose={() => setEditing(null)}
        >
          <ReadingForm
            initial={editing}
            today={today}
            onSubmit={save}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}
      {deleting && (
        <Modal
          title="Delete this reading?"
          onClose={() => {
            if (!deletingBusy) setDeleting(null);
          }}
        >
          <p className="delete-description">
            Remove the {SLOTS.find((slot) => slot.value === deleting.slot)?.label} reading of{' '}
            <strong>{deleting.value} mg/dl</strong> on {formatDate(deleting.date)}?
          </p>
          <div className="form-actions">
            <button
              className="button secondary"
              onClick={() => setDeleting(null)}
              disabled={deletingBusy}
            >
              Keep reading
            </button>
            <button className="button danger" onClick={remove} disabled={deletingBusy}>
              {deletingBusy ? 'Deleting…' : 'Delete reading'}
            </button>
          </div>
        </Modal>
      )}
      {toast && (
        <div className="toast" role="status">
          <CheckIcon aria-hidden="true" size={18} />
          {toast}
          <button
            className="icon-button"
            onClick={() => setToast('')}
            aria-label="Dismiss notification"
          >
            <XIcon aria-hidden="true" size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
