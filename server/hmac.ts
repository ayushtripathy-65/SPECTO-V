import crypto from 'crypto';

/**
 * Server-side HMAC secret.
 * Never ships to the browser. Uses env var in production or a CSPRNG per-boot secret.
 */
const HMAC_SECRET =
  process.env.HMAC_SECRET || crypto.randomBytes(32).toString('hex');

/**
 * Derives a server-verified blind index using HMAC-SHA256.
 * Unlike client-side salted hashes (which are brute-forceable offline for
 * low-entropy PII like 10-digit phones or 12-digit national IDs), this key
 * never leaves the server.
 */
export function deriveServerBlindIndex(value: string, namespace: string = 'user'): string {
  const normalized = value.trim().toLowerCase();
  const digest = crypto
    .createHmac('sha256', HMAC_SECRET)
    .update(`${namespace}:${normalized}`)
    .digest('hex');
  return `hmac_${digest.slice(0, 32)}`;
}
