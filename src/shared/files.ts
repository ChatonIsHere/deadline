import { z } from 'zod';
import { MENTION_ROOM, shownLength } from './mentions';
import { floorNumbers, type NetDesign } from './net';

// What crews and runners keep: folders, and files of made-up kinds, on drives. Each File node in
// a NET Architecture is a drive: the crew's HQ's and vehicles', and for a runner their player's
// own architectures'. Every runner also has a primary storage (a Holophone, unless they say
// otherwise) and any more they add. Crews can hold shards too: those change hands, with everything
// on them. A crew's vehicle with a Communications Center has its onboard Agent. The Inbox, where
// copies others send land, is a folder on the primary storage: a runner's own, or the one of a
// crew's drives that's picked for it.

export type FileFieldKind =
    /** One line */
    | 'line'
    /** A longer text */
    | 'text'
    /** A wall of base64, for show: the board can make one up */
    | 'cipher';

export interface FileField {
    key: string;
    label: string;
    kind: FileFieldKind;
    placeholder?: string;
    /** A longer text that's markdown, written in the rich text editor */
    markdown?: boolean;
    /** For kinds that hold the thing itself or a description of it: which it goes with. Neither: both */
    side?: FileSide;
}

/** The thing itself, or what it's like: a file holds one or the other */
export type FileSide = 'content' | 'description';

export interface FileType {
    label: string;
    /** Shown after the name: "payroll.key". Only shown, so it can change: it should say what the file is to someone who's never seen one */
    ext: string;
    /** What it's for, in the picker */
    hint: string;
    /** Can hold a picture. With `content`, only as the content */
    image?: boolean;
    /** Holds the thing itself, called this ("Transcript"), or a description of it. Without it, there's no choice */
    content?: string;
    fields: FileField[];
}

/** The field a description is kept in: a file with one has no content */
const DESCRIPTION = 'description';

const line = (key: string, label: string, placeholder?: string): FileField => ({ key, label, kind: 'line', placeholder });
const body = (key: string, label: string, placeholder?: string): FileField => ({ key, label, kind: 'text', placeholder });
const cipher = (key: string, label: string): FileField => ({ key, label, kind: 'cipher' });
/** The thing itself, in words */
const content = (label: string, placeholder?: string): FileField => ({ ...body('text', label, placeholder), side: 'content' });
/** What it's like, instead of the thing itself */
const description = (placeholder: string): FileField => ({ ...body(DESCRIPTION, 'Description', placeholder), side: 'description' });

const markdown = (f: FileField): FileField => ({ ...f, markdown: true });

