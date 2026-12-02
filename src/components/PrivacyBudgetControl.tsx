import React from 'react';
import { RotateCcw } from 'lucide-react';

export interface ServerPrivacyBudget {
  defaultEpsilon: number;
  totalBudget: number;
  spentBudget: number;
  remainingBudget: number;
  queryCount: number;
  lastEpsilon: number;
  laplaceSensitivity: number;
  scaleFormula: string;
}

interface Props {
  epsilon: number;
  onChange: (val: number) => void;
  noisedValue?: number;
  rawScore?: number;
  privacyBudget?: ServerPrivacyBudget | null;
  onResetBudget?: () => void;
}

export const PrivacyBudgetControl: React.FC<Props> = ({
  epsilon,
  onChange,
  noisedValue,
  rawScore = 35,
  privacyBudget,
  onResetBudget,
}) => {
  const scale = Math.round((10 / epsilon) * 10) / 10;
  const privacyLabel = epsilon < 0.8 ? 'High privacy' : epsilon < 1.8 ? 'Balanced' : 'High precision';
  const sent = noisedValue ?? rawScore;
  const delta = Math.round((sent - rawScore) * 10) / 10;
  const deltaLabel = delta > 0 ? `+${delta}` : `${delta}`;
  const spreadPercent = Math.min(100, Math.max(10, Math.round((scale / 50) * 100)));

  return (
    <div
      className="panel"
      style={{ padding: '16px 20px', transition: 'border-color 0.2s ease' }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
        <div style={{ flex: '1 1 320px' }}>
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 6 }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
              Differential privacy noise (ε = {epsilon.toFixed(1)})
            </span>
            <span style={{
              fontSize: '11px',
              padding: '2px 8px',
              borderRadius: 'var(--r-pill)',
              background: epsilon < 0.8 ? 'var(--ok-bg)' : epsilon < 1.8 ? 'var(--accent-light)' : 'var(--warn-bg)',
              color: epsilon < 0.8 ? 'var(--ok)' : epsilon < 1.8 ? 'var(--accent)' : 'var(--warn)',
              fontWeight: 600,
              transition: 'all 0.2s ease',
            }}>
              {privacyLabel}
            </span>
            {privacyBudget && (
              <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text-tertiary)' }}>
                · Queries: {privacyBudget.queryCount} · Budget left: {privacyBudget.remainingBudget.toFixed(1)} / {privacyBudget.totalBudget.toFixed(1)}
              </span>
            )}
            {privacyBudget && onResetBudget && privacyBudget.queryCount > 0 && (
              <button
                onClick={onResetBudget}
                title="Reset privacy budget"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                  padding: '2px 7px',
                  fontSize: '10px',
                  color: 'var(--text-secondary)',
                  background: 'var(--surface-1)',
                  border: '1px solid var(--surface-border)',
                  borderRadius: 'var(--r-sm)',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-body)',
                }}
              >
                <RotateCcw size={10} />
                Reset
              </button>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: '11px', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>Strict (ε=0.2)</span>
            <input
              type="range"
              min="0.2"
              max="3.0"
              step="0.1"
              value={epsilon}
              onChange={e => onChange(parseFloat(e.target.value))}
              style={{ flex: 1, accentColor: 'var(--accent)', cursor: 'pointer' }}
            />
            <span style={{ fontSize: '11px', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>Relaxed (ε=3.0)</span>
          </div>

          <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
              Laplace b = Δf/ε = {scale}
            </span>
            <div style={{ flex: 1, height: 4, background: 'var(--surface-2)', borderRadius: 4, overflow: 'hidden' }}>
              <div
                style={{
                  width: `${spreadPercent}%`,
                  height: '100%',
                  background: epsilon < 0.8 ? 'var(--ok)' : epsilon < 1.8 ? 'var(--accent)' : 'var(--warn)',
                  transition: 'width 0.2s ease, background-color 0.2s ease',
                }}
              />
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 18, flexShrink: 0, alignItems: 'center' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '10px', color: 'var(--text-tertiary)', marginBottom: 2 }}>Noise scale b</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
              ±{scale}
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '10px', color: 'var(--text-tertiary)', marginBottom: 2 }}>True local</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)' }}>
              {rawScore}
            </div>
          </div>
          <div style={{
            textAlign: 'center',
            padding: '6px 12px',
            borderRadius: 'var(--r-md)',
            background: 'var(--ok-bg)',
            border: '1px solid color-mix(in srgb, var(--ok) 25%, transparent)',
          }}>
            <div style={{ fontSize: '10px', color: 'var(--ok)', fontWeight: 600, marginBottom: 1 }}>Sent to server</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '15px', fontWeight: 700, color: 'var(--ok)' }}>
              {sent} <span style={{ fontSize: '11px', fontWeight: 500 }}>({deltaLabel})</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
