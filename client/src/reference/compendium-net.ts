import { compendiumUrl, type Entry, inPlay, KIND_BY_ID, type Kind, sourceText } from '@shared/compendium';
import type { PrintedArchitecture } from '@shared/compendium/net-architectures';
import type { RefTable } from './types';

// The Netrunner and GM pages' NET tables that itemTable can't express, built from the compendium
// (quickhacks, defences run from the NET, printed NET Architectures) so each fact lives once.

type Of<K extends Kind> = Extract<Entry, { kind: K }>;

const entries = <K extends Kind>(kind: K) => (KIND_BY_ID[kind].entries as Of<K>[]).filter(inPlay);

/** The name, linked to its entry */
const link = (e: Entry) => `[${e.name}](${compendiumUrl(e.kind, e.id)})`;

const eb = (n?: number) => (n == null ? '–' : `${n.toLocaleString('en-GB')}eb`);

// ─── Quickhacks ──────────────────────────────────────────────────────────────────────────

/** The Mission Kit's quickhacks ("Mission Kit"), with their duration, or the table's vehicle ones ("Vehicle") */
export function quickhackTable(category: 'Mission Kit' | 'Vehicle'): RefTable {
    const rows = entries('quickhacks').filter((e) => e.category === category);
    const lasts = category === 'Mission Kit';
    return {
        head: ['Quickhack', 'DV', 'Effect', ...(lasts ? ['Duration'] : [])],
        rows: rows.map((e) => [link(e), e.dv, e.text, ...(lasts ? [e.duration ?? '–'] : [])]),
        num: [1],
    };
}

// ─── Defences run from the NET ───────────────────────────────────────────────────────────

/** The Core's Emplaced and Environmental Defenses, in the order the Netrunner page lists them */
const EMPLACED = ['automated-blood-swarm', 'automated-melee-weapon-hr', 'automated-turret-ss'];
const ENVIRONMENTAL = ['observation-cameras', 'tanglefoot-flooring', 'electrical-flooring-ss', 'laser-grid-ss', 'tip-floor', 'goop', 'ceiling-wall-punchers', 'slip-floor', 'stun-panels-ss', 'sleep-gas-elevator'];

/** The description up to the rules every defence of its kind shares */
const BOILERPLATE = /\s(?:Built into the room on its own Control Node|Needs no Demon:)/;
const summary = (e: Of<'drones'>) => e.text.split(BOILERPLATE)[0].trim();

/** A defence's stat line, read: "HP 20 · Perception DV17 to spot · Counter DV13 (1 minute) · Trigger: …" */
function stat(e: Of<'drones'>) {
    const parts = e.stats.split(' · ');
    const find = (re: RegExp) => parts.map((p) => re.exec(p)).find(Boolean) ?? undefined;
    const hp = find(/^HP (\d+)/)?.[1];
    const combat = find(/^Combat Number (\d+)/)?.[1];
    const counter = find(/^Counter DV(\d+)(?: \((\d+) minutes?\))?/);
    const time = counter?.[2] ? `${counter[2]} min` : undefined;
    const trigger = find(/^Trigger: (.+)/)?.[1];
    const known = /^(HP |Combat Number |Counter |Trigger: |Perception )/;
    const other = parts.filter((p) => !known.test(p));
    return {
        hp,
        combat,
        counter: counter ? `DV${counter[1]}${time ? `, ${time}` : ''}` : '–',
        trigger: trigger ? trigger[0].toUpperCase() + trigger.slice(1) : '–',
        other,
    };
}

const defences = (ids: string[]) => {
    const all = entries('drones');
    return ids.map((id) => all.find((e) => e.id === id)).filter((e): e is Of<'drones'> => !!e);
};

/** Emplaced Defenses: Defence, What it does, Data, Counter, Cost */
export function emplacedTable(): RefTable {
    return {
        head: ['Defence', 'What it does', 'Data', 'Counter', 'Cost'],
        rows: defences(EMPLACED).map((e) => {
            const st = stat(e);
            // A weapon's Combat Number and HP are its data, and what it carries goes with what it does
            const data = st.combat ? `Combat Number ${st.combat}, ${st.hp} HP` : st.other.join('; ');
            const what = st.combat && st.other.length ? `${summary(e)} Weapon: ${st.other.join('; ')}.` : summary(e);
            return [link(e), what, data, st.counter, eb(e.cost)];
        }),
    };
}

/** Environmental Defenses: Defence, What it does, Trigger, HP, Counter, Cost */
export function environmentalTable(): RefTable {
    return {
        head: ['Defence', 'What it does', 'Trigger', 'HP', 'Counter', 'Cost'],
        rows: defences(ENVIRONMENTAL).map((e) => {
            const st = stat(e);
            return [link(e), summary(e), st.trigger, st.hp ?? '–', st.counter, eb(e.cost)];
        }),
        num: [3],
    };
}

// ─── Printed NET Architectures ───────────────────────────────────────────────────────────

const architectures = () => entries('net-architectures') as PrintedArchitecture[];

const NUMBER_WORDS = ['no', 'one', 'two', 'three', 'four', 'five'];

/**
 * The floors on one line: "1 Password DV6 · 2 Raven · 3 Control Node DV6: Mini Air Drone", and a branching
 * one's branches after the main line: "…, then two branches. **A**: 1a Password DV8 · 2a Hellhound. **B**: …"
 */
export function floorsText(floors: string[]): string {
    const main: string[] = [];
    const branches = new Map<string, string[]>();
    for (const f of floors) {
        const m = /^(\d+)([a-z])\s+(.*)$/i.exec(f);
        if (!m) main.push(`${main.length + 1} ${f}`);
        else {
            const key = m[2].toUpperCase();
            branches.set(key, [...(branches.get(key) ?? []), `${m[1]}${m[2]} ${m[3]}`]);
        }
    }
    if (!branches.size) return main.join(' · ');
    const split = [...branches].map(([key, fs]) => `**${key}**: ${fs.join(' · ')}`).join('. ');
    return `${main.join(' · ')}, then ${NUMBER_WORDS[branches.size] ?? branches.size} branches. ${split}`;
}

/** "**10,050eb**\n3 floors 3,000 · …", or "**88,550eb** plus the cleaning drones: 10 floors 50,000 · …" */
const corePrice = (e: PrintedArchitecture) => {
    const total = `**${eb(e.cost)}**`;
    if (!e.priceNote) return total;
    return e.unit ? `${total} ${e.unit}: ${e.priceNote}` : `${total}\n${e.priceNote}`;
};

/** The Single Shot Pack's six: Architecture, Where, Floors, Demons, Core price */
export function singleShotTable(): RefTable {
    return {
        head: ['Architecture', 'Where', 'Floors', 'Demons', 'Core price'],
        rows: architectures()
            .filter((e) => e.category === 'Single Shot Pack')
            .map((e) => [link(e), e.use, floorsText(e.floors), e.demons ?? '–', corePrice(e)]),
    };
}

/** Every other printed Architecture: Architecture, Where (the adventure and the book's page), Floors */
export function printedArchitecturesTable(): RefTable {
    return {
        head: ['Architecture', 'Where', 'Floors'],
        rows: architectures()
            .filter((e) => e.category !== 'Single Shot Pack')
            .map((e) => [link(e), [e.adventure, e.sources.map(sourceText).join(' · ')].filter(Boolean).join(', '), String(e.floors.length)]),
        num: [2],
    };
}
