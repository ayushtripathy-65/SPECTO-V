import React, { useState } from 'react';
import { AlertTriangle, CheckCircle, Copy, Check, ChevronDown } from 'lucide-react';
import { NetworkLogEntry } from '../core/types';

interface Props {
  mode: 'DATASHADOW' | 'TRADITIONAL';
  traditionalPayload: Record<string, any> | null;
  minimizedPayload: Record<string, any> | null;
  metrics: {
    rawBytes: number;
    minimizedBytes: number;
    bytesReducedPercent: number;
    rawSensitiveFieldsInTraditional: number;
    rawSensitiveFieldsInMinimized: number;
  } | null;
  networkLogs: NetworkLogEntry[];
  onTriggerRejectionTest: () => void;
  lastRejectionResult: any | null;
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1800); }}
      style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-tertiary)', padding: 4, display: 'flex' }}
      title="Copy"
    >
      {copied ? <Check size={12} style={{ color: 'var(--ok)' }} /> : <Copy size={12} />}
    </button>
  );
}

export const NetworkTruthPanel: React.FC<Props> = ({
  mode,
  traditionalPayload,
  minimizedPayload,
  metrics,
  networkLogs,
  onTriggerRejectionTest,
  lastRejectionResult,
}) => {
  const [logsOpen, setLogsOpen] = useState(false);

  const hasData = traditionalPayload && minimizedPayload && metrics;
  const sensitiveSent = mode === 'TRADITIONAL'
    ? (metrics?.rawSensitiveFieldsInTraditional ?? 0)
    : (metrics?.rawSensitiveFieldsInMinimized ?? 0);

  return (
    <div className="panel" style={{ padding: 20 }}>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
          What left your device
        </h2>
        <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', margin: '3px 0 0' }}>
          Side-by-side comparison of what a typical app sends versus what DataShadow sends.
        </p>
      </div>

      {/* Key result line */}
      {hasData && (
        <div
          className="reveal-anim"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 14px',
            borderRadius: 'var(--r-md)',
            background: mode === 'DATASHADOW' ? 'var(--ok-bg)' : 'var(--bad-bg)',
            border: `1px solid ${mode === 'DATASHADOW' ? 'color-mix(in srgb, var(--ok) 25%, transparent)' : 'color-mix(in srgb, var(--bad) 25%, transparent)'}`,
            marginBottom: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {mode === 'DATASHADOW'
              ? <CheckCircle size={15} style={{ color: 'var(--ok)', flexShrink: 0 }} />
              : <AlertTriangle size={15} style={{ color: 'var(--bad)', flexShrink: 0 }} />
            }
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
              {mode === 'DATASHADOW'
                ? `0 sensitive fields left your device · ${metrics?.bytesReducedPercent ?? 0}% smaller payload`
                : `${sensitiveSent} sensitive fields sent to server · full raw payload transmitted`}
            </span>
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
            {mode === 'DATASHADOW'
              ? `${metrics?.minimizedBytes ?? 0} B sent`
              : `${metrics?.rawBytes ?? 0} B sent`}
          </div>
        </div>
      )}

      {/* Payload comparison */}
      <div className="payload-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
        {/* Left: Traditional (raw) */}
        <div style={{
          background: 'var(--surface-1)',
          border: '1px solid var(--surface-border)',
          borderRadius: 'var(--r-md)',
          overflow: 'hidden',
        }}>
          <div style={{
            padding: '8px 12px',
            borderBottom: '1px solid var(--surface-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--bad-bg)',
          }}>
            <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--bad)' }}>
              What a normal app would send
            </span>
            {traditionalPayload && <CopyButton text={JSON.stringify(traditionalPayload, null, 2)} />}
          </div>
          <pre style={{
            margin: 0,
            padding: '10px 12px',
            fontFamily: 'var(--font-mono)',
            fontSize: '11px',
            color: 'var(--text-secondary)',
            overflowX: 'auto',
            maxHeight: 220,
            overflowY: 'auto',
            lineHeight: 1.6,
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-all',
          }}>
            {traditionalPayload
              ? JSON.stringify(traditionalPayload, null, 2)
              : '// Run pre-check to see payload'}
          </pre>
        </div>

        {/* Right: DataShadow (minimized) */}
        <div style={{
          background: 'var(--surface-1)',
          border: '1px solid var(--surface-border)',
          borderRadius: 'var(--r-md)',
          overflow: 'hidden',
        }}>
          <div style={{
            padding: '8px 12px',
            borderBottom: '1px solid var(--surface-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--ok-bg)',
          }}>
            <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--ok)' }}>
              What DataShadow sent
            </span>
            {minimizedPayload && <CopyButton text={JSON.stringify(minimizedPayload, null, 2)} />}
          </div>
          <pre style={{
            margin: 0,
            padding: '10px 12px',
            fontFamily: 'var(--font-mono)',
            fontSize: '11px',
            color: mode === 'DATASHADOW' ? 'var(--ok)' : 'var(--text-secondary)',
            overflowX: 'auto',
            maxHeight: 220,
            overflowY: 'auto',
            lineHeight: 1.6,
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-all',
          }}>
            {minimizedPayload
              ? JSON.stringify(minimizedPayload, null, 2)
              : '// Run pre-check to see minimised payload'}
          </pre>
        </div>
      </div>

      {/* Server rejection feedback */}
      {lastRejectionResult && (
        <div
          className="reveal-anim"
          style={{
            padding: '12px 14px',
            borderRadius: 'var(--r-md)',
            background: 'var(--bad-bg)',
            border: '1px solid color-mix(in srgb, var(--bad) 30%, transparent)',
            marginBottom: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, color: 'var(--bad)', fontSize: '13px', marginBottom: 6 }}>
            <AlertTriangle size={14} />
            Server rejected payload — HTTP 422 Zero-Trust violation
          </div>
          <p style={{ margin: '0 0 8px', fontSize: '12px', color: 'var(--text-secondary)' }}>
            {lastRejectionResult.message}
          </p>
          {lastRejectionResult.violations?.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {lastRejectionResult.violations.map((v: any, i: number) => (
                <div key={i} style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  padding: '5px 8px',
                  background: 'var(--surface-0)',
                  borderRadius: 'var(--r-sm)',
                  border: '1px solid var(--surface-border)',
                  color: 'var(--text-secondary)',
                }}>
                  <span style={{ color: 'var(--bad)', fontWeight: 600 }}>{v.field}</span> [{v.rule}] — {v.detail}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Audit log disclosure */}
      <details onToggle={e => setLogsOpen((e.target as HTMLDetailsElement).open)}>
        <summary style={{
          fontSize: '12px',
          color: 'var(--text-tertiary)',
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          cursor: 'pointer',
          userSelect: 'none',
          padding: '4px 0',
        }}>
          <ChevronDown size={12} style={{ transform: logsOpen ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 0.15s' }} />
          Request history ({networkLogs.length})
        </summary>

        {logsOpen && (
          <div style={{ marginTop: 10 }}>
            {networkLogs.length === 0 ? (
              <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', margin: 0, padding: '8px 0' }}>
                No requests yet.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 200, overflowY: 'auto' }}>
                {networkLogs.map(log => (
                  <div key={log.id} style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '6px 10px',
                    borderRadius: 'var(--r-sm)',
                    background: 'var(--surface-1)',
                    border: '1px solid var(--surface-border)',
                    fontSize: '11px',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{
                        padding: '1px 6px',
                        borderRadius: 3,
                        fontWeight: 700,
                        fontSize: '10px',
                        background: log.status === 'SUCCESS' ? 'var(--ok-bg)'
                          : log.status === 'REJECTED' ? 'var(--bad-bg)'
                          : 'var(--warn-bg)',
                        color: log.status === 'SUCCESS' ? 'var(--ok)'
                          : log.status === 'REJECTED' ? 'var(--bad)'
                          : 'var(--warn)',
                      }}>
                        {log.httpStatus ?? log.status}
                      </span>
                      <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>
                        {log.endpoint}
                      </span>
                    </div>
                    <span style={{ color: 'var(--text-tertiary)' }}>
                      {log.transmittedBytes}B · {log.timestamp}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </details>
    </div>
  );
};
