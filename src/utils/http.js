/**
 * HTTP helpers — retries on Etsy rate limiting (HTTP 429).
 * Standard tier: respect Retry-After when present; exponential backoff otherwise.
 */
import { logWarn } from './logger.js';

const DEFAULT_MAX_RETRIES = 4;

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Parses Retry-After header (seconds) from axios-style error response.
 */
function getRetryAfterMs(error) {
  const h = error?.response?.headers?.['retry-after'];
  if (!h) return null;
  const sec = parseInt(String(h), 10);
  if (Number.isFinite(sec) && sec > 0) return sec * 1000;
  return null;
}

/**
 * Wrap an async function that performs an HTTP call; retry on 429.
 * @template T
 * @param {() => Promise<T>} fn
 * @param {{ label?: string, maxRetries?: number }} [options]
 */
export async function with429Retry(fn, options = {}) {
  const maxRetries = options.maxRetries ?? DEFAULT_MAX_RETRIES;
  const label = options.label ?? 'request';
  let attempt = 0;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    try {
      return await fn();
    } catch (e) {
      const status = e?.response?.status;
      if (status !== 429 || attempt >= maxRetries) {
        throw e;
      }
      attempt += 1;
      const ra = getRetryAfterMs(e);
      const backoff = ra ?? Math.min(30_000, 1000 * 2 ** attempt);
      logWarn(`${label}: rate limited (429). Waiting ${backoff}ms before retry ${attempt}/${maxRetries}.`);
      await sleep(backoff);
    }
  }
}
