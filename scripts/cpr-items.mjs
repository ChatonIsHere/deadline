// Builds client/src/lib/cpr-items.json, the Cyberpunk RED item names the crew inventory suggests.
// Names, kinds, prices and books only, from the item compendiums of the Foundry VTT systems
// (core rulebook, Black Chrome, the free DLC and Elflines Online):
//
//   git clone --depth 1 https://gitlab.com/cyberpunk-red-team/fvtt-cyberpunk-red-core.git core
//   git clone --depth 1 https://gitlab.com/cyberpunk-red-team/fvtt-cyberpunk-red-dlc.git dlc
//   node scripts/cpr-items.mjs core/src/packs dlc/src/packs
//
// Each item is a YAML file; the few fields needed are read with patterns, so there's no YAML library.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const PACKS = new Set(['ammo', 'armor', 'clothing', 'consumables', 'cyberware', 'drugs', 'gear', 'programs', 'upgrades', 'vehicles', 'weapons']);
/** Foundry's item types, as the inventory names them */
const KINDS = { weapon: 'weapon', ammo: 'ammo', armor: 'armor', clothing: 'fashion', cyberware: 'cyberware', cyberdeck: 'cyberdeck', program: 'program', drug: 'drug', gear: 'gear', itemUpgrade: 'upgrade', vehicle: 'vehicle' };
/** Ammo the books name after its gun ("Heavy Pistol (Basic)"), which reads as the gun in a list */
const ROUNDS = /^(Medium Pistol|Heavy Pistol|Very Heavy Pistol|Rifle) \(/;
/** Not things you keep: ways of fighting, the body you came with, a helicopter's rotor */
const SKIP = /^(Unarmed|Martial Arts|Thrown Weapon|Meat (Arm|Foot|Hand|Leg)|Helicopter Blades( \(.*\))?)$/;

const files = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? files(join(dir, f)) : f.endsWith('.yaml') ? [join(dir, f)] : []));
const unquote = (s) => (s.startsWith('"') ? JSON.parse(s) : s.startsWith("'") ? s.slice(1, -1).replaceAll("''", "'") : s);

const seen = new Map();
for (const root of process.argv.slice(2)) {
    for (const group of readdirSync(root)) {
        for (const pack of readdirSync(join(root, group))) {
            if (!PACKS.has(pack)) continue;
            for (const file of files(join(root, group, pack))) {
                const text = readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
                const name = /^name: (.+)$/m.exec(text)?.[1].trim();
                const kind = KINDS[/^type: (\w+)/m.exec(text)?.[1]];
                const book = unquote(/^ {2}sources:\n {4}- book: (.+)$/m.exec(text)?.[1].trim() ?? '');
                // No book: a folder or a table, not an item
                if (!name || !kind || !book) continue;
                const item = {
                    name: unquote(name).replace(/\s+/g, ' '),
                    kind,
                    price: Number(/^ {2}price:\n {4}market: (\d+)/m.exec(text)?.[1] ?? 0),
                    // Ammo is priced by the box
                    per: kind === 'ammo' ? Number(/^ {2}amount: (\d+)/m.exec(text)?.[1] ?? 1) : 1,
                    book: book === 'Core' ? 'Cyberpunk RED' : book,
                };
                if (kind === 'ammo') item.name = item.name.replace(ROUNDS, '$1 Ammo (');
                if (SKIP.test(item.name)) continue;
                // The same thing can be in two packs (a gear and a cyberware Medscanner are different things)
                seen.set(`${item.name.toLowerCase()}|${item.kind}`, item);
            }
        }
    }
}

const items = [...seen.values()].sort((a, b) => a.name.localeCompare(b.name, 'en'));
const books = [...new Set(items.map((i) => i.book))].sort((a, b) => (a === 'Cyberpunk RED' ? -1 : b === 'Cyberpunk RED' ? 1 : a.localeCompare(b, 'en')));
// [name, kind, price, book, how many the price is for (left out for one)]
const out = { books, items: items.map((i) => [i.name, i.kind, i.price, books.indexOf(i.book), ...(i.per > 1 ? [i.per] : [])]) };
writeFileSync(new URL('../client/src/lib/cpr-items.json', import.meta.url), `${JSON.stringify(out)}\n`);
console.log(`${items.length} items from ${books.length} books`);