/** Every kind of file, in the order the picker lists them. The key is what's saved, so it never changes. */
export const FILE_TYPES = {
    memo: {
        label: 'Memo',
        ext: 'memo',
        hint: 'a note to keep or pass on',
        fields: [body('text', 'Memo', "e.g. don't use the side door, Maelstrom's watching it")],
    },
    document: {
        label: 'Document',
        ext: 'dox',
        hint: 'a text, or what one says',
        content: 'Text',
        fields: [line('about', "What it's about", 'e.g. Arasaka shipping manifest, March'), markdown(content('Text', 'word for word')), markdown(description('e.g. forty pages of container numbers, three of them circled in red'))],
    },
    image: {
        label: 'Image',
        ext: 'still',
        hint: 'a picture, or what it shows',
        image: true,
        content: 'Picture',
        fields: [content('Caption', 'optional'), description('e.g. a grainy still of the fixer shaking hands with a Militech colonel')],
    },
    credentials: {
        label: 'Credentials',
        ext: 'key',
        hint: 'a login, a keycard, an access token',
        fields: [
            line('opens', 'What it opens', 'e.g. Biotechnica lab 4, staff entrance'),
            line('login', 'Login', 'e.g. m.okafor'),
            line('source', 'Where it came from', "e.g. lifted off a guard's Agent"),
            body('text', 'Notes', "e.g. stops working when they notice he's gone"),
            cipher('cipher', 'Access key'),
        ],
    },
    contact: {
        label: 'Contact',
        ext: 'holo',
        hint: 'someone worth knowing, or avoiding',
        image: true,
        fields: [line('who', 'Who they are', 'e.g. ripperdoc, Little China'), line('reach', 'How to reach them', 'e.g. ask for Nines at the Afterlife'), body('text', 'Notes')],
    },
    recording: {
        label: 'Recording',
        ext: 'wire',
        hint: 'a call or a wiretap',
        content: 'Transcript',
        fields: [line('who', "Who's on it", 'e.g. Councilman Reyes and an unknown woman'), line('when', 'When and where'), content('Transcript', 'who says what, line by line'), description('e.g. eleven minutes. Reyes agrees to a price, then a third voice cuts in')],
    },
    footage: {
        label: 'Footage',
        ext: 'cam',
        hint: 'video, or a security camera',
        image: true,
        fields: [line('source', 'Camera', "e.g. Nix's cybereyes, or the lobby's camera"), line('when', 'When and where'), body('text', 'What it shows', 'e.g. two men carry a crate in. one comes out')],
    },
    messages: {
        label: 'Message log',
        ext: 'msg',
        hint: 'a chat pulled off an Agent',
        content: 'Messages',
        fields: [line('who', 'Between', 'e.g. Viper and Dex'), line('source', 'Where it came from'), content('Messages', 'a line for each'), description('e.g. two weeks of them, all about a delivery that never came')],
    },
    log: {
        label: 'System log',
        ext: 'log',
        hint: 'what a computer or security system recorded',
        content: 'Entries',
        fields: [line('system', 'System', 'e.g. Kang Tao lobby, doors and badges'), line('when', 'What it covers', 'e.g. 12 March, 01:00 to 04:00'), content('Entries', 'a line for each, e.g. 02:14 door 3 opened, badge 0447'), description('e.g. nine failed logins, then the cameras go dark for six minutes')],
    },
    braindance: {
        label: 'Braindance',
        ext: 'bd',
        hint: "someone else's senses, recorded",
        image: true,
        fields: [line('who', 'Whose senses', 'e.g. a courier, name scrubbed'), line('length', 'How long', 'e.g. 4 minutes'), body('text', 'What you live through')],
    },
    medical: {
        label: 'Medical scan',
        ext: 'bio',
        hint: "what a ripperdoc's scanner found in someone",
        image: true,
        fields: [
            line('who', 'Patient', 'e.g. unnamed, male, about 40'),
            line('source', 'Who ran it', 'e.g. a ripperdoc in Kabuki, off the books'),
            line('condition', 'Condition', 'e.g. stable, two bullets still in'),
            body('chrome', 'Cyberware', 'a line for each, e.g. Sandevistan, serial number filed off'),
            body('text', 'Notes', 'e.g. the left arm is newer than the rest, and Militech issue'),
        ],
    },
    blueprint: {
        label: 'Blueprint',
        ext: 'schem',
        hint: 'a map, floor plans, a route',
        image: true,
        content: 'Picture',
        fields: [line('place', 'Where', 'e.g. Kiroshi warehouse, Watson docks'), description('e.g. two floors and a loading bay, the server room under the stairs'), body('text', 'Notes', 'ways in, guards, cameras')],
    },
    // An invention's design: Deadline puts one in a runner's files once they know how to make it
    schematic: {
        label: 'Schematic',
        ext: 'cad',
        hint: 'how to make something invented',
        image: true,
        fields: [line('makes', 'What it makes', 'e.g. an upgrade for any firearm'), line('inventor', 'Invented by'), markdown(body('text', 'How it works', 'what it does, and what making it takes'))],
    },
    ledger: {
        label: 'Ledger',
        ext: 'eb',
        hint: 'who paid who, and who owes',
        content: 'Entries',
        fields: [line('who', 'Whose books'), content('Entries', 'a line for each'), description("e.g. six months of payments to a clinic that doesn't exist")],
    },
    program: {
        label: 'Program',
        ext: 'sh',
        hint: 'software, a virus, source code',
        fields: [line('does', 'What it does'), line('source', 'Where it came from'), body('text', 'Notes'), cipher('cipher', 'Code')],
    },
    encrypted: {
        label: 'Encrypted',
        ext: 'ice',
        hint: "something you can't open yet",
        fields: [line('dv', 'What it takes to crack', 'e.g. DV15, or the key from the gala job'), line('source', 'Where it came from'), body('text', 'What you know about it'), cipher('cipher', 'Contents')],
    },
} as const satisfies Record<string, FileType>;

export type FileKind = keyof typeof FILE_TYPES;
export const FILE_KEYS = Object.keys(FILE_TYPES) as FileKind[];
export const fileType = (key: FileKind): FileType => FILE_TYPES[key];

export const MAX_FILE_NAME = 60;
export const MAX_FILE_LINE = 200;
export const MAX_FILE_TEXT = 10_000;
export const MAX_FILE_CIPHER = 2_000;
/** Files and folders a crew or a runner can keep */
export const MAX_FILES = 500;
/** Files sent with one message */
export const MAX_CHAT_FILES = 3;
/** Folders inside folders, counting from the drive */
export const MAX_FOLDER_DEPTH = 8;

