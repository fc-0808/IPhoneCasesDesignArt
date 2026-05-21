/**
 * PKCE (RFC 7636) helpers required by Etsy Open API v3 OAuth.
 *
 * Flow summary:
 * 1) Generate `code_verifier` — high-entropy secret (43–128 chars from unreserved set).
 * 2) Derive `code_challenge` = BASE64URL(SHA256(verifier)) with no padding.
 * 3) Send `code_challenge` + `code_challenge_method=S256` to Etsy authorize URL.
 * 4) After redirect, send `code_verifier` with the token exchange POST.
 */
import crypto from 'crypto';

const PKCE_VERIFIER_LENGTH = 32; // bytes before encoding → ~43 char verifier

/**
 * URL-safe base64 (no padding) — Etsy examples use this form for challenges.
 * @param {Buffer} buf
 */
function base64UrlEncode(buf) {
  return buf
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/**
 * @returns {{ codeVerifier: string, codeChallenge: string }}
 */
export function generatePkcePair() {
  const codeVerifier = base64UrlEncode(crypto.randomBytes(PKCE_VERIFIER_LENGTH));
  const hash = crypto.createHash('sha256').update(codeVerifier).digest();
  const codeChallenge = base64UrlEncode(hash);
  return { codeVerifier, codeChallenge };
}

/**
 * Cryptographically random `state` for CSRF protection (must verify on callback).
 */
export function generateOAuthState() {
  return base64UrlEncode(crypto.randomBytes(16));
}
