import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import type { Plugin } from 'vite';

/**
 * Builds the service worker (client/sw.js) with the list of files to save for offline: the
 * built scripts and styles, the fonts in the alphabets the board uses, and the small files
 * from assets/ (logo, emoji, icons, the boot screen). Its build ID changes whenever any of
 * them do, so browsers install the new worker and fetch the new files.
 * In local dev it's served with an empty list, so only push works and nothing is cached.
 */
export function serviceWorker({ publicDir }: { publicDir: string }): Plugin {
    const source = resolve(__dirname, 'sw.js');
    const render = (build: string, files: string[], dev: boolean) =>
        readFileSync(source, 'utf8').replace("'__BUILD__'", JSON.stringify(build)).replace('__PRECACHE__', JSON.stringify(files)).replace('__DEV__', String(dev));

    return {
        name: 'deadline-service-worker',
        configureServer(server) {
            server.middlewares.use('/sw.js', (_req, res) => {
                res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
                res.setHeader('Cache-Control', 'no-cache');
                res.end(render('dev', [], true));
            });
        },
        generateBundle(_options, bundle) {
            const built = Object.keys(bundle)
                .filter(worthSaving)
                .map((name) => `/${name}`);
            const extras = publicFiles(publicDir);
            const hash = createHash('sha1');
            for (const name of built) hash.update(name);
            for (const name of extras) hash.update(name).update(readFileSync(join(publicDir, name)));
            const files = [...built, ...extras.map((name) => `/${name}`)].sort();
            this.emitFile({ type: 'asset', fileName: 'sw.js', source: render(hash.digest('hex').slice(0, 12), files, false) });
        },
    };
}

/** Scripts, styles, data, and woff2 fonts in Latin (the other alphabets and older formats load if a page needs them). */
function worthSaving(name: string) {
    if (/\.(js|css|json)$/.test(name)) return true;
    return /\.woff2$/.test(name) && !/-(cyrillic|greek|vietnamese|thai)-/.test(name);
}

/** assets/ minus the starter pictures (big, and only used once) and the bot's own font. */
function publicFiles(dir: string): string[] {
    const out: string[] = [];
    const walk = (at: string) => {
        for (const entry of readdirSync(at)) {
            const full = join(at, entry);
            const name = relative(dir, full).replace(/\\/g, '/');
            if (statSync(full).isDirectory()) {
                if (name !== 'pool' && name !== 'fonts') walk(full);
            } else if (/\.(svg|png|webmanifest|js)$/.test(name)) {
                out.push(name);
            }
        }
    };
    walk(dir);
    return out.sort();
}
