import { BLACK_ICE, CRAFT, craftOf, DEMONS, DRIVE_ICE_PRICE, materialsText, MONTH_DAYS, PROGRAMS } from '@shared/net';
import type { RefSection } from './types';
import { eb } from '@shared/money';

// The table's rules for a Netrunner crafting NET software, built from the NET Architecture
// designer's own rules data (src/shared/net.ts), so the two always agree.

const time = (price: number) => CRAFT.find((c) => c.name === craftOf(price).category)!.time;
const row = (name: string, price: number, what: string) => {
    const c = craftOf(price);
    return [name, eb(price), c.category, String(c.dv), time(price), eb(c.materials), what];
};
const HEAD = ['Item', 'Price', 'Category', 'DV', 'Time', 'Materials', 'What it does'];
const NUM = [3];

export const netCrafting: RefSection = {
    id: 'crafting',
    title: 'Crafting NET software {warn|House rule}',
    source: "The table's NET Architecture rules; DVs, times and materials from the Tech's Maker table (Core Rulebook p. 148)",
    blocks: [
        {
            cards: [
                {
                    title: 'The roll',
                    tone: 'ok',
                    blocks: [{ p: '`Interface + Electronics/Security Tech + 1d10` (Interface takes TECH\'s place) vs the DV for the item\'s price category. By the Core Rulebook only a Tech (Maker) can make these; at this table a Netrunner can.' }],
                },
                {
                    title: 'What you can craft',
                    blocks: [{ list: ['Black ICE', 'Demons', 'Drive-ICE (floor 0)', 'Control Nodes, Files and Passwords (priced by their DV)', 'Deck programs'] }],
                },
                {
                    title: 'Materials',
                    blocks: [{ p: 'One price category below the finished item: 5eb for Cheap, 10eb for Everyday, half the price for Super Luxury (Core p. 148). The GM may waive them. Crafted items cost their materials, not their price.' }],
                },
                {
                    title: 'Failing',
                    tone: 'threat',
                    blocks: [{ p: 'You find out halfway through and have to start again: half the time is lost, the materials are kept.' }],
                },
                {
                    title: 'LUCK and crits',
                    blocks: [{ p: 'Each LUCK point spent adds +1. A natural 10 adds another d10; a natural 1 subtracts one.' }],
                },
                {
                    title: 'Downtime',
                    tone: 'note',
                    blocks: [{ p: `Crafting takes the crafter's downtime. A day is a 12-hour working day, 1 DT, and a month counts as ${MONTH_DAYS} of them. The NET Architecture designer (command palette) adds it all up for a design: every crafted item's DV, time and materials, against the crafter's DT.` }],
                },
                {
                    title: 'Inventing',
                    blocks: [{ p: "Crafting makes what exists. A new cyberdeck, piece of hardware or program needs the crew's Upgraded Server Room, or at this table Interface 5 ([Corgo's 77](/reference/corgo77)): then a Netrunner invents as a Tech does, `TECH + Electronics/Security Tech + Interface + 1d10` (No Place Like Home p. 5). Propose one from a runner's Projects tab." }],
                },
            ],
        },
        { h3: 'By price category' },
        {
            table: {
                head: ['Category', 'Price up to', 'DV', 'Time', 'Materials'],
                num: [2],
                rows: CRAFT.map((c) => [c.name, c.upTo === Infinity ? '10,000eb and up' : eb(c.upTo), String(c.dv), c.time, materialsText(c)]),
            },
        },
        { h3: 'Black ICE' },
        { table: { head: HEAD, num: NUM, rows: BLACK_ICE.map((i) => row(i.name, i.price, `${i.type}: ${i.effect}`)) } },
        {
            p: 'Stacking Black ICE on one floor: each costs double or triple, its price when bought and its materials when crafted. See the [crew HQ page](/reference/crew#net) for the rest of the NET Architecture prices.',
            muted: true,
        },
        { h3: 'Demons' },
        { table: { head: HEAD, num: NUM, rows: DEMONS.map((d) => row(d.name, d.price, `REZ ${d.rez}, Interface ${d.interface}, ${d.actions} NET Actions`)) } },
        { h3: 'Drive-ICE and deck programs' },
        {
            table: {
                head: HEAD,
                num: NUM,
                rows: [row('Drive-ICE {warn|House rule}', DRIVE_ICE_PRICE, 'On a vehicle\'s floor 0: 1, 2 or 3 copies set its breach DV to 6, 8 or 10'), ...PROGRAMS.map((p) => row(p.name, p.price, p.effect))],
            },
        },
    ],
};
