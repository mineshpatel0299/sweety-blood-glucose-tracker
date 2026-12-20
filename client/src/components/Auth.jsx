import { useState } from 'react';
import { ArrowRightIcon } from '@phosphor-icons/react/dist/csr/ArrowRight';
import { CheckIcon } from '@phosphor-icons/react/dist/csr/Check';
import { DropIcon } from '@phosphor-icons/react/dist/csr/Drop';
import { EyeIcon } from '@phosphor-icons/react/dist/csr/Eye';
import { EyeSlashIcon } from '@phosphor-icons/react/dist/csr/EyeSlash';
import { api, send } from '../lib/api';
export function Brand() {
  return (
    <a className="brand" href="/" aria-label="Sweety home">
      <span className="brand-icon">
        <DropIcon aria-hidden="true" size={23} weight="fill" />
      </span>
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
      onLogin(data.user);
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
          <div className="orbit-art" aria-hidden="true">
            <div className="orbit one" />
            <div className="orbit two" />
            <div className="orbit three" />
            <DropIcon aria-hidden="true" size={100} weight="duotone" />
            <span className="orbit-number">A little care. Every day.</span>
          </div>
          <h1>
            Small check-ins.
            <br />A clearer picture.
          </h1>
          <p>
            A thoughtful space for your glucose readings,
            <br className="desktop-break" /> one day at a time.
          </p>
          <div className="auth-benefits">
            <span>
              <CheckIcon aria-hidden="true" size={16} /> Four simple daily slots
            </span>
            <span>
              <CheckIcon aria-hidden="true" size={16} /> Your data stays private
            </span>
          </div>
        </div>
        <span className="auth-footer">Made for the everyday act of taking care.</span>
      </section>
      <main className="auth-panel">
        <div className="auth-form-wrap">
          <div className="mobile-brand">
            <Brand />
          </div>
          <h2>{register ? 'Make room for better habits.' : 'Welcome back.'}</h2>
          <p className="auth-description">
            {register
              ? 'Create your account to start your daily record.'
              : 'Your next small step starts here.'}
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
              onClick={() => {
                setRegister(!register);
                setError('');
              }}
            >
              {register ? 'Log in' : 'Create an account'}
            </button>
          </p>
          <div className="demo-note">
            <strong>Take a look around</strong>
            <p>
              Demo: demo@sweety.app
              <br />
              Password: SweetyDemo123!
            </p>
            <button
              className="text-button"
              onClick={() =>
                setValues({ name: '', email: 'demo@sweety.app', password: 'SweetyDemo123!' })
              }
            >
              Use demo credentials <ArrowRightIcon aria-hidden="true" size={14} />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
