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
      <section className="auth-story">
        <Brand />
        <div className="auth-story-content">
          <h1>
            Your glucose.
            <br />A clearer picture.
          </h1>
          <p>A personal journal for your daily readings.</p>
          <div className="auth-visual" aria-hidden="true">
            <svg viewBox="0 0 480 180" fill="none">
              <path className="auth-chart-grid" d="M0 35H480M0 90H480M0 145H480" />
              <path
                className="auth-chart-line"
                d="M0 116C35 116 35 60 80 60S130 130 175 110S225 36 270 54S330 120 370 88S435 47 480 65"
              />
              <circle cx="270" cy="54" r="6" />
            </svg>
          </div>
        </div>
      </section>
      <main className="auth-panel" id="main-content">
        <div className="auth-form-wrap">
          <div className="mobile-brand">
            <Brand />
          </div>
          <h2>{register ? 'Create your account.' : 'Welcome back.'}</h2>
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
