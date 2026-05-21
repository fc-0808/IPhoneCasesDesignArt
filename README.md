# IPhoneCasesDesignArt — Etsy Open API v3 internal tool

Local Node.js (ESM) helper for **IPhoneCasesDesignArt** to talk to [Etsy Open API v3](https://developers.etsy.com/documentation/) with **OAuth 2.0 + PKCE**, token persistence, and (soon) inventory plus order fulfillment endpoints.

## Prerequisites

- [Node.js](https://nodejs.org/) **18+**
- An Etsy app with your **App API Key keystring** from [Your Apps](https://www.etsy.com/developers/your-apps)
- A **redirect URI** registered on that app. Etsy’s docs require **`https://`** for `redirect_uri`. For local development, expose your machine with a tunnel (e.g. [ngrok](https://ngrok.com/) or Cloudflare Tunnel) and register the **exact** HTTPS callback URL.

## Initialize the project (terminal)

From this folder:

```powershell
cd "c:\Users\w088s\OneDrive\Documents\E-Commerce\Etsy\Accounts\Account 3\IPhoneCasesDesignArt\IPhoneCasesDesignArt Personal Access API"
copy .env.example .env
npm install
```

Edit `.env`: set `ETSY_KEYSTRING`, `CALLBACK_URL`, `ETSY_SHOP_ID`, and optionally `OAUTH_LISTEN_PORT` / `ETSY_SCOPES`.

## First-time OAuth

1. Start a tunnel to the port in `OAUTH_LISTEN_PORT` (default `3000`) so the **public** URL matches `CALLBACK_URL`.
2. Run:

```powershell
npm run auth
```

3. Open the printed `https://www.etsy.com/oauth/connect?...` URL, sign in, approve scopes.
4. Etsy redirects to your `CALLBACK_URL`; this repo’s Express handler exchanges the `code` for tokens and writes **`tokens.json`** (gitignored).

## Verify tokens / refresh

```powershell
npm start
```

This loads `tokens.json` and refreshes the access token if it is expired or near expiry.

## Project layout

| Path | Role |
|------|------|
| `src/auth/pkce.js` | PKCE verifier + challenge generation |
| `src/auth/startOAuthFlow.js` | CLI: print authorize URL + start callback server |
| `src/auth/oauthCallbackServer.js` | Express: validate `state`, exchange `code`, save tokens |
| `src/auth/etsyOAuth.js` | POST `https://api.etsy.com/v3/public/oauth/token` (code + refresh grants) |
| `src/auth/tokenStore.js` | Read/write `tokens.json` |
| `src/auth/tokenService.js` | Refresh when expired; used by API client |
| `src/api/etsyClient.js` | Axios instance with `Authorization` + `x-api-key` |
| `src/utils/http.js` | 429 retry helper (Standard tier rate limits) |
| `src/config.js` | Env loading / validation |

## Security notes

- **Never** commit `.env` or `tokens.json`.
- Treat `tokens.json` like a password: anyone with the file can act as your shop (within granted scopes).

## Docs

- [Authentication (OAuth 2.0 + PKCE)](https://developers.etsy.com/documentation/essentials/authentication/)
- [Open API reference](https://developers.etsy.com/documentation/reference)
