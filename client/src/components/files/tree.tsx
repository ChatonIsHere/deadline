import { fileName, type FileList, type FileRow, INBOX_NODE } from '@shared/files';
import { ChevronRight, Cpu, FileQuestion, Folder, FolderOpen, Inbox, Lock, type LucideIcon, UserRound, UsersRound } from 'lucide-react';
import { type DragEvent, type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { FileIcon } from '@/components/files/file-body';
import { storageIcon } from '@/components/files/storages';
import { canLand, countIn, driveHint, type NamedOwner, sameOwner, type Spot, spotOf, spotsOf, UNSORTED, useFiles } from '@/lib/files';
import { cn } from '@/lib/utils';

/** Somewhere in the tree: a drive or folder of someone's, or (no spot) all of theirs. */
export interface At {
    owner: NamedOwner;
    key: string | null;
}
const nodeKey = (o: NamedOwner, key: string | null) => `${o.kind}:${o.id}|${key ?? ''}`;

export const spotIcon = (spot: Spot): LucideIcon => (spot.key === INBOX_NODE ? Inbox : spot.key === UNSORTED ? FileQuestion : spot.folder ? Folder : spot.drive?.storage ? storageIcon(spot.drive.storage) : Cpu);

/** Has permissions of its own: said, not only drawn */
export function Ruled({ className }: { className?: string }) {
    return (
        <span title="Has its own permissions" className={cn('inline-flex shrink-0', className)}>
            <Lock className="size-3.5" aria-hidden />
            <span className="sr-only">has its own permissions</span>
        </span>
    );
}

// ---- Dragging. The browser won't say what's being dragged until it lands, so it's kept here.

let held: { owner: NamedOwner; files: FileRow[] } | null = null;
export function startDrag(e: DragEvent, owner: NamedOwner, files: FileRow[]) {
    held = { owner, files };
    e.dataTransfer.effectAllowed = 'copyMove';
    e.dataTransfer.setData('text/plain', files.map(fileName).join('\n'));
}
export const endDrag = () => void (held = null);

export interface Drop {
    from: NamedOwner;
    files: FileRow[];
    to: NamedOwner;
    spot: Spot;
    copying: boolean;
}
export type OnDrop = (drop: Drop) => void;

/**
 * Lets files be dropped on a place. Among the same files they move, or are copied with Ctrl (and
 * when they aren't theirs to move); onto someone else's they're copied, so nothing's given away by
 * a slip of the hand. `onLinger`: held over it for a moment.
 */
export function useDrop(to: NamedOwner, spot: Spot | null, onDrop?: OnDrop, onLinger?: () => void) {
    const [over, setOver] = useState(false);
    const timer = useRef<number>(undefined);
    useEffect(() => () => window.clearTimeout(timer.current), []);
    if (!onDrop) return { over: false, props: {} };
    const what = (e: DragEvent) => {
        if (!held) return null;
        const here = sameOwner(held.owner, to);
        const asked = e.ctrlKey || e.metaKey;
        const copying = !here || asked || !held.files.every((f) => f.canMove);
        return canLand(held.files, spot, here, asked) ? { from: held.owner, files: held.files, to, spot: spot!, copying } : null;
    };
    const leave = () => {
        window.clearTimeout(timer.current);
        timer.current = undefined;
        setOver(false);
    };
    return {
        over,
        props: {
            onDragOver: (e: DragEvent) => {
                if (held && onLinger) timer.current ??= window.setTimeout(onLinger, 700);
                const drop = what(e);
                if (!drop) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = drop.copying ? 'copy' : 'move';
                setOver(true);
            },
            onDragLeave: (e: DragEvent) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) leave();
            },
            onDrop: (e: DragEvent) => {
                const drop = what(e);
                leave();
                if (!drop) return;
                e.preventDefault();
                onDrop(drop);
            },
        },
    };
}

// ---- The tree

interface Tree {
    /** Where they are, or what's picked */
    at: At | null;
    /** Whose are open to begin with, when nothing's picked */
    home?: NamedOwner;
    onPick: (owner: NamedOwner, spot: Spot | null) => void;
    /** What can be picked. Anything else only opens and closes. Leave out: everything */
    can?: (owner: NamedOwner, spot: Spot | null) => boolean;
    onDrop?: OnDrop;
    /** Lists files too, to pick one of */
    files?: { onPick: (file: FileRow) => void; hide: (file: FileRow) => boolean };
}
interface Opened {
    isOpen: (key: string, usual: boolean) => boolean;
    set: (key: string, open: boolean) => void;
}

/** What was opened and closed by hand in the file pages' tree, kept from page to page */
const remembered = new Map<string, boolean>();

/**
 * Everywhere files are kept, as a tree: whose they are, their drives, and the folders on those. The
 * way to where they are is open; the rest opens as it's asked for. The arrow keys work as they do in
 * any such tree. `remember`: what's open stays so on the next page.
 */
