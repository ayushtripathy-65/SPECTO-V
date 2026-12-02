import React from 'react';
import { AlertCircle, EyeOff } from 'lucide-react';
import { FieldClassification, SensitivityLevel, UserFormData } from '../core/types';

interface Props {
  formData: UserFormData;
  onChange: (updated: Partial<UserFormData>) => void;
  classifications: Record<string, FieldClassification>;
  notesScan: {
    pii: any[];
    redactedText: string;
    hasHighlySensitive: boolean;
    hasSensitive: boolean;
  } | null;
  onSubmit: () => void;
  isProcessing: boolean;
}

function SensitivityTag({ level }: { level: SensitivityLevel }) {
  const map: Record<SensitivityLevel, { label: string; className: string }> = {
    PUBLIC:           { label: 'Public',    className: 's-tag' },
    PERSONAL:         { label: 'Personal',  className: 's-tag personal' },
    SENSITIVE:        { label: 'Sensitive', className: 's-tag sensitive' },
    HIGHLY_SENSITIVE: { label: 'High risk', className: 's-tag high' },
  };
  const dotClass: Record<SensitivityLevel, string> = {
    PUBLIC:           's-dot s-dot-public',
    PERSONAL:         's-dot s-dot-personal',
    SENSITIVE:        's-dot s-dot-sensitive',
    HIGHLY_SENSITIVE: 's-dot s-dot-high',
  };
  const { label, className } = map[level];
  return (
    <span className={className}>
      <span className={dotClass[level]} />
      {label}
    </span>
  );
}

function FieldRow({
  label,
  fieldName,
  level,
  children,
}: {
  label: string;
  fieldName: string;
  level?: SensitivityLevel;
  children: React.ReactNode;
}) {
  return (
    <div style={{ minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 5 }}>
        <label className="field-label" htmlFor={fieldName} style={{ margin: 0, minWidth: 0 }}>
          {label}
        </label>
        {level && <SensitivityTag level={level} />}
      </div>
      {children}
    </div>
  );
}

function Toggle({
  id,
  checked,
  onChange,
  label,
}: {
  id: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <label htmlFor={id} className="toggle-wrap">
      <span className={`toggle-track${checked ? ' on' : ''}`}>
        <span className="toggle-thumb" />
      </span>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={e => onChange(e.target.checked)}
        style={{ position: 'absolute', opacity: 0, width: 0, height: 0 }}
      />
      <span style={{ fontSize: '13px', color: 'var(--text-secondary)', userSelect: 'none' }}>
        {label}
      </span>
    </label>
  );
}

