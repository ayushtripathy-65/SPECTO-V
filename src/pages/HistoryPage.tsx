import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useTheme } from '../context/ThemeContext';
import { useHistory } from '../context/HistoryContext';

export const HistoryPage: React.FC = () => {
  const { isDarkMode, toggleDarkMode } = useTheme();
  const { items, clearHistory } = useHistory();

  return (
    <div style={{ minHeight: '100vh', background: 'var(--surface-1)' }}>
      <Navbar isDarkMode={isDarkMode} onToggleDarkMode={toggleDarkMode} />

      <main style={{ maxWidth: 960, margin: '0 auto', padding: '28px 24px 48px' }}>
        <div style={{ marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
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
              onClick={clearHistory}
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

        <div className="panel" style={{ padding: 24 }}>
          <div style={{ marginBottom: 18 }}>
            <h1 style={{ fontSize: '16px', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>
              Evaluation history
            </h1>
            <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', margin: '3px 0 0' }}>
              Stored locally in your browser. No raw personal inputs are saved here.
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
                    <th>Mode</th>
                    <th>Credit score</th>
                    <th>DTI</th>
                    <th>Health index</th>
                    <th>Payload reduced</th>
                    <th>Sensitive fields sent</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map(item => (
                    <tr key={item.id}>
                      <td style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{item.timestamp}</td>
                      <td>
                        <span className={item.mode === 'DATASHADOW' ? 'pill pill-local' : 'pill pill-bad'}>
                          {item.mode === 'DATASHADOW' ? 'DataShadow' : 'Traditional'}
                        </span>
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{item.creditScore}</td>
                      <td style={{ fontFamily: 'var(--font-mono)' }}>{item.dtiRatio}%</td>
                      <td style={{ fontFamily: 'var(--font-mono)' }}>{item.healthRiskIndex}</td>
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
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
