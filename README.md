# DataShadow — Zero-Trust Personal Data Architecture

DataShadow is a browser-first, zero-trust web application for loan and health-insurance pre-checks. Sensitive computation runs locally in a dedicated Web Worker, and the Express backend only ever receives generalized bands, ephemeral session pseudonyms (or server-side HMAC-SHA256 blind indices), and Laplace-noised health indices—enforced by a second-line-of-defense HTTP 422 validator.

## Architecture

```mermaid
flowchart LR
    UI["React SPA (Browser)"] -->|Form Input| WW["Web Worker: Sensitivity Classifier & PII Redactor"]
    WW -->|Local Scoring| LC["On-Device Compute: Credit Score, DTI, BMI"]
    WW -->|Execution Decision| DE["Decision Engine: LOCAL / HYBRID / REMOTE"]
    DE -->|Minimization + Laplace DP| MIN["Generalization, Ephemeral Token, Lap(Δf/ε)"]
    MIN -->|HTTPS POST /api/benchmark| VAL["Express Zero-Trust Validator (422 PII Guard + Plausibility Bounds)"]
    VAL -->|Valid Minimized Payload| COH["In-Memory Synthetic Cohort (1,000 Records) + Privacy Budget Tracker"]
    VAL -->|Raw PII or Tampered Range| REJ["HTTP 422 Rejection + Audit Log"]
    COH -->|Percentile & Premium Band| REC["Client Result Reconstructor (Local + Server Merge)"]
```

## Key Features

- **Live Sensitivity Classification**: Classifies every field (`PUBLIC`, `PERSONAL`, `SENSITIVE`, `HIGHLY_SENSITIVE`) and scans free-text notes for embedded PII inside a Web Worker.
- **Local-First Computation**: Credit score, debt-to-income (DTI), and BMI risk compute 100% on-device and work offline.
- **Server-Side HMAC-SHA256 Blind Indexing (`/api/blind-index`)**: Replaces brute-forceable client-side salted hashes of low-entropy identifiers with a server-only HMAC secret.
- **Formal Differential Privacy (`/api/privacy`)**: Configurable `ε` (default `1.0`) with Laplace scale `b = Δf / ε` (`Δf = 10`), live query counter, and remaining privacy budget tracking.
- **Client-Tamper Mitigation**: Server-side plausibility and band-consistency bounds reject out-of-range or inconsistent claims with HTTP 422.
- **Live Verification Mode & HAR Export**: Real-time network inspector comparing raw naive payloads vs. minimized wire payloads with live byte reduction metrics.
- **Threat Model & Live Benchmarks**: Dedicated `/threat-model` and `/benchmarks` pages documenting explicit trust boundaries and live latency/payload measurements.

## Local Development

```bash
npm install
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:3001`
- Demo login: `demo@datashadow.dev` / `demo1234`

## Verification

```bash
npm run build
npm test
```