export const maxOf = (kind: FileFieldKind) => (kind === 'line' ? MAX_FILE_LINE : kind === 'text' ? MAX_FILE_TEXT : MAX_FILE_CIPHER);

/** "payroll.key": a file as it's listed. A folder is just its name. */
export const fileName = (f: { name: string; type: FileKind | 'folder' }) => (f.type === 'folder' ? f.name : `${f.name}.${FILE_TYPES[f.type].ext}`);

/** Whether a file holds the thing itself or a description of it. Null where its kind has no such choice. */
export const sideOf = (type: FileKind, fields: Record<string, string>): FileSide | null => (fileType(type).content ? (fields[DESCRIPTION]?.trim() ? 'description' : 'content') : null);
/** Whether a file can have a picture: not when its kind's picture is the content and it's a description. */
export const holdsPicture = (type: FileKind, fields: Record<string, string>) => !!fileType(type).image && sideOf(type, fields) !== 'description';

/**
 * Keeps only the kind's own fields, trimmed, empty ones left out. One with a description loses its
 * content: it's one or the other. Throws a message when one's too long.
 */
export function cleanFields(type: FileKind, fields: Record<string, string>): Record<string, string> {
    const out: Record<string, string> = {};
    const side = sideOf(type, fields);
    for (const f of fileType(type).fields) {
        const value = (fields[f.key] ?? '').trim();
        if (!value || (f.side && f.side !== side)) continue;
        if (shownLength(value) > maxOf(f.kind)) throw new Error(`${f.label}: ${maxOf(f.kind).toLocaleString('en-GB')} characters at most.`);
        out[f.key] = value;
    }
    return out;
}

const uuid = z.uuid();

export const FILE_OWNERS = ['crews', 'runners'] as const;
/** Whose files: a crew's or a runner's. Their addresses are /api/files/crews/<id> and /api/files/runners/<id>. */
export interface FileOwner {
    kind: (typeof FILE_OWNERS)[number];
    id: string;
}
export const ownerInput = z.object({ kind: z.enum(FILE_OWNERS), id: uuid });

/** What a storage can be, in the order the picker lists them. The key is what's saved, so it never changes. */
export const STORAGE_KINDS = { holophone: 'Holophone', agent: 'Agent', internal_agent: 'Internal Agent', shard: 'Shard' } as const;
export type StorageKind = keyof typeof STORAGE_KINDS;
export const STORAGE_KEYS = Object.keys(STORAGE_KINDS) as StorageKind[];
/** A primary storage can be any kind but a shard: those change hands */
export const PRIMARY_KEYS = STORAGE_KEYS.filter((k) => k !== 'shard');
/** What a runner's primary storage is until they change it */
export const DEFAULT_STORAGE: StorageKind = 'holophone';
/** Storages a crew or a runner can have, the primary one and vehicles' Agents aside */
export const MAX_STORAGES = 30;

/** Every runner's primary storage, whatever kind it is. The key is from when it was always an Agent. */
export const MAIN_NODE = 'agent';
/** Where what others send lands: a folder on the primary storage. Things are only moved out of it, not put there. */
export const INBOX_NODE = 'inbox';
export const isInbox = (d: { netId: string | null; nodeId: string } | null) => !!d && d.netId === null && d.nodeId === INBOX_NODE;

export const driveInput = z.object({ netId: uuid.nullable(), nodeId: z.string().min(1).max(40) });
/** Where something goes: a folder, or the top of a drive (no netId: a storage, by MAIN_NODE or its ID). */
const placeInput = z.union([z.object({ folderId: uuid }), driveInput]);
export type FilePlace = z.infer<typeof placeInput>;

/** Somewhere among someone's files */
export const saveTo = z.object({ owner: ownerInput, place: placeInput });
export type SaveTo = z.infer<typeof saveTo>;

export const name = z.string().trim().min(1, 'Give it a name.').max(MAX_FILE_NAME);
const fields = z.record(z.string().max(40), z.string().max(MAX_FILE_TEXT + MENTION_ROOM));

