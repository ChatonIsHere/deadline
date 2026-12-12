import { cardParts, MENTION_KINDS, type MentionKind, mentionBeing, mentionLabel, mentionRe, mentionsIn, shownText, storedText } from '@shared/mentions';
import { AtSign } from 'lucide-react';
import { Popover } from 'radix-ui';
import { type ComponentProps, Fragment, type KeyboardEvent, type ReactNode, type Ref, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { LinkCard } from '@/components/chat-body';
import { Input, Textarea } from '@/components/ui/input';
import { optionClass, panelClass } from '@/components/ui/select';
import { MIN_SEARCH } from '@/components/ui/tag-input';
import { useCrews, useFixers, useGigs, useNews, useRunners } from '@/lib/api';
import { useOldGigSearch, withOlder } from '@/lib/old-gigs';
import { cn, searchable } from '@/lib/utils';

// Mentions of gigs, runners, fixers, crews and news stories in anything written on the board.
// Typing @ and a few letters suggests them; how they're stored is in shared/mentions.ts. The
// rich text editor (markdown-editor.tsx) uses the same suggestions.

/** What a mention looks like, here and in markdown (.md in globals.css) */
const chipClass = 'bg-accent/15 px-0.5 text-accent hover:underline';
export const MENTION_TITLE = 'Mention a gig, runner, fixer, crew or story';

export interface MentionItem {
    kind: MentionKind;
    label: string;
    hint: string;
    path: string;
}

/** Gigs anyone can see: posted ones */
const POSTED = new Set(['open', 'closed', 'completed', 'cancelled']);
const MAX_SHOWN = 8;

function useMentionSearch(query: string): MentionItem[] {
    const { data: boardGigs } = useGigs();
    const oldGigs = useOldGigSearch(query.trim());
    const { data: runners } = useRunners();
    const { data: fixers } = useFixers();
    const { data: crews } = useCrews();
    const { data: news } = useNews();
    return useMemo(() => {
        const q = searchable(query.trim());
        if (q.length < MIN_SEARCH) return [];
        const of = (kind: MentionKind, id: string, name: string, hint: string = MENTION_KINDS[kind]) => ({ kind, name, label: mentionLabel(name), hint, path: `/${kind}/${id}` });
        const all = [
            ...(runners ?? []).map((r) => ({ ...of('runners', r.id, r.handle), also: r.slug })),
            ...(fixers ?? []).map((f) => ({ ...of('fixers', f.id, f.fixerName), also: '' })),
            ...(crews ?? []).map((c) => ({ ...of('crews', c.id, c.name), also: '' })),
            ...withOlder(boardGigs, oldGigs)
                .filter((g) => POSTED.has(g.status))
                .map((g) => ({ ...of('gigs', g.id, g.name), also: '' })),
            ...(news ?? []).filter((a) => a.published).map((a) => ({ ...of('news', a.id, a.headline), also: '' })),
        ];
        const found = all.filter((i) => searchable(i.name).includes(q) || i.also.startsWith(query.trim().toLowerCase()));
        // Names that start with it first
        const starts = (i: (typeof all)[number]) => Number(!searchable(i.name).startsWith(q));
        return found.sort((a, b) => starts(a) - starts(b)).slice(0, MAX_SHOWN);
    }, [query, runners, fixers, crews, boardGigs, oldGigs, news]);
}

export interface MentionKeys {
    /** Takes the arrows, Enter, Tab and Escape while there's something to pick. True when it did. */
    press: (key: string) => boolean;
}

/** What fits what's typed after the @. Shown under the box it's typed in. */
export function MentionList({ query, cards = true, onPick, onClose, ref }: { query: string; /** Whether one on its own line shows as a card */ cards?: boolean; onPick: (item: MentionItem) => void; onClose: () => void; ref: Ref<MentionKeys> }) {
    const items = useMentionSearch(query);
    const [active, setActive] = useState(0);
    const short = searchable(query.trim()).length < MIN_SEARCH;
    const at = Math.min(active, Math.max(items.length - 1, 0));
    useImperativeHandle(ref, () => ({
        press: (key) => {
            if (key === 'Escape') {
                onClose();
                return true;
            }
            if (!items.length) return false;
            if (key === 'ArrowDown' || key === 'ArrowUp') setActive((at + (key === 'ArrowDown' ? 1 : -1) + items.length) % items.length);
            else if (key === 'Enter' || key === 'Tab') onPick(items[at]);
            else return false;
            return true;
        },
    }));
    // Nothing by that name: it's only an @ in the text
    if (!short && !items.length) return null;
    return (
        <div className={panelClass}>
            {short ? (
                <p className="px-3 py-1 text-xs text-muted-foreground">{MIN_SEARCH} letters of a gig, runner, fixer, crew or headline.{cards && ' on a line of its own, it shows as a card.'}</p>
            ) : (
                <ul role="listbox" aria-label="Mentions" className="max-h-64 overflow-y-auto">
                    {items.map((i, n) => (
                        <li
                            key={i.path}
                            role="option"
                            aria-selected={n === at}
                            // mousedown, not click, so the box keeps focus
                            onMouseDown={(e) => {
                                e.preventDefault();
                                onPick(i);
                            }}
                            onMouseEnter={() => setActive(n)}
                            className={optionClass}
                        >
                            <span className="min-w-0 flex-1 truncate text-sm">{i.label}</span>
                            <span className="shrink-0 font-display text-2xs tracking-widest uppercase opacity-70">{i.hint}</span>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

/** Puts the suggestions under a box. They're outside the page's flow, so a window's edge doesn't clip them. */
export function MentionPopover({ open, children, list }: { open: boolean; children: ReactNode; list: ReactNode }) {
    return (
        <Popover.Root open={open}>
            <Popover.Anchor asChild>{children}</Popover.Anchor>
            <Popover.Portal>
                <Popover.Content
                    side="bottom"
                    align="start"
                    sideOffset={4}
                    onOpenAutoFocus={(e) => e.preventDefault()}
                    onCloseAutoFocus={(e) => e.preventDefault()}
                    className="z-50 w-(--radix-popover-trigger-width) max-w-md"
                >
                    {list}
                </Popover.Content>
            </Popover.Portal>
        </Popover.Root>
    );
}

/** The label a mention gets in a text: told apart by its kind when another's already called that. */
export function freeLabel(item: MentionItem, taken: Map<string, string>) {
    const held = taken.get(item.label);
    return !held || held === item.path ? item.label : `${item.label} (${item.hint.toLowerCase()})`;
}

type Box = HTMLTextAreaElement & HTMLInputElement;
type BoxProps = { value: string; onChange: (value: string) => void; /** One line, not several */ line?: boolean; /** Off where the text is shown as one run */ cards?: boolean; maxLength?: number } & Omit<ComponentProps<'textarea'>, 'value' | 'onChange' | 'ref' | 'maxLength'>;

/**
 * A plain text box that takes mentions: @ and a few letters suggests records. `value` is as it's
 * stored, with their links; in the box they read "@Rook", and `maxLength` counts them as that.
 */
export function MentionBox({ value, onChange, line = false, cards = !line, className, ...props }: BoxProps) {
    const box = useRef<Box>(null);
    const keys = useRef<MentionKeys>(null);
    const listId = useId();
    const [caret, setCaret] = useState<number | null>(null);
    const [dismissed, setDismissed] = useState<number | null>(null);
    /** Where the caret goes once the text it's in is drawn */
    const move = useRef<number | null>(null);
    // Every mention it's had, so one that's mistyped and put right is a mention again
    const known = useRef(new Map<string, string>());
    for (const [label, path] of mentionsIn(value)) known.current.set(label, path);

    const shown = shownText(value);
    const typing = caret === null ? null : mentionBeing(shown.slice(0, caret));
    const done = typing && [...known.current.keys()].some((label) => typing.query.startsWith(label));
    const open = !!typing && !done && dismissed !== typing.start;

    useLayoutEffect(() => {
        if (move.current === null) return;
        box.current?.focus();
        box.current?.setSelectionRange(move.current, move.current);
        move.current = null;
    });

    const write = (next: string, at: number) => {
        move.current = at;
        setCaret(at);
        onChange(storedText(next, known.current));
    };
    const pick = (item: MentionItem) => {
        if (!typing || caret === null) return;
        const label = freeLabel(item, known.current);
        known.current.set(label, item.path);
        const after = shown.slice(caret);
        const put = `@${label}${/^\s/.test(after) ? '' : ' '}`;
        write(shown.slice(0, typing.start) + put + after, typing.start + label.length + 2);
    };
    /** Starts one where the caret is */
    const start = () => {
        const at = box.current?.selectionStart ?? shown.length;
        const put = !at || /\s/.test(shown[at - 1]) ? '@' : ' @';
        setDismissed(null);
        write(shown.slice(0, at) + put + shown.slice(at), at + put.length);
    };

    const shared = {
        ...props,
        ref: box,
        value: shown,
        'aria-autocomplete': 'list' as const,
        'aria-controls': open ? listId : undefined,
        onChange: (e: { target: { value: string; selectionStart: number | null } }) => {
            setCaret(e.target.selectionStart);
            onChange(storedText(e.target.value, known.current));
        },
        onSelect: (e: { currentTarget: { selectionStart: number | null } }) => setCaret(e.currentTarget.selectionStart),
        onBlur: () => setCaret(null),
        onKeyDown: (e: KeyboardEvent) => {
            if (!open || !keys.current?.press(e.key)) return;
            e.preventDefault();
            // Escape closes the list, not the window the box is in
            e.stopPropagation();
        },
    };
    return (
        <MentionPopover
            open={open}
            list={
                <div id={listId}>
                    {typing && <MentionList cards={cards} key={typing.start} ref={keys} query={typing.query} onPick={pick} onClose={() => setDismissed(typing.start)} />}
                </div>
            }
        >
            <div className="relative w-full min-w-0">
                {line ? (
                    <Input {...(shared as ComponentProps<'input'>)} className={className} autoComplete="off" />
                ) : (
                    <>
                        <Textarea {...(shared as ComponentProps<'textarea'>)} className={cn('pr-10', className)} />
                        <button
                            type="button"
                            title={MENTION_TITLE}
                            aria-label={MENTION_TITLE}
                            disabled={props.disabled}
                            // Keeps the caret where it is
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={start}
                            className="absolute top-1 right-1 grid size-7 cursor-pointer place-items-center text-muted-foreground outline-none hover:text-foreground focus-visible:text-foreground focus-visible:shadow-[inset_0_0_0_2px_var(--color-accent)] pointer-coarse:size-9"
                        >
                            <AtSign className="size-3.5 pointer-coarse:size-4" aria-hidden />
                        </button>
                    </>
                )}
            </div>
        </MentionPopover>
    );
}

/** Plain text as it was typed, its mentions as links. */
function Words({ text }: { text: string }) {
    const parts: ReactNode[] = [];
    let at = 0;
    for (const m of text.matchAll(mentionRe())) {
        if (m.index > at) parts.push(text.slice(at, m.index));
        parts.push(
            <Link to={m[2]} className={chipClass}>
                @{m[1]}
            </Link>,
        );
        at = m.index + m[0].length;
    }
    if (at < text.length) parts.push(text.slice(at));
    return parts.map((p, i) => <Fragment key={i}>{p}</Fragment>);
}

/** A mention that has a line to itself: the record's card, or only its name where it has none to show. */
export function MentionCard({ label, path }: { label: string; path: string }) {
    return (
        <LinkCard
            path={path}
            fallback={
                <p className="text-sm">
                    <Link to={path} className={chipClass}>
                        @{label}
                    </Link>
                </p>
            }
        />
    );
}

/** Text from a MentionBox: line breaks as typed, mentions as links, and those on a line of their own as cards (not `inline`, which is one run of text). */
export function MentionText({ text, inline = false, className }: { text: string; inline?: boolean; className?: string }) {
    if (inline)
        return (
            <span className={cn('break-words whitespace-pre-line', className)}>
                <Words text={text} />
            </span>
        );
    return (
        <div className={cn('space-y-2 text-sm break-words', className)}>
            {cardParts(text).map((p, i) =>
                'path' in p ? (
                    <MentionCard key={i} {...p} />
                ) : (
                    <p key={i} className="whitespace-pre-wrap">
                        <Words text={p.text} />
                    </p>
                ),
            )}
        </div>
    );
}
