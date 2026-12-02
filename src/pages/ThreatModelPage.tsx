import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ShieldAlert, Lock, EyeOff, ArrowLeft } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

export const ThreatModelPage: React.FC = () => {
  const { isDarkMode, toggleDarkMode } = useTheme();
  const { user } = useAuth();

  return (
    <div style={{ minHeight: '100vh', background: 'var(--surface-1)', color: 'var(--text-primary)' }}>
      <header
        style={{
          background: 'var(--surface-0)',
          borderBottom: '1px solid var(--surface-border)',
          position: 'sticky',
          top: 0,
          zIndex: 40,
        }}
      >
        <div
          style={{
            maxWidth: 1020,
            margin: '0 auto',
            padding: '0 24px',
            height: 56,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}>
            <ShieldCheck size={18} style={{ color: 'var(--accent)' }} />
            <span style={{ fontWeight: 700, fontSize: '15px', color: 'var(--text-primary)' }}>DataShadow</span>
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Link
              to="/benchmarks"
              style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', textDecoration: 'none' }}
            >
              Benchmarks
            </Link>
            <Link
              to={user ? '/dashboard' : '/login'}
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                fontWeight: 600,
                color: 'var(--text-inverse)',
                background: 'var(--accent)',
                borderRadius: 'var(--r-md)',
                textDecoration: 'none',
              }}
            >
              {user ? 'Dashboard' : 'Sign in'}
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
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1020, margin: '0 auto', padding: '28px 24px 64px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <Link
            to="/"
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
            Back to home
          </Link>
        </div>

        <div className="panel" style={{ padding: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <Lock size={16} style={{ color: 'var(--accent)' }} />
            <h1 style={{ fontSize: '20px', fontWeight: 700, margin: 0 }}>
              Threat Model &amp; Trust Boundaries
            </h1>
          </div>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.65, margin: 0 }}>
            Security claims are only credible when their trust boundaries are explicit. Below is who DataShadow protects
            against, what guarantees hold, and what remains outside our threat model without hardware attestation or
            zero-knowledge proofs.
          </p>
        </div>

        {/* Adversaries */}
        <div className="payload-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div className="panel" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <ShieldCheck size={16} style={{ color: 'var(--ok)' }} />
              <h2 style={{ fontSize: '15px', fontWeight: 600, margin: 0 }}>Adversaries &amp; Mitigations</h2>
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.75 }}>
              <li>
                <strong style={{ color: 'var(--text-primary)' }}>Server breach / compromised storage:</strong> Raw
                national IDs, emails, phone numbers, exact salaries, and medical notes never leave the browser. Even a
                complete server compromise yields only generalized bands and Laplace-noised indices.
              </li>
              <li>
                <strong style={{ color: 'var(--text-primary)' }}>Honest-but-curious backend / third-party logs:</strong>{' '}
                The Express API enforces a second-line-of-defense validator that rejects any accidental raw PII with HTTP
                422 before processing.
              </li>
              <li>
                <strong style={{ color: 'var(--text-primary)' }}>Passive network observer:</strong> Combined with TLS,
                payload minimization shrinks transmitted attributes by ~80%+, preventing metadata leakage.
              </li>
              <li>
                <strong style={{ color: 'var(--text-primary)' }}>Low-entropy dictionary attacks:</strong> Server-side
                HMAC-SHA256 blind indexing uses a secret key that never ships to the client.
              </li>
            </ul>
          </div>

          <div className="panel" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <ShieldAlert size={16} style={{ color: 'var(--warn)' }} />
              <h2 style={{ fontSize: '15px', fontWeight: 600, margin: 0 }}>Explicit Trust Boundaries (What It Does NOT Solve)</h2>
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.75 }}>
              <li>
                <strong style={{ color: 'var(--text-primary)' }}>Client-side tampering:</strong> A malicious user with
                DevTools can alter their locally computed credit score or claimed income band before submitting.
                DataShadow mitigates gross anomalies via server-side plausibility bounds (HTTP 422), but full
                anti-tamper guarantees require client-side Zero-Knowledge Proofs (zk-SNARKs) or hardware attestation.
              </li>
              <li>
                <strong style={{ color: 'var(--text-primary)' }}>Brute-force on client-only hashes:</strong> Any
                hash computed solely in the browser over low-entropy inputs (e.g., 10-digit phone numbers or 12-digit
                national IDs) is brute-forceable even with a public salt. Server-side HMAC-SHA256 is required whenever
                blind record matching is needed.
              </li>
              <li>
                <strong style={{ color: 'var(--text-primary)' }}>Privacy budget reset across anonymous sessions:</strong>{' '}
                In-memory DP budget tracking prevents repeated queries within an active session, but an unauthenticated
                user rotating identities can start a fresh ε budget.
              </li>
              <li>
                <strong style={{ color: 'var(--text-primary)' }}>Compromised client device or malicious JS bundle:</strong>{' '}
                If the user’s browser extension or OS is compromised, local Web Worker isolation cannot protect in-memory
                form values.
              </li>
            </ul>
          </div>
        </div>

        {/* Cryptographic notes */}
        <div className="panel" style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <EyeOff size={15} style={{ color: 'var(--accent)' }} />
            <h2 style={{ fontSize: '14px', fontWeight: 600, margin: 0 }}>
              Why Server-Side HMAC-SHA256 Replaces Client Salted Hashes
            </h2>
          </div>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.65, margin: 0 }}>
            A national ID (12 digits = 10¹² combinations) or phone number (10 digits) has low entropy. If a client-side
            salt is embedded in JavaScript, an attacker who breaches the server can test all candidate numbers offline in
            hours. By keeping the HMAC key strictly on the server (via{' '}
            <code style={{ fontFamily: 'var(--font-mono)', fontSize: '12px' }}>HMAC_SECRET</code>) and using ephemeral
            session nonces on the client when no server-side matching is required, DataShadow eliminates offline
            dictionary reversal.
          </p>
        </div>
      </main>
    </div>
  );
};