export const folderInput = z.object({ place: placeInput, name });
export type FolderInput = z.infer<typeof folderInput>;
export const newFile = z.object({ type: z.enum(FILE_KEYS as [FileKind, ...FileKind[]]), name, fields, imageId: uuid.nullable().default(null) });
export type NewFile = z.infer<typeof newFile>;
export const fileInput = newFile.extend({ place: placeInput });
export type FileInput = z.infer<typeof fileInput>;
/** Renames a folder, or saves a file. `updatedAt`: the version you started from, so two people can't overwrite each other. */
export const fileEdit = z.object({ name, fields: fields.default({}), imageId: uuid.nullable().default(null), updatedAt: z.number().int() });
export type FileEdit = z.infer<typeof fileEdit>;
/** Files and folders picked together: a folder is everything in it */
const picked = z
    .array(uuid)
    .min(1)
    .max(MAX_FILES)
    .transform((ids) => [...new Set(ids)]);
export const filesPicked = z.object({ ids: picked });
export type FilesPicked = z.infer<typeof filesPicked>;
/** Moves or copies them somewhere: among the same files, or (with `to`) someone else's the one asking can add to. */
export const filesPlace = z.object({ ids: picked, place: placeInput, to: ownerInput.nullable().default(null) });
export type FilesPlace = z.infer<typeof filesPlace>;
/** Sends copies to someone's Inbox. */
export const filesSend = z.object({ ids: picked, to: ownerInput });
export type FilesSend = z.infer<typeof filesSend>;
/** Hands a shard over. */
export const storageGive = z.object({ to: ownerInput });
export type StorageGive = z.infer<typeof storageGive>;
/** A new storage, or a new name and kind for one. */
export const storageInput = z.object({ kind: z.enum(STORAGE_KEYS as [StorageKind, ...StorageKind[]]), name });
export type StorageInput = z.infer<typeof storageInput>;
/** Makes one of a crew's drives its primary storage, where its Inbox is. */
export const primaryInput = z.object({ drive: driveInput });
export type PrimaryInput = z.infer<typeof primaryInput>;
/** Copies everything on a drive onto a new shard: yours, or someone else's. */
export const storageCopy = z.object({ drive: driveInput, name, to: ownerInput.nullable().default(null) });
export type StorageCopy = z.infer<typeof storageCopy>;
/** Keeps a copy of a file someone sent with a message. No place: the Inbox. */
export const fileKeep = z.object({ chatFileId: uuid, place: placeInput.nullable().default(null) });
export type FileKeep = z.infer<typeof fileKeep>;

/** What's said about a storage on top of what every drive has. */
export interface StorageView {
    kind: StorageKind;
    /** The runner's primary one: it's always there */
    main: boolean;
    /** The character or crew that gave it */
    from: string | null;
    /** Whether the one asking can rename, give away or delete it */
    canEdit: boolean;
}

/** A File node, a storage, or the Inbox: what files are kept on. */
export interface FileDrive {
    /** The architecture it's in, or null for storages and the Inbox */
    netId: string | null;
    /** The File node's ID in the design, or the storage's */
    nodeId: string;
    name: string;
    floor: number | null;
    dv: number | null;
    /** What it's listed under: "HQ", a vehicle's name, or a player's own architecture's. Null for storages and the Inbox. */
    group: string | null;
    /** Null for File nodes and the Inbox */
    storage: StorageView | null;
    /** The primary storage: the Inbox is a folder at the top of it */
    primary: boolean;
    /** Whether the one asking can add to it. Nothing is added to an Inbox: there it's whether they can put away what's in it */
    canAdd: boolean;
    /** Whether they can say who else can do what with it. Crews' only */
    canShare: boolean;
    /** Has permissions of its own, not the usual ones */
    ruled: boolean;
}

/** A folder or a file as it's listed, without what's in it. */
export interface FileRow {
    id: string;
    type: FileKind | 'folder';
    name: string;
    /** The folder it's in, or null at the top */
    folderId: string | null;
    /** The drive it's at the top of. Null inside a folder, and for what's unsorted: its File node is gone. */
    drive: { netId: string | null; nodeId: string } | null;
    by: string;
    /** The character or crew that sent it */
    from: string | null;
    updatedAt: number;
    /** Whether the one asking can change or delete it */
    canEdit: boolean;
    /** Whether they can move it: anyone who can add to the Inbox can put away what's in it, or unsorted */
    canMove: boolean;
    /** A folder they can add to */
    canAdd: boolean;
    /** Whether they can say who else can do what with it. Crews' only */
    canShare: boolean;
    /** Has permissions of its own, instead of going by what it's in */
    ruled: boolean;
}

export interface FileList {
    /** The Inbox is one while there's a primary storage for it to be on */
    drives: FileDrive[];
    /** Whether the one asking can make another drive the primary storage: those who design a crew's NET */
    canSetPrimary: boolean;
    files: FileRow[];
}

