/**
 * Central configuration loaded from environment variables.
 * Validates required values for OAuth and future API modules.
 */
import 'dotenv/config';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');

/**
 * Etsy uses the app "keystring" as OAuth `client_id`.
 * Supports legacy typo ETSY_KEYSTONE_STRING from older notes.
 */
function getKeystring() {
  const key =
    process.env.ETSY_KEYSTRING?.trim() ||
    process.env.ETSY_KEYSTONE_STRING?.trim() ||
    process.env.ETSY_API_KEY?.trim();
  return key || '';
}

/**
 * Optional explicit API key env — falls back to keystring (same value for Etsy v3 PKCE apps).
 */
function getApiKeyForHeaders() {
  return (process.env.ETSY_API_KEY?.trim() || getKeystring()) || '';
}

export function loadConfig() {
  const keystring = getKeystring();
  const callbackUrl = process.env.CALLBACK_URL?.trim() || '';
  const shopId = process.env.ETSY_SHOP_ID?.trim() || '';

  const tokensFile =
    process.env.TOKENS_FILE?.trim() || path.join(projectRoot, 'tokens.json');

  const scopes =
    process.env.ETSY_SCOPES?.trim() ||
    'listings_r listings_w shops_r transactions_r transactions_w';

  const listenPort = parseInt(process.env.OAUTH_LISTEN_PORT || '3000', 10);

  return {
    keystring,
    /** Same as keystring for `x-api-key` on v3 REST calls */
    apiKey: getApiKeyForHeaders(),
    callbackUrl,
    shopId,
    scopes,
    listenPort,
    tokensFile: path.isAbsolute(tokensFile)
      ? tokensFile
      : path.join(projectRoot, tokensFile),
    projectRoot,
  };
}

/**
 * Throws if required OAuth env vars are missing (used by the auth CLI).
 */
export function assertOAuthEnv(config) {
  const missing = [];
  if (!config.keystring) missing.push('ETSY_KEYSTRING (or ETSY_API_KEY)');
  if (!config.callbackUrl) missing.push('CALLBACK_URL');
  if (missing.length) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}. Copy .env.example to .env and fill values.`,
    );
  }
  let parsed;
  try {
    parsed = new URL(config.callbackUrl);
  } catch {
    throw new Error('CALLBACK_URL must be a valid absolute URL.');
  }
  if (parsed.protocol !== 'https:') {
    console.warn(
      '[config] WARNING: Etsy requires redirect_uri to use https://. If authorization fails, register an https tunnel URL (e.g. ngrok) in Etsy and set CALLBACK_URL to match.',
    );
  }
}
