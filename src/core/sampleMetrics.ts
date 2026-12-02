import { SAMPLE_PROFILES } from '../mock/sampleUsers';
import { computeAllLocalFeatures } from './localCompute';
import {
  aggregateHealthFlags,
  bucketAge,
  bucketCreditTenure,
  bucketIncome,
  calculateAge,
  createEphemeralSessionId,
} from './transformers';
import { MinimizedBenchmarkPayload } from './types';

export interface SamplePayloadComparison {
  local: ReturnType<typeof computeAllLocalFeatures>;
  naivePayload: Record<string, any>;
  minimizedPayload: MinimizedBenchmarkPayload;
  rawBytes: number;
  minimizedBytes: number;
  bytesReducedPercent: number;
}

/**
 * Shared deterministic baseline payload builder for LandingPage & DemoPage
 * so both pages report identical byte counts computed the exact same way.
 */
export function buildSamplePayloads(): SamplePayloadComparison {
  const sample = SAMPLE_PROFILES[0].data;
  const local = computeAllLocalFeatures(sample);
  const agg = aggregateHealthFlags(
    sample.hasDiabetes,
    sample.hasHypertension,
    sample.isSmoker,
    local.bmiCategory
  );

  // Representative 1-decimal Laplace-noised score for consistent baseline sizing
  const representativeNoisedScore = Math.min(
    100,
    Math.round((agg.compositeScore + 2.4) * 10) / 10
  );
  const timestamp = new Date().toISOString();

  const naivePayload = {
    ...sample,
    calculatedTimestamp: timestamp,
  };

  const minimizedPayload: MinimizedBenchmarkPayload = {
    sessionNonce: createEphemeralSessionId(),
    ageBucket: bucketAge(calculateAge(sample.dob)),
    incomeBracket: bucketIncome(sample.monthlyIncome),
    creditLengthBucket: bucketCreditTenure(sample.creditHistoryYears),
    noisedAggregatedHealthIndex: representativeNoisedScore,
    epsilon: 1.0,
    timestamp,
  };

  const rawBytes = new TextEncoder().encode(JSON.stringify(naivePayload)).length;
  const minimizedBytes = new TextEncoder().encode(JSON.stringify(minimizedPayload)).length;
  const bytesReducedPercent = Math.max(
    0,
    Math.round(((rawBytes - minimizedBytes) / rawBytes) * 1000) / 10
  );

  return {
    local,
    naivePayload,
    minimizedPayload,
    rawBytes,
    minimizedBytes,
    bytesReducedPercent,
  };
}
