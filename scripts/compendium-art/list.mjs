// Writes client/src/reference/compendium-art.ts, the compendium entries that have pictures, from
// the files in assets/compendium-art (<kind>/<id>.webp, then <id>~2.webp and on for more). The
// book scripts beside this one make them. Run: node scripts/compendium-art/list.mjs
import { readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..', '..');
const dir = join(root, 'assets', 'compendium-art');
const counts = {};
for (const kind of readdirSync(dir).sort()) {
    for (const file of readdirSync(join(dir, kind)).sort()) {
        const m = /^(.+?)(?:~(\d+))?\.webp$/.exec(file);
        if (!m) continue;
        const key = `${kind}/${m[1]}`;
        counts[key] = Math.max(counts[key] ?? 0, Number(m[2] ?? 1));
    }
}
const lines = Object.entries(counts).map(([key, n]) => `    '${key}': ${n},`);
writeFileSync(
    join(root, 'client', 'src', 'reference', 'compendium-art.ts'),
    `// Made by scripts/compendium-art/list.mjs: don't edit. How many pictures each compendium entry has,\n// by kind/id, in assets/compendium-art.\nexport const COMPENDIUM_ART: Readonly<Record<string, number>> = {\n${lines.join('\n')}\n};\n`,
);
console.log(`${lines.length} entries with pictures`);
