import { type ChatEmoji, type ChatSticker, emojiUrl, stickerUrl } from '@shared/chat-text';
import type { ChatGif, ChatRunner } from '@shared/schemas';
import { Smile } from 'lucide-react';
import { Popover } from 'radix-ui';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { RunnerAvatar } from '@/components/runner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { optionClass, panelClass } from '@/components/ui/select';
import { MIN_SEARCH } from '@/components/ui/tag-input';
import { artPreviewUrl, useChatExpressions, useCrews, useFixers, useGifSearch, useGigs, useRunners } from '@/lib/api';
import { useOldGigSearch, withOlder } from '@/lib/old-gigs';
import { cn } from '@/lib/utils';

// Typing helpers for the chat composer. "@" suggests the chat's characters, ":" the server's
// emoji and "#" runners, fixers, crews and gigs to link. What's picked goes in as text
// ("@Handle", ":name:", the page's link) and encodeText turns it into its stored form on send.

export interface Suggestion {
    key: string;
    label: string;
    hint?: string;
    image?: { src: string; round?: boolean } | null;
    runner?: ChatRunner;
    /** A runner's handle: shown as @handle, and found by it */
    handle?: string;
    /** What replaces the trigger and what's been typed after it */
    insert: string;
}

const MAX_SUGGESTIONS = 8;

