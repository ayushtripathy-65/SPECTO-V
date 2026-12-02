import express, { Request, Response } from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { validateMinimizedPayload } from './validator';
import { computePopulationBenchmark, SYNTHETIC_POPULATION } from './syntheticData';
import { authRouter } from './auth';
import { deriveServerBlindIndex } from './hmac';
import {
  getPrivacyBudgetState,
  recordPrivacyQuery,
  resetPrivacyBudget,
} from './privacyBudget';
import {
  MinimizedBenchmarkPayload,
  MinimizedPremiumPayload,
  ServerPremiumResponse,
} from '../src/core/types';
import { RejectionLogItem } from './types';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// In-memory rejection log for zero-trust audit monitoring
const rejectionAuditLog: RejectionLogItem[] = [];

console.log(
  `[DataShadow Server] Initialized with ${SYNTHETIC_POPULATION.length} synthetic demographic records.`
);

// Authentication routes
app.use('/api/auth', authRouter);

// Health check endpoint
app.get('/api/health', (req: Request, res: Response) => {
  res.json({
    status: 'ONLINE',
    serverCohortSize: SYNTHETIC_POPULATION.length,
    zeroTrustValidationActive: true,
    timestamp: new Date().toISOString(),
  });
});

// Benchmark endpoint: accepts ONLY minimized derived representation
app.post('/api/benchmark', (req: Request, res: Response) => {
  const payload = req.body;

  // Server-side Zero-Trust Validation (Second Line of Defense)
  const validation = validateMinimizedPayload(payload);

  if (!validation.isValid) {
    const logItem: RejectionLogItem = {
      id: `rej_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      timestamp: new Date().toISOString(),
      endpoint: '/api/benchmark',
      violations: validation.violations,
      payloadSummary: JSON.stringify(payload).slice(0, 150),
    };
    rejectionAuditLog.unshift(logItem);
    if (rejectionAuditLog.length > 50) rejectionAuditLog.pop();

    console.warn(
      `[ZERO-TRUST VIOLATION BLOCKED] Endpoint: /api/benchmark. Violations: ${validation.violations.length}`
    );

    return res.status(422).json({
      status: 'REJECTED_ZERO_TRUST_VIOLATION',
      error: 'Zero-Trust Policy Violation',
      message:
        'Server rejected payload: Raw sensitive data or prohibited identifiers detected in a zero-trust endpoint.',
      violations: validation.violations,
      timestamp: new Date().toISOString(),
    });
  }

  // Safe: proceed with population benchmark calculation
  const benchmarkResult = computePopulationBenchmark(payload as MinimizedBenchmarkPayload);
  const privacyBudget = recordPrivacyQuery(
    typeof payload.epsilon === 'number' ? payload.epsilon : 1.0
  );

  res.json({
    status: 'SUCCESS',
    data: benchmarkResult,
    dataIntegrity: 'MINIMIZED_ZERO_TRUST_COMPLIANT',
    privacyBudget,
  });
});

// Insurance premium lookup: accepts ONLY derived demographic & health tiers
app.post('/api/insurance-premium', (req: Request, res: Response) => {
  const payload = req.body as MinimizedPremiumPayload;

  // Validate for raw sensitive leaks
  const validation = validateMinimizedPayload(payload);
  if (!validation.isValid) {
    const logItem: RejectionLogItem = {
      id: `rej_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      timestamp: new Date().toISOString(),
      endpoint: '/api/insurance-premium',
      violations: validation.violations,
      payloadSummary: JSON.stringify(payload).slice(0, 150),
    };
    rejectionAuditLog.unshift(logItem);

    return res.status(422).json({
      status: 'REJECTED_ZERO_TRUST_VIOLATION',
      error: 'Zero-Trust Policy Violation',
      message: 'Server rejected payload containing raw unminimized attributes.',
      violations: validation.violations,
    });
  }

  // Underwriting Actuarial Rate Table Lookup
  let baseRate = 1200; // baseline annual USD
  let premiumBand: ServerPremiumResponse['premiumBand'] = 'STANDARD';
  let cohortDiscount = 10;

  if (payload.healthTier === 'HIGH_RISK') {
    premiumBand = 'HIGH_RISK_SURCHARGE';
    baseRate = 2600;
    cohortDiscount = 0;
  } else if (payload.healthTier === 'ELEVATED_RISK') {
    premiumBand = 'TIER_2';
    baseRate = 1850;
    cohortDiscount = 5;
  } else if (payload.healthTier === 'MODERATE_RISK') {
    premiumBand = 'TIER_1';
    baseRate = 1450;
    cohortDiscount = 8;
  } else {
    premiumBand = 'STANDARD';
    baseRate = 1100;
    cohortDiscount = 15;
  }

  if (payload.isSmokerGeneral) {
    baseRate += 450;
  }

  const response: ServerPremiumResponse = {
    premiumBand,
    baseAnnualRateUsd: baseRate,
    cohortDiscountPercent: cohortDiscount,
    serverTimestamp: new Date().toISOString(),
  };

  res.json({
    status: 'SUCCESS',
    data: response,
  });
});

// Traditional mode endpoint: accepts raw unminimized payload for live side-by-side demonstration
app.post('/api/traditional-submit', (req: Request, res: Response) => {
  const rawPayload = req.body;
  const rawKeys = Object.keys(rawPayload);

  console.log(
    `[TRADITIONAL INSECURE ENDPOINT] Received raw bloated payload containing ${rawKeys.length} fields: ${rawKeys.join(', ')}`
  );

  res.json({
    status: 'SUCCESS',
    mode: 'TRADITIONAL_INSECURE',
    warning:
      'INSECURE ARCHITECTURE: Full raw personal and sensitive data transmitted to server and retained.',
    receivedFieldCount: rawKeys.length,
    receivedFields: rawKeys,
    serverProcessedAt: new Date().toISOString(),
  });
});

// Differential Privacy Budget status & reset endpoints
app.get('/api/privacy', (_req: Request, res: Response) => {
  res.json(getPrivacyBudgetState());
});

app.post('/api/privacy/reset', (_req: Request, res: Response) => {
  res.json(resetPrivacyBudget());
});

// Server-side HMAC-SHA256 blind index derivation (key never ships to browser)
app.post('/api/blind-index', (req: Request, res: Response) => {
  const { identifier, namespace } = req.body || {};
  if (!identifier || typeof identifier !== 'string') {
    return res.status(400).json({ error: 'identifier string is required' });
  }
  const blindIndex = deriveServerBlindIndex(identifier, namespace || 'user');
  return res.json({
    blindIndex,
    algorithm: 'HMAC-SHA256',
    note: 'Derived server-side with a secret key that never ships to the browser; input is not stored.',
  });
});

// Rejection audit log endpoint
app.get('/api/rejection-log', (req: Request, res: Response) => {
  res.json({
    count: rejectionAuditLog.length,
    logs: rejectionAuditLog,
  });
});

// API 404 handler: ensure /api/* paths never fall through to SPA HTML
app.all('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'Not found' });
});

// Serve built Vite frontend from dist/ in production
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distPath = path.resolve(__dirname, '../dist');

app.use(express.static(distPath));

app.get('*', (req: Request, res: Response) => {
  if (req.path.startsWith('/api/') || req.path === '/api') {
    return res.status(404).json({ error: 'Not found' });
  }
  res.sendFile(path.join(distPath, 'index.html'));
});

export default app;

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`[DataShadow Server] Listening on http://localhost:${PORT}`);
  });
}
