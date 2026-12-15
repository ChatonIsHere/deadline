/**
 * Minimal Chrome Web Store API v2 client.
 *
 * v2 (chromewebstore.googleapis.com) replaces the old v1.1 endpoints, which
 * Google stops serving on 15 October 2026. v2 also supports service accounts,
 * so CI needs a key file rather than a hand-minted OAuth refresh token.
 *
 * Request shapes here follow the published discovery document:
 *   https://chromewebstore.googleapis.com/$discovery/rest?version=v2
 */
import { createSign } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const SCOPE = 'https://www.googleapis.com/auth/chromewebstore';
// Overridable so the request shapes can be exercised against a local mock.
const BASE = process.env.CHROME_API_BASE_URL || 'https://chromewebstore.googleapis.com';

const b64url = (input) => Buffer.from(input).toString('base64url');

/** Exchanges a service-account key for an access token (RS256 JWT bearer grant). */
async function getAccessToken(serviceAccount) {
    const tokenUri = serviceAccount.token_uri || 'https://oauth2.googleapis.com/token';
    const now = Math.floor(Date.now() / 1000);
    const payload = [
        b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' })),
        b64url(JSON.stringify({ iss: serviceAccount.client_email, scope: SCOPE, aud: tokenUri, iat: now, exp: now + 3600 })),
    ].join('.');
    const signature = createSign('RSA-SHA256').update(payload).sign(serviceAccount.private_key);
    const assertion = `${payload}.${b64url(signature)}`;

    const response = await fetch(tokenUri, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(`Token exchange failed (${response.status}): ${body.error_description || body.error || 'unknown error'}`);
    }
    return body.access_token;
}

async function call(token, url, init = {}) {
    const response = await fetch(url, { ...init, headers: { Authorization: `Bearer ${token}`, ...(init.headers || {}) } });
    const text = await response.text();
    let body;
    try {
        body = text ? JSON.parse(text) : {};
    } catch {
        body = { raw: text };
    }
    if (!response.ok) {
        const detail = body?.error?.message || body.raw || text || 'no detail';
        throw new Error(`${init.method || 'GET'} ${url} -> ${response.status}: ${detail}`);
    }
    return body;
}

export class ChromeWebStore {
    constructor({ serviceAccount, publisherId, extensionId }) {
        this.serviceAccount = serviceAccount;
        this.name = `publishers/${publisherId}/items/${extensionId}`;
        this.token = null;
    }

    static async fromEnv({ publisherId, extensionId, serviceAccountJson }) {
        // Accept either the raw JSON (CI secret) or a path to a key file (local).
        const trimmed = serviceAccountJson.trim();
        const raw = trimmed.startsWith('{') ? trimmed : await readFile(trimmed, 'utf8');
        return new ChromeWebStore({ serviceAccount: JSON.parse(raw), publisherId, extensionId });
    }

    async auth() {
        if (!this.token) this.token = await getAccessToken(this.serviceAccount);
        return this.token;
    }

    async fetchStatus() {
        return call(await this.auth(), `${BASE}/v2/${this.name}:fetchStatus`);
    }

    /** Uploads a packaged zip, waiting out an async upload if the store defers it. */
    async upload(zipBytes) {
        const token = await this.auth();
        let result = await call(token, `${BASE}/upload/v2/${this.name}:upload?uploadType=media`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/zip' },
            body: zipBytes,
        });

        // Large packages come back IN_PROGRESS; poll fetchStatus until it settles.
        const pollMs = Number(process.env.CHROME_UPLOAD_POLL_MS || 5000);
        const maxAttempts = 60;
        let attempt = 0;
        while (result.uploadState === 'IN_PROGRESS' && attempt < maxAttempts) {
            attempt++;
            await new Promise((resolve) => setTimeout(resolve, pollMs));
            const status = await this.fetchStatus();
            // Only trust the field when present - it is documented as set only
            // once an async upload has actually happened.
            if (status.lastAsyncUploadState) {
                result = { ...result, uploadState: status.lastAsyncUploadState, crxVersion: result.crxVersion || status.crxVersion };
            }
        }
        if (result.uploadState === 'IN_PROGRESS') {
            throw new Error(`Upload still processing after ${(maxAttempts * pollMs) / 1000}s. Check the developer dashboard.`);
        }
        if (result.uploadState !== 'SUCCEEDED') {
            throw new Error(`Upload finished in state ${result.uploadState}. Check the developer dashboard.`);
        }
        return result;
    }

    async publish({ blockOnWarnings = true } = {}) {
        return call(await this.auth(), `${BASE}/v2/${this.name}:publish`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ publishType: 'DEFAULT_PUBLISH', blockOnWarnings }),
        });
    }
}
