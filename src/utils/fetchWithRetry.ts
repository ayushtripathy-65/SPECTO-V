/**
 * Fetch wrapper with automatic single retry for Render free-tier cold starts.
 * If the first request times out or hits a transient 502/503/504 / network error,
 * invokes `onRetrying` so the UI can show a friendly waking-up message and retries once.
 */
export async function fetchWithColdStartRetry(
  input: RequestInfo | URL,
  init?: RequestInit,
  options?: {
    timeoutMs?: number;
    onRetrying?: () => void;
  }
): Promise<Response> {
  const timeoutMs = options?.timeoutMs ?? 12000;

  const attempt = async (): Promise<Response> => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(input, { ...init, signal: controller.signal });
    } finally {
      window.clearTimeout(timer);
    }
  };

  try {
    const res = await attempt();
    if (res.status >= 502 && res.status <= 504) {
      options?.onRetrying?.();
      await new Promise(r => setTimeout(r, 1200));
      return await attempt();
    }
    return res;
  } catch {
    options?.onRetrying?.();
    await new Promise(r => setTimeout(r, 1200));
    return await attempt();
  }
}
