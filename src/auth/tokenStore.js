/**
 * Persist OAuth tokens locally for this internal tool.
 *
 * Etsy returns:
 * - access_token (Bearer, ~1 hour)
 * - refresh_token (~90 days rolling; refresh before access expiry)
 * - expires_in (seconds)
 *
 * We store `expires_at` (epoch ms) for quick local checks without parsing JWT.
 */
import fs from 'fs/promises';
import path from 'path';
import { logInfo } from '../utils/logger.js';

/** @typedef {{ access_token: string, refresh_token: string, expires_at: number, token_type?: string }} TokenSet */

/**
 * @param {string} tokensFile Absolute path to tokens.json
 * @returns {Promise<TokenSet | null>}
 */
export async function readTokens(tokensFile) {
  try {
    const raw = await fs.readFile(tokensFile, 'utf8');
    const data = JSON.parse(raw);
    if (
      typeof data.access_token === 'string' &&
      typeof data.refresh_token === 'string' &&
      typeof data.expires_at === 'number'
    ) {
      return data;
    }
    return null;
  } catch (e) {
    if (e && e.code === 'ENOENT') return null;
    throw e;
  }
}

/**
 * @param {string} tokensFile
 * @param {TokenSet} tokens
 */
export async function writeTokens(tokensFile, tokens) {
  await fs.mkdir(path.dirname(tokensFile), { recursive: true });
  const tmp = `${tokensFile}.tmp`;
  const payload = JSON.stringify(
    {
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      expires_at: tokens.expires_at,
      token_type: tokens.token_type || 'Bearer',
    },
    null,
    2,
  );
  await fs.writeFile(tmp, payload, 'utf8');
  await fs.rename(tmp, tokensFile);
  logInfo(`Tokens saved to ${tokensFile}`);
}

/**
 * @param {number} [skewSeconds] Refresh slightly before true expiry
 */
export function isAccessTokenExpired(tokens, skewSeconds = 120) {
  if (!tokens) return true;
  return Date.now() >= tokens.expires_at - skewSeconds * 1000;
}
