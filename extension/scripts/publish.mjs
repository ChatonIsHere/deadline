/**
 * Publishes the extension to the Chrome Web Store and Mozilla Add-ons (after Quinn's, in doxbox-org).
 *
 *   node scripts/publish.mjs [--target=all|chrome|firefox] [--dry-run] [--skip-build]
 *
 * Credentials come from the environment (see PUBLISHING.md); a local .env here is loaded if there.
 * Both stores review a submission, so this queues a release rather than shipping one.
 */
import { execFileSync } from 'node:child_process';
import { createHmac, randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ChromeWebStore } from './chrome-store.mjs';

const WEB_EXT_VERSION = '10.7.0';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
try {
    process.loadEnvFile(path.join(root, '.env'));
} catch {
    // No .env: in CI the secrets are in the environment already
}

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const option = (name, fallback) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const target = option('target', 'all');
const dryRun = flag('dry-run');
const skipBuild = flag('skip-build');

const run = (cmd, cmdArgs, opts = {}) => execFileSync(cmd, cmdArgs, { cwd: root, stdio: 'inherit', shell: process.platform === 'win32', ...opts });
const capture = (cmd, cmdArgs) => execFileSync(cmd, cmdArgs, { cwd: root, encoding: 'utf8', shell: process.platform === 'win32' }).trim();

function requireEnv(...names) {
    const missing = names.filter((n) => !process.env[n]);
    if (missing.length) throw new Error(`Missing environment variable(s): ${missing.join(', ')}\nSee PUBLISHING.md for how to get them.`);
    return names.map((n) => process.env[n]);
}

process.on('uncaughtException', (err) => {
    console.error(`\nPublish failed: ${err.message}\n`);
    process.exitCode = 1; // not exit(): on Windows that aborts while a fetch is still closing
});

/**
 * Every version AMO has of the add-on, in review or turned down included (AMO never takes one twice),
 * newest first: [] for an add-on it hasn't got, undefined when it couldn't say. Asked as its author,
 * since one not yet approved is hidden from everyone else.
 */
async function amoVersions(guid) {
    try {
        const res = await fetch(`${AMO_API}/addons/addon/${encodeURIComponent(guid)}/versions/?filter=all_with_unlisted&page_size=50`, { headers: { Accept: 'application/json', Authorization: `JWT ${amoToken()}` } });
        if (res.status === 404) return [];
        if (!res.ok) return undefined;
        return (await res.json()).results.map((v) => `${v.version}${v.file?.status === 'public' ? '' : ` (${v.file?.status ?? 'unknown'})`}`);
    } catch {
        return undefined;
    }
}

const AMO_API = 'https://addons.mozilla.org/api/v5';

/** A short-lived token for AMO's API, from the JWT issuer and secret */
function amoToken() {
    const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const now = Math.floor(Date.now() / 1000);
    const body = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ iss: process.env.AMO_JWT_ISSUER, jti: randomUUID(), iat: now, exp: now + 60 })}`;
    return `${body}.${createHmac('sha256', process.env.AMO_JWT_SECRET).update(body).digest('base64url')}`;
}

/**
 * The listing's icon (store/icon-128.png: AMO doesn't take it from the package) and screenshots
 * (store/screenshot-*.png, in order), each only while the listing has none, so ones changed on the
 * site stay. A failure here doesn't undo the submission.
 */
async function amoImages(guid) {
    const auth = () => ({ Authorization: `JWT ${amoToken()}` });
    const addon = `${AMO_API}/addons/addon/${encodeURIComponent(guid)}/`;
    const res = await fetch(addon, { headers: auth() });
    if (!res.ok) return console.log(`  icon and screenshots: couldn't read the listing (${res.status}); add them on the site`);
    const listing = await res.json();
    if (/\/addon-icons\/default-/.test(listing.icon_url ?? '')) {
        const form = new FormData();
        form.append('icon', new Blob([await readFile(path.join(root, 'store', 'icon-128.png'))], { type: 'image/png' }), 'icon-128.png');
        const up = await fetch(addon, { method: 'PATCH', headers: auth(), body: form });
        console.log(`  icon: ${up.ok ? 'added' : `refused (${up.status} ${(await up.text()).slice(0, 200)})`}`);
    }
    if (listing.previews?.length) return console.log('  screenshots: the listing has some already');
    const files = (await readdir(path.join(root, 'store'))).filter((f) => /^screenshot-.*\.png$/.test(f)).sort();
    for (const [position, file] of files.entries()) {
        const form = new FormData();
        form.append('image', new Blob([await readFile(path.join(root, 'store', file))], { type: 'image/png' }), file);
        form.append('position', String(position));
        const up = await fetch(`${AMO_API}/addons/addon/${encodeURIComponent(guid)}/previews/`, { method: 'POST', headers: auth(), body: form });
        console.log(`  screenshot ${file}: ${up.ok ? 'added' : `refused (${up.status} ${(await up.text()).slice(0, 200)})`}`);
    }
}

