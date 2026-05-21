/**
 * Etsy Open API v3 HTTP client (authenticated).
 *
 * Every application request must include:
 *   Authorization: Bearer <access_token>
 *   x-api-key: <keystring>   (same value as OAuth client_id / app keystring)
 *
 * Base URL: https://openapi.etsy.com/v3/application/...
 * (Inventory, listings, receipts modules will build on this in later steps.)
 */
import axios from 'axios';
import { loadConfig } from '../config.js';
import { getValidAccessToken } from '../auth/tokenService.js';
import { with429Retry } from '../utils/http.js';

const API_BASE = 'https://openapi.etsy.com/v3/application';

/**
 * @returns {import('axios').AxiosInstance}
 */
export function createEtsyClient() {
  const config = loadConfig();
  const instance = axios.create({
    baseURL: API_BASE,
    timeout: 30_000,
  });

  instance.interceptors.request.use(async (req) => {
    const accessToken = await getValidAccessToken({
      tokensFile: config.tokensFile,
      clientId: config.keystring,
    });
    req.headers = req.headers || {};
    req.headers.Authorization = `Bearer ${accessToken}`;
    req.headers['x-api-key'] = config.apiKey || config.keystring;
    return req;
  });

  return instance;
}

/**
 * Example helper: GET with automatic 429 retry (Standard tier).
 * @param {string} path Relative to /application (e.g. "shops/123/listings")
 * @param {import('axios').AxiosRequestConfig} [axiosConfig]
 */
export async function etsyGet(path, axiosConfig = {}) {
  const client = createEtsyClient();
  return with429Retry(() => client.get(path, axiosConfig), {
    label: `GET ${path}`,
  });
}
