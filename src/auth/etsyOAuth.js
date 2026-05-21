/**
 * Etsy OAuth 2.0 token endpoint client (authorization code + refresh grants).
 *
 * Token endpoint (public, no user context yet):
 *   POST https://api.etsy.com/v3/public/oauth/token
 *   Content-Type: application/x-www-form-urlencoded
 *
 * Docs: https://developers.etsy.com/documentation/essentials/authentication/
 */
import axios from 'axios';
import { with429Retry } from '../utils/http.js';
import { logError } from '../utils/logger.js';

const TOKEN_URL = 'https://api.etsy.com/v3/public/oauth/token';

/**
 * Log axios error from Etsy (status, body) without dumping full tokens.
 * @param {string} context
 * @param {unknown} error
 */
export function logAxiosEtsyError(context, error) {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const data = error.response?.data;
    logError(`${context} failed`, { status, data });
  } else {
    logError(`${context} failed`, { error: String(error) });
  }
}

/**
 * Exchange authorization code for access + refresh tokens (PKCE).
 * @param {{ clientId: string, redirectUri: string, code: string, codeVerifier: string }} p
 */
export async function exchangeAuthorizationCode(p) {
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    client_id: p.clientId,
    redirect_uri: p.redirectUri,
    code: p.code,
    code_verifier: p.codeVerifier,
  });

  const res = await with429Retry(
    () =>
      axios.post(TOKEN_URL, body.toString(), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      }),
    { label: 'exchangeAuthorizationCode' },
  );
  return res.data;
}

/**
 * Refresh access token using refresh_token grant.
 * @param {{ clientId: string, refreshToken: string }} p
 */
export async function refreshAccessToken(p) {
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    client_id: p.clientId,
    refresh_token: p.refreshToken,
  });

  const res = await with429Retry(
    () =>
      axios.post(TOKEN_URL, body.toString(), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      }),
    { label: 'refreshAccessToken' },
  );
  return res.data;
}

/**
 * Map Etsy token JSON + expires_in to our TokenSet with expires_at.
 * @param {{ access_token: string, refresh_token: string, expires_in: number, token_type?: string }} data
 */
export function toTokenSet(data) {
  const expiresAt = Date.now() + (Number(data.expires_in) || 3600) * 1000;
  return {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: expiresAt,
    token_type: data.token_type || 'Bearer',
  };
}
