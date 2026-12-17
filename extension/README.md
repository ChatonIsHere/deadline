# Deadline (browser extension)

A browser extension that opens Deadline in the browser's side panel (Chrome, Edge) or sidebar (Firefox), to keep beside whatever else is open.

## What it does, and what it doesn't

- The sidebar is a frame of `<a Deadline>/panel`. All the content comes from Deadline itself, so a change to it ships with the site, with no new extension version.
- Which Deadline isn't built in: there can be more than one, and the extension has no default. The first time, it asks for the address (`src/panel.js`), tries it, and keeps it (`storage.local`) once the page there says it's Deadline: `/panel` posts `{ type: 'deadline-extension', ready: true }` to the extension. Its Settings tab and Connect card have **Change address**, which posts `{ change: true }` and the form comes back. An address that doesn't answer in 15 seconds isn't kept, and the one before stays. A pasted page address is fine: only the site is kept, and plain http becomes https (except for localhost).
- It shows the player's runners (on a wheel at the top), their inventory, gigs and messages, the compendium and the quick reference.
- It sends messages, and reads, edits and deletes them. Everything else is done on Deadline itself: the server refuses the sidebar's session anything but reading, except what's marked `@SidebarMay()` (the chat routes). Money, files and pictures in a message are refused too.
- Its links open Deadline in a window of its own, so the tab beside it stays put.
- It has no content scripts and no host permissions. It never reads, changes or runs anything on any other site.
- Its permissions are `storage`, for the address, and `sidePanel` (Chrome only).

## How signing in works

The sidebar can't use Deadline's normal cookie: inside the extension's frame it's a third-party cookie, and browsers block those.

1. The sidebar opens `/panel/connect` in a popup. That page is first-party, so it's signed in as usual (or sends the player through Discord, then back).
2. Once signed in, the page asks for a one-off code (`POST /api/panel/code`, good for two minutes) and posts it to the sidebar with `postMessage`, to Deadline's own origin only, then closes. There's nothing to agree to: the sidebar is ours. Logging in through Discord cuts the popup off from the sidebar (Discord's `Cross-Origin-Opener-Policy`), so the page says so instead, and the sidebar, seeing the popup close without a code, asks the player to press Connect again; that time they're already signed in.
3. The sidebar trades the code for its own session (`POST /api/panel/session`), which sets `deadline_panel`: `SameSite=None; Secure; Partitioned`. It's kept only inside the extension, lasts 90 days, and can be ended from the sidebar's Settings tab (Disconnect).

`/panel` pages may be framed only by `'self'`, `chrome-extension:` and `moz-extension:` (see `src/main.ts`).

## Building

Node 24 or later. No dependencies to install.

```sh
npm run build          # dist/chrome, dist/firefox and a zip of each
```

## Trying it out

- **Chrome or Edge:** `chrome://extensions`, turn on Developer mode, **Load unpacked**, pick `dist/chrome`. Click the toolbar icon to open the sidebar, and give it an address: `dev.deadline.doxbox.org`, or `localhost:5173` for a local one.
- **Firefox:** `about:debugging#/runtime/this-firefox`, **Load Temporary Add-on**, pick `dist/firefox/manifest.json`. Click the toolbar icon, or View → Sidebar.

The version is in `package.json`, as year.month.release (`26.12.0`, then `26.12.1`; `27.1.0` the next month). Publishing is in [PUBLISHING.md](PUBLISHING.md).
