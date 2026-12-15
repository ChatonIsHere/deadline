# Deadline Panel

A browser extension that opens Deadline in the browser's side panel (Chrome, Edge) or sidebar (Firefox), so players can keep it beside Roll20 or any other tab.

## What it does, and what it doesn't

- The panel is a frame of `https://deadline.doxbox.org/panel`. All the content comes from Deadline itself, so a change to the panel ships with the site, with no new extension version.
- It only shows things. The panel's session is read-only: the server refuses anything but GET for it (`AuthGuard`).
- It has no content scripts and no host permissions. It never reads, changes or runs anything on Roll20 or any other site. The only way anything gets into Roll20 is the player pasting what they copied.
- Its only permission is `sidePanel` (Chrome). Firefox needs none.

## How signing in works

The panel can't use Deadline's normal cookie: inside the extension's frame it's a third-party cookie, and browsers block those.

1. The panel opens `/panel/connect` in a popup. That page is first-party, so it's signed in as usual (or sends the player through Discord, then back).
2. The player says yes. The page asks for a one-off code (`POST /api/panel/code`, good for two minutes) and posts it to the panel with `postMessage`.
3. The panel trades the code for its own session (`POST /api/panel/session`), which sets `deadline_panel`: `SameSite=None; Secure; Partitioned`. It's kept only inside the extension, lasts 90 days, and can be ended from the panel's menu (Disconnect).

`/panel` pages may be framed only by `'self'`, `chrome-extension:` and `moz-extension:` (see `src/main.ts`).

## Building

Node 24 or later. No dependencies to install.

```sh
npm run build          # dist/chrome, dist/firefox and a zip of each
npm run build:dev      # the same, pointing at dev.deadline.doxbox.org
```

## Trying it out

- **Chrome or Edge:** `chrome://extensions`, turn on Developer mode, **Load unpacked**, pick `dist/chrome` (or `dist/chrome-dev`). Click the toolbar icon to open the panel.
- **Firefox:** `about:debugging#/runtime/this-firefox`, **Load Temporary Add-on**, pick `dist/firefox/manifest.json` (or the dev one). Click the toolbar icon, or View → Sidebar.

The version is in `package.json`. Publishing is in [PUBLISHING.md](PUBLISHING.md).
