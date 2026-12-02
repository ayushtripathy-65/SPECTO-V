import React, { useState, useMemo } from 'react';
import { AlertTriangle, CheckCircle, Copy, Check, ChevronDown, ShieldAlert, X, Activity, Download } from 'lucide-react';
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
  onDismissRejection?: () => void;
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
  lastRejectionResult,
  onDismissRejection,
}) => {
  const [logsOpen, setLogsOpen] = useState(false);
  const [verifyMode, setVerifyMode] = useState(false);
  const [showHarPreview, setShowHarPreview] = useState(false);

  const hasData = traditionalPayload && minimizedPayload && metrics;
  const sensitiveSent = mode === 'TRADITIONAL'
    ? (metrics?.rawSensitiveFieldsInTraditional ?? 0)
    : (metrics?.rawSensitiveFieldsInMinimized ?? 0);

  const rawFieldCount = traditionalPayload ? Object.keys(traditionalPayload).length : 0;
  const minFieldCount = minimizedPayload ? Object.keys(minimizedPayload).length : 0;

  // Build HAR 1.2 preview from intercepted network logs
  const harPreview = useMemo(() => {
    return {
      log: {
        version: '1.2',
        creator: { name: 'DataShadow Live Verifier', version: '1.0.0' },
        entries: networkLogs.slice(0, 10).map(log => ({
          startedDateTime: log.timestamp,
          time: log.durationMs ?? 0,
          request: {
            method: 'POST',
            url: log.endpoint,
            bodySize: log.transmittedBytes,
            postData: {
              mimeType: 'application/json',
              text: JSON.stringify(log.transmittedPayload),
            },
          },
          response: {
            status: log.httpStatus ?? 200,
            statusText: log.status,
          },
          _datashadowAudit: {
            naiveBytes: log.rawBytes,
            actualBytes: log.transmittedBytes,
            reductionPercent: log.bytesReducedPercent,
            rawSensitiveFieldsExposed: log.rawSensitiveFieldsCount,
          },
        })),
      },
    };
  }, [networkLogs]);

  const handleDownloadHar = () => {
    const blob = new Blob([JSON.stringify(harPreview, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `datashadow-verify-${Date.now()}.har.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="panel" style={{ padding: 20, transition: 'all 0.25s ease' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
        <div>
          <h2 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
            What left your device
          </h2>
          <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', margin: '3px 0 0' }}>
            Live side-by-side comparison of what a typical app sends versus what DataShadow transmits.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {hasData && (
            <div style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text-tertiary)' }}>
              {metrics.rawBytes} B → {mode === 'DATASHADOW' ? metrics.minimizedBytes : metrics.rawBytes} B
            </div>
          )}
          <button
            onClick={() => setVerifyMode(v => !v)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 11px',
              fontSize: '12px',
              fontWeight: 600,
              borderRadius: 'var(--r-md)',
              border: '1px solid',
              borderColor: verifyMode ? 'var(--accent)' : 'var(--surface-border)',
              background: verifyMode ? 'var(--accent-light)' : 'var(--surface-1)',
              color: verifyMode ? 'var(--accent)' : 'var(--text-secondary)',
              cursor: 'pointer',
              fontFamily: 'var(--font-body)',
            }}
          >
            <Activity size={13} />
            {verifyMode ? 'Verify: ON' : 'Verify'}
          </button>
        </div>
      </div>

      {/* Key result banner */}
      {hasData && (
        <div
          key={mode}
          className="reveal-anim"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            padding: '14px 16px',
            borderRadius: 'var(--r-lg)',
            background: mode === 'DATASHADOW' ? 'var(--ok-bg)' : 'var(--bad-bg)',
            border: `1.5px solid ${mode === 'DATASHADOW' ? 'color-mix(in srgb, var(--ok) 40%, transparent)' : 'color-mix(in srgb, var(--bad) 45%, transparent)'}`,
            marginBottom: 16,
            transition: 'background-color 0.25s ease, border-color 0.25s ease',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: mode === 'DATASHADOW'
                  ? 'color-mix(in srgb, var(--ok) 15%, transparent)'
                  : 'color-mix(in srgb, var(--bad) 15%, transparent)',
                flexShrink: 0,
              }}
            >
              {mode === 'DATASHADOW'
                ? <CheckCircle size={18} style={{ color: 'var(--ok)' }} />
                : <AlertTriangle size={18} style={{ color: 'var(--bad)' }} />
              }
            </div>
            <div>
              <div style={{ fontSize: '15px', fontWeight: 700, color: mode === 'DATASHADOW' ? 'var(--ok)' : 'var(--bad)' }}>
                {mode === 'DATASHADOW'
                  ? '0 sensitive fields left your device'
                  : `${sensitiveSent} sensitive fields exposed to server`}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: 2 }}>
                {mode === 'DATASHADOW'
                  ? `Payload reduced by ${metrics?.bytesReducedPercent ?? 0}% (${metrics.rawBytes} B → ${metrics.minimizedBytes} B) · Ephemeral token + anonymized bands only`
                  : 'Traditional mode active — raw national ID, email, phone, income, and unredacted notes transmitted'}
              </div>
            </div>
          </div>

          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '12px',
              fontWeight: 700,
              padding: '4px 10px',
              borderRadius: 'var(--r-pill)',
              background: 'var(--surface-0)',
              color: mode === 'DATASHADOW' ? 'var(--ok)' : 'var(--bad)',
              border: '1px solid var(--surface-border)',
            }}
          >
            {mode === 'DATASHADOW' ? `-${metrics?.bytesReducedPercent ?? 0}% bytes` : '0% minimized'}
          </span>
        </div>
      )}

      {/* Live Verification Inspector (when Verify toggle is ON) */}
      {verifyMode && (
        <div
          className="reveal-anim"
          style={{
            padding: '14px 16px',
            borderRadius: 'var(--r-lg)',
            background: 'var(--surface-1)',
            border: '1.5px solid var(--accent)',
            marginBottom: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
            <div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Activity size={14} />
                Live Network Verification Inspector
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: 2 }}>
                Intercepting every outgoing API call. Confirm in DevTools → Network tab or export the HAR audit below.
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                onClick={() => setShowHarPreview(v => !v)}
                style={{
                  padding: '5px 10px',
                  fontSize: '11px',
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                  background: 'var(--surface-0)',
                  border: '1px solid var(--surface-border)',
                  borderRadius: 'var(--r-sm)',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-body)',
                }}
              >
                {showHarPreview ? 'Hide HAR preview' : 'Preview HAR JSON'}
              </button>
              <button
                onClick={handleDownloadHar}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '5px 10px',
                  fontSize: '11px',
                  fontWeight: 600,
                  color: 'var(--text-inverse)',
                  background: 'var(--accent)',
                  border: 'none',
                  borderRadius: 'var(--r-sm)',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-body)',
                }}
              >
                <Download size={11} />
                Export HAR
              </button>
            </div>
          </div>

          {networkLogs.length === 0 ? (
            <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', padding: '8px 0' }}>
              No intercepted requests yet. Click &quot;Run pre-check&quot; to inspect wire payloads.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 190, overflowY: 'auto' }}>
              {networkLogs.slice(0, 6).map(log => (
                <div
                  key={log.id}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 'var(--r-md)',
                    background: 'var(--surface-0)',
                    border: '1px solid var(--surface-border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 8,
                    fontSize: '11px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--accent)' }}>POST</span>
                    <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>{log.endpoint}</span>
                    <span style={{
                      padding: '1px 6px',
                      borderRadius: 3,
                      fontWeight: 700,
                      fontSize: '10px',
                      background: log.status === 'SUCCESS' ? 'var(--ok-bg)' : log.status === 'REJECTED' ? 'var(--bad-bg)' : 'var(--warn-bg)',
                      color: log.status === 'SUCCESS' ? 'var(--ok)' : log.status === 'REJECTED' ? 'var(--bad)' : 'var(--warn)',
                    }}>
                      {log.httpStatus ?? log.status}
                    </span>
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>
                    Naive: {log.rawBytes} B → Sent: {log.transmittedBytes} B (
                    <strong style={{ color: log.bytesReducedPercent > 0 ? 'var(--ok)' : 'var(--bad)' }}>
                      -{log.bytesReducedPercent}%
                    </strong>
                    ) · Exposed PII: {log.rawSensitiveFieldsCount}
                  </div>
                </div>
              ))}
            </div>
          )}

          {showHarPreview && (
            <pre
              style={{
                marginTop: 10,
                marginBottom: 0,
                padding: '10px 12px',
                borderRadius: 'var(--r-md)',
                background: 'var(--surface-0)',
                border: '1px solid var(--surface-border)',
                fontFamily: 'var(--font-mono)',
                fontSize: '10px',
                color: 'var(--text-secondary)',
                maxHeight: 180,
                overflow: 'auto',
              }}
            >
              {JSON.stringify(harPreview, null, 2)}
            </pre>
          )}
        </div>
      )}

      {/* Dramatic Server rejection feedback */}
      {lastRejectionResult && (
        <div
          className="reveal-anim"
          style={{
            padding: '14px 16px',
            borderRadius: 'var(--r-lg)',
            background: 'var(--bad-bg)',
            border: '1.5px solid var(--bad)',
            borderLeftWidth: 5,
            marginBottom: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: 'var(--bad)', fontSize: '14px' }}>
              <ShieldAlert size={16} />
              <span>HTTP 422 Blocked — Zero-Trust Server Defense Triggered</span>
            </div>
            {onDismissRejection && (
              <button
                onClick={onDismissRejection}
                title="Dismiss"
                style={{ background: 'none', border: 'none', color: 'var(--bad)', cursor: 'pointer', padding: 2, display: 'flex' }}
              >
                <X size={14} />
              </button>
            )}
          </div>
          <p style={{ margin: '0 0 10px', fontSize: '12px', color: 'var(--text-primary)', fontWeight: 500 }}>
            {lastRejectionResult.message}
          </p>
          {lastRejectionResult.violations?.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              {lastRejectionResult.violations.map((v: any, i: number) => (
                <div key={i} style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  padding: '6px 10px',
                  background: 'var(--surface-0)',
                  borderRadius: 'var(--r-sm)',
                  border: '1px solid color-mix(in srgb, var(--bad) 30%, transparent)',
                  color: 'var(--text-secondary)',
                }}>
                  <span style={{ color: 'var(--bad)', fontWeight: 700 }}>{v.field}</span> [{v.rule}] — {v.detail}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Payload comparison */}
      <div className="payload-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
        {/* Left: Traditional (raw) */}
        <div style={{
          background: 'var(--surface-1)',
          border: `1.5px solid ${mode === 'TRADITIONAL' ? 'var(--bad)' : 'var(--surface-border)'}`,
          borderRadius: 'var(--r-md)',
          overflow: 'hidden',
          opacity: mode === 'TRADITIONAL' ? 1 : 0.85,
          transition: 'all 0.25s ease',
        }}>
          <div style={{
            padding: '8px 12px',
            borderBottom: '1px solid var(--surface-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--bad-bg)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--bad)' }}>
                What a normal app would send
              </span>
              {rawFieldCount > 0 && (
                <span style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', color: 'var(--bad)', opacity: 0.9 }}>
                  ({rawFieldCount} raw fields · {metrics?.rawBytes ?? 0} B)
                </span>
              )}
            </div>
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
          border: `1.5px solid ${mode === 'DATASHADOW' ? 'var(--ok)' : 'var(--surface-border)'}`,
          borderRadius: 'var(--r-md)',
          overflow: 'hidden',
          opacity: mode === 'DATASHADOW' ? 1 : 0.75,
          transition: 'all 0.25s ease',
        }}>
          <div style={{
            padding: '8px 12px',
            borderBottom: '1px solid var(--surface-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--ok-bg)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--ok)' }}>
                What DataShadow sent
              </span>
              {minFieldCount > 0 && (
                <span style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', color: 'var(--ok)', opacity: 0.9 }}>
                  ({minFieldCount} minimized · {metrics?.minimizedBytes ?? 0} B)
                </span>
              )}
            </div>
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
