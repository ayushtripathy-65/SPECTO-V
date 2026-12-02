import React, { useState } from 'react';
import { ExecutionTarget, TaskDecision, TransformationTechnique } from '../core/types';

interface Props {
  decisions: TaskDecision[];
  mode: 'DATASHADOW' | 'TRADITIONAL';
}

function ExecutionPill({ target, mode }: { target: ExecutionTarget; mode: 'DATASHADOW' | 'TRADITIONAL' }) {
  if (mode === 'TRADITIONAL') {
    return <span className="pill pill-bad">Remote (raw)</span>;
  }
  if (target === 'LOCAL')  return <span className="pill pill-local">On device</span>;
  if (target === 'HYBRID') return <span className="pill pill-hybrid">Hybrid</span>;
  return <span className="pill pill-remote">Remote</span>;
}

function techniqueFriendly(t: TransformationTechnique, transformedSample: string, mode: 'DATASHADOW' | 'TRADITIONAL'): string {
  if (mode === 'TRADITIONAL') return 'Sent as-is';
  switch (t) {
    case 'STAYED_LOCAL': return 'Stayed on your device';
    case 'GENERALIZED':  return `Generalised to ${transformedSample}`;
    case 'HASHED':       return 'Ephemeral token (HMAC-ready)';
    case 'AGGREGATED':   return 'Aggregated into risk score';
    case 'NOISED':       return 'Noised (Laplace)';
    case 'DROPPED':      return 'Not sent';
    default:             return t;
  }
}

function techniqueColor(t: TransformationTechnique, mode: string): string {
  if (mode === 'TRADITIONAL') return 'var(--bad)';
  switch (t) {
    case 'STAYED_LOCAL': return 'var(--ok)';
    case 'GENERALIZED':  return 'var(--accent)';
    case 'HASHED':       return 'var(--accent)';
    case 'AGGREGATED':   return 'var(--accent)';
    case 'NOISED':       return 'var(--warn)';
    case 'DROPPED':      return 'var(--text-tertiary)';
    default:             return 'var(--text-secondary)';
  }
}

export const DataJourneyPanel: React.FC<Props> = ({ decisions, mode }) => {
  const [selectedTaskId, setSelectedTaskId] = useState<string>(decisions[0]?.taskId || '');
  const [detailsOpen, setDetailsOpen] = useState(false);

  const selected = decisions.find(d => d.taskId === selectedTaskId) ?? decisions[0];

  return (
    <div className="panel" style={{ padding: 20 }}>
      <div style={{ marginBottom: 16 }}>
        <h2 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
          What happened to your data
        </h2>
        <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', margin: '3px 0 0' }}>
          For each computation, see which fields were processed locally and what was (or wasn't) sent.
        </p>
      </div>

      {/* Vertical task list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginBottom: 16 }}>
        {decisions.map(d => (
          <button
            key={d.taskId}
            onClick={() => setSelectedTaskId(d.taskId)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '8px 10px',
              borderRadius: 'var(--r-md)',
              border: '1px solid',
              borderColor: d.taskId === selectedTaskId ? 'var(--accent)' : 'transparent',
              background: d.taskId === selectedTaskId ? 'var(--accent-light)' : 'transparent',
              cursor: 'pointer',
              textAlign: 'left',
              fontFamily: 'var(--font-body)',
              transition: 'all 0.1s',
            }}
          >
            <span style={{
              fontSize: '13px',
              fontWeight: d.taskId === selectedTaskId ? 600 : 400,
              color: d.taskId === selectedTaskId ? 'var(--accent)' : 'var(--text-secondary)',
            }}>
              {d.taskName}
            </span>
            <ExecutionPill target={d.target} mode={mode} />
          </button>
        ))}
      </div>

      {selected && (
        <div>
          <div style={{ height: 1, background: 'var(--surface-border)', marginBottom: 14 }} />

          {/* Why it ran here — one sentence */}
          <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '0 0 14px', lineHeight: 1.6 }}>
            <strong style={{ color: 'var(--text-primary)', fontWeight: 600 }}>Why this ran on your device: </strong>
            {mode === 'TRADITIONAL'
              ? 'Traditional architecture — all raw fields are sent to the server without any minimisation.'
              : selected.reason}
          </p>

          {/* Field transformation table */}
          <table className="data-table">
            <thead>
              <tr>
                <th>Field</th>
                <th>Sensitivity</th>
                <th>What happened</th>
              </tr>
            </thead>
            <tbody>
              {selected.transformations.map((t, i) => {
                const friendly = techniqueFriendly(t.technique, t.transformedSample, mode);
                return (
                  <tr key={i}>
                    <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-primary)', fontSize: '12px' }}>
                      {t.fieldName}
                    </td>
                    <td>
                      <span style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        color: t.sensitivity === 'HIGHLY_SENSITIVE' ? 'var(--s-high)'
                             : t.sensitivity === 'SENSITIVE' ? 'var(--s-sensitive)'
                             : t.sensitivity === 'PERSONAL' ? 'var(--s-personal)'
                             : 'var(--s-public)',
                      }}>
                        {t.sensitivity === 'HIGHLY_SENSITIVE' ? 'High risk'
                          : t.sensitivity === 'SENSITIVE' ? 'Sensitive'
                          : t.sensitivity === 'PERSONAL' ? 'Personal'
                          : 'Public'}
                      </span>
                    </td>
                    <td style={{ color: techniqueColor(t.technique, mode), fontWeight: 500, fontSize: '12px' }}>
                      {friendly}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Developer details disclosure */}
          <details style={{ marginTop: 12 }} onToggle={e => setDetailsOpen((e.target as HTMLDetailsElement).open)}>
            <summary style={{
              fontSize: '12px',
              color: 'var(--text-tertiary)',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              padding: '4px 0',
              userSelect: 'none',
            }}>
              Developer details
            </summary>
            <div style={{
              marginTop: 8,
              padding: 10,
              background: 'var(--surface-1)',
              borderRadius: 'var(--r-md)',
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              color: 'var(--text-secondary)',
              lineHeight: 1.7,
            }}>
              <div>taskId: {selected.taskId}</div>
              <div>inputs: [{selected.requiredFields.join(', ')}]</div>
              <div>offlineCapable: {String(selected.offlineCapable)}</div>
            </div>
          </details>
        </div>
      )}
    </div>
  );
};
