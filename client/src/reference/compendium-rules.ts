import { compendiumUrl, type CriticalInjury, type Entry, inPlay, KIND_BY_ID, type MartialArt, type Skill } from '@shared/compendium';
import type { RefTable } from './types';

// Rules tables for the quick reference that itemTable can't express, built from the compendium's Skills,
// Martial Arts and Critical Injuries so both always agree. Names link to their compendium entry.

const link = (e: Entry) => `[${e.name}](${compendiumUrl(e.kind, e.id)})`;

const entries = <E extends Entry>(kind: E['kind'], filter?: (e: E) => boolean) => (KIND_BY_ID[kind].entries as E[]).filter((e) => inPlay(e) && (!filter || filter(e)));

/** Martial Arts special moves, one row per move across the forms (Move / Form / Needs / Roll / Effect); the form links to its entry */
export function movesTable(filter?: (e: MartialArt) => boolean): RefTable {
    const rows = entries<MartialArt>('martial-arts', filter).flatMap((f) => f.moves.map((m) => [m.name, link(f), m.needs, m.roll, m.effect]));
    return { head: ['Move', 'Form', 'Needs', 'Roll', 'Effect'], rows };
}

/** Martial Arts forms with what each is */
export function formsTable(filter?: (e: MartialArt) => boolean): RefTable {
    return { head: ['Form', 'What it is'], rows: entries<MartialArt>('martial-arts', filter).map((f) => [link(f), f.text]) };
}

/** "[Persuasion](…) {pill|basic}", "[Autofire](…) {warn|x2}" */
const skillName = (s: Skill) => `${link(s)}${s.basic ? ' {pill|basic}' : ''}${s.x2 ? ' {warn|x2}' : ''}`;

/** Skills (Skill / STAT / what it's for), in the Skill list's order or the order of the ids given */
export function skillTable(opts: { filter?: (e: Skill) => boolean; ids?: string[]; textHead?: string }): RefTable {
    let skills = entries<Skill>('skills', opts.filter);
    if (opts.ids) {
        const ids = opts.ids;
        skills = ids.map((id) => skills.find((s) => s.id === id)).filter((s): s is Skill => !!s);
    }
    return { head: ['Skill', 'STAT', opts.textHead ?? 'For'], rows: skills.map((s) => [skillName(s), s.stat, s.text]) };
}

/** A Critical Injury table, by its 2d6 roll: 2d6 / Injury / Effect / Quick Fix / Treatment */
export function critTable(category: 'Body' | 'Head'): RefTable {
    const none = (v: string) => (v === 'N/A' ? '{ice|N/A}' : v);
    const rows = entries<CriticalInjury>('critical-injuries', (e) => e.category === category)
        .sort((a, b) => Number(a.roll) - Number(b.roll))
        .map((e) => [e.roll, link(e), e.text, none(e.quickFix), e.treatment]);
    return { head: ['2d6', 'Injury', 'Effect', 'Quick Fix', 'Treatment'], rows, num: [0] };
}
