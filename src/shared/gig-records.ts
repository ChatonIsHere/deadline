import { z } from 'zod';
import { type FileOwner, type FileKind, fileName, MAX_FILE_LINE, MAX_FILE_NAME, MAX_FILE_TEXT, name, newFile, type NewFile, ownerInput, saveTo } from './files';
import { mentionLabel, mentionLink, shownLength, shownText } from './mentions';
import type { GigView, RunnerCard } from './schemas';
import { nightCityDate } from './time';

// Records of a finished gig: files a runner keeps of it, in a folder of their own. The report says
// what the board knows. The rest are evidence a runner might have (what their cybereyes caught, the
// building's cameras...), each with a text to start from, which never says more happened than the
// gig's page does. Runners can have them saved by themselves: the report, and what they always record.

export interface RecordKind {
    label: string;
    /** What it's kept as */
    type: FileKind;
    /** What it's recorded with, unless they say */
    how: string;
    hint: string;
}

/** Evidence a runner might have, in the order it's listed. The key is what's saved, so it never changes. */
export const RECORDS = {
    video: { label: 'Video', type: 'footage', how: 'cybereyes', hint: 'cybereyes, a helmet camera, a drone' },
    cctv: { label: 'CCTV', type: 'footage', how: 'Security cameras', hint: "the place's own cameras" },
    audio: { label: 'Audio', type: 'recording', how: 'audio recorder', hint: 'a recorder, a wire, a tapped call' },
    photos: { label: 'Photos', type: 'image', how: 'Agent', hint: 'stills, or pictures taken after' },
    braindance: { label: 'Braindance', type: 'braindance', how: 'braindance recorder', hint: 'the job as they lived it' },
    messages: { label: 'Messages', type: 'messages', how: 'Agent', hint: "the crew's, around the job" },
} as const satisfies Record<string, RecordKind>;
export type RecordKey = keyof typeof RECORDS;
export const RECORD_KEYS = Object.keys(RECORDS) as RecordKey[];

/** What's said about a gig in its records */
export type RecordedGig = Pick<GigView, 'ref' | 'name' | 'type' | 'location' | 'fixerName' | 'fixerRunnerId' | 'primaryObjective' | 'objectives' | 'sessionAt' | 'summary' | 'crewRewards' | 'splitPay'> & { slots: { runner: Pick<RunnerCard, 'id' | 'handle' | 'role'> | null }[] };
type Recorder = Pick<RunnerCard, 'id' | 'handle'>;

/** Text cut to what a file holds. Only a text that's too long loses its mentions' links. */
const fit = (text: string, max: number) => (shownLength(text) <= max ? text : `${shownText(text).slice(0, max - 1).trimEnd()}…`);
const line = (text: string) => fit(text.replace(/\s+/g, ' ').trim(), MAX_FILE_LINE);
const lines = (...parts: (string | false | null | undefined)[]) => fit(parts.filter(Boolean).join('\n'), MAX_FILE_TEXT);

/** "Nix, Rook and Vex" */
export const listed = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : (names[0] ?? ''));
const whenAndWhere = (gig: RecordedGig) => line([gig.sessionAt && nightCityDate(gig.sessionAt), shownText(gig.location)].filter(Boolean).join(', '));
const crewOf = (gig: RecordedGig) => gig.slots.flatMap((s) => (s.runner ? [s.runner] : []));

/** The folder they go in: the gig's name. */
export const recordsFolder = (gig: Pick<GigView, 'name'>) => gig.name.trim().slice(0, MAX_FILE_NAME).trimEnd() || 'Gig';

/** What the board knows about the gig, written up. */
export function gigReport(gig: RecordedGig): NewFile {
    const person = (r: { id: string; handle: string; role: string }) => `- ${mentionLink(mentionLabel(r.handle), `/runners/${r.id}`)}, ${r.role}`;
    const extra = gig.objectives.filter((o) => !o.secret && o.text.trim());
    const pay = gig.crewRewards;
    const crew = crewOf(gig);
    const text = lines(
        `Gig: ${mentionLink(mentionLabel(gig.name), `/gigs/${gig.ref}`)}`,
        gig.fixerName && `Fixer: ${gig.fixerRunnerId ? mentionLink(mentionLabel(gig.fixerName), `/fixers/${gig.fixerRunnerId}`) : gig.fixerName}`,
        gig.location && `Where: ${gig.location}`,
        !!gig.sessionAt && `When: ${nightCityDate(gig.sessionAt)}`,
        crew.length > 0 && ['', 'Crew:', ...crew.map(person)].join('\n'),
        gig.primaryObjective.length > 0 && ['', 'The job:', ...gig.primaryObjective.map((o) => `- ${o}`)].join('\n'),
        extra.length > 0 && ['', 'On the side:', ...extra.map((o) => `- ${o.text}`)].join('\n'),
        gig.summary && `\nHow it went:\n${gig.summary}`,
        !!pay?.eb && `\nPaid: ${pay.eb.toLocaleString('en-GB')}eb ${gig.splitPay ? 'between the crew' : 'each'}`,
    );
    return { type: 'document', name: 'Gig report', fields: { about: line([gig.name, gig.type].filter(Boolean).join(', ')), text }, imageId: null };
}

