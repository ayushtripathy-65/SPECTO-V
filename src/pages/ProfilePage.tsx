import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, ArrowLeft, Shield } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export const ProfilePage: React.FC = () => {
  const { user, logout } = useAuth();
  const { isDarkMode, toggleDarkMode } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--surface-1)' }}>
      <Navbar isDarkMode={isDarkMode} onToggleDarkMode={toggleDarkMode} />

      <main style={{ maxWidth: 680, margin: '0 auto', padding: '28px 24px 48px' }}>
        <div style={{ marginBottom: 16 }}>
          <Link
            to="/dashboard"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '12px',
              color: 'var(--text-secondary)',
              textDecoration: 'none',
            }}
          >
            <ArrowLeft size={13} />
            Back to dashboard
          </Link>
        </div>

        <div className="panel" style={{ padding: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
            <div>
              <h1 style={{ fontSize: '16px', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>
                Account profile
              </h1>
              <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', margin: '3px 0 0' }}>
                Authenticated via JWT session. Your form data stays local on your device.
              </p>
            </div>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '3px 9px',
                borderRadius: 'var(--r-pill)',
                background: 'var(--ok-bg)',
                color: 'var(--ok)',
                fontSize: '11px',
                fontWeight: 600,
              }}
            >
              <Shield size={11} />
              JWT active
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ padding: '12px 14px', background: 'var(--surface-1)', borderRadius: 'var(--r-md)', border: '1px solid var(--surface-border)' }}>
              <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginBottom: 3 }}>Name</div>
              <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>{user?.name}</div>
            </div>

            <div style={{ padding: '12px 14px', background: 'var(--surface-1)', borderRadius: 'var(--r-md)', border: '1px solid var(--surface-border)' }}>
              <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginBottom: 3 }}>Email</div>
              <div style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)' }}>{user?.email}</div>
            </div>

            <div style={{ padding: '12px 14px', background: 'var(--surface-1)', borderRadius: 'var(--r-md)', border: '1px solid var(--surface-border)' }}>
              <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginBottom: 3 }}>Account ID</div>
              <div style={{ fontSize: '12px', fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>{user?.id}</div>
            </div>
          </div>

          <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid var(--surface-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button
              onClick={toggleDarkMode}
              style={{
                padding: '7px 14px',
                fontSize: '12px',
                fontWeight: 500,
                color: 'var(--text-secondary)',
                background: 'var(--surface-1)',
                border: '1px solid var(--surface-border)',
                borderRadius: 'var(--r-md)',
                cursor: 'pointer',
                fontFamily: 'var(--font-body)',
              }}
            >
              Switch to {isDarkMode ? 'light' : 'dark'} theme
            </button>

            <button
              onClick={handleLogout}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 14px',
                fontSize: '12px',
                fontWeight: 600,
                color: 'var(--bad)',
                background: 'var(--bad-bg)',
                border: '1px solid color-mix(in srgb, var(--bad) 25%, transparent)',
                borderRadius: 'var(--r-md)',
                cursor: 'pointer',
                fontFamily: 'var(--font-body)',
              }}
            >
              <LogOut size={13} />
              Log out
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