/** What a file says: one that's kept, or one sent with a message. */
export interface FileContent {
    id: string;
    type: FileKind;
    name: string;
    fields: Record<string, string>;
    imageId: string | null;
}

/** One file, opened. */
export interface FileView extends FileRow {
    type: FileKind;
    fields: Record<string, string>;
    imageId: string | null;
}

/**
 * A file to send with a message: one that's kept, or a new one written for it. A copy goes to everyone else's Inbox (in a crew's chat, the
 * crew's) and opens from the message; a link points to it where it's kept, and opens only for
 * those who can see the files there.
 */
export const chatFileInput = z.union([z.object({ id: uuid, link: z.boolean().default(false) }), z.object({ file: newFile })]);
export type ChatFileInput = z.infer<typeof chatFileInput>;

/** A file sent with a message, as the chat shows it. What it says is loaded when it's opened. */
export interface ChatFile extends Pick<FileContent, 'id' | 'type' | 'name' | 'imageId'> {
    /** Sent as a link: `to` is where the file is now, or null once it's deleted */
    link: { to: (FileOwner & { slug: string; name: string; fileId: string }) | null } | null;
}

/** How many files or shards the admins' list shows at a time */
export const ALL_FILES_PAGE = 50;
/** What sort of holder to show: NPCs have no player, so only admins see what they have */
export const HELD_BY = { all: 'Everyone', npcs: 'NPCs', runners: 'Runners', crews: 'Crews' } as const;
export type HeldBy = keyof typeof HELD_BY;
/** The admins' list of everyone's files, from its address: `who` is one holder ("runners:<id>"), over `held`. */
export const allFilesQuery = z.object({
    q: z.string().trim().max(MAX_FILE_NAME).default(''),
    held: z.enum(Object.keys(HELD_BY) as [HeldBy, ...HeldBy[]]).default('all'),
    who: z
        .string()
        .transform((s) => ({ kind: s.split(':')[0], id: s.split(':')[1] }))
        .pipe(ownerInput)
        .optional(),
    type: z.enum(FILE_KEYS as [FileKind, ...FileKind[]]).optional(),
    offset: z.coerce.number().int().min(0).max(1_000_000).default(0),
});
export type AllFilesQuery = z.infer<typeof allFilesQuery>;

/** Who has something: who it was sent to, or whoever made it */
export interface FileHolder extends FileOwner {
    name: string;
    slug: string;
    npc: boolean;
}
interface Found {
    id: string;
    name: string;
    holder: FileHolder;
    by: string;
    /** The character or crew that sent it */
    from: string | null;
    at: number;
}
/** `place`: the drive it's on and the folders it's in, "Payload / Job". `next`: where the next page starts. */
export interface AllFiles {
    files: (Found & { type: FileKind; place: string })[];
    next: number | null;
}
/** `files`: how many are on it */
export interface AllShards {
    shards: (Found & { files: number })[];
    next: number | null;
}

/** The page a file opens on, where it's kept. */
export const filePath = (o: { kind: FileOwner['kind']; slug: string }, fileId: string) => `/${o.kind}/${o.slug}/files?open=${fileId}`;

/** Whether a vehicle has a Communications Center, and so an onboard Agent: its upgrades as they're written ("Communications Center (Scrambled)"). */
export const hasOnboardAgent = (upgrades: string[]) => upgrades.some((u) => /^\s*communications? cent(er|re)\b/i.test(u));

export const driveKey = (d: { netId: string | null; nodeId: string }) => `${d.netId ?? ''}:${d.nodeId}`;

/** "plan copy": what a copy is called next to what it's of. */
export const copyName = (name: string) => `${name.slice(0, MAX_FILE_NAME - 5).trimEnd()} copy`;

/** The saved JSON of a file's fields, read back. */
export const fieldsOf = (json: unknown): Record<string, string> =>
    json && typeof json === 'object' && !Array.isArray(json) ? Object.fromEntries(Object.entries(json).filter((e): e is [string, string] => typeof e[1] === 'string')) : {};

/** The File nodes in a design, top to bottom, named by their floor when they've no name of their own. */
export function fileNodes(design: NetDesign): { nodeId: string; name: string; floor: number; dv: number }[] {
    const numbers = floorNumbers(design);
    return design.branches.flatMap((b) =>
        b.floors.flatMap((f) => f.items.flatMap((i) => (i.kind === 'file' ? [{ nodeId: i.id, name: i.name || `File, floor ${numbers.get(f.id)}`, floor: numbers.get(f.id) ?? 0, dv: i.dv }] : []))),
    );
}
