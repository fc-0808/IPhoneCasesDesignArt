/**
 * Temporary Express server for OAuth redirect handling only.
 *
 * Etsy redirects the seller's browser to your registered CALLBACK_URL with:
 *   ?code=...&state=...        on success
 *   ?error=...&state=...      on failure / denial
 *
 * This server:
 * 1) Verifies `state` matches what we sent (CSRF protection).
 * 2) Exchanges `code` + `code_verifier` for tokens via Etsy token endpoint.
 * 3) Writes tokens.json and closes the server.
 */
import express from 'express';
import { saveTokensFromAuthorizationCode } from './tokenService.js';
import { logAxiosEtsyError } from './etsyOAuth.js';
import { logError, logInfo } from '../utils/logger.js';

/**
 * @param {{ listenPort: number, callbackUrl: string, tokensFile: string, clientId: string, expectedState: string, codeVerifier: string, onDone: (err?: Error) => void }} opts
 */
export function startOAuthCallbackServer(opts) {
  const app = express();
  let parsed;
  try {
    parsed = new URL(opts.callbackUrl);
  } catch (e) {
    opts.onDone(new Error('Invalid CALLBACK_URL'));
    return null;
  }

  const pathName = parsed.pathname || '/';

  app.get(pathName, async (req, res) => {
    const q = req.query;
    const state = typeof q.state === 'string' ? q.state : '';
    const code = typeof q.code === 'string' ? q.code : '';
    const err = typeof q.error === 'string' ? q.error : '';
    const errDesc =
      typeof q.error_description === 'string' ? q.error_description : '';

    if (err) {
      logError('OAuth error from Etsy redirect', { err, errDesc, state });
      res
        .status(400)
        .send(
          `<html><body><h1>OAuth error</h1><p>${err}: ${errDesc}</p></body></html>`,
        );
      opts.onDone(new Error(`OAuth error: ${err} ${errDesc}`));
      return;
    }

    if (!code || state !== opts.expectedState) {
      logError('OAuth callback missing code or state mismatch', {
        hasCode: Boolean(code),
      });
      res.status(400).send('<html><body><h1>Invalid callback</h1></body></html>');
      opts.onDone(new Error('Invalid OAuth callback (state mismatch or missing code).'));
      return;
    }

    try {
      await saveTokensFromAuthorizationCode({
        tokensFile: opts.tokensFile,
        clientId: opts.clientId,
        redirectUri: opts.callbackUrl,
        code,
        codeVerifier: opts.codeVerifier,
      });
      res.send(
        '<html><body><h1>Success</h1><p>You can close this tab and return to the terminal.</p></body></html>',
      );
      logInfo('OAuth complete; tokens saved.');
      opts.onDone();
    } catch (e) {
      logAxiosEtsyError('Token exchange', e);
      logError('Token exchange failed', { message: e?.message });
      res
        .status(500)
        .send('<html><body><h1>Token exchange failed</h1><p>See terminal logs.</p></body></html>');
      opts.onDone(e instanceof Error ? e : new Error(String(e)));
    }
  });

  const server = app.listen(opts.listenPort, () => {
    logInfo(`OAuth callback server listening on http://127.0.0.1:${opts.listenPort}${pathName}`);
  });

  return server;
}
