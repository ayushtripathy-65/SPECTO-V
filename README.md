# DataShadow — Zero-Trust Personal Data Architecture

DataShadow is a browser-first, zero-trust web application for loan and health-insurance pre-checks. Sensitive computation runs locally in a dedicated Web Worker, and the Express backend only ever receives generalized bands, ephemeral session pseudonyms (or server-verified HMAC-SHA256 blind indices), and Laplace-noised health indices—enforced by a second-line-of-defense HTTP 422 validator.

## Architecture

```mermaid
flowchart LR
    UI["React SPA (Browser)"] -->|Form Input| WW["Web Worker: Sensitivity Classifier & PII Redactor"]
    WW -->|Local Scoring| LC["On-Device Compute: Credit Score, DTI, BMI"]
    WW -->|Execution Decision| DE["Decision Engine: LOCAL / HYBRID / REMOTE"]
    DE -->|Minimization + Laplace DP| MIN["Generalization, Ephemeral Token, Lap(Δf/ε)"]
    MIN -->|HTTPS POST /api/benchmark| VAL["Express Zero-Trust Validator (422 PII Guard + Plausibility Bounds)"]
    VAL -->|Valid Minimized Payload| COH["In-Memory Synthetic Cohort (1,000 Records) + DP Budget Tracker"]
    VAL -->|Record Matching Needed| HMAC["Server-Only HMAC-SHA256 Blind Index (/api/blind-index)"]
    VAL -->|Raw PII or Tampered Range| REJ["HTTP 422 Rejection + Audit Log"]
    COH -->|Percentile & Premium Band| REC["Client Result Reconstructor (Local + Server Merge)"]
```

## Threat Model Summary

DataShadow defends against server breaches, honest-but-curious backends, passive network metadata leakage, and offline dictionary attacks on low-entropy identifiers by keeping all raw PII (`nationalId`, `email`, `phone`, exact income, medical flags, and notes) inside the browser and deriving blind indices strictly server-side with a secret HMAC-SHA256 key that never ships to the client. Explicitly outside our trust boundary without hardware attestation or zero-knowledge proofs are client-side tampering by a malicious user (mitigated via server-side plausibility bounds) and cross-session DP budget resets by unauthenticated actors. See the full [Threat Model & Trust Boundaries](/threat-model) page in the app.

## Verification

Unit tests (`npm test`: 5 files, 37/37 passing) and `scripts/smoke-test.sh` against the live Express server:

```text
=== DataShadow Demo-Critical Smoke Test (http://localhost:3001) ===
[1/4] POST /api/benchmark with raw PII...
  HTTP 422 -> {"status":"REJECTED_ZERO_TRUST_VIOLATION","error":"Zero-Trust Policy Violation",...}
[2/4] POST /api/blind-index + POST /api/benchmark with minimized payload...
  HTTP 200 -> {"status":"SUCCESS","data":{"populationPercentile":68,...},"dataIntegrity":"MINIMIZED_ZERO_TRUST_COMPLIANT","privacyBudget":{"defaultEpsilon":1,"totalBudget":10,"spentBudget":1,"remainingBudget":9,"queryCount":1,...}}
[3/4] POST /api/benchmark with tampered out-of-range health index (999)...
  HTTP 422 -> {"status":"REJECTED_ZERO_TRUST_VIOLATION","violations":[{"field":"noisedAggregatedHealthIndex","rule":"IMPLAUSIBLE_METRIC_RANGE",...}]}
[4/4] GET /api/benchmark -> expect 404 JSON...
  HTTP 404 -> {"error":"Not found"}
=== ALL 4 SMOKE TESTS PASSED ===
```

## Setup & Deployment

### Environment Variables
- `PORT` — Server port (default: `3001`, automatically injected by Render).
- `JWT_SECRET` — Secret key for signing JWT auth tokens (optional in dev; set a strong random string in production).
- `HMAC_SECRET` — Server-only secret for `HMAC-SHA256` blind indexing (`/api/blind-index`). Never exposed to the browser; falls back to a per-boot CSPRNG secret if unset.

### Run Locally
```bash
npm install
npm run dev
```
- Frontend: `http://localhost:5173` (or `/demo` for the 60-second scripted tour)
- Backend API: `http://localhost:3001`
- Demo account: `demo@datashadow.dev` / `demo1234`

### Run Tests & Smoke Check
```bash
npm run build
npm test
bash scripts/smoke-test.sh http://localhost:3001
```

### Deploy on Render (Single Web Service)
- **Build Command**: `npm install && npm run build`
- **Start Command**: `npm start`
