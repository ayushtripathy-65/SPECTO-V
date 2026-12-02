import React from 'react';
import { ReconstructedResults } from '../core/types';

interface Props {
  results: ReconstructedResults | null;
  mode: 'DATASHADOW' | 'TRADITIONAL';
}

function Metric({
  label,
  value,
  sub,
  highlight,
}: {
  label: string;
  value: string;
  sub?: string;
  highlight?: string;
}) {
  return (
    <div style={{
      flex: '1 1 180px',
      minWidth: 0,
      padding: '14px 16px',
      background: 'var(--surface-1)',
      border: '1px solid var(--surface-border)',
      borderRadius: 'var(--r-lg)',
    }}>
      <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-tertiary)', marginBottom: 6 }}>
        {label}
      </div>
      <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', lineHeight: 1.1 }}>
        {value}
      </div>
      {highlight && (
        <span style={{
          display: 'inline-block',
          marginTop: 6,
          fontSize: '11px',
          fontWeight: 600,
          padding: '2px 7px',
          borderRadius: 'var(--r-pill)',
          background: 'var(--accent-light)',
          color: 'var(--accent)',
        }}>
          {highlight}
        </span>
      )}
      {sub && (
        <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: 4 }}>{sub}</div>
      )}
    </div>
  );
}

export const ResultsCard: React.FC<Props> = ({ results, mode }) => {
  if (!results) {
    return (
      <div className="panel" style={{ padding: 24, textAlign: 'center' }}>
        <p style={{ fontSize: '14px', color: 'var(--text-tertiary)', margin: 0 }}>
          Results will appear here after you run the pre-check.
        </p>
      </div>
    );
  }

  const { local, benchmark, premium, finalScoreMerged, finalRecommendation } = results;

  return (
    <div className="panel" style={{ padding: 20 }}>
      <div style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 3 }}>
          <h2 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
            Your results
          </h2>
          {mode === 'DATASHADOW' && (
            <span style={{
              fontSize: '11px',
              fontWeight: 600,
              padding: '2px 8px',
              borderRadius: 'var(--r-pill)',
              background: 'var(--ok-bg)',
              color: 'var(--ok)',
              border: '1px solid color-mix(in srgb, var(--ok) 25%, transparent)',
            }}>
              0 raw identifiers sent
            </span>
          )}
        </div>
        <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', margin: 0, lineHeight: 1.5 }}>
          {finalRecommendation}
        </p>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        <Metric
          label="Credit score"
          value={String(finalScoreMerged)}
          sub={`/ 850`}
          highlight={local.loanApprovalTier.replace('_', ' ').toLowerCase().replace(/^\w/, c => c.toUpperCase())}
        />
        <Metric
          label="Debt-to-income"
          value={`${local.debtToIncomeRatio}%`}
          highlight={local.dtiStatus.charAt(0) + local.dtiStatus.slice(1).toLowerCase()}
          sub={benchmark ? `Cohort avg: ${benchmark.cohortAverageDti}%` : undefined}
        />
        {benchmark && (
          <Metric
            label="Cohort percentile"
            value={`${benchmark.populationPercentile}th`}
            sub={`Quartile ${benchmark.riskQuartile} · ${benchmark.cohortSize} peers`}
          />
        )}
        {premium && (
          <Metric
            label="Insurance base rate"
            value={`$${premium.baseAnnualRateUsd}`}
            sub={`/ yr · ${premium.premiumBand.replace(/_/g, ' ').toLowerCase().replace(/^\w/, c => c.toUpperCase())}`}
          />
        )}
        <Metric
          label="Health risk index"
          value={String(local.healthRiskIndex)}
          sub={`BMI ${local.bmi} · ${local.bmiCategory.charAt(0) + local.bmiCategory.slice(1).toLowerCase()}`}
        />
      </div>

      {/* On-device vs server sourcing */}
      <div style={{ marginTop: 14, padding: '10px 14px', background: 'var(--surface-1)', borderRadius: 'var(--r-md)', border: '1px solid var(--surface-border)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--ok)', marginBottom: 4 }}>
              Computed on your device
            </div>
            <p style={{ fontSize: '11px', color: 'var(--text-tertiary)', margin: 0, lineHeight: 1.6 }}>
              Credit score · DTI ratio · BMI · KYC format check · Laplace noise
            </p>
          </div>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--accent)', marginBottom: 4 }}>
              Returned by server (no raw identity)
            </div>
            <p style={{ fontSize: '11px', color: 'var(--text-tertiary)', margin: 0, lineHeight: 1.6 }}>
              Cohort percentile · Approval rate · Actuarial premium band
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
