import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck, ChevronDown, AlertTriangle, UserCircle, LogOut } from 'lucide-react';
import { PresetProfile, SAMPLE_PROFILES } from '../mock/sampleUsers';
import { useAuth } from '../context/AuthContext';

interface Props {
  mode?: 'DATASHADOW' | 'TRADITIONAL';
  onToggleMode?: (mode: 'DATASHADOW' | 'TRADITIONAL') => void;
  isOnline?: boolean;
  isSimulatedOffline?: boolean;
  onToggleSimulatedOffline?: () => void;
  lastPingTime?: string;
  queuedCount?: number;
  onSelectProfile?: (profile: PresetProfile) => void;
  onTriggerRejectionTest?: () => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
}

export const Navbar: React.FC<Props> = ({
  mode,
  onToggleMode,
  isSimulatedOffline = false,
  onToggleSimulatedOffline,
  queuedCount = 0,
  onSelectProfile,
  onTriggerRejectionTest,
  isDarkMode,
  onToggleDarkMode,
}) => {
  const [samplesOpen, setSamplesOpen] = React.useState(false);
  const [moreOpen, setMoreOpen] = React.useState(false);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const isDashboard = location.pathname === '/dashboard';

  const navLinks = [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/history', label: 'History' },
    { to: '/threat-model', label: 'Threat Model' },
    { to: '/benchmarks', label: 'Benchmarks' },
    { to: '/profile', label: 'Profile' },
  ];

  const handleLogout = () => {
    setMoreOpen(false);
    logout();
    navigate('/login');
  };

  return (
    <header
      style={{
        background: 'var(--surface-0)',
        borderBottom: '1px solid var(--surface-border)',
        position: 'sticky',
        top: 0,
        zIndex: 50,
        boxShadow: 'var(--shadow-sm)',
      }}
    >
      <div
        className="nav-bar-inner"
        style={{
          maxWidth: 1280,
          margin: '0 auto',
          padding: '0 24px',
          height: 56,
          display: 'flex',
          alignItems: 'center',
          gap: 14,
        }}
      >
        {/* Brand */}
        <Link
          to="/"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            flexShrink: 0,
            textDecoration: 'none',
          }}
        >
          <ShieldCheck
            size={18}
            style={{ color: 'var(--accent)', flexShrink: 0 }}
            strokeWidth={2.2}
          />
          <span
            style={{
              fontWeight: 700,
              fontSize: '15px',
              color: 'var(--text-primary)',
              letterSpacing: '-0.01em',
              whiteSpace: 'nowrap',
            }}
          >
            DataShadow
          </span>
        </Link>

        {/* App navigation */}
        <nav className="nav-links" style={{ display: 'flex', alignItems: 'center', gap: 4, marginLeft: 8 }}>
          {navLinks.map(link => {
            const active = location.pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                style={{
                  padding: '5px 10px',
                  fontSize: '12px',
                  fontWeight: active ? 600 : 500,
                  color: active ? 'var(--accent)' : 'var(--text-secondary)',
                  background: active ? 'var(--accent-light)' : 'transparent',
                  borderRadius: 'var(--r-md)',
                  textDecoration: 'none',
                  whiteSpace: 'nowrap',
                }}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div style={{ flex: 1 }} />

        {/* Dashboard-only controls */}
        {isDashboard && mode && onToggleMode && (
          <div
            style={{
              display: 'flex',
              background: 'var(--surface-2)',
              border: '1px solid var(--surface-border)',
              borderRadius: 'var(--r-lg)',
              padding: 3,
              gap: 2,
            }}
          >
            {(['DATASHADOW', 'TRADITIONAL'] as const).map(m => (
              <button
                key={m}
                onClick={() => onToggleMode(m)}
                style={{
                  padding: '4px 12px',
                  fontSize: '12px',
                  fontWeight: 600,
                  borderRadius: 'var(--r-md)',
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                  fontFamily: 'var(--font-body)',
                  background: mode === m ? 'var(--surface-0)' : 'transparent',
                  color: mode === m ? 'var(--text-primary)' : 'var(--text-tertiary)',
                  boxShadow: mode === m ? 'var(--shadow-sm)' : 'none',
                  whiteSpace: 'nowrap',
                }}
              >
                {m === 'DATASHADOW' ? 'DataShadow' : 'Traditional'}
              </button>
            ))}
          </div>
        )}

        {/* Online indicator */}
        {isDashboard && onToggleSimulatedOffline && (
          <button
            onClick={onToggleSimulatedOffline}
            title={isSimulatedOffline ? 'Click to restore connection' : 'Simulate offline'}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '12px',
              fontWeight: 500,
              color: isSimulatedOffline ? 'var(--warn)' : 'var(--text-secondary)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontFamily: 'var(--font-body)',
              padding: '4px 2px',
              flexShrink: 0,
            }}
          >
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                background: isSimulatedOffline ? 'var(--warn)' : 'var(--ok)',
                display: 'inline-block',
                flexShrink: 0,
              }}
            />
            {isSimulatedOffline
              ? `Offline${queuedCount > 0 ? ` · ${queuedCount} queued` : ''}`
              : 'Online'}
          </button>
        )}

        {/* Load sample dropdown */}
        {isDashboard && onSelectProfile && (
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => { setSamplesOpen(v => !v); setMoreOpen(false); }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                padding: '5px 10px',
                fontSize: '12px',
                fontWeight: 500,
                color: 'var(--text-secondary)',
                background: 'none',
                border: '1px solid var(--surface-border)',
                borderRadius: 'var(--r-md)',
                cursor: 'pointer',
                fontFamily: 'var(--font-body)',
                whiteSpace: 'nowrap',
              }}
            >
              <UserCircle size={13} />
              <span className="sm-show">Load sample</span>
              <ChevronDown size={11} />
            </button>

            {samplesOpen && (
              <div
                style={{
                  position: 'absolute',
                  right: 0,
                  top: 'calc(100% + 6px)',
                  background: 'var(--surface-0)',
                  border: '1px solid var(--surface-border)',
                  borderRadius: 'var(--r-lg)',
                  boxShadow: 'var(--shadow-lg)',
                  width: 240,
                  overflow: 'hidden',
                  zIndex: 100,
                }}
              >
                {SAMPLE_PROFILES.map(p => (
                  <button
                    key={p.id}
                    onClick={() => { onSelectProfile(p); setSamplesOpen(false); }}
                    style={{
                      display: 'block',
                      width: '100%',
                      textAlign: 'left',
                      padding: '9px 14px',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      fontFamily: 'var(--font-body)',
                      borderBottom: '1px solid var(--surface-border)',
                    }}
                  >
                    <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)' }}>
                      {p.label}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: 1 }}>
                      {p.subtitle}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* More / Account menu */}
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => { setMoreOpen(v => !v); setSamplesOpen(false); }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              padding: '5px 10px',
              fontSize: '12px',
              fontWeight: 500,
              color: 'var(--text-secondary)',
              background: 'none',
              border: '1px solid var(--surface-border)',
              borderRadius: 'var(--r-md)',
              cursor: 'pointer',
              fontFamily: 'var(--font-body)',
              whiteSpace: 'nowrap',
            }}
          >
            {user ? user.name.split(' ')[0] : 'More'}
            <ChevronDown size={11} />
          </button>

          {moreOpen && (
            <div
              style={{
                position: 'absolute',
                right: 0,
                top: 'calc(100% + 6px)',
                background: 'var(--surface-0)',
                border: '1px solid var(--surface-border)',
                borderRadius: 'var(--r-lg)',
                boxShadow: 'var(--shadow-lg)',
                width: 210,
                overflow: 'hidden',
                zIndex: 100,
              }}
            >
              {isDashboard && onTriggerRejectionTest && (
                <button
                  onClick={() => { onTriggerRejectionTest(); setMoreOpen(false); }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    width: '100%',
                    textAlign: 'left',
                    padding: '9px 14px',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    fontFamily: 'var(--font-body)',
                    borderBottom: '1px solid var(--surface-border)',
                    fontSize: '13px',
                    color: 'var(--bad)',
                    fontWeight: 500,
                  }}
                >
                  <AlertTriangle size={13} />
                  Test server rejection
                </button>
              )}
              <button
                onClick={() => { onToggleDarkMode(); setMoreOpen(false); }}
                style={{
                  display: 'block',
                  width: '100%',
                  textAlign: 'left',
                  padding: '9px 14px',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-body)',
                  borderBottom: '1px solid var(--surface-border)',
                  fontSize: '13px',
                  color: 'var(--text-secondary)',
                  fontWeight: 500,
                }}
              >
                {isDarkMode ? 'Light theme' : 'Dark theme'}
              </button>
              <button
                onClick={handleLogout}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  width: '100%',
                  textAlign: 'left',
                  padding: '9px 14px',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-body)',
                  fontSize: '13px',
                  color: 'var(--text-secondary)',
                  fontWeight: 500,
                }}
              >
                <LogOut size={13} />
                Log out
              </button>
            </div>
          )}
        </div>

        {/* Close dropdowns on outside click */}
        {(samplesOpen || moreOpen) && (
          <div
            style={{ position: 'fixed', inset: 0, zIndex: 99 }}
            onClick={() => { setSamplesOpen(false); setMoreOpen(false); }}
          />
        )}
      </div>

      {/* Offline stripe */}
      {isDashboard && isSimulatedOffline && (
        <div
          style={{
            background: 'var(--warn-bg)',
            borderTop: '1px solid color-mix(in srgb, var(--warn) 20%, transparent)',
            padding: '6px 24px',
            fontSize: '12px',
            color: 'var(--warn)',
            textAlign: 'center',
            fontWeight: 500,
          }}
        >
          Simulated offline mode — local evaluations continue, remote tasks are queued.
        </div>
      )}
    </header>
  );
};
