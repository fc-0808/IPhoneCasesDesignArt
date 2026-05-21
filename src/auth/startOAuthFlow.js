/**
 * CLI entry: prints Etsy authorize URL, starts local Express, waits for redirect.
 *
 * Usage:
 *   1. Copy `.env.example` → `.env` and set ETSY_KEYSTRING, CALLBACK_URL, etc.
 *   2. Register the same CALLBACK_URL (https) on your Etsy app.
 *   3. Tunnel local port to https if needed (ngrok): `ngrok http 3000`
 *   4. `npm run auth`
 *   5. Open the printed URL, approve scopes; Etsy redirects to CALLBACK_URL.
 *
 * Authorize URL (Step 1 in Etsy docs):
 *   GET https://www.etsy.com/oauth/connect
 * Query params: response_type, client_id, redirect_uri, scope, state,
 *               code_challenge, code_challenge_method=S256
 */
import { loadConfig, assertOAuthEnv } from '../config.js';
import { generateOAuthState, generatePkcePair } from './pkce.js';
import { startOAuthCallbackServer } from './oauthCallbackServer.js';
import { logAxiosEtsyError } from './etsyOAuth.js';
import { logInfo, logError } from '../utils/logger.js';

function buildAuthorizeUrl(params) {
  const u = new URL('https://www.etsy.com/oauth/connect');
  u.searchParams.set('response_type', 'code');
  u.searchParams.set('client_id', params.clientId);
  u.searchParams.set('redirect_uri', params.redirectUri);
  u.searchParams.set('scope', params.scope);
  u.searchParams.set('state', params.state);
  u.searchParams.set('code_challenge', params.codeChallenge);
  u.searchParams.set('code_challenge_method', 'S256');
  return u.toString();
}

async function main() {
  const config = loadConfig();
  try {
    assertOAuthEnv(config);
  } catch (e) {
    logError(e.message);
    process.exit(1);
  }

  const { codeVerifier, codeChallenge } = generatePkcePair();
  const state = generateOAuthState();

  const authorizeUrl = buildAuthorizeUrl({
    clientId: config.keystring,
    redirectUri: config.callbackUrl,
    scope: config.scopes.replace(/\s+/g, ' ').trim(),
    state,
    codeChallenge,
  });

  logInfo('Open this URL in your browser to authorize the app:');
  console.log('\n' + authorizeUrl + '\n');

  const server = startOAuthCallbackServer({
    listenPort: config.listenPort,
    callbackUrl: config.callbackUrl,
    tokensFile: config.tokensFile,
    clientId: config.keystring,
    expectedState: state,
    codeVerifier,
    onDone: (err) => {
      server?.close(() => {
        if (err) {
          logError(err.message);
          process.exit(1);
        }
        process.exit(0);
      });
    },
  });

  if (!server) {
    process.exit(1);
  }
}

main().catch((e) => {
  logAxiosEtsyError('startOAuthFlow', e);
  logError(e?.message || String(e));
  process.exit(1);
});
