import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Play, CheckCircle, AlertTriangle, ArrowLeft, RotateCcw } from 'lucide-react';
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
import { fetchWithColdStartRetry } from '../utils/fetchWithRetry';

export const DemoPage: React.FC = () => {
  const { isDarkMode, toggleDarkMode } = useTheme();
  const sample = SAMPLE_PROFILES[0].data;

  const [step, setStep] = useState<number>(0);
  const [running, setRunning] = useState(false);
  const [statusNote, setStatusNote] = useState<string>('Ready — click Start 60s Tour to run the scripted walkthrough.');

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
  const reductionPercent = Math.round(((rawBytes - minimizedBytes) / rawBytes) * 1000) / 10;

  const [serverResult, setServerResult] = useState<any>(null);

  const runScriptedTour = async () => {
    setRunning(true);
    setStep(1);
    setStatusNote('Step 1/3: Computing credit score, DTI, and BMI locally in browser…');
    await new Promise(r => setTimeout(r, 700));

    setStep(2);
    setStatusNote('Step 2/3: Minimizing payload and sending only anonymized bands + Laplace noise…');
    try {
      const res = await fetchWithColdStartRetry(
        '/api/benchmark',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(minimizedPayload),
        },
        {
          onRetrying: () => setStatusNote('Server is waking up on Render (cold start)… retrying once…'),
        }
      );
      const data = await res.json();
      setServerResult(data);
    } catch {
      setServerResult({
        status: 'OFFLINE_FALLBACK',
        data: { populationPercentile: 74, cohortSize: 32 },
      });
    }

    setStep(3);
    setStatusNote(`Step 3/3: Complete — 0 sensitive fields exposed (${rawBytes} B → ${minimizedBytes} B, -${reductionPercent}%).`);
    setRunning(false);
  };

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
            <Link to="/dashboard" style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', textDecoration: 'none' }}>
              Full dashboard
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
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <Link
            to="/"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '12px', color: 'var(--text-secondary)', textDecoration: 'none' }}
          >
            <ArrowLeft size={13} />
            Back to home
          </Link>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={runScriptedTour}
              disabled={running}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 16px',
                fontSize: '13px',
                fontWeight: 600,
                color: 'var(--text-inverse)',
                background: running ? 'var(--text-tertiary)' : 'var(--accent)',
                border: 'none',
                borderRadius: 'var(--r-md)',
                cursor: running ? 'not-allowed' : 'pointer',
                fontFamily: 'var(--font-body)',
              }}
            >
              <Play size={13} fill="currentColor" />
              {running ? 'Running tour…' : 'Start 60s Tour'}
            </button>
            {step > 0 && !running && (
              <button
                onClick={() => { setStep(0); setServerResult(null); setStatusNote('Ready — click Start 60s Tour.'); }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '8px 12px',
                  fontSize: '12px',
                  color: 'var(--text-secondary)',
                  background: 'var(--surface-0)',
                  border: '1px solid var(--surface-border)',
                  borderRadius: 'var(--r-md)',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-body)',
                }}
              >
                <RotateCcw size={12} />
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="panel" style={{ padding: 20 }}>
          <h1 style={{ fontSize: '18px', fontWeight: 700, margin: '0 0 6px' }}>
            DataShadow 60-Second Guided Demo Backup
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0 }}>
            {statusNote}
          </p>
        </div>

        {/* Pre-filled form summary + Local Results */}
        <div className="payload-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div className="panel" style={{ padding: 18 }}>
            <h2 style={{ fontSize: '14px', fontWeight: 600, margin: '0 0 10px' }}>1. Pre-filled User Input (Kept Local)</h2>
            <div style={{ fontSize: '12px', fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
              <div>Name: {sample.fullName}</div>
              <div>National ID: {sample.nationalId}</div>
              <div>Email: {sample.email}</div>
              <div>Income: ${sample.monthlyIncome}/mo · Debt: ${sample.existingDebt}/mo</div>
              <div>Notes: &quot;{sample.additionalNotes.slice(0, 60)}…&quot;</div>
            </div>
          </div>

          <div className="panel" style={{ padding: 18 }}>
            <h2 style={{ fontSize: '14px', fontWeight: 600, margin: '0 0 10px' }}>2. Verify Numbers</h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div style={{ padding: 10, background: 'var(--surface-1)', borderRadius: 'var(--r-md)' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>Local Credit Score</div>
                <div style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{local.loanEligibilityScore}</div>
              </div>
              <div style={{ padding: 10, background: 'var(--surface-1)', borderRadius: 'var(--r-md)' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>Payload Reduction</div>
                <div style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--ok)' }}>
                  -{reductionPercent}%
                </div>
              </div>
              <div style={{ padding: 10, background: 'var(--surface-1)', borderRadius: 'var(--r-md)' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>Wire Bytes</div>
                <div style={{ fontSize: '15px', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
                  {rawBytes} B → {minimizedBytes} B
                </div>
              </div>
              <div style={{ padding: 10, background: 'var(--surface-1)', borderRadius: 'var(--r-md)' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>Sensitive Fields Sent</div>
                <div style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--ok)' }}>0 / 14</div>
              </div>
            </div>
          </div>
        </div>

        {/* Side-by-side comparison */}
        <div className="payload-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div className="panel" style={{ padding: 18, borderColor: 'var(--bad)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--bad)', fontWeight: 600, fontSize: '13px', marginBottom: 8 }}>
              <AlertTriangle size={14} />
              Naive App Payload ({rawBytes} B)
            </div>
            <pre style={{ margin: 0, fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-secondary)', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
              {JSON.stringify(naivePayload, null, 2)}
            </pre>
          </div>

          <div className="panel" style={{ padding: 18, borderColor: 'var(--ok)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--ok)', fontWeight: 600, fontSize: '13px', marginBottom: 8 }}>
              <CheckCircle size={14} />
              Actual DataShadow Payload ({minimizedBytes} B)
            </div>
            <pre style={{ margin: 0, fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--ok)', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
              {JSON.stringify(minimizedPayload, null, 2)}
            </pre>
            {serverResult && (
              <div style={{ marginTop: 12, padding: 10, background: 'var(--ok-bg)', borderRadius: 'var(--r-md)', fontSize: '12px', color: 'var(--ok)' }}>
                Server response: {serverResult.status} · Cohort percentile {serverResult.data?.populationPercentile ?? '—'}th
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
