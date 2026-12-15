# Publishing

`npm run release` builds both targets, uploads the Chrome package and submits the Firefox one. Both stores review a submission, so this queues a release; it doesn't ship one at once. Taken from Quinn's (`doxbox-org/quinn-extension`).

## First time: make the listings by hand

Neither store can be set up from the script. The Chrome Web Store API only updates items that exist, and AMO wants listing details on an add-on's first submission. So for the first release:

1. `npm run build`.
2. **Chrome Web Store** ([developer dashboard](https://chrome.google.com/webstore/devconsole)): **New item**, upload `dist/deadline-panel-chrome-v<version>.zip`, fill in the listing below, and submit. Note the item's ID.
3. **Mozilla Add-ons** ([developer hub](https://addons.mozilla.org/developers/addon/submit/distribution)): **Submit a new add-on**, "On this site", upload `dist/deadline-panel-firefox-v<version>.zip`. It isn't minified or bundled, so no source code is needed. Fill in the listing below.

### Listing

- **Name:** Deadline Panel
- **Summary:** Your Deadline runner, crew and gig in the browser's side panel, to copy from while you play on Roll20.
- **Category:** Chrome: Tools. Firefox: Other.
- **Description:** Opens Deadline in the side panel so it sits next to your game. See your runner, inventory, the current gig's brief, the compendium and your crew's NET architectures, and copy any of it as text or as a Roll20 chat card to paste in. It only shows things: change them on Deadline itself. It doesn't touch the page you're on, or any other.
- **Screenshots:** the panel open beside a game tab, 1280×800.
- **Single purpose (Chrome):** Shows the player's Deadline data in the side panel.
- **Permission justification (Chrome), `sidePanel`:** The extension is only a side panel.
- **Data use:** it collects nothing. The panel is Deadline's own page, which keeps a sign-in cookie for Deadline. Firefox's `data_collection_permissions` already says `none`.
- **Privacy policy:** Deadline's, if there is one; otherwise the line above.

## After that: credentials

### Chrome Web Store

1. In the [Google Cloud Console](https://console.cloud.google.com/), pick a project and enable **Chrome Web Store API**.
2. **IAM & Admin → Service Accounts → Create service account** (e.g. `deadline-panel-release`, no roles). **Keys → Add key → JSON**, and download it.
3. In the developer dashboard's **Account settings**, copy the **Publisher ID** and add the service account's email.

### Mozilla Add-ons

[API credentials](https://addons.mozilla.org/en-US/developers/addon/api/key/) → **Generate new credentials**. Copy the JWT issuer and secret (the secret is shown once). The add-on is matched by the gecko ID in `src/manifest.json`, `panel@deadline.doxbox.org`.

### Where they go

A `.env` here in `extension/` (gitignored):

```ini
CHROME_EXTENSION_ID=<the item's ID>
CHROME_PUBLISHER_ID=<publisher ID>
# The key file's path, or its JSON on one line. A *service-account*.json here is gitignored
CHROME_SERVICE_ACCOUNT_JSON=./chrome-service-account.json
AMO_JWT_ISSUER=user:...
AMO_JWT_SECRET=...
```

## Releasing

1. Raise `version` in `package.json`. Neither store takes a version twice; the script checks first.
2. `npm run release:dry` to check credentials and version without submitting.
3. `npm run release`. `release:chrome` or `release:firefox` sends to one store only, if one went through and the other didn't.

Most changes don't need a release at all: the panel's content is the site's `/panel` page. A release is only for the extension's own files (manifest, icons, the frame).

## Troubleshooting

| Symptom | Cause |
| --- | --- |
| `Missing environment variable(s)` | The `.env` above is missing or incomplete. |
| `… is on AMO already` | Raise the version. |
| `invalid_grant` | The service account key is wrong or revoked. |
| Chrome 403 | The service account isn't added in the dashboard, or the API isn't enabled. |
| Chrome 404 | Wrong Publisher ID, or the account isn't on the publisher that owns the item. |
| AMO duplicate version | That version was uploaded before, even if never approved. |
