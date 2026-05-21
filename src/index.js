/**
 * Default entry point — verifies configuration and token refresh path.
 * Inventory and fulfillment CLIs will extend this project in follow-up steps.
 */
import { loadConfig, assertOAuthEnv } from './config.js';
import { getValidAccessToken } from './auth/tokenService.js';
import { logInfo, logError } from './utils/logger.js';

async function main() {
  const config = loadConfig();
  try {
    assertOAuthEnv(config);
  } catch (e) {
    logError(e.message);
    process.exit(1);
  }

  try {
    const token = await getValidAccessToken({
      tokensFile: config.tokensFile,
      clientId: config.keystring,
    });
    const preview = `${token.slice(0, 12)}…`;
    logInfo('Authenticated OK (access token prefix)', { preview });
    logInfo('Next: implement listings/receipts modules or run `npm run auth` if this fails.');
  } catch (e) {
    logError(e.message);
    process.exit(1);
  }
}

main();