/** The "@", ":" or "#" being typed just before the caret, and what's after it. */
function triggerAt(text: string, caret: number): { start: number; trigger: string; query: string } | null {
    const m = /(?:^|\s)([@:#])([^\s@:#<>]*)$/.exec(text.slice(0, caret));
    if (!m) return null;
    const [, trigger, query] = m;
    // ":" alone is too common in writing ("at 5: be there"); "#1" isn't asking for a link
    if (trigger === ':' && query.length < 2) return null;
    if (trigger === '#' && query && !/^\p{L}/u.test(query)) return null;
    return { start: caret - query.length - 1, trigger, query };
}

const rank = (label: string, query: string) => {
    const l = label.toLowerCase();
    const q = query.toLowerCase();
    if (!q) return 1;
    if (l.startsWith(q)) return 0;
    if (l.split(/[\s_-]+/).some((w) => w.startsWith(q))) return 1;
    return l.includes(q) ? 2 : -1;
};

// By name, or by handle when that's closer (an @ typed before it is the trigger, so it's already gone)
const best = <T extends { label: string; handle?: string }>(items: T[], query: string) =>
    items
        .map((item) => {
            const byName = rank(item.label, query);
            const byHandle = item.handle ? rank(item.handle, query) : -1;
            return { item, r: byName < 0 ? byHandle : byHandle < 0 ? byName : Math.min(byName, byHandle) };
        })
        .filter((x) => x.r >= 0)
        .sort((a, b) => a.r - b.r || a.item.label.localeCompare(b.item.label))
        .slice(0, MAX_SUGGESTIONS)
        .map((x) => x.item);

/** Suggestions for what's being typed at the caret. `dismissed` is a trigger position Escape closed. */
export function useSuggestions(text: string, caret: number, members: ChatRunner[], dismissed: number | null) {
    const { data: expressions } = useChatExpressions();
    const at = triggerAt(text, caret);
    const linking = at?.trigger === '#';
    // Finished gigs the board's list no longer carries are searched for
    const { data: boardGigs } = useGigs();
    const olderGigs = useOldGigSearch(at?.query ?? '', linking);
    const gigs = useMemo(() => withOlder(boardGigs, olderGigs), [boardGigs, olderGigs]);
    const { data: runners } = useRunners();
    const { data: fixers } = useFixers();
    const { data: crews } = useCrews();

    const items = useMemo((): Suggestion[] => {
        // Like every picker: nothing listed until a few letters are in
        if (!at || at.start === dismissed || at.query.length < MIN_SEARCH) return [];
        if (at.trigger === '@') {
            return best(
                members.map((m) => ({ key: m.id, label: m.handle, handle: m.slug, hint: m.isNpc ? 'NPC' : undefined, runner: m, insert: `@${m.handle} ` })),
                at.query,
            );
        }
        if (at.trigger === ':') {
            return best(
                (expressions?.emojis ?? []).map((e) => ({ key: e.id, label: e.name, image: { src: emojiUrl(e, 32) }, insert: `:${e.name}: ` })),
                at.query,
            );
        }
        const origin = window.location.origin;
        const links: Suggestion[] = [
            ...(runners ?? []).map((r) => ({ key: `r${r.id}`, label: r.handle, handle: r.slug, hint: 'Runner', image: r.imageId ? { src: artPreviewUrl(r.imageId) } : null, insert: `${origin}/runners/${r.slug} ` })),
            ...(fixers ?? [])
                .filter((f) => !f.ownerId || f.fixerName !== f.handle)
                .map((f) => ({ key: `f${f.id}`, label: f.fixerName, hint: 'Fixer', image: f.imageId ? { src: artPreviewUrl(f.imageId) } : null, insert: `${origin}/fixers/${f.fixerSlug} ` })),
            ...(crews ?? []).map((c) => ({ key: `c${c.id}`, label: c.name, hint: 'Crew', image: c.imageId ? { src: artPreviewUrl(c.imageId) } : null, insert: `${origin}/crews/${c.slug} ` })),
            ...(gigs ?? []).map((g) => ({ key: `g${g.id}`, label: g.name, hint: 'Gig', image: g.imageId ? { src: artPreviewUrl(g.imageId) } : null, insert: `${origin}/gigs/${g.ref} ` })),
        ];
        return best(links, at.query);
    }, [at?.trigger, at?.query, at?.start, dismissed, members, expressions, linking && runners, linking && fixers, linking && crews, linking && gigs]); // eslint-disable-line react-hooks/exhaustive-deps

    return { at, items };
}

/** The list above the composer. Picked with a click, or the arrow keys and Enter or Tab. */
export function SuggestionList({ items, active, onPick, onHover }: { items: Suggestion[]; active: number; onPick: (s: Suggestion) => void; onHover: (i: number) => void }) {
    if (!items.length) return null;
    return (
        <ul role="listbox" aria-label="Suggestions" className={cn(panelClass, 'absolute inset-x-0 bottom-full z-30 mb-2 max-h-72 overflow-y-auto')}>
            {items.map((s, i) => (
                <li
                    key={s.key}
                    role="option"
                    aria-selected={i === active}
                    // mousedown, not click, so the box keeps focus
                    onMouseDown={(e) => {
                        e.preventDefault();
                        onPick(s);
                    }}
                    onMouseEnter={() => onHover(i)}
                    className={cn(optionClass, 'text-sm')}
                >
                    {s.runner ? (
                        <RunnerAvatar runner={s.runner} className="size-6" />
                    ) : s.image ? (
                        <img src={s.image.src} alt="" loading="lazy" decoding="async" className="size-6 shrink-0 object-contain" />
                    ) : (
                        <span className="size-6 shrink-0" />
                    )}
                    <span className="min-w-0 flex-1 truncate">
                        {s.label}
                        {s.handle && <span className="ml-1.5 text-xs text-muted-foreground group-aria-selected:text-primary-foreground/70">@{s.handle}</span>}
                    </span>
                    {s.hint && <span className="text-xs tracking-wider text-muted-foreground uppercase group-aria-selected:text-primary-foreground/70">{s.hint}</span>}
                </li>
            ))}
        </ul>
    );
}

/**
 * The server's emoji and stickers. Hidden when it has neither. With `anchor` (phones, where
 * it opens from the composer's + menu) it has no button of its own: it opens over the anchor
 * when `open` says so.
 */
export function ExpressionPicker({
    onEmoji,
    onSticker,
    anchor,
    open: openProp,
    onOpenChange,
}: {
    onEmoji: (e: ChatEmoji) => void;
    onSticker: (s: ChatSticker) => void;
    anchor?: ReactNode;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
}) {
    const { data } = useChatExpressions();
    const [openState, setOpenState] = useState(false);
    const open = openProp ?? openState;
    const setOpen = (next: boolean) => {
        setOpenState(next);
        onOpenChange?.(next);
    };
    const [tab, setTab] = useState<'emoji' | 'stickers'>('emoji');
    const [search, setSearch] = useState('');
    const emojis = data?.emojis ?? [];
    const stickers = data?.stickers ?? [];
    if (!emojis.length && !stickers.length) return <>{anchor}</>;
    const showing = tab === 'emoji' && emojis.length ? 'emoji' : stickers.length ? tab : 'emoji';
    const term = search.trim().toLowerCase();
    const matches = <T extends { name: string }>(list: T[]) => (term ? list.filter((x) => x.name.toLowerCase().includes(term)) : list);

    return (
        <Popover.Root open={open} onOpenChange={setOpen}>
            {anchor ? (
                <Popover.Anchor asChild>{anchor}</Popover.Anchor>
            ) : (
                <Popover.Trigger asChild>
                    <Button variant="ghost" size="icon" className="mb-0.5 shrink-0" aria-label="Emoji and stickers" title="Emoji and stickers">
                        <Smile className="size-4" />
                    </Button>
                </Popover.Trigger>
            )}
            <Popover.Portal>
                <Popover.Content side="top" align="start" sideOffset={6} className={cn(panelClass, 'z-50 w-[min(22rem,calc(100vw-1.5rem))] px-2')}>
                    <div className="mb-2 flex items-center gap-1">
                        {emojis.length > 0 && stickers.length > 0 &&
                            (['emoji', 'stickers'] as const).map((t) => (
                                <button
                                    key={t}
                                    type="button"
                                    aria-pressed={showing === t}
                                    onClick={() => setTab(t)}
                                    // The board's toggle chip, as for picking fixers on the Me page
                                    className={cn(
                                        'cut cursor-pointer px-2 py-1 pointer-coarse:min-h-8 font-display text-xs tracking-wider uppercase outline-none [--cut:5px] focus-visible:shadow-[inset_0_0_0_2px_var(--color-accent)]',
                                        showing === t ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground',
                                    )}
                                >
                                    {t}
                                </button>
                            ))}
                        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search" aria-label="Search emoji and stickers" className="ml-auto h-7 w-36 text-xs" />
                    </div>
                    <div className="max-h-64 overflow-y-auto">
                        {showing === 'emoji' ? (
                            <div className="grid grid-cols-8 gap-1">
                                {matches(emojis).map((e) => (
                                    <button
                                        key={e.id}
                                        type="button"
                                        title={`:${e.name}:`}
                                        aria-label={`:${e.name}:`}
                                        onClick={() => onEmoji(e)}
                                        className="grid aspect-square cursor-pointer place-items-center hover:bg-muted"
                                    >
                                        <img src={emojiUrl(e, 48)} alt="" loading="lazy" className="size-7 object-contain" />
                                    </button>
                                ))}
                            </div>
                        ) : (
                            <div className="grid grid-cols-3 gap-2">
                                {matches(stickers).map((s) => {
                                    const url = stickerUrl(s, 160);
                                    return (
                                        <button
                                            key={s.id}
                                            type="button"
                                            title={s.name}
                                            aria-label={`Sticker: ${s.name}`}
                                            onClick={() => {
                                                onSticker(s);
                                                setOpen(false);
                                            }}
                                            className="grid aspect-square cursor-pointer place-items-center p-1 text-xs text-muted-foreground hover:bg-muted"
                                        >
                                            {url ? <img src={url} alt="" loading="lazy" className="size-full object-contain" /> : s.name}
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </Popover.Content>
            </Popover.Portal>
        </Popover.Root>
    );
}

/**
 * The GIF keyboard, from GIPHY: what's trending, or a search once three characters are typed.
 * Picking one puts it above the message box, like a sticker, to go with the next message.
 * Desktop: a GIF button opening it over the box. Phones (no button: `open` from the + menu): a window.
 */
export function GifPicker({ onPick, open: openProp, onOpenChange, button }: { onPick: (gif: ChatGif) => void; open?: boolean; onOpenChange?: (open: boolean) => void; button?: boolean }) {
    const [openState, setOpenState] = useState(false);
    const open = openProp ?? openState;
    const setOpen = (next: boolean) => {
        setOpenState(next);
        onOpenChange?.(next);
    };
    const pick = (gif: ChatGif) => {
        onPick(gif);
        setOpen(false);
    };
    if (!button)
        return (
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-w-md" aria-describedby={undefined}>
                    <DialogTitle>GIFs</DialogTitle>
                    {open && <GifGrid onPick={pick} className="mt-3 max-h-[60vh]" />}
                </DialogContent>
            </Dialog>
        );
    return (
        <Popover.Root open={open} onOpenChange={setOpen}>
            <Popover.Trigger asChild>
                <Button variant="ghost" size="icon" className="mb-0.5 shrink-0 text-xs font-bold tracking-wider" aria-label="GIFs" title="GIFs">
                    GIF
                </Button>
            </Popover.Trigger>
            <Popover.Portal>
                <Popover.Content side="top" align="start" sideOffset={6} className={cn(panelClass, 'z-50 w-[min(24rem,calc(100vw-1.5rem))] px-2')}>
                    {open && <GifGrid onPick={pick} className="max-h-80" />}
                </Popover.Content>
            </Popover.Portal>
        </Popover.Root>
    );
}

function GifGrid({ onPick, className }: { onPick: (gif: ChatGif) => void; className?: string }) {
    const [typed, setTyped] = useState('');
    const [q, setQ] = useState('');
    // Searches once typing stops for a moment, and only from MIN_SEARCH characters
    useEffect(() => {
        const t = setTimeout(() => setQ(typed.trim().length >= MIN_SEARCH ? typed.trim().toLowerCase() : ''), 400);
        return () => clearTimeout(t);
    }, [typed]);
    const { data, isPending, isError, error, hasNextPage, fetchNextPage, isFetchingNextPage } = useGifSearch(q, true);
    const gifs = data?.pages.flatMap((p) => p.results) ?? [];
    return (
        <div className="space-y-2">
            <Input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Search GIPHY" aria-label="Search GIFs" autoFocus />
            <p className="text-2xs tracking-widest text-muted-foreground uppercase">{q ? `// ${q}` : '// trending'}</p>
            <div className={cn('overflow-y-auto', className)}>
                {isPending ? (
                    <p className="py-6 text-center text-xs text-muted-foreground">loading...</p>
                ) : isError ? (
                    <p className="py-6 text-center text-xs text-destructive">{(error as Error).message}</p>
                ) : !gifs.length ? (
                    <p className="py-6 text-center text-xs text-muted-foreground">no GIFs for that.</p>
                ) : (
                    <>
                        <div className="columns-2 gap-1.5">
                            {gifs.map((g) => (
                                <button key={g.id} type="button" title={g.title} aria-label={g.title} onClick={() => onPick(g)} className="mb-1.5 block w-full cursor-pointer break-inside-avoid outline-2 outline-transparent hover:outline-primary">
                                    <img src={g.preview.url} alt="" loading="lazy" width={g.preview.width} height={g.preview.height} className="h-auto w-full bg-muted" />
                                </button>
                            ))}
                        </div>
                        {hasNextPage && (
                            <Button type="button" variant="outline" size="sm" className="mt-1 w-full" disabled={isFetchingNextPage} onClick={() => void fetchNextPage()}>
                                More
                            </Button>
                        )}
                    </>
                )}
            </div>
            <p className="text-right text-2xs tracking-wider text-muted-foreground">Powered by GIPHY</p>
        </div>
    );
}
