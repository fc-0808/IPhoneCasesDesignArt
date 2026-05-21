/**
 * High-level helpers: ensure valid access token (refresh if needed).
 */
import {
  exchangeAuthorizationCode,
  logAxiosEtsyError,
  refreshAccessToken,
  toTokenSet,
} from './etsyOAuth.js';
import {
  isAccessTokenExpired,
  readTokens,
  writeTokens,
} from './tokenStore.js';
import { logInfo } from '../utils/logger.js';

/**
 * After user completes browser auth, exchange code and persist.
 * @param {{ tokensFile: string, clientId: string, redirectUri: string, code: string, codeVerifier: string }} p
 */
export async function saveTokensFromAuthorizationCode(p) {
  const raw = await exchangeAuthorizationCode({
    clientId: p.clientId,
    redirectUri: p.redirectUri,
    code: p.code,
    codeVerifier: p.codeVerifier,
  });
  const tokens = toTokenSet(raw);
  await writeTokens(p.tokensFile, tokens);
  return tokens;
}

/**
 * Load tokens from disk; refresh if expired or near expiry.
 * @param {{ tokensFile: string, clientId: string }} p
 */
export async function getValidAccessToken(p) {
  let tokens = await readTokens(p.tokensFile);
  if (!tokens) {
    throw new Error(
      `No tokens at ${p.tokensFile}. Run "npm run auth" once to complete OAuth.`,
    );
  }

  if (!isAccessTokenExpired(tokens)) {
    return tokens.access_token;
  }

  logInfo('Access token expired or near expiry; refreshing via refresh_token grant…');
  try {
    const raw = await refreshAccessToken({
      clientId: p.clientId,
      refreshToken: tokens.refresh_token,
    });
    tokens = toTokenSet(raw);
    await writeTokens(p.tokensFile, tokens);
    return tokens.access_token;
  } catch (e) {
    logAxiosEtsyError('refreshAccessToken', e);
    throw new Error(
      'Could not refresh token. Re-run "npm run auth" — refresh token may have expired (~90 days) or been revoked.',
    );
  }
}
