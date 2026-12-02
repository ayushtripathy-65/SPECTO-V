import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Cpu, Sliders, WifiOff, Lock, ArrowRight, CheckCircle, AlertTriangle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { SAMPLE_PROFILES } from '../mock/sampleUsers';
import { computeAllLocalFeatures } from '../core/localCompute';
import {
  addLaplaceNoise,
  aggregateHealthFlags,
  bucketAge,
  bucketCreditTenure,
  bucketIncome,
  calculateAge,
  createEphemeralSessionId,
} from '../core/transformers';

interface LiveMeasure {
  rawBytes: number;
  minimizedBytes: number;
  bytesReducedPercent: number;
}

export const LandingPage: React.FC = () => {
  const { user } = useAuth();
  const { isDarkMode, toggleDarkMode } = useTheme();
  const [liveMeasure, setLiveMeasure] = useState<LiveMeasure>(() => {
    try {
      const saved = localStorage.getItem('ds_last_verify_metrics');
      if (saved) return JSON.parse(saved);
    } catch { /* ignore */ }
    const sample = SAMPLE_PROFILES[0].data;
    const local = computeAllLocalFeatures(sample);
    const agg = aggregateHealthFlags(sample.hasDiabetes, sample.hasHypertension, sample.isSmoker, local.bmiCategory);
    const noised = addLaplaceNoise(agg.compositeScore, 10, 1.0, 0, 100);
    const naivePayload = { ...sample, calculatedTimestamp: new Date().toISOString() };
    const minimizedPayload = {
      clientSaltedHash: createEphemeralSessionId(),
      ageBucket: bucketAge(calculateAge(sample.dob)),
      incomeBracket: bucketIncome(sample.monthlyIncome),
      creditLengthBucket: bucketCreditTenure(sample.creditHistoryYears),
      noisedAggregatedHealthIndex: noised.noisedValue,
      epsilon: 1.0,
      timestamp: new Date().toISOString(),
    };
    const rawBytes = new TextEncoder().encode(JSON.stringify(naivePayload)).length;
    const minimizedBytes = new TextEncoder().encode(JSON.stringify(minimizedPayload)).length;
    const bytesReducedPercent = Math.max(0, Math.round(((rawBytes - minimizedBytes) / rawBytes) * 1000) / 10);
    return { rawBytes, minimizedBytes, bytesReducedPercent };
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem('ds_last_verify_metrics');
      if (saved) setLiveMeasure(JSON.parse(saved));
    } catch { /* ignore */ }
  }, []);

  const features = [
    {
      icon: ShieldCheck,
      title: 'Live sensitivity classification',
      desc: 'Every field and free-text note is scanned inside a Web Worker as you type, catching embedded phone numbers, emails, and IDs before any network call.',
    },
    {
      icon: Cpu,
      title: 'Automatic execution routing',
      desc: 'A decision engine routes each task to On-Device, Hybrid, or Remote execution based on field sensitivity, server needs, and connectivity.',
    },
    {
      icon: Sliders,
      title: 'Minimization & differential privacy',
      desc: 'Only generalized bands, server-verified HMAC blind indices, and Laplace-noised health indices leave your browser — backed by a server-side Zero-Trust validator.',
    },
    {
      icon: WifiOff,
      title: 'Offline-first resilience',
      desc: 'Local credit, DTI, and BMI computations keep running without a connection, while minimized remote requests queue and sync automatically.',
    },
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--surface-1)', color: 'var(--text-primary)' }}>
      {/* Header */}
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
            maxWidth: 1120,
            margin: '0 auto',
            padding: '0 24px',
            height: 60,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
          }}
        >
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}>
            <ShieldCheck size={20} style={{ color: 'var(--accent)' }} strokeWidth={2.2} />
            <span style={{ fontWeight: 700, fontSize: '16px', color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
              DataShadow
            </span>
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Link
              to="/threat-model"
              style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', textDecoration: 'none' }}
            >
              Threat model
            </Link>
            <Link
              to="/benchmarks"
              style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', textDecoration: 'none' }}
            >
              Benchmarks
            </Link>
            <Link
              to="/demo"
              style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', textDecoration: 'none' }}
            >
              60s Demo
            </Link>
            <button
              onClick={toggleDarkMode}
              style={{
                padding: '6px 11px',
                fontSize: '12px',
                fontWeight: 500,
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

            {user ? (
              <Link
                to="/dashboard"
                style={{
                  padding: '7px 14px',
                  fontSize: '13px',
                  fontWeight: 600,
                  color: 'var(--text-inverse)',
                  background: 'var(--accent)',
                  borderRadius: 'var(--r-md)',
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                Open dashboard
                <ArrowRight size={14} />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  style={{
                    padding: '7px 12px',
                    fontSize: '13px',
                    fontWeight: 500,
                    color: 'var(--text-secondary)',
                    textDecoration: 'none',
                  }}
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  style={{
                    padding: '7px 14px',
                    fontSize: '13px',
                    fontWeight: 600,
                    color: 'var(--text-inverse)',
                    background: 'var(--accent)',
                    borderRadius: 'var(--r-md)',
                    textDecoration: 'none',
                  }}
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <main style={{ maxWidth: 1120, margin: '0 auto', padding: '56px 24px 64px' }}>
        <section style={{ maxWidth: 720, marginBottom: 48 }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 10px',
              borderRadius: 'var(--r-pill)',
              background: 'var(--accent-light)',
              color: 'var(--accent)',
              fontSize: '12px',
              fontWeight: 600,
              marginBottom: 16,
            }}
          >
            <Lock size={12} />
            Zero-Trust Personal Data Architecture
          </div>

          <h1
            style={{
              fontSize: 'clamp(28px, 4.5vw, 44px)',
              fontWeight: 700,
              lineHeight: 1.12,
              letterSpacing: '-0.025em',
              color: 'var(--text-primary)',
              margin: '0 0 16px',
            }}
          >
            Compute locally first. Send only what the server actually needs.
          </h1>

          <p
            style={{
              fontSize: '16px',
              lineHeight: 1.65,
              color: 'var(--text-secondary)',
              margin: '0 0 28px',
              maxWidth: 620,
            }}
          >
            Traditional web apps ship your name, national ID, income, and medical flags to remote servers by default.
            DataShadow runs sensitivity classification, credit scoring, and differential privacy inside your browser —
            so raw sensitive fields never leave your device.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
            <Link
              to={user ? '/dashboard' : '/register'}
              style={{
                padding: '11px 20px',
                fontSize: '14px',
                fontWeight: 600,
                color: 'var(--text-inverse)',
                background: 'var(--accent)',
                borderRadius: 'var(--r-md)',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              {user ? 'Go to dashboard' : 'Get started'}
              <ArrowRight size={15} />
            </Link>

            {!user && (
              <Link
                to="/login"
                style={{
                  padding: '11px 20px',
                  fontSize: '14px',
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                  background: 'var(--surface-0)',
                  border: '1px solid var(--surface-border)',
                  borderRadius: 'var(--r-md)',
                  textDecoration: 'none',
                }}
              >
                Sign in with demo account
              </Link>
            )}
          </div>
        </section>

        {/* Problem vs Solution */}
        <section
          className="payload-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 16,
            marginBottom: 40,
          }}
        >
          <div className="panel" style={{ padding: 22 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <AlertTriangle size={16} style={{ color: 'var(--bad)' }} />
              <h2 style={{ fontSize: '15px', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>
                The problem: raw data leakage
              </h2>
            </div>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6, margin: '0 0 12px' }}>
              Conventional pre-check forms bundle all 14+ raw attributes—national IDs, exact salaries, phone numbers,
              and unredacted notes—into a single JSON POST request, exposing users to breaches and unnecessary retention.
            </p>
            <div
              style={{
                padding: '10px 12px',
                background: 'var(--bad-bg)',
                borderRadius: 'var(--r-md)',
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                color: 'var(--bad)',
              }}
            >
              POST /submit → &#123; nationalId, email, phone, monthlyIncome, notes &#125;
            </div>
          </div>

          <div className="panel" style={{ padding: 22 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <CheckCircle size={16} style={{ color: 'var(--ok)' }} />
              <h2 style={{ fontSize: '15px', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>
                The DataShadow approach
              </h2>
            </div>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6, margin: '0 0 12px' }}>
              Web Workers compute your loan score, DTI, and BMI locally. Only generalized buckets, server-verified HMAC
              blind indices, and Laplace-noised indices reach the server—and the Express API rejects any accidental raw
              PII with HTTP 422.
            </p>
            <div
              style={{
                padding: '10px 12px',
                background: 'var(--ok-bg)',
                borderRadius: 'var(--r-md)',
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                color: 'var(--ok)',
              }}
            >
              POST /api/benchmark → &#123; ageBand: &quot;25-30&quot;, incomeBand, noisedHealthIndex &#125;
            </div>
          </div>
        </section>

        {/* Benchmark highlights */}
        <section style={{ marginBottom: 32 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
            <div className="panel" style={{ padding: 16 }}>
              <div style={{ fontSize: '22px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--ok)' }}>&lt; 1 ms</div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: 2 }}>Local Web Worker scoring</div>
            </div>
            <div className="panel" style={{ padding: 16 }}>
              <div style={{ fontSize: '22px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--ok)' }}>0 / 14</div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: 2 }}>Raw PII fields sent to server</div>
            </div>
            <div className="panel" style={{ padding: 16 }}>
              <div style={{ fontSize: '20px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--accent)' }}>
                {liveMeasure.rawBytes} B → {liveMeasure.minimizedBytes} B
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: 2 }}>
                {liveMeasure.bytesReducedPercent}% less exposed data
              </div>
            </div>
            <div className="panel" style={{ padding: 16 }}>
              <div style={{ fontSize: '22px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--bad)' }}>HTTP 422</div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: 2 }}>Zero-Trust PII rejection guard</div>
            </div>
          </div>
        </section>

        {/* Feature Grid */}
        <section>
          <h2 style={{ fontSize: '16px', fontWeight: 600, margin: '0 0 16px', color: 'var(--text-primary)' }}>
            Core architecture
          </h2>
          <div
            className="payload-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: 16,
            }}
          >
            {features.map(f => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="panel" style={{ padding: 20 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                    <Icon size={16} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                    <h3 style={{ fontSize: '14px', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>
                      {f.title}
                    </h3>
                  </div>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
                    {f.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer
        style={{
          borderTop: '1px solid var(--surface-border)',
          padding: '18px 24px',
          maxWidth: 1120,
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '12px',
          color: 'var(--text-tertiary)',
        }}
      >
        <span>DataShadow — Zero-Trust Personal Data Architecture</span>
        <span style={{ fontFamily: 'var(--font-mono)' }}>React · Web Worker · Express · JWT</span>
      </footer>
    </div>
  );
};