export const FormPanel: React.FC<Props> = ({
  formData,
  onChange,
  classifications,
  notesScan,
  onSubmit,
  isProcessing,
}) => {
  const cl = (f: string) => classifications[f]?.level;

  return (
    <div className="panel" style={{ padding: 20 }}>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
          Loan and health pre-check
        </h2>
        <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', margin: '3px 0 0' }}>
          Fields are classified on your device as you type, before anything leaves the browser.
        </p>
      </div>

      <form
        onSubmit={e => { e.preventDefault(); onSubmit(); }}
        style={{ display: 'flex', flexDirection: 'column', gap: 20 }}
      >
        {/* Section: Personal */}
        <section>
          <p style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-tertiary)', margin: '0 0 10px', letterSpacing: '0.03em' }}>
            Personal and identity
          </p>
          <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
            <FieldRow label="Full name" fieldName="fullName" level={cl('fullName')}>
              <input id="fullName" className="input" type="text" value={formData.fullName}
                onChange={e => onChange({ fullName: e.target.value })} placeholder="Priya Sharma" />
            </FieldRow>
            <FieldRow label="National ID / Aadhaar / SSN" fieldName="nationalId" level={cl('nationalId')}>
              <input id="nationalId" className="input" type="text" value={formData.nationalId}
                onChange={e => onChange({ nationalId: e.target.value })} placeholder="5421 8902 3341" />
            </FieldRow>
            <FieldRow label="Email" fieldName="email" level={cl('email')}>
              <input id="email" className="input" type="email" value={formData.email}
                onChange={e => onChange({ email: e.target.value })} placeholder="user@example.com" />
            </FieldRow>
            <FieldRow label="Phone" fieldName="phone" level={cl('phone')}>
              <input id="phone" className="input" type="tel" value={formData.phone}
                onChange={e => onChange({ phone: e.target.value })} placeholder="+91 98201 54321" />
            </FieldRow>
          </div>
        </section>

        <div style={{ height: 1, background: 'var(--surface-border)' }} />

        {/* Section: Financial */}
        <section>
          <p style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-tertiary)', margin: '0 0 10px', letterSpacing: '0.03em' }}>
            Financial and demographic
          </p>
          <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
            <FieldRow label="Date of birth" fieldName="dob" level={cl('dob')}>
              <input id="dob" className="input" type="date" value={formData.dob}
                onChange={e => onChange({ dob: e.target.value })} />
            </FieldRow>
            <FieldRow label="Monthly income ($)" fieldName="monthlyIncome" level={cl('monthlyIncome')}>
              <input id="monthlyIncome" className="input" type="number" min="0" step="100"
                value={formData.monthlyIncome}
                onChange={e => onChange({ monthlyIncome: parseFloat(e.target.value) || 0 })} />
            </FieldRow>
            <FieldRow label="Existing debt / EMI ($)" fieldName="existingDebt" level={cl('existingDebt')}>
              <input id="existingDebt" className="input" type="number" min="0" step="50"
                value={formData.existingDebt}
                onChange={e => onChange({ existingDebt: parseFloat(e.target.value) || 0 })} />
            </FieldRow>
            <FieldRow label="Credit history (yrs)" fieldName="creditHistoryYears" level={cl('creditHistoryYears')}>
              <input id="creditHistoryYears" className="input" type="number" min="0" max="50"
                value={formData.creditHistoryYears}
                onChange={e => onChange({ creditHistoryYears: parseInt(e.target.value) || 0 })} />
            </FieldRow>
          </div>
        </section>

        <div style={{ height: 1, background: 'var(--surface-border)' }} />

        {/* Section: Health */}
        <section>
          <p style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-tertiary)', margin: '0 0 10px', letterSpacing: '0.03em' }}>
            Biometrics and health
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
              <FieldRow label="Height (cm)" fieldName="heightCm" level={cl('heightCm')}>
                <input id="heightCm" className="input" type="number" min="100" max="250"
                  value={formData.heightCm}
                  onChange={e => onChange({ heightCm: parseFloat(e.target.value) || 0 })} />
              </FieldRow>
              <FieldRow label="Weight (kg)" fieldName="weightKg" level={cl('weightKg')}>
                <input id="weightKg" className="input" type="number" min="30" max="250"
                  value={formData.weightKg}
                  onChange={e => onChange({ weightKg: parseFloat(e.target.value) || 0 })} />
              </FieldRow>
            </div>

            <div className="form-grid-3" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginBottom: 6 }}>
                  <span className="field-label" style={{ margin: 0, minWidth: 0 }}>Diabetes</span>
                  <SensitivityTag level={cl('hasDiabetes') || 'SENSITIVE'} />
                </div>
                <Toggle id="hasDiabetes" checked={formData.hasDiabetes}
                  onChange={v => onChange({ hasDiabetes: v })} label="Diagnosed" />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginBottom: 6 }}>
                  <span className="field-label" style={{ margin: 0, minWidth: 0 }}>Hypertension</span>
                  <SensitivityTag level={cl('hasHypertension') || 'SENSITIVE'} />
                </div>
                <Toggle id="hasHypertension" checked={formData.hasHypertension}
                  onChange={v => onChange({ hasHypertension: v })} label="High BP" />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginBottom: 6 }}>
                  <span className="field-label" style={{ margin: 0, minWidth: 0 }}>Smoker</span>
                  <SensitivityTag level={cl('isSmoker') || 'SENSITIVE'} />
                </div>
                <Toggle id="isSmoker" checked={formData.isSmoker}
                  onChange={v => onChange({ isSmoker: v })} label="Tobacco" />
              </div>
            </div>
          </div>
        </section>

        <div style={{ height: 1, background: 'var(--surface-border)' }} />

        {/* Notes with PII scanner */}
        <section>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
            <label className="field-label" htmlFor="additionalNotes" style={{ margin: 0 }}>
              Additional notes
            </label>
            {cl('additionalNotes') && <SensitivityTag level={cl('additionalNotes')!} />}
          </div>
          <textarea
            id="additionalNotes"
            className="input"
            rows={2}
            value={formData.additionalNotes}
            onChange={e => onChange({ additionalNotes: e.target.value })}
            placeholder="Type anything — try including a phone number or email to see the scanner work"
          />

          {notesScan && notesScan.pii.length > 0 && (
            <div
              style={{
                marginTop: 8,
                padding: '10px 12px',
                background: 'var(--bad-bg)',
                border: '1px solid color-mix(in srgb, var(--bad) 25%, transparent)',
                borderRadius: 'var(--r-md)',
                fontSize: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--bad)', fontWeight: 600, marginBottom: 6 }}>
                <AlertCircle size={13} />
                {notesScan.pii.length} identifier{notesScan.pii.length > 1 ? 's' : ''} found and redacted
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 6 }}>
                {notesScan.pii.map((p, i) => (
                  <span key={i} style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11px',
                    padding: '2px 7px',
                    background: 'var(--surface-0)',
                    border: '1px solid var(--surface-border)',
                    borderRadius: 'var(--r-sm)',
                    color: 'var(--bad)',
                  }}>
                    {p.type}
                  </span>
                ))}
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 5, color: 'var(--text-secondary)' }}>
                <EyeOff size={12} style={{ flexShrink: 0, marginTop: 1 }} />
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', wordBreak: 'break-all', color: 'var(--ok)' }}>
                  {notesScan.redactedText}
                </span>
              </div>
            </div>
          )}
        </section>

        {/* Submit */}
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="submit"
            disabled={isProcessing}
            style={{
              padding: '9px 20px',
              fontSize: '13px',
              fontWeight: 600,
              color: 'var(--text-inverse)',
              background: isProcessing ? 'var(--text-tertiary)' : 'var(--accent)',
              border: 'none',
              borderRadius: 'var(--r-md)',
              cursor: isProcessing ? 'not-allowed' : 'pointer',
              fontFamily: 'var(--font-body)',
              transition: 'background 0.15s',
            }}
          >
            {isProcessing ? 'Running…' : 'Run pre-check'}
          </button>
        </div>
      </form>
    </div>
  );
};
