// Deadline's service worker: push notifications from chats, and the board offline.
//
// The build (client/sw-plugin.ts) fills in BUILD and PRECACHE: every hashed script, style and
// font the app needs, plus the logo, emoji and icons. Installing saves them all, so the app
// opens with no connection. In local dev nothing is cached (Vite serves the code), only push.
//
// What it does with requests:
//   pages         the network, falling back to the last page saved if it's down or slow
//   /api GETs     the network, saving each answer; offline, the saved answer, marked as such
//   /assets       hashed, so never changes: saved copy first
//   other files   saved copy first, refreshed in the background
//   anything else (saves, the live socket, sign-in, pictures from the bucket) is left alone.
// Logging out wipes the saved answers (client/src/lib/offline.ts).

const BUILD = '__BUILD__';
const PRECACHE = __PRECACHE__;
const DEV = __DEV__;

const STATIC = `deadline-static-${BUILD}`;
/** Files that weren't in the list: other alphabets' fonts, starter pictures, local uploads. */
const RUNTIME = 'deadline-runtime';
/** The board's data, as last seen. Wiped on logout. */
const DATA = 'deadline-data';
/** The last page the server sent, to start the app from offline. */
const SHELL = 'deadline-shell';
/** How many answers to keep. The oldest go first. */
const DATA_LIMIT = 400;
const RUNTIME_LIMIT = 300;
/** With a saved copy to fall back on, how long to wait on a slow connection before using it. */
const PAGE_PATIENCE = 4000;
const API_PATIENCE = 6000;

const precached = new Set(PRECACHE);

self.addEventListener('install', (event) => {
    event.waitUntil(
        (async () => {
            if (!DEV) {
                const cache = await caches.open(STATIC);
                const older = await Promise.all((await caches.keys()).filter((n) => n.startsWith('deadline-static-') && n !== STATIC).map((n) => caches.open(n)));
                const save = async (url) => {
                    // Hashed: the last build's copy, or the browser's, is the same file, so an update only fetches what changed
                    const hashed = url.startsWith('/assets/');
                    for (const last of hashed ? older : []) {
                        const hit = await last.match(url);
                        if (hit) return cache.put(url, hit);
                    }
                    return cache.add(new Request(url, { cache: hashed ? 'default' : 'reload' }));
                };
                // One at a time would be slow; all-or-nothing (addAll) would fail on one bad file
                await Promise.allSettled(PRECACHE.map(save));
                const shell = await fetch('/', { cache: 'reload' }).catch(() => null);
                if (shell?.ok) await (await caches.open(SHELL)).put('/', shell);
            }
            await self.skipWaiting();
        })(),
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        (async () => {
            // The build before this one stays, so a page still running it can load its chunks
            const names = await caches.keys();
            const older = names.filter((n) => n.startsWith('deadline-static-') && n !== STATIC);
            await Promise.all(older.slice(0, -1).map((n) => caches.delete(n)));
            if (DEV) await Promise.all(names.map((n) => caches.delete(n)));
            await self.clients.claim();
        })(),
    );
});

self.addEventListener('fetch', (event) => {
    if (DEV) return;
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;
    const path = url.pathname;
    if (path.startsWith('/socket.io') || path.startsWith('/auth/') || req.headers.has('X-Deadline-Probe')) return;

    if (req.mode === 'navigate') {
        if (path.startsWith('/api/') || path.startsWith('/images/')) return;
        event.respondWith(page(event));
    } else if (path.startsWith('/api/')) {
        event.respondWith(data(event));
    } else if (path.startsWith('/assets/') || path.startsWith('/images/')) {
        event.respondWith(saved(req, path.startsWith('/assets/') ? STATIC : RUNTIME));
    } else {
        event.respondWith(refreshing(event, precached.has(path) ? STATIC : RUNTIME));
    }
});

/** Resolves after `ms` with whatever `fallback` gives, or never if it gives nothing. */
const after = (ms, fallback) => new Promise((resolve) => setTimeout(() => fallback().then((r) => r && resolve(r)), ms));

/** This build's copy, then the runtime one, then any (an older build's chunks). */
async function lookup(req) {
    return (await (await caches.open(STATIC)).match(req)) ?? (await (await caches.open(RUNTIME)).match(req)) ?? (await caches.match(req));
}

async function page(event) {
    const shell = await caches.open(SHELL);
    const network = fetch(event.request).then((res) => {
        // The server restarting for an update: the proxy answers for it
        if (gatewayDown(res)) throw new Error('gateway');
        if (res.ok && (res.headers.get('Content-Type') ?? '').includes('text/html')) void shell.put('/', res.clone());
        return res;
    });
    event.waitUntil(network.catch(() => undefined));
    try {
        return await Promise.race([network, after(PAGE_PATIENCE, () => shell.match('/'))]);
    } catch {
        return (await shell.match('/')) ?? noCarrier();
    }
}

