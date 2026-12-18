import { useCallback, useEffect, useState } from 'react';
import { api } from './lib/api';
import { Auth, Brand } from './components/Auth';
import Dashboard from './Dashboard';

export default function App() {
  const [user, setUser] = useState(null);
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [ready, setReady] = useState(false);
  const [initialError, setInitialError] = useState('');
  const loadSession = useCallback(async () => {
    setInitialError('');
    try {
      const result = await api('/auth/me');
      setUser(result.user);
      setTimezone(result.timezone);
    } catch (error) {
      if (error.status !== 401) setInitialError(error.message);
    } finally {
      setReady(true);
    }
  }, []);
  useEffect(() => {
    loadSession();
  }, [loadSession]);
  const logout = useCallback(() => setUser(null), []);
  if (!ready)
    return (
      <div className="app-loading">
        <Brand />
        <span className="spinner" />
        Opening your space…
      </div>
    );
  if (initialError)
    return (
      <div className="app-loading">
        <Brand />
        <div role="alert">{initialError}</div>
        <button className="button primary" onClick={loadSession}>
          Try again
        </button>
      </div>
    );
  return user ? (
    <Dashboard user={user} timezone={timezone} onLogout={logout} />
  ) : (
    <Auth onLogin={() => loadSession()} />
  );
}
