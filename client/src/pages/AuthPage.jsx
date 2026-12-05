import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck, LogIn, UserPlus, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';

const DEMO_USERS = [
  {
    email: 'aarav@campus.edu',
    name: 'Aarav Mehta',
    community: 'Sunrise College Campus'
  },
  {
    email: 'priya@colony.org',
    name: 'Priya Sharma',
    community: 'Greenwood Residential Colony'
  },
  {
    email: 'rohan@school.edu',
    name: 'Rohan Verma',
    community: 'Oakridge High School'
  }
];

export default function AuthPage() {
  const [mode, setMode] = useState('login');
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/';
  const navigate = useNavigate();
  const { login, register, demoLogin } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    displayName: '',
    community: '',
    email: '',
    password: ''
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const nextErrors = {};
    if (mode === 'register' && form.displayName.trim().length < 2) {
      nextErrors.displayName = 'Name must be at least 2 characters.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (form.password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }

    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login({ email: form.email.trim(), password: form.password });
        showToast('Signed in successfully!', 'success');
      } else {
        await register({
          displayName: form.displayName.trim(),
          community: form.community.trim() || 'Main Campus',
          email: form.email.trim(),
          password: form.password
        });
        showToast('Account created! Welcome to FINDIT.', 'success');
      }
      navigate(redirect, { replace: true });
    } catch (err) {
      setServerError(err.message || 'Authentication failed.');
      if (err.errors) setErrors(err.errors);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async (email) => {
    setSubmitting(true);
    setServerError('');
    try {
      const user = await demoLogin(email);
      showToast(`Signed in as ${user.displayName}`, 'success');
      navigate(redirect, { replace: true });
    } catch (err) {
      setServerError(err.message || 'Demo login unavailable.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: 480, margin: '12px auto' }}>
      <div className="card" style={{ padding: 28 }}>
        <div className="segmented-group" style={{ width: '100%', marginBottom: 22 }}>
          <button
            type="button"
            className={`segmented-btn ${mode === 'login' ? 'active' : ''}`}
            style={{ flex: 1 }}
            onClick={() => {
              setMode('login');
              setErrors({});
              setServerError('');
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`segmented-btn ${mode === 'register' ? 'active' : ''}`}
            style={{ flex: 1 }}
            onClick={() => {
              setMode('register');
              setErrors({});
              setServerError('');
            }}
          >
            Create Account
          </button>
        </div>

        <h1 style={{ fontSize: '1.5rem', marginBottom: 6 }}>
          {mode === 'login' ? 'Welcome back to FINDIT' : 'Join your community on FINDIT'}
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: '0 0 18px' }}>
          Your email is used only for login and is never visible to other users.
        </p>

        {serverError && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: 10,
              background: 'var(--lost-bg)',
              color: 'var(--lost-text)',
              border: '1px solid var(--lost-border)',
              marginBottom: 16,
              fontSize: '0.86rem'
            }}
          >
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-grid" noValidate>
          {mode === 'register' && (
            <>
              <div className="field">
                <label className="field-label" htmlFor="auth-name">Full Name</label>
                <input
                  id="auth-name"
                  type="text"
                  className={`input ${errors.displayName ? 'input-error' : ''}`}
                  placeholder="e.g., Ananya Singh"
                  value={form.displayName}
                  onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                />
                {errors.displayName && <span className="error-text">{errors.displayName}</span>}
              </div>

              <div className="field">
                <label className="field-label" htmlFor="auth-community">School / College / Colony</label>
                <input
                  id="auth-community"
                  type="text"
                  className="input"
                  placeholder="e.g., Sunrise College or Block C Colony"
                  value={form.community}
                  onChange={(e) => setForm({ ...form, community: e.target.value })}
                />
              </div>
            </>
          )}

          <div className="field">
            <label className="field-label" htmlFor="auth-email">Email Address</label>
            <input
              id="auth-email"
              type="email"
              className={`input ${errors.email ? 'input-error' : ''}`}
              placeholder="you@campus.edu"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            {errors.email && <span className="error-text">{errors.email}</span>}
          </div>

          <div className="field">
            <label className="field-label" htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              type="password"
              className={`input ${errors.password ? 'input-error' : ''}`}
              placeholder="At least 6 characters"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
            {errors.password && <span className="error-text">{errors.password}</span>}
          </div>

          <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
            {mode === 'login' ? <LogIn size={17} /> : <UserPlus size={17} />}
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>

        <div className="privacy-banner" style={{ marginTop: 18 }}>
          <ShieldCheck size={17} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>Protected with hashed passwords &amp; private claim threads.</span>
        </div>
      </div>

      {/* Quick Demo Accounts for instant local testing */}
      <div className="card" style={{ padding: 20, marginTop: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.92rem', marginBottom: 8 }}>
          <Sparkles size={16} color="#4F46E5" />
          Quick Demo Accounts (Local Testing)
        </div>
        <p style={{ margin: '0 0 12px', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          Switch between demo members with one click to test claiming, approving requests, and marking items returned:
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {DEMO_USERS.map((d) => (
            <button
              key={d.email}
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ justifyContent: 'space-between' }}
              disabled={submitting}
              onClick={() => handleDemo(d.email)}
            >
              <span>
                <strong>{d.name}</strong> · {d.community}
              </span>
              <span style={{ color: 'var(--primary)' }}>Use Account</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