/** A piece of evidence, with its text started. `how`: what it was recorded with, or '' for the usual. */
export function gigRecord(key: RecordKey, gig: RecordedGig, runner: Recorder, how = ''): NewFile {
    const { label, type, how: usual } = RECORDS[key];
    const others = crewOf(gig).filter((r) => r.id !== runner.id).map((r) => r.handle);
    const with_ = how.trim() || usual;
    const theirs = `${runner.handle}'s ${with_}`;
    const job = gig.primaryObjective.length > 0 && ['The job:', ...gig.primaryObjective.map((o) => `- ${o}`)].join('\n');
    const alongside = others.length > 0 && `With ${listed(others)}.`;
    const when = whenAndWhere(gig);
    const fields: Record<RecordKey, Record<string, string>> = {
        video: { source: line(theirs), when, text: lines(`"${gig.name}", as ${runner.handle} saw it.`, alongside, job) },
        cctv: { source: line(how.trim() || `${usual}${gig.location ? `, ${shownText(gig.location)}` : ''}`), when, text: lines(`${listed([runner.handle, ...others])} on camera, during "${gig.name}".`, job) },
        audio: { who: line(listed([runner.handle, ...others])), when, description: lines(`"${gig.name}", on ${theirs}.`, job) },
        photos: { description: lines(`Stills from "${gig.name}", taken on ${theirs}.`, when, alongside, job) },
        braindance: { who: line(runner.handle), text: lines(`"${gig.name}", as ${runner.handle} lived it, on ${theirs}.`, when, alongside, job) },
        messages: { who: line(listed([runner.handle, ...others])), source: line(theirs), description: lines(`The crew's messages around "${gig.name}".`, job) },
    };
    return { type, name: label, fields: fields[key], imageId: null };
}

/** Most files saved in one go */
export const MAX_RECORDS = 30;
export const saveRecords = z.object({
    runnerId: z.uuid(),
    /** A new folder, or null to add to the one that's there */
    to: saveTo.extend({ folder: name }).nullable(),
    files: z.array(newFile).min(1, 'Pick something to save.').max(MAX_RECORDS),
});
export type SaveRecords = z.infer<typeof saveRecords>;

export const autoRecords = z.object({
    on: z.boolean(),
    /** What they always record, and with what ('' for the usual) */
    kinds: z
        .array(z.object({ key: z.enum(RECORD_KEYS as [RecordKey, ...RecordKey[]]), how: z.string().trim().max(60).default('') }))
        .max(RECORD_KEYS.length)
        .refine((list) => new Set(list.map((k) => k.key)).size === list.length, 'One of each.'),
    /** Null: the runner's own primary storage */
    to: saveTo.nullable(),
});
/** Whether a runner's gig records are saved by themselves, and which */
export type AutoRecords = z.infer<typeof autoRecords>;
export const NO_AUTO: AutoRecords = { on: false, kinds: [], to: null };

/** The files saved by themselves for a runner: the report, and what they always record. */
export const autoFiles = (auto: AutoRecords, gig: RecordedGig, runner: Recorder): NewFile[] => [gigReport(gig), ...RECORD_KEYS.flatMap((key) => auto.kinds.filter((k) => k.key === key).map((k) => gigRecord(key, gig, runner, k.how)))];

/** A runner's setting, as their page shows it. `where`: the place by name, or null when it's gone and the primary storage is used. */
export interface AutoRecordsView extends AutoRecords {
    where: string | null;
}

/** A folder of records, where it's kept */
export interface SavedRecords extends FileOwner {
    name: string;
    slug: string;
    folderId: string;
    folder: string;
}
/** A runner on a finished gig, for whoever can save their records */
export interface GigRecordsView {
    runner: RunnerCard;
    auto: AutoRecords;
    /** Null when none are saved, or they're somewhere the one asking can't see */
    saved: SavedRecords | null;
}

/** The folder's own page */
export const recordsPath = (s: Pick<SavedRecords, 'kind' | 'slug' | 'folderId'>) => `/${s.kind}/${s.slug}/files?at=${s.folderId}`;
export const recordNames = (files: Pick<NewFile, 'name' | 'type'>[]) => files.map(fileName).join(', ');
