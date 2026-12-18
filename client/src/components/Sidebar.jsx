import {
  ArrowUpRight,
  ChartNoAxesCombined,
  CircleHelp,
  Clock3,
  Droplet,
  LayoutDashboard,
  LogOut,
} from 'lucide-react';
import { Brand } from './Auth';
import { api } from '../lib/api';
export function Sidebar({ user, tab, setTab, onHelp, onLogout, onError }) {
  return (
    <aside className="sidebar">
      <Brand />
      <nav aria-label="Main navigation">
        {[
          { name: 'Overview', icon: LayoutDashboard },
          { name: 'Reports', icon: ChartNoAxesCombined },
          { name: 'History', icon: Clock3 },
        ].map(({ name, icon: Icon }) => (
          <button
            key={name}
            className={`nav-link ${tab === name ? 'active' : ''}`}
            onClick={() => setTab(name)}
            aria-current={tab === name ? 'page' : undefined}
          >
            <Icon size={20} />
            {name}
            {tab === name && <span className="nav-active-dot" />}
          </button>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="care-note">
          <div className="care-icon">
            <Droplet size={21} />
          </div>
          <h3>Your daily routine</h3>
          <p>Four check-ins, at your own pace.</p>
          <button onClick={onHelp} className="text-button">
            A quick guide <ArrowUpRight size={15} />
          </button>
        </div>
        <button className="nav-link help-link" onClick={onHelp}>
          <CircleHelp size={19} />
          Help & information
        </button>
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
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </aside>
  );
}
