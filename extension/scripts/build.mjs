/**
 * Builds the extension for Chrome (and Edge) and Firefox from src/, with nothing to install:
 *
 *   node scripts/build.mjs [--target=all|chrome|firefox] [--dev]
 *
 * One manifest serves both. Each build keeps the keys its browser reads and drops the other's:
 * Chrome's side panel and service worker, Firefox's sidebar, background page and add-on ID. The
 * version comes from package.json. --dev points the panel at dev.deadline.doxbox.org instead.
 *
 * Writes dist/<target>[-dev]/ (load it unpacked to try it) and dist/deadline-sidebar-<target>[-dev]-v<version>.zip
 * (what the stores take). Nothing is bundled or minified, so the zips are the source as written.
 */
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateRawSync } from 'node:zlib';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const option = (name, fallback) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const target = option('target', 'all');
const dev = args.includes('--dev');
const site = dev ? 'https://dev.deadline.doxbox.org' : 'https://deadline.doxbox.org';

const { version } = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));

/** The manifest as one browser wants it */
function manifestFor(browser, base) {
    const m = structuredClone(base);
    m.version = version;
    if (dev) m.name += ' (dev)';
    if (browser === 'chrome') {
        delete m.sidebar_action;
        delete m.browser_specific_settings;
        delete m.background.scripts;
    } else {
        delete m.side_panel;
        delete m.background.service_worker;
        m.permissions = m.permissions.filter((p) => p !== 'sidePanel');
        if (!m.permissions.length) delete m.permissions;
        // A dev build is a different add-on, so both can be installed
        if (dev) m.browser_specific_settings.gecko.id = m.browser_specific_settings.gecko.id.replace('@', '-dev@');
    }
    return m;
}

/** Every file under a folder, as paths from it, in a fixed order */
async function filesIn(dir, from = dir) {
    const { readdir } = await import('node:fs/promises');
    const out = [];
    for (const entry of (await readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) out.push(...(await filesIn(full, from)));
        else out.push(path.relative(from, full).split(path.sep).join('/'));
    }
    return out;
}

/** A zip of the files, deflated, with a fixed date on each so the same files make the same zip */
function zip(files) {
    const DOS_TIME = 0;
    const DOS_DATE = (0 << 9) | (1 << 5) | 1; // 1980-01-01
    const locals = [];
    const centrals = [];
    let offset = 0;
    for (const { name, data } of files) {
        const nameBytes = Buffer.from(name, 'utf8');
        const packed = deflateRawSync(data, { level: 9 });
        const crc = crc32(data);
        const local = Buffer.alloc(30);
        local.writeUInt32LE(0x04034b50, 0);
        local.writeUInt16LE(20, 4);
        local.writeUInt16LE(0x0800, 6); // UTF-8 names
        local.writeUInt16LE(8, 8); // deflate
        local.writeUInt16LE(DOS_TIME, 10);
        local.writeUInt16LE(DOS_DATE, 12);
        local.writeUInt32LE(crc, 14);
        local.writeUInt32LE(packed.length, 18);
        local.writeUInt32LE(data.length, 22);
        local.writeUInt16LE(nameBytes.length, 26);
        local.writeUInt16LE(0, 28);
        locals.push(local, nameBytes, packed);

        const central = Buffer.alloc(46);
        central.writeUInt32LE(0x02014b50, 0);
        central.writeUInt16LE(20, 4);
        central.writeUInt16LE(20, 6);
        central.writeUInt16LE(0x0800, 8);
        central.writeUInt16LE(8, 10);
        central.writeUInt16LE(DOS_TIME, 12);
        central.writeUInt16LE(DOS_DATE, 14);
        central.writeUInt32LE(crc, 16);
        central.writeUInt32LE(packed.length, 20);
        central.writeUInt32LE(data.length, 24);
        central.writeUInt16LE(nameBytes.length, 28);
        central.writeUInt32LE(offset, 42);
        centrals.push(central, nameBytes);
        offset += local.length + nameBytes.length + packed.length;
    }
    const directory = Buffer.concat(centrals);
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0);
    end.writeUInt16LE(files.length, 8);
    end.writeUInt16LE(files.length, 10);
    end.writeUInt32LE(directory.length, 12);
    end.writeUInt32LE(offset, 16);
    return Buffer.concat([...locals, directory, end]);
}

const base = JSON.parse(await readFile(path.join(root, 'src', 'manifest.json'), 'utf8'));
for (const browser of target === 'all' ? ['chrome', 'firefox'] : [target]) {
    if (browser !== 'chrome' && browser !== 'firefox') throw new Error(`No such target: ${browser}`);
    const name = `${browser}${dev ? '-dev' : ''}`;
    const out = path.join(root, 'dist', name);
    await rm(out, { recursive: true, force: true });
    await mkdir(out, { recursive: true });
    await cp(path.join(root, 'src'), out, { recursive: true });
    await writeFile(path.join(out, 'manifest.json'), `${JSON.stringify(manifestFor(browser, base), null, 4)}\n`);
    const panel = path.join(out, 'panel.html');
    await writeFile(panel, (await readFile(panel, 'utf8')).replaceAll('__DEADLINE_URL__', site));

    const files = await Promise.all((await filesIn(out)).map(async (file) => ({ name: file, data: await readFile(path.join(out, file)) })));
    const zipPath = path.join(root, 'dist', `deadline-sidebar-${name}-v${version}.zip`);
    await writeFile(zipPath, zip(files));
    console.log(`${name}: dist/${name}/ and dist/${path.basename(zipPath)} (${files.length} files, ${site})`);
}
