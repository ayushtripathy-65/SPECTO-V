import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Trash2, ShieldCheck, AlertTriangle } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useTheme } from '../context/ThemeContext';
import { useHistory, EvaluationHistoryItem } from '../context/HistoryContext';

export const HistoryPage: React.FC = () => {
  const { isDarkMode, toggleDarkMode } = useTheme();
  const { items, clearHistory } = useHistory();
  const [selected, setSelected] = useState<EvaluationHistoryItem | null>(items[0] ?? null);

  const activeItem = selected && items.some(i => i.id === selected.id) ? selected : items[0] ?? null;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--surface-1)' }}>
      <Navbar isDarkMode={isDarkMode} onToggleDarkMode={toggleDarkMode} />

      <main style={{ maxWidth: 960, margin: '0 auto', padding: '28px 24px 48px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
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

          {items.length > 0 && (
            <button
              onClick={() => { clearHistory(); setSelected(null); }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '5px 10px',
                fontSize: '12px',
                color: 'var(--text-secondary)',
                background: 'var(--surface-0)',
                border: '1px solid var(--surface-border)',
                borderRadius: 'var(--r-md)',
                cursor: 'pointer',
                fontFamily: 'var(--font-body)',
              }}
            >
              <Trash2 size={12} />
              Clear history
            </button>
          )}
        </div>

        {/* Selected summary card */}
        {activeItem && (
          <div className="panel reveal-anim" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
              <div>
                <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
                  Evaluation summary · {activeItem.profileLabel}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: 2 }}>
                  {activeItem.timestamp} · ε = {activeItem.epsilon.toFixed(1)}
                </div>
              </div>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '4px 10px',
                  borderRadius: 'var(--r-pill)',
                  fontSize: '11px',
                  fontWeight: 600,
                  background: activeItem.rawSensitiveFieldsCount === 0 ? 'var(--ok-bg)' : 'var(--bad-bg)',
                  color: activeItem.rawSensitiveFieldsCount === 0 ? 'var(--ok)' : 'var(--bad)',
                }}
              >
                {activeItem.rawSensitiveFieldsCount === 0 ? <ShieldCheck size={12} /> : <AlertTriangle size={12} />}
                {activeItem.rawSensitiveFieldsCount === 0
                  ? '0 sensitive fields left device'
                  : `${activeItem.rawSensitiveFieldsCount} raw sensitive fields exposed`}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
              <div style={{ padding: '10px 12px', background: 'var(--surface-1)', borderRadius: 'var(--r-md)', border: '1px solid var(--surface-border)' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>Credit score</div>
                <div style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
                  {activeItem.creditScore}
                </div>
              </div>
              <div style={{ padding: '10px 12px', background: 'var(--surface-1)', borderRadius: 'var(--r-md)', border: '1px solid var(--surface-border)' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>Debt-to-income</div>
                <div style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
                  {activeItem.dtiRatio}%
                </div>
              </div>
              <div style={{ padding: '10px 12px', background: 'var(--surface-1)', borderRadius: 'var(--r-md)', border: '1px solid var(--surface-border)' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>Health risk (noised)</div>
                <div style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--ok)' }}>
                  {activeItem.noisedHealthRiskIndex ?? activeItem.healthRiskIndex}
                </div>
              </div>
              <div style={{ padding: '10px 12px', background: 'var(--surface-1)', borderRadius: 'var(--r-md)', border: '1px solid var(--surface-border)' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>Payload reduced</div>
                <div style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--accent)' }}>
                  {activeItem.bytesReducedPercent}%
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="panel" style={{ padding: 24 }}>
          <div style={{ marginBottom: 18 }}>
            <h1 style={{ fontSize: '16px', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>
              Evaluation history
            </h1>
            <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', margin: '3px 0 0' }}>
              Stored locally in your browser with zero raw PII. Click any row to inspect its summary.
            </p>
          </div>

          {items.length === 0 ? (
            <div style={{ padding: '28px 0', textAlign: 'center' }}>
              <p style={{ fontSize: '13px', color: 'var(--text-tertiary)', margin: '0 0 12px' }}>
                No evaluations recorded yet.
              </p>
              <Link
                to="/dashboard"
                style={{
                  display: 'inline-block',
                  padding: '8px 16px',
                  fontSize: '13px',
                  fontWeight: 600,
                  color: 'var(--text-inverse)',
                  background: 'var(--accent)',
                  borderRadius: 'var(--r-md)',
                  textDecoration: 'none',
                }}
              >
                Run a pre-check
              </Link>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Profile</th>
                    <th>Mode</th>
                    <th>Credit score</th>
                    <th>DTI</th>
                    <th>Noised health</th>
                    <th>Reduced</th>
                    <th>Sensitive sent</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map(item => {
                    const isSelected = activeItem?.id === item.id;
                    return (
                      <tr
                        key={item.id}
                        onClick={() => setSelected(item)}
                        style={{
                          cursor: 'pointer',
                          background: isSelected ? 'var(--accent-light)' : undefined,
                          transition: 'background 0.15s ease',
                        }}
                      >
                        <td style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{item.timestamp}</td>
                        <td style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-primary)' }}>{item.profileLabel}</td>
                        <td>
                          <span className={item.mode === 'DATASHADOW' ? 'pill pill-local' : 'pill pill-bad'}>
                            {item.mode === 'DATASHADOW' ? 'DataShadow' : 'Traditional'}
                          </span>
                        </td>
                        <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{item.creditScore}</td>
                        <td style={{ fontFamily: 'var(--font-mono)' }}>{item.dtiRatio}%</td>
                        <td style={{ fontFamily: 'var(--font-mono)' }}>{item.noisedHealthRiskIndex ?? item.healthRiskIndex}</td>
                        <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--ok)' }}>{item.bytesReducedPercent}%</td>
                        <td
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontWeight: 600,
                            color: item.rawSensitiveFieldsCount === 0 ? 'var(--ok)' : 'var(--bad)',
                          }}
                        >
                          {item.rawSensitiveFieldsCount}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
