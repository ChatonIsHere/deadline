# Publishing

`npm run release` builds both targets, uploads the Chrome package and submits the Firefox one. Both stores review a submission, so this queues a release; it doesn't ship one at once. Taken from Quinn's (`doxbox-org/quinn-extension`).

## First time: make the listings by hand

Neither store can be set up from the script. The Chrome Web Store API only updates items that exist, and AMO wants listing details on an add-on's first submission. So the first release goes in by hand, with the files and text below. After that, `npm run release` does it.

You need:

- `dist/deadline-sidebar-chrome-v<version>.zip` and `dist/deadline-sidebar-firefox-v<version>.zip`, from `npm run build`.
- The pictures in `store/`:

| File | Size | Chrome | Firefox |
| --- | --- | --- | --- |
| `icon-128.png` | 128×128 | Store icon (required) | Taken from the package, nothing to upload |
| `screenshot-1-runner.png` … `screenshot-5-compendium.png` | 1280×800 | Screenshots: at least 1, up to 5 | Screenshots (optional; use the same five) |
| `promo-small-440x280.png` | 440×280 | Small promo tile (required) | — |
| `promo-marquee-1400x560.png` | 1400×560 | Marquee promo tile (optional) | — |

They show the sidebar with made-up runners. `store/` isn't part of the package.

### Chrome Web Store

The one-off developer registration fee has to be paid first.

1. Open the [developer dashboard](https://chrome.google.com/webstore/devconsole), **Add new item**, and upload the Chrome zip.
2. **Store listing** tab:
   - **Description:** the long description below.
   - **Category:** Lifestyle → Games. **Language:** English (UK).
   - **Store icon:** `icon-128.png`. **Screenshots:** the five. **Small promo tile:** `promo-small-440x280.png`. **Marquee promo tile:** `promo-marquee-1400x560.png`.
   - **Homepage URL:** `https://deadline.doxbox.org`. **Support URL:** the same, or the Discord server's invite.
   - The name and summary come from the manifest.
3. **Privacy** tab:
   - **Single purpose:** Shows Deadline (deadline.doxbox.org), the campaign site for a Cyberpunk RED tabletop group, in the browser's side panel.
   - **Permission justification, `sidePanel`:** The extension is a side panel and nothing else. It needs the permission to open one.
   - There are no host permissions to justify.
   - **Remote code:** No. The side panel shows deadline.doxbox.org in a frame, as a web page. No code from outside the package runs in the extension.
   - **Data usage:** see [What it collects](#what-it-collects) below.
4. **Test instructions** tab: the reviewer note below.
5. **Distribution** tab: **Public**, or **Unlisted** so only people with the link can find and install it. Unlisted suits a site only the group's players can sign in to. Either way, `npm run release` keeps it updated.
6. **Submit for review**. Note the item's ID, from the dashboard or the item's URL: `CHROME_EXTENSION_ID` needs it.

### Firefox Add-ons (AMO)

1. Open the [developer hub](https://addons.mozilla.org/developers/addon/submit/distribution), **Submit a new add-on**, choose **On this site**, and upload the Firefox zip.
2. **Does it use a minifier, bundler or code generator?** No. Nothing needs uploading for source code.
3. Listing:
   - **Name:** Deadline Sidebar. **Add-on URL:** `deadline-sidebar`.
   - **Summary:** the short description below.
   - **Description:** the long description below.
   - **Categories:** Games & Entertainment; Social & Communication.
   - **Homepage:** `https://deadline.doxbox.org`. **Support email or site:** yours, or the Discord server's invite.
   - **Licence:** All Rights Reserved, unless you'd rather pick an open one.
   - **Privacy policy:** see [What it collects](#what-it-collects).
   - **Notes to reviewer:** the reviewer note below.
4. Submit. Once it's in, add the five screenshots on the listing's **Edit product page** → **Images**. The icon comes from the package.

### Text to paste

**Short description** (Chrome takes it from the manifest; AMO's summary):

> Deadline in your browser's sidebar: your runners, their inventory, gigs and messages, the compendium and the quick reference.

**Long description:**

> Deadline Sidebar keeps Deadline open beside whatever else you have up, whether that's a virtual tabletop, a character sheet or a call.
>
> • Your runners on a wheel at the top: turn it to switch. Humanity, IP, DT left, the bank, where they live, their crews, and the gig they're on right now.
> • Inventory: what your runner and their crews keep, room by room. Copy any item to paste it where you play.
> • Gigs: live gigs, the ones you're signed up for, and old ones. Open any in a window of its own.
> • Messages: read and send as any of your runners, in character or out of it.
> • The compendium and the quick reference: search every weapon, piece of chrome, NPC and rule.
>
> Anything else opens on Deadline itself, in a window of its own.
>
> Connect it once with the Connect button: it uses your Deadline sign-in, through Discord. Sending money, files and pictures, and anything an admin does, stays on Deadline itself.
>
> The extension only opens a side panel. It doesn't read or change the pages you visit, and it asks for no other permissions.
>
> For players on a Deadline campaign. You need a place on its Discord server to sign in.

**Reviewer note** (Chrome's test instructions, AMO's notes to reviewer):

> The extension shows https://deadline.doxbox.org/panel in the side panel (Chrome) or sidebar (Firefox), in a frame. Its own code is `background.js`, which opens the panel from the toolbar button, and `panel.html`, the frame. Nothing is minified.
>
> Signing in to Deadline goes through Discord and needs a role on the campaign's Discord server, so a reviewer without one sees the Connect screen and Discord's sign-in. Contact us for a test account.

### What it collects

The extension's own code collects nothing and sends nothing anywhere: Firefox's `data_collection_permissions` says `none`. The sidebar inside it is Deadline's own page, which keeps a sign-in cookie for Deadline (`deadline_panel`) and shows the player's runners and messages, as the site does.

- **Firefox:** nothing to declare. The privacy policy field can stay empty.
- **Chrome:** the dashboard asks what the *item* handles, and a reviewer may count what the framed page does. The safe answer is to tick **Authentication information** and **Personal communications**, tick the three statements (not sold, not used for anything else, not used for credit), and give a **privacy policy URL**. Deadline doesn't have a privacy page yet, so one is needed before submitting.

## After that: credentials

### Chrome Web Store

1. In the [Google Cloud Console](https://console.cloud.google.com/), pick a project and enable **Chrome Web Store API**.
2. **IAM & Admin → Service Accounts → Create service account** (e.g. `deadline-sidebar-release`, no roles). **Keys → Add key → JSON**, and download it.
3. In the developer dashboard's **Account settings**, copy the **Publisher ID** and add the service account's email.

### Mozilla Add-ons

[API credentials](https://addons.mozilla.org/en-US/developers/addon/api/key/) → **Generate new credentials**. Copy the JWT issuer and secret (the secret is shown once). The add-on is matched by the gecko ID in `src/manifest.json`, `sidebar@deadline.doxbox.org`.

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

Most changes don't need a release at all: the sidebar's content is the site's `/panel` page. A release is only for the extension's own files (manifest, icons, the frame).

## Troubleshooting

| Symptom | Cause |
| --- | --- |
| `Missing environment variable(s)` | The `.env` above is missing or incomplete. |
| `… is on AMO already` | Raise the version. |
| `invalid_grant` | The service account key is wrong or revoked. |
| Chrome 403 | The service account isn't added in the dashboard, or the API isn't enabled. |
| Chrome 404 | Wrong Publisher ID, or the account isn't on the publisher that owns the item. |
| AMO duplicate version | That version was uploaded before, even if never approved. |