async function data(event) {
    const req = event.request;
    const cache = await caches.open(DATA);
    // The page gets the answer as soon as it's here; the saved copy is written alongside (the
    // worker is kept up until it's done), rather than the page waiting for the write
    const saving = [];
    const network = fetch(req).then((res) => {
        if (gatewayDown(res)) throw new Error('gateway');
        if (res.status === 200 && (res.headers.get('Content-Type') ?? '').includes('application/json')) {
            const copy = res.clone();
            saving.push(
                (async () => {
                    const headers = new Headers(copy.headers);
                    headers.set('X-Deadline-Saved', String(Date.now()));
                    await cache.put(req, new Response(await copy.blob(), { status: copy.status, statusText: copy.statusText, headers }));
                    void trim(cache, DATA_LIMIT);
                })().catch(() => undefined),
            );
        }
        return res;
    });
    event.waitUntil(network.then(() => Promise.all(saving)).catch(() => undefined));
    const fromCache = async () => {
        const hit = await cache.match(req);
        if (!hit) return null;
        const headers = new Headers(hit.headers);
        headers.set('X-Deadline-Offline', 'saved');
        return new Response(await hit.blob(), { status: hit.status, statusText: hit.statusText, headers });
    };
    try {
        return await Promise.race([network, after(API_PATIENCE, fromCache)]);
    } catch {
        return (
            (await fromCache()) ??
            new Response(JSON.stringify({ message: "You're offline, and this hasn't been saved on this device yet." }), {
                status: 503,
                headers: { 'Content-Type': 'application/json', 'X-Deadline-Offline': 'missing' },
            })
        );
    }
}

const gatewayDown = (res) => res.status === 502 || res.status === 503 || res.status === 504;

/** Keeps the newest `limit` entries. A put moves an entry to the end, so the first are the oldest. */
const trimming = new Set();
async function trim(cache, limit) {
    if (trimming.has(cache)) return;
    trimming.add(cache);
    try {
        const keys = await cache.keys();
        await Promise.all(keys.slice(0, Math.max(0, keys.length - limit)).map((k) => cache.delete(k)));
    } finally {
        trimming.delete(cache);
    }
}

/** Saved copy first; otherwise fetched and saved. For files whose names say what's in them. */
async function saved(req, into) {
    const hit = await lookup(req);
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok) {
        const cache = await caches.open(into);
        await cache.put(req, res.clone());
        if (into === RUNTIME) void trim(cache, RUNTIME_LIMIT);
    }
    return res;
}

/** Saved copy first, fetched again in the background for next time. */
async function refreshing(event, into) {
    const req = event.request;
    const hit = await lookup(req);
    const network = fetch(req).then(async (res) => {
        if (res.ok) {
            const cache = await caches.open(into);
            await cache.put(req, res.clone());
            if (into === RUNTIME) void trim(cache, RUNTIME_LIMIT);
        }
        return res;
    });
    if (hit) {
        event.waitUntil(network.catch(() => undefined));
        return hit;
    }
    return network;
}

/** Offline with nothing saved yet (the first visit never finished loading). */
function noCarrier() {
    const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Deadline</title>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0a0a12;color:#9d9dbb;font:14px ui-monospace,monospace">
<div style="max-width:22rem;padding:2rem;border:2px solid #ff3b30"><p style="color:#ff3b30;letter-spacing:.2em;margin:0 0 1rem">NO CARRIER</p>
<p style="margin:0">// DEADLINE: can't reach the board, and this device hasn't saved it yet. Connect once and it'll work offline after that.</p></div></body>`;
    return new Response(html, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

// Push notifications

self.addEventListener('push', (event) => {
    let data = {};
    try {
        data = event.data ? event.data.json() : {};
    } catch {
        data = { title: 'Deadline', body: event.data ? event.data.text() : '' };
    }
    // A dot on the installed app's icon; the app puts the real count there when it opens
    self.navigator.setAppBadge?.().catch(() => undefined);
    event.waitUntil(
        self.registration.showNotification(data.title || 'Deadline', {
            body: data.body || '',
            tag: data.tag,
            // A new message in the same chat replaces the old notification, and still buzzes
            renotify: !!data.tag,
            icon: '/icons/icon-192.png',
            badge: '/icons/icon-192.png',
            data: { url: data.url || '/messages' },
        }),
    );
});

// Opens the chat: in a Deadline tab that's already open if there is one
self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const url = new URL(event.notification.data?.url || '/messages', self.location.origin).href;
    event.waitUntil(
        (async () => {
            const tabs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
            const tab = tabs.find((t) => new URL(t.url).origin === self.location.origin);
            if (tab) {
                await tab.focus();
                // The app handles this without a reload (see client/src/lib/push.ts)
                tab.postMessage({ type: 'open', url });
                return;
            }
            await self.clients.openWindow(url);
        })(),
    );
});
