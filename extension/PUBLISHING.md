# Publishing

`npm run release` builds both targets, uploads the Chrome package and submits the Firefox one. Both stores review a submission, so this queues a release; it doesn't ship one at once. Taken from Quinn's (`doxbox-org/quinn-extension`).

## First time

The Chrome Web Store's API only updates items that exist, so Chrome's first release goes in by hand, with the files and text below. AMO's API can make a listing, so Firefox's goes through the script. After that, `npm run release` does both.

You need:

- `dist/deadline-chrome-v<version>.zip` and `dist/deadline-firefox-v<version>.zip`, from `npm run build`.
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
   - **Single purpose:** Shows Deadline, a self-hosted campaign site for Cyberpunk RED tabletop groups, in the browser's side panel. The player gives the address of their group's Deadline (such as deadline.doxbox.org).
   - **Permission justification, `sidePanel`:** The extension is a side panel and nothing else. It needs the permission to open one.
   - **Permission justification, `storage`:** Remembers the address of the player's Deadline, in the browser, so they give it once.
   - There are no host permissions to justify.
   - **Remote code:** No. The side panel shows the player's Deadline in a frame, as a web page. No code from outside the package runs in the extension.
   - **Data usage:** see [What it collects](#what-it-collects) below.
4. **Test instructions** tab: the reviewer note below.
5. **Distribution** tab: **Public**, or **Unlisted** so only people with the link can find and install it. Unlisted suits a site only the group's players can sign in to. Either way, `npm run release` keeps it updated.
6. **Submit for review**. Note the item's ID, from the dashboard or the item's URL: `CHROME_EXTENSION_ID` needs it.

### Firefox Add-ons (AMO): from the script

AMO's API can make the listing, so the first Firefox release goes through the script like every later one:

1. Sign in to [addons.mozilla.org](https://addons.mozilla.org) (a Mozilla account) and accept the developer agreement when it asks.
2. [API credentials](https://addons.mozilla.org/en-US/developers/addon/api/key/) → **Generate new credentials**. Put the JWT issuer and secret in `.env` here (see [Where they go](#where-they-go)). The secret is shown once.
3. `npm run release:firefox`.

That makes the listing from `store/amo-metadata.json` (categories, summary, description, homepage, licence, and the note to the reviewer), submits v<version> for review, and adds the five screenshots. Two things to set on the listing's page afterwards, if wanted: a support email or site, and the privacy policy (see [What it collects](#what-it-collects): Firefox doesn't need one).

To do it by hand instead: **Submit a new add-on**, **On this site**, upload the Firefox zip, answer **No** to a minifier or bundler, and paste the fields from `store/amo-metadata.json`.

### Text to paste

**Short description** (Chrome takes it from the manifest; AMO's summary, in `store/amo-metadata.json`):

> Deadline in your browser's sidebar: your runners, their inventory, gigs and messages, the compendium and the quick reference.

**Long description:**

> Keeps Deadline open in your browser's sidebar, beside whatever else you have up, whether that's a virtual tabletop, a character sheet or a call.
>
> • Your runners on a wheel at the top: turn it to switch. Humanity, IP, DT left, the bank, where they live, their crews, and the gig they're on right now.
> • Inventory: what your runner and their crews keep, room by room. Copy any item to paste it where you play.
> • Gigs: live gigs, the ones you're signed up for, and old ones. Open any in a window of its own.
> • Messages: read and send as any of your runners, in character or out of it.
> • The compendium and the quick reference: search every weapon, piece of chrome, NPC and rule.
>
> Anything else opens on Deadline itself, in a window of its own.
>
> The first time, give it your group's Deadline address, such as deadline.doxbox.org. Then connect it once with the Connect button: it uses your Deadline sign-in, through Discord. Sending money, files and pictures, and anything an admin does, stays on Deadline itself.
>
> The extension only opens a side panel, and remembers your Deadline's address. It doesn't read or change the pages you visit.
>
> For players on a Deadline campaign. You need a place on its Discord server to sign in.

**Reviewer note** (Chrome's test instructions, AMO's notes to reviewer):

> The extension shows a Deadline site's /panel page in the side panel (Chrome) or sidebar (Firefox), in a frame. The first time, it asks for the address: enter deadline.doxbox.org. Its own code is `background.js`, which opens the panel from the toolbar button, and `panel.html` with `panel.js`, the address form and the frame. Nothing is minified.
>
> Signing in to Deadline goes through Discord and needs a role on the campaign's Discord server, so a reviewer without one sees the Connect screen and Discord's sign-in. Contact us for a test account.

### What it collects

Nothing. Deadline is self-hosted: the extension's only data is the address the player types in, kept in the browser, and everything else goes between the browser and the Deadline they chose, run by whoever hosts it. The extension's publisher runs no service behind it. The policy says so: [PRIVACY.md](../PRIVACY.md), `https://github.com/ChatonIsHere/deadline/blob/main/PRIVACY.md`.

- **Firefox:** `data_collection_permissions` says `none`. Link the policy on the listing if you like.
- **Chrome:** tick none of the data types, tick the three statements (not sold, not used for anything else, not used for credit), and give the policy URL above.

## After that: credentials

### Chrome Web Store

1. In the [Google Cloud Console](https://console.cloud.google.com/), pick a project and enable **Chrome Web Store API**.
2. **IAM & Admin → Service Accounts → Create service account** (e.g. `deadline-extension-release`, no roles). **Keys → Add key → JSON**, and download it.
3. In the developer dashboard's **Account settings**, copy the **Publisher ID** and add the service account's email.

### Mozilla Add-ons

[API credentials](https://addons.mozilla.org/en-US/developers/addon/api/key/) → **Generate new credentials**. Copy the JWT issuer and secret (the secret is shown once). The add-on is matched by the gecko ID in `src/manifest.json`, `extension@deadline.doxbox.org`. It can never change: a new ID is a new add-on.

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

1. Raise `version` in `package.json`: year.month.release, so `26.12.0`, then `26.12.1`, and `27.1.0` the first time in January. Neither store takes a version twice, even one never approved; the script asks both stores first, versions in review included.
2. `npm run release:dry` to check credentials and version without submitting.
3. `npm run release`. `release:chrome` or `release:firefox` sends to one store only, if one went through and the other didn't.

Most changes don't need a release at all: the sidebar's content is the site's `/panel` page. A release is only for the extension's own files (manifest, icons, the frame).

## Troubleshooting

| Symptom | Cause |
| --- | --- |
| `Missing environment variable(s)` | The `.env` above is missing or incomplete. |
| `AMO has v… already` or `v… is in review already` | Raise the version. |
| `v… is still in review, and Chrome takes no new package` | Wait for Chrome's review to finish, or cancel it in the dashboard, then release again. `release:firefox` can go ahead meanwhile. |
| `invalid_grant` | The service account key is wrong or revoked. |
| Chrome 403 | The service account isn't added in the dashboard, or the API isn't enabled. |
| Chrome 404 | Wrong Publisher ID, or the account isn't on the publisher that owns the item. |
| AMO duplicate version | That version was uploaded before, even if never approved. |
