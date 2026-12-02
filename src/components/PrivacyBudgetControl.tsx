import React from 'react';

interface Props {
  epsilon: number;
  onChange: (val: number) => void;
  noisedValue?: number;
  rawScore?: number;
}

export const PrivacyBudgetControl: React.FC<Props> = ({
  epsilon,
  onChange,
  noisedValue,
  rawScore = 35,
}) => {
  const scale = Math.round((10 / epsilon) * 10) / 10;
  const privacyLabel = epsilon < 0.8 ? 'High privacy' : epsilon < 1.8 ? 'Balanced' : 'High precision';

  return (
    <div
      className="panel"
      style={{ padding: '14px 20px' }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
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
            }}>
              {privacyLabel}
            </span>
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
        </div>

        <div style={{ display: 'flex', gap: 16, flexShrink: 0 }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '10px', color: 'var(--text-tertiary)', marginBottom: 2 }}>Noise scale b</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
              {scale}
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '10px', color: 'var(--text-tertiary)', marginBottom: 2 }}>True score</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)' }}>
              {rawScore}
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '10px', color: 'var(--text-tertiary)', marginBottom: 2 }}>Sent score</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', fontWeight: 600, color: 'var(--ok)' }}>
              {noisedValue ?? rawScore}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