const { version } = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
const zipFor = (browser) => path.join(root, 'dist', `deadline-${browser}-v${version}.zip`);

console.log(`\nDeadline extension v${version} (target: ${target}${dryRun ? ', dry run' : ''})\n`);

// What's submitted should be what's committed
const dirty = capture('git', ['status', '--porcelain', '--', '.']);
if (dirty && !dryRun) throw new Error(`Uncommitted changes in extension/:\n${dirty}\n\nCommit them first.`);

if (!skipBuild) run('node', ['scripts/build.mjs', `--target=${target}`]);
for (const browser of target === 'all' ? ['chrome', 'firefox'] : [target]) {
    if (!existsSync(zipFor(browser))) throw new Error(`Missing ${zipFor(browser)}`);
}

if (target === 'all' || target === 'chrome') {
    console.log('\n-- Chrome Web Store --');
    const [extensionId, publisherId, serviceAccountJson] = requireEnv('CHROME_EXTENSION_ID', 'CHROME_PUBLISHER_ID', 'CHROME_SERVICE_ACCOUNT_JSON');
    const store = await ChromeWebStore.fromEnv({ extensionId, publisherId, serviceAccountJson });
    const status = await store.fetchStatus();
    const live = status.publishedItemRevisionStatus?.distributionChannels?.[0]?.crxVersion;
    const inReview = status.submittedItemRevisionStatus?.distributionChannels?.[0]?.crxVersion;
    console.log(`  published now: ${live || 'none'}${inReview ? `; in review: ${inReview} (${status.submittedItemRevisionStatus.state})` : ''}`);
    if (live === version) throw new Error(`v${version} is published already. Raise the version in package.json first.`);
    if (inReview === version) throw new Error(`v${version} is in review already. Raise the version in package.json first.`);
    if (inReview && status.submittedItemRevisionStatus.state === 'PENDING_REVIEW') throw new Error(`v${inReview} is still in review, and Chrome takes no new package until that's done. Wait for it, or cancel its review in the developer dashboard.`);
    if (status.takenDown) throw new Error('This item was taken down for a policy violation. Not publishing.');
    if (dryRun) console.log('  [dry run] would upload and publish', path.basename(zipFor('chrome')));
    else {
        const uploaded = await store.upload(await readFile(zipFor('chrome')));
        console.log(`  upload ${uploaded.uploadState} (version ${uploaded.crxVersion})`);
        const published = await store.publish();
        console.log(`  submitted: ${published.state}`);
        for (const w of published.warningInfo?.warnings || []) console.log(`  warning: ${w.reason}: ${w.description}`);
    }
}

if (target === 'all' || target === 'firefox') {
    console.log('\n-- Mozilla Add-ons --');
    requireEnv('AMO_JWT_ISSUER', 'AMO_JWT_SECRET');
    const manifest = JSON.parse(await readFile(path.join(root, 'src', 'manifest.json'), 'utf8'));
    const guid = manifest.browser_specific_settings.gecko.id;
    const versions = await amoVersions(guid);
    console.log(`  ${guid}: ${versions === undefined ? "AMO didn't say what it has" : versions.length ? `has ${versions.slice(0, 5).join(', ')}` : 'not on AMO yet'}`);
    if (versions?.some((v) => v.split(' ')[0] === version)) throw new Error(`AMO has v${version} already (it never takes a version twice, even one not approved). Raise the version in package.json first.`);
    // Nothing is bundled or minified, so AMO needs no separate source archive. The metadata makes the
    // listing the first time (categories, summary, description, licence); later, its version part
    // (licence, notes to the reviewer) goes with each version
    const metadata = path.join(root, 'store', 'amo-metadata.json');
    const webExt = ['--yes', `web-ext@${WEB_EXT_VERSION}`, 'sign', `--source-dir=${path.join(root, 'dist', 'firefox')}`, `--artifacts-dir=${path.join(root, 'dist', 'amo')}`, '--channel=listed', `--amo-metadata=${metadata}`, '--approval-timeout=0'];
    if (dryRun) console.log(`  [dry run] would run: npx web-ext@${WEB_EXT_VERSION} sign --channel=listed`);
    // The keys go through the environment, never the command line
    else {
        run('npx', webExt, { env: { ...process.env, WEB_EXT_API_KEY: process.env.AMO_JWT_ISSUER, WEB_EXT_API_SECRET: process.env.AMO_JWT_SECRET } });
        await amoImages(guid).catch((err) => console.log(`  icon and screenshots: ${err.message}; add them on the site`));
    }
}

console.log(dryRun ? `\nDry run done: nothing sent.\n` : `\nDone. v${version} submitted: the stores review it before it reaches anyone.\n`);