export function FileTree({ owners, label, remember = false, ...tree }: Tree & { owners: NamedOwner[]; label: string; remember?: boolean }) {
    const [own] = useState(() => (remember ? remembered : new Map<string, boolean>()));
    const [, redraw] = useState(0);
    const opened: Opened = {
        isOpen: (key, usual) => own.get(key) ?? usual,
        set: (key, open) => {
            own.set(key, open);
            redraw((n) => n + 1);
        },
    };
    const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
        const node = (e.target as HTMLElement).closest<HTMLElement>('[data-node]');
        if (!node || e.ctrlKey || e.metaKey || e.altKey) return;
        const all = [...e.currentTarget.querySelectorAll<HTMLElement>('[data-node]')];
        const i = all.indexOf(node);
        const open = node.getAttribute('aria-expanded');
        const toggle = () => node.parentElement?.querySelector<HTMLElement>('[data-toggle]')?.click();
        const go = (to: HTMLElement | null | undefined) => to?.focus();
        if (e.key === 'ArrowDown') go(all[i + 1]);
        else if (e.key === 'ArrowUp') go(all[i - 1]);
        else if (e.key === 'Home') go(all[0]);
        else if (e.key === 'End') go(all.at(-1));
        else if (e.key === 'ArrowRight') open === 'false' ? toggle() : open === 'true' && go(all[i + 1]);
        else if (e.key === 'ArrowLeft') open === 'true' ? toggle() : go(node.closest('ul')?.closest('li')?.querySelector<HTMLElement>('[data-node]'));
        else return;
        e.preventDefault();
    };
    return (
        <nav aria-label={label} onKeyDown={onKeyDown}>
            <ul>
                {owners.map((o) => (
                    <OwnerNode key={`${o.kind}:${o.id}`} owner={o} tree={tree} opened={opened} />
                ))}
            </ul>
        </nav>
    );
}

const isHome = (tree: Tree, owner: NamedOwner) => !tree.at && !!tree.home && sameOwner(tree.home, owner);

function OwnerNode({ owner, tree, opened }: { owner: NamedOwner; tree: Tree; opened: Opened }) {
    const key = nodeKey(owner, null);
    const here = !!tree.at && sameOwner(tree.at.owner, owner);
    const open = opened.isOpen(key, here || isHome(tree, owner));
    const { data: list, isError, error } = useFiles(open ? owner : null);
    const spots = list && spotsOf(list);
    return (
        <Node
            icon={owner.kind === 'crews' ? <UsersRound className={glyphClass} aria-hidden /> : <UserRound className={glyphClass} aria-hidden />}
            name={owner.name}
            hint={owner.kind === 'crews' ? 'crew' : undefined}
            strong
            depth={0}
            open={open}
            onOpen={(to) => opened.set(key, to)}
            current={here && tree.at!.key === null}
            onPick={!tree.can || tree.can(owner, null) ? () => tree.onPick(owner, null) : undefined}
        >
            {isError ? <Note>{error.message}</Note> : !list ? <Note>reading the drives...</Note> : spots!.size ? [...spots!.values()].filter((s) => !s.above.length).map((s) => <SpotNode key={s.key} owner={owner} spot={s} spots={spots!} list={list} tree={tree} opened={opened} />) : <Note>no drives yet.</Note>}
        </Node>
    );
}

const Note = ({ children }: { children: string }) => <li className="py-1.5 pl-9 text-xs text-muted-foreground">{children}</li>;

function SpotNode({ owner, spot, spots, list, tree, opened }: { owner: NamedOwner; spot: Spot; spots: Map<string, Spot>; list: FileList; tree: Tree; opened: Opened }) {
    const key = nodeKey(owner, spot.key);
    const folders = [...spots.values()].filter((s) => s.above.at(-1)?.key === spot.key);
    const files = tree.files ? list.files.filter((f) => f.type !== 'folder' && spotOf(f) === spot.key && !tree.files!.hide(f)) : [];
    const here = !!tree.at && sameOwner(tree.at.owner, owner);
    const at = here && tree.at!.key ? spots.get(tree.at!.key) : undefined;
    const inner = folders.length + files.length > 0;
    // The way to where they are is open, and the primary storage, whose Inbox they'd look for
    const open = inner && opened.isOpen(key, at?.key === spot.key || !!at?.above.some((a) => a.key === spot.key) || ((here || isHome(tree, owner)) && !!spot.drive?.primary && !spot.folder));
    const setOpen = (to: boolean) => opened.set(key, to);
    const { over, props } = useDrop(owner, spot, tree.onDrop, inner && !open ? () => setOpen(true) : undefined);
    const sent = spot.key === INBOX_NODE ? countIn(list, spots, spot.key) : 0;
    const Glyph = open && spot.folder ? FolderOpen : spotIcon(spot);
    return (
        <Node
            icon={<Glyph className={glyphClass} aria-hidden />}
            name={spot.name}
            hint={spot.above.length ? sent || undefined : driveHint(spot.drive)}
            ruled={spot.folder ? spot.folder.ruled : spot.drive?.ruled}
            depth={spot.above.length + 1}
            open={inner ? open : null}
            onOpen={setOpen}
            current={at?.key === spot.key}
            onPick={!tree.can || tree.can(owner, spot) ? () => tree.onPick(owner, spot) : undefined}
            over={over}
            drop={props}
        >
            {folders.map((s) => (
                <SpotNode key={s.key} owner={owner} spot={s} spots={spots} list={list} tree={tree} opened={opened} />
            ))}
            {files.map((f) => (
                <Node key={f.id} icon={<FileIcon type={f.type} />} name={fileName(f)} depth={spot.above.length + 2} open={null} onPick={() => tree.files!.onPick(f)} />
            ))}
        </Node>
    );
}

