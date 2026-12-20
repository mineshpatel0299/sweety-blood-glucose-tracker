import { ChartLineUpIcon } from '@phosphor-icons/react/dist/csr/ChartLineUp';
import { ClockCounterClockwiseIcon } from '@phosphor-icons/react/dist/csr/ClockCounterClockwise';
import { SquaresFourIcon } from '@phosphor-icons/react/dist/csr/SquaresFour';
import { SignOutIcon } from '@phosphor-icons/react/dist/csr/SignOut';
import { Brand } from './Auth';
import { api } from '../lib/api';
export function Sidebar({ user, tab, setTab, onLogout, onError }) {
  return (
    <aside className="sidebar">
      <Brand />
      <nav aria-label="Main navigation">
        {[
          { name: 'Overview', icon: SquaresFourIcon },
          { name: 'Reports', icon: ChartLineUpIcon },
          { name: 'History', icon: ClockCounterClockwiseIcon },
        ].map(({ name, icon: Icon }) => (
          <button
            key={name}
            className={`nav-link ${tab === name ? 'active' : ''}`}
            onClick={() => setTab(name)}
            aria-current={tab === name ? 'page' : undefined}
          >
            <Icon aria-hidden="true" weight={tab === name ? 'fill' : 'regular'} size={20} />
            {name}
            {tab === name && <span className="nav-active-dot" />}
          </button>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="profile">
          <span className="avatar">{user.name.slice(0, 1).toUpperCase()}</span>
          <div>
            <strong>{user.name}</strong>
            <span>Personal account</span>
          </div>
          <button
            className="icon-button"
            onClick={async () => {
              try {
                await api('/auth/logout', { method: 'POST' });
                onLogout();
              } catch (failure) {
                onError(failure.message);
              }
            }}
            aria-label="Log out"
          >
            <SignOutIcon aria-hidden="true" size={18} />
          </button>
        </div>
      </div>
    </aside>
  );
}
