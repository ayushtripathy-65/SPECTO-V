/**
 * Formal Differential Privacy Budget Tracker
 *
 * Laplace Mechanism:
 *   Given a query f with L1-sensitivity Δf and privacy parameter ε > 0,
 *   adding Lap(b) noise where b = Δf / ε guarantees ε-differential privacy.
 *   By sequential composition, k queries with parameters ε_1, ..., ε_k
 *   consume total privacy budget Σ ε_i.
 */

export interface PrivacyBudgetState {
  defaultEpsilon: number;
  totalBudget: number;
  spentBudget: number;
  remainingBudget: number;
  queryCount: number;
  lastEpsilon: number;
  laplaceSensitivity: number;
  scaleFormula: string;
}

const DEFAULT_TOTAL_BUDGET = 10.0;
const DEFAULT_EPSILON = 1.0;
const LAPLACE_SENSITIVITY = 10; // Composite health index sensitivity (0-100 scale)

let totalBudget = DEFAULT_TOTAL_BUDGET;
let spentBudget = 0;
let queryCount = 0;
let lastEpsilon = DEFAULT_EPSILON;

export function recordPrivacyQuery(epsilon: number): PrivacyBudgetState {
  const safeEps = Number.isFinite(epsilon) && epsilon > 0 ? epsilon : DEFAULT_EPSILON;
  spentBudget = Math.round((spentBudget + safeEps) * 100) / 100;
  queryCount += 1;
  lastEpsilon = safeEps;
  return getPrivacyBudgetState();
}

export function resetPrivacyBudget(): PrivacyBudgetState {
  spentBudget = 0;
  queryCount = 0;
  lastEpsilon = DEFAULT_EPSILON;
  return getPrivacyBudgetState();
}

export function getPrivacyBudgetState(): PrivacyBudgetState {
  const remainingBudget = Math.max(0, Math.round((totalBudget - spentBudget) * 100) / 100);
  return {
    defaultEpsilon: DEFAULT_EPSILON,
    totalBudget,
    spentBudget,
    remainingBudget,
    queryCount,
    lastEpsilon,
    laplaceSensitivity: LAPLACE_SENSITIVITY,
    scaleFormula: `b = Δf / ε = ${LAPLACE_SENSITIVITY} / ${lastEpsilon.toFixed(1)} = ${(LAPLACE_SENSITIVITY / lastEpsilon).toFixed(2)}`,
  };
}