const glyphClass = 'size-4 shrink-0';

interface NodeProps {
    icon: ReactNode;
    name: string;
    hint?: string | number;
    ruled?: boolean;
    /** Whose files these are: the top of the tree */
    strong?: boolean;
    depth: number;
    /** Null: nothing in it to open */
    open: boolean | null;
    onOpen?: (open: boolean) => void;
    current?: boolean;
    /** Left out: it can't be picked, so it opens and closes instead */
    onPick?: () => void;
    over?: boolean;
    drop?: object;
    children?: ReactNode;
}

function Node({ icon, name, hint, ruled, strong, depth, open, onOpen, current = false, onPick, over, drop, children }: NodeProps) {
    const button = useRef<HTMLButtonElement>(null);
    // Where they are is in view, however far down it is: within the tree's own box, not the page
    useEffect(() => {
        const el = button.current;
        const box = current && el?.closest<HTMLElement>('[data-tree-box]');
        if (!el || !box) return;
        const [a, b] = [el.getBoundingClientRect(), box.getBoundingClientRect()];
        if (a.top < b.top || a.bottom > b.bottom) box.scrollTop += a.top - b.top - b.height / 3;
    }, [current]);
    return (
        <li>
            <div className={cn('cut flex items-center [--cut:6px]', current ? 'bg-primary text-primary-foreground' : over ? 'bg-accent text-accent-foreground' : 'hover:bg-muted')} style={{ paddingLeft: `${depth * 0.875}rem` }} {...drop}>
                {open === null ? (
                    <span className="w-6 shrink-0" />
                ) : (
                    // Beside the name's own button, for the mouse. The keyboard has the arrow keys
                    <button type="button" tabIndex={-1} data-toggle aria-label={open ? `Close ${name}` : `Open ${name}`} onClick={() => onOpen?.(!open)} className="grid h-8 w-6 shrink-0 cursor-pointer place-items-center pointer-coarse:h-9 pointer-coarse:w-8">
                        <ChevronRight className={cn('size-3.5', open && 'rotate-90')} aria-hidden />
                    </button>
                )}
                <button
                    ref={button}
                    type="button"
                    data-node
                    title={name}
                    aria-expanded={open ?? undefined}
                    aria-current={current || undefined}
                    onClick={() => {
                        if (onPick) onPick();
                        else if (open !== null) onOpen?.(!open);
                    }}
                    className={cn(
                        'flex h-8 min-w-0 flex-1 cursor-pointer items-center gap-2 pr-2 text-left text-sm outline-none pointer-coarse:h-9 focus-visible:shadow-[inset_0_0_0_2px_var(--color-accent)]',
                        current && 'focus-visible:shadow-[inset_0_0_0_2px_var(--color-background)]',
                        !current && !over && !onPick && !strong && 'text-muted-foreground',
                        strong && 'font-display font-bold',
                    )}
                >
                    {icon}
                    <span className="min-w-0 flex-1 truncate">{name}</span>
                    {ruled && <Ruled />}
                    {hint !== undefined && <span className={cn('max-w-[40%] shrink-0 truncate text-xs font-normal tabular-nums', !current && !over && 'text-muted-foreground')}>{hint}</span>}
                </button>
            </div>
            {open && <ul>{children}</ul>}
        </li>
    );
}

/** The tree in a box to pick somewhere from, in a form. */
export function PlacePicker({ id, ...tree }: Tree & { id: string; owners: NamedOwner[] }) {
    return (
        <div id={id} data-tree-box className="cut-frame h-64 overflow-y-auto p-1 [--cut:8px] [--fill:var(--color-background)] [--frame:var(--color-input)]">
            <FileTree label="Where" {...tree} />
        </div>
    );
}
