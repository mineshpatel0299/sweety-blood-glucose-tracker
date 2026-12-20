import { useState } from 'react';
import { ArrowRightIcon } from '@phosphor-icons/react/dist/csr/ArrowRight';
import { EyeIcon } from '@phosphor-icons/react/dist/csr/Eye';
import { EyeSlashIcon } from '@phosphor-icons/react/dist/csr/EyeSlash';
import { api, send } from '../lib/api';
export function Brand() {
  return (
    <a className="brand" href="/" aria-label="Sweety home">
      sweety<span className="brand-dot">.</span>
    </a>
  );
}
export function Auth({ onLogin }) {
  const [register, setRegister] = useState(false);
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const change = (event) =>
    setValues((previous) => ({ ...previous, [event.target.name]: event.target.value }));
  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const data = await api(`/auth/${register ? 'register' : 'login'}`, send('POST', values));
      await onLogin(data.user);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-page">
      <main className="auth-panel" id="main-content">
        <div className="auth-form-wrap">
          <div className="auth-brand">
            <Brand />
          </div>
          <h1>{register ? 'Create your account.' : 'Welcome back.'}</h1>
          <p className="auth-description">
            {register ? 'Start your daily glucose record.' : 'Log in to your glucose journal.'}
          </p>
          <form onSubmit={submit} className="auth-form">
            {register && (
              <label>
                Full name
                <input
                  autoComplete="name"
                  name="name"
                  value={values.name}
                  onChange={change}
                  required
                  maxLength={80}
                  placeholder="Alex Morgan"
                />
              </label>
            )}
            <label>
              Email address
              <input
                autoComplete="email"
                name="email"
                type="email"
                value={values.email}
                onChange={change}
                required
                placeholder="you@example.com"
                maxLength={254}
              />
            </label>
            <label>
              Password
              <div className="password-field">
                <input
                  autoComplete={register ? 'new-password' : 'current-password'}
                  name="password"
                  type={visible ? 'text' : 'password'}
                  value={values.password}
                  onChange={change}
                  required
                  minLength={register ? 8 : undefined}
                  placeholder={register ? 'At least 8 characters' : 'Enter your password'}
                />
                <button
                  type="button"
                  className="icon-button"
                  onClick={() => setVisible(!visible)}
                  aria-label={visible ? 'Hide password' : 'Show password'}
                >
                  {visible ? (
                    <EyeSlashIcon aria-hidden="true" size={18} />
                  ) : (
                    <EyeIcon aria-hidden="true" size={18} />
                  )}
                </button>
              </div>
            </label>
            {error && (
              <div className="error-banner" role="alert">
                {error}
              </div>
            )}
            <button className="button primary" disabled={busy}>
              {busy ? 'Please wait…' : register ? 'Create account' : 'Log in'}
              <ArrowRightIcon aria-hidden="true" size={18} />
            </button>
          </form>
          <p className="auth-switch">
            {register ? 'Already have an account?' : 'New to Sweety?'}{' '}
            <button
              className="text-button"
              disabled={busy}
              onClick={() => {
                setRegister(!register);
                setError('');
              }}
            >
              {register ? 'Log in' : 'Create an account'}
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}
