import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const { isDarkMode, toggleDarkMode } = useTheme();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await register(name, email, password);
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      setError(err.message || 'Unable to create account');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--surface-1)', display: 'flex', flexDirection: 'column' }}>
      <header style={{ padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', maxWidth: 1120, width: '100%', margin: '0 auto' }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}>
          <ShieldCheck size={18} style={{ color: 'var(--accent)' }} />
          <span style={{ fontWeight: 700, fontSize: '15px', color: 'var(--text-primary)' }}>DataShadow</span>
        </Link>
        <button
          onClick={toggleDarkMode}
          style={{
            padding: '5px 10px',
            fontSize: '12px',
            color: 'var(--text-secondary)',
            background: 'none',
            border: '1px solid var(--surface-border)',
            borderRadius: 'var(--r-md)',
            cursor: 'pointer',
            fontFamily: 'var(--font-body)',
          }}
        >
          {isDarkMode ? 'Light' : 'Dark'}
        </button>
      </header>

      <main style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div className="panel" style={{ width: '100%', maxWidth: 400, padding: 28 }}>
          <h1 style={{ fontSize: '18px', fontWeight: 700, margin: '0 0 4px', color: 'var(--text-primary)' }}>
            Create an account
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text-tertiary)', margin: '0 0 20px' }}>
            Start running private-by-default loan and health pre-checks.
          </p>

          {error && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 12px',
                marginBottom: 16,
                borderRadius: 'var(--r-md)',
                background: 'var(--bad-bg)',
                color: 'var(--bad)',
                fontSize: '12px',
                fontWeight: 500,
              }}
            >
              <AlertCircle size={14} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label className="field-label" htmlFor="reg-name">Full name</label>
              <input
                id="reg-name"
                className="input"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Priya Sharma"
              />
            </div>

            <div>
              <label className="field-label" htmlFor="reg-email">Email</label>
              <input
                id="reg-email"
                className="input"
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label className="field-label" htmlFor="reg-password">Password</label>
              <input
                id="reg-password"
                className="input"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="At least 6 characters"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              style={{
                marginTop: 4,
                padding: '10px 16px',
                fontSize: '13px',
                fontWeight: 600,
                color: 'var(--text-inverse)',
                background: submitting ? 'var(--text-tertiary)' : 'var(--accent)',
                border: 'none',
                borderRadius: 'var(--r-md)',
                cursor: submitting ? 'not-allowed' : 'pointer',
                fontFamily: 'var(--font-body)',
              }}
            >
              {submitting ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', textAlign: 'center', margin: '18px 0 0' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--accent)', fontWeight: 600, textDecoration: 'none' }}>
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
};
