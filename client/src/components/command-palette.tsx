import { canCreateCrew, canCreateGig, canSeeInventory } from '@shared/permissions';
import { useQuery } from '@tanstack/react-query';
import { Command } from 'cmdk';
import { Dialog as D } from 'radix-ui';
import { Pin as PinIcon } from 'lucide-react';
import { type ReactNode, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { logout } from '@/components/layout';
import { onNotification } from '@/components/ui/dialog';
import { MIN_SEARCH } from '@/components/ui/tag-input';
import { api, queries, useAction, useUser } from '@/lib/api';
import { useOldGigSearch, withOlder } from '@/lib/old-gigs';
import { usePhone, useVisualViewport } from '@/lib/media';
import { COMPENDIUM_LIST, pageAddon, REFERENCE_LIST, referenceUrl } from '@/reference/list';
import { useHiddenBooks } from '@/lib/addons';
import type { BookId } from '@shared/compendium/books';
import { takeTour } from '@/components/tour/tour';
import { type Pin, useSetPins } from '@/lib/pins';
import { cn } from '@/lib/utils';

/** Records, as against pages: their values start with what they are */
const RECORD = /^(gig|runner|fixer|crew) /;
/** Lowercase words with anything but letters and numbers between them, padded with a space so ` ${word}` finds a word's start. "Gato's" is Gato. */
const words = (text: string) => ` ${text.toLowerCase().replace(/['’]s\b/g, '').replace(/[^a-z0-9]+/g, ' ').trim()} `;

/** A runner's own pages, and what else finds them */
const RUNNER_TABS = [
    { tab: 'downtime', label: 'Lifestyle', words: 'downtime living humanity dt rooms rent share' },
    { tab: 'bedroom', label: 'Home', words: 'bedroom furnish furniture furnishings room home decor' },
    { tab: 'bank', label: 'Banking', words: 'bank accounts money eb eddies loans' },
    { tab: 'inventory', label: 'Inventory', words: 'stash gear items rooms containers' },
    { tab: 'vehicles', label: 'Vehicles', words: 'garage cars bikes parking' },
    { tab: 'files', label: 'Files', words: 'holophone agent shards storage inbox folders memos credentials' },
    { tab: 'projects', label: 'Projects', words: 'inventions making fitting crafting studio invent invention upgrade proposal schematic blueprint drugs' },
    { tab: 'neuroport', label: 'Neuroport', words: 'net architecture self-ice passwall firewall port' },
    { tab: 'edit', label: 'Edit runner', words: 'edit public profile retire' },
];
/** A crew's pages for its players, and what else finds them */
const CREW_TABS = [
    { tab: 'membership', label: 'Membership', words: 'members ranks invite leave' },
    { tab: 'achievements', label: 'Achievements', words: 'mystery box reroll unlocked trophies' },
    { tab: 'headquarters', label: 'HQ', words: 'headquarters rent living rooms' },
    { tab: 'bank', label: 'Banking', words: 'bank accounts money eb eddies rent shares' },
    { tab: 'projects', label: 'Projects', words: 'vote proposals plans costs' },
    { tab: 'improvements', label: 'Improvements', words: 'hq ip upgrades' },
    { tab: 'inventory', label: 'Inventory', words: 'stash gear items rooms containers' },
    { tab: 'garage', label: 'Garage', words: 'vehicles cars bikes parking' },
    { tab: 'net', label: 'NET', words: 'architecture netrunning' },
    { tab: 'files', label: 'Files', words: 'shards storage inbox folders memos credentials' },
];

/**
 * cmdk's own filter matches the letters in order anywhere, so three letters found most pages
 * through their search words and a runner sank under them. Here each typed word has to start a
 * word (a record's name may also hold what's typed anywhere, as the pickers find it), and records
 * come before pages. A record's first keyword is its name.
 */
export function paletteMatch(value: string, search: string, keywords: string[] = []): number {
    const typed = words(search).trim();
    if (!typed) return 1;
    const record = RECORD.test(value);
    const name = words(keywords[0] ?? '').trim();
    if (record && name.startsWith(typed)) return 1;
    if (record && name.includes(typed)) return 0.9;
    const all = words([value, ...keywords].join(' '));
    if (!typed.split(' ').every((w) => all.includes(` ${w}`))) return 0;
    return record ? 0.8 : 0.5;
}

/**
 * Ctrl+K (or a click on the prompt bar): type to jump to any page, gig, runner, fixer or
 * crew. Built on cmdk, the library behind shadcn's Command component. Pages are there from
 * the start; records once MIN_SEARCH characters are typed, like every picker. The lists are
 * only kept up while it's open, so a closed palette never makes the board fetch.
 */
export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
    const hiddenBooks = useHiddenBooks();
    const isHidden = (book?: BookId) => !!book && hiddenBooks.has(book);
    const me = useUser();
    const phone = usePhone();
    const visible = useVisualViewport();
    const navigate = useNavigate();
    const [typed, setTyped] = useState('');
    const searching = typed.trim().length >= MIN_SEARCH;
    const gigQuery = useQuery({ ...queries.gigs, enabled: open });
    const runnerQuery = useQuery({ ...queries.runners, enabled: open });
    const fixerQuery = useQuery({ ...queries.fixers, enabled: open });
    const crewQuery = useQuery({ ...queries.crews, enabled: open });
    // The board's list has only the newest finished gigs: older ones are searched for
    const oldGigs = useOldGigSearch(typed, open && searching);
    const gigs = withOlder(gigQuery.data, oldGigs);
    const runners = runnerQuery.data ?? [];
    const fixers = fixerQuery.data ?? [];
    const crews = crewQuery.data ?? [];
    // Until the lists are in, no match might just mean not loaded yet
    const loading = gigQuery.isPending || runnerQuery.isPending || fixerQuery.isPending || crewQuery.isPending;

    // The owner's player view: admin powers hidden, so they see what a player sees
    const playerView = useAction(
        (on: boolean) => api('/api/prefs', 'PUT', { playerView: on }),
        () => (me.playerView ? 'admin powers back.' : 'player view on. admin tools hidden.'),
    );

    const go = (to: string) => {
        onOpenChange(false);
        navigate(to);
    };
    // Pinning: the pin beside each, or Shift+Enter on the highlighted one. Each item says what its pin is as it's drawn.
    const { isPinned, toggle } = useSetPins();
    const pinOf = useRef(new Map<string, Pin>());
    pinOf.current.clear();
    const [highlighted, setHighlighted] = useState('');
    const pinning = { isPinned, toggle, register: (value: string, pin: Pin) => pinOf.current.set(value, pin) };
    const change = (next: boolean) => {
        if (!next) setTyped('');
        onOpenChange(next);
    };

    const pages = [
        { to: '/nav', label: 'Navigation' },
        { to: '/gigs', label: 'Gigs' },
        { to: '/runners', label: 'Runners' },
        { to: '/fixers', label: 'Fixers' },
        { to: '/crews', label: 'Crews' },
        { to: '/net', label: 'NET Architectures' },
        { to: '/news', label: 'News' },
        { to: '/me', label: 'Me' },
        ...(me.isAdmin ? [{ to: '/admin/settings', label: 'Settings' }, { to: '/admin/inventions', label: 'Inventions' }, { to: '/admin/wills', label: 'Wills' }, { to: '/admin/rewards', label: 'Rewards' }, { to: '/admin/rumours', label: 'Rumours' }, { to: '/admin/library', label: 'Image library' }, { to: '/admin/availability', label: 'Player availability' }, { to: '/admin/costs', label: 'Living costs' }, { to: '/admin/bills', label: 'Bills' }, { to: '/admin/downtime', label: 'Downtime activities' }, { to: '/admin/chats', label: 'All chats' }, { to: '/admin/files', label: 'All files' }] : []),
        ...(canCreateGig(me) ? [{ to: '/gigs/new', label: 'New gig' }] : []),
        { to: '/runners/new', label: 'New runner' },
        ...(canCreateCrew(me) ? [{ to: '/crews/new', label: 'Register a crew' }] : []),
        ...(me.isAdmin ? [{ to: '/fixers/new', label: 'New NPC fixer' }, { to: '/news/new', label: 'New news story' }] : []),
    ];
    // Live gigs first, finished ones after
    const live = (s: string) => s === 'open' || s === 'closed' || s === 'pending' || s === 'draft';
    const sortedGigs = [...gigs].sort((a, b) => Number(live(b.status)) - Number(live(a.status)));
    // Tabs: your runners' and crews' pages (every runner's and crew's for admins), and the lists' tabs
    const tabRunners = runners.filter((r) => r.ownerId && (r.ownerId === me.id || me.isAdmin));
    const tabCrews = crews.filter((c) => canSeeInventory(me, c));
    const listTabs = [
        { to: '/gigs?tab=live', label: 'Gigs: Live' },
        { to: '/gigs?tab=mine', label: 'Gigs: Signed up' },
        { to: '/gigs?tab=old', label: 'Gigs: Old gigs', words: 'finished done past' },
        { to: '/runners?tab=active', label: 'Runners: Active' },
        { to: '/runners?tab=retired', label: 'Runners: Retired', words: 'flatlined dead' },
    ];

    return (
        <D.Root open={open} onOpenChange={change}>
            <D.Portal>
                {/* No blur here: it made the browser redraw the whole page under the palette on every frame */}
                <D.Overlay className="overlay fixed inset-0 z-40 bg-background/90" />
                <D.Content
                    className="cut-frame fixed top-[12vh] left-1/2 z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 [--frame:var(--color-primary)]"
                    style={phone && visible ? { top: visible.offsetTop + 16 } : undefined}
                    aria-describedby={undefined}
                    onInteractOutside={onNotification}
                >
                    <D.Title className="sr-only">Jump to</D.Title>
                    <Command
                        loop
                        filter={paletteMatch}
                        value={highlighted}
                        onValueChange={setHighlighted}
                        onKeyDown={(e) => {
                            if (e.key !== 'Enter' || !e.shiftKey) return;
                            const pin = pinOf.current.get(highlighted);
                            e.preventDefault();
                            if (pin) toggle(pin);
                        }}
                        className="flex max-h-[70vh] flex-col" style={phone && visible ? { maxHeight: visible.height - 32 } : undefined}>
                        <div className="flex items-center gap-2 border-b-2 border-border px-4">
                            <span className="font-display text-primary">&gt;</span>
                            <Command.Input autoFocus value={typed} onValueChange={setTyped} placeholder="Jump to..." className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
                            <kbd className="hidden text-xs text-muted-foreground sm:block">esc</kbd>
                        </div>
                        <Command.List className="overflow-y-auto p-2">
                            <Command.Empty className="px-3 py-6 text-center text-sm text-muted-foreground">{!searching ? `// DEADLINE: type ${MIN_SEARCH} letters to search records.` : loading ? '// DEADLINE: pulling records...' : '// DEADLINE: no match on the wire.'}</Command.Empty>
                            {/* Records first once searching: someone typing a name wants them over the pages */}
                            {searching && (
                                <>
                            <Group heading="Gigs">
                                {sortedGigs.map((g) => (
                                    <Item key={g.id} value={`gig ${g.ref}`} keywords={[g.name, g.fixerName, g.location]} tag={g.status.toUpperCase()} pin={{ to: `/gigs/${g.ref}`, label: g.name, tag: 'GIG' }} pinning={pinning} onSelect={() => go(`/gigs/${g.ref}`)}>
                                        {g.name}
                                    </Item>
                                ))}
                            </Group>
                            <Group heading="Runners">
                                {runners.map((r) => (
                                    <Item key={r.id} value={`runner ${r.slug}`} keywords={[r.handle, r.role]} tag={r.role.toUpperCase()} pin={{ to: `/runners/${r.slug}`, label: r.handle, tag: 'RUNNER' }} pinning={pinning} onSelect={() => go(`/runners/${r.slug}`)}>
                                        {r.handle}
                                    </Item>
                                ))}
                            </Group>
                            <Group heading="Fixers">
                                {/* Player fixers without an alias are under Runners, with the same name */}
                                {fixers
                                    .filter((f) => !f.ownerId || f.fixerName !== f.handle)
                                    .map((f) => (
                                        <Item key={f.id} value={`fixer ${f.fixerSlug}`} keywords={[f.fixerName]} tag={f.ownerId ? 'FIXER' : 'NPC'} pin={{ to: `/fixers/${f.fixerSlug}`, label: f.fixerName, tag: 'FIXER' }} pinning={pinning} onSelect={() => go(`/fixers/${f.fixerSlug}`)}>
                                            {f.fixerName}
                                        </Item>
                                    ))}
                            </Group>
                            <Group heading="Crews">
                                {crews.map((c) => (
                                    <Item key={c.id} value={`crew ${c.slug}`} keywords={[c.name]} tag="CREW" pin={{ to: `/crews/${c.slug}`, label: c.name, tag: 'CREW' }} pinning={pinning} onSelect={() => go(`/crews/${c.slug}`)}>
                                        {c.name}
                                    </Item>
                                ))}
                            </Group>
                            <Group heading="Tabs">
                                {tabRunners.flatMap((r) =>
                                    RUNNER_TABS.map((t) => {
                                        const to = `/runners/${r.slug}/${t.tab}`;
                                        const label = `${r.handle}: ${t.label}`;
                                        return (
                                            <Item key={to} value={`tab ${r.slug} ${t.label}`} keywords={[r.handle, t.words]} tag="TAB" pin={{ to, label, tag: 'TAB' }} pinning={pinning} onSelect={() => go(to)}>
                                                {label}
                                            </Item>
                                        );
                                    }),
                                )}
                                {tabCrews.flatMap((c) =>
                                    CREW_TABS.map((t) => {
                                        const to = `/crews/${c.slug}/${t.tab}`;
                                        const label = `${c.name}: ${t.label}`;
                                        return (
                                            <Item key={to} value={`tab ${c.slug} ${t.label}`} keywords={[c.name, t.words]} tag="TAB" pin={{ to, label, tag: 'TAB' }} pinning={pinning} onSelect={() => go(to)}>
                                                {label}
                                            </Item>
                                        );
                                    }),
                                )}
                                {listTabs.map((t) => (
                                    <Item key={t.to} value={`tab ${t.label}`} keywords={[t.words ?? null]} tag="TAB" pin={{ to: t.to, label: t.label, tag: 'TAB' }} pinning={pinning} onSelect={() => go(t.to)}>
                                        {t.label}
                                    </Item>
                                ))}
                            </Group>
                                </>
                            )}
                            <Group heading="Pages">
                                {pages.map((p) => (
                                    <Item key={p.to} value={`page ${p.label}`} tag="PAGE" pin={{ to: p.to, label: p.label, tag: 'PAGE' }} pinning={pinning} onSelect={() => go(p.to)}>
                                        {p.label}
                                    </Item>
                                ))}
                                <Item
                                    value="page walkthrough tour tutorial help"
                                    tag="HELP"
                                    onSelect={() => {
                                        onOpenChange(false);
                                        takeTour();
                                    }}
                                >
                                    Take the walkthrough
                                </Item>
                            </Group>
                            <Group heading="Quick reference">
                                <Item value="quick reference rules contents" tag="RULES" pin={{ to: referenceUrl(), label: 'Quick reference', tag: 'RULES' }} pinning={pinning} onSelect={() => go(referenceUrl())}>
                                    Quick reference
                                </Item>
                                {REFERENCE_LIST.filter((p) => !isHidden(pageAddon(p.slug))).map((p) => (
                                    <Item key={p.slug} value={`quick reference rules ${p.title} ${p.words}`} tag="RULES" pin={{ to: referenceUrl(p), label: p.title, tag: 'RULES' }} pinning={pinning} onSelect={() => go(referenceUrl(p))}>
                                        {p.title} quick reference
                                    </Item>
                                ))}
                            </Group>
                            <Group heading="Compendium">
                                <Item value="compendium items gear search everything" tag="BOOKS" pin={{ to: '/compendium', label: 'Compendium', tag: 'BOOKS' }} pinning={pinning} onSelect={() => go('/compendium')}>
                                    Compendium
                                </Item>
                                {COMPENDIUM_LIST.map((k) => (
                                    <Item key={k.kind} value={`compendium ${k.title} ${k.words}`} tag="BOOKS" pin={{ to: `/compendium/${k.kind}`, label: k.title, tag: 'BOOKS' }} pinning={pinning} onSelect={() => go(`/compendium/${k.kind}`)}>
                                        {k.title}
                                    </Item>
                                ))}
                            </Group>
                            <Group heading="Session">
                                {me.isOwner && (
                                    <Item
                                        value={me.playerView ? 'back to admin player view off' : 'view as a player player view on'}
                                        tag="VIEW"
                                        onSelect={() => {
                                            onOpenChange(false);
                                            playerView.mutate(!me.playerView);
                                        }}
                                    >
                                        {me.playerView ? 'Back to admin' : 'View as a player'}
                                    </Item>
                                )}
                                <Item value="log out sign out" tag="EXIT" onSelect={() => void logout()}>
                                    Log out
                                </Item>
                            </Group>
                        </Command.List>
                        <p className="hidden shrink-0 border-t-2 border-border px-4 py-1.5 text-xs text-muted-foreground sm:block">
                            enter opens · shift+enter pins it to <span className="text-foreground">00 navigation</span>
                        </p>
                    </Command>
                </D.Content>
            </D.Portal>
        </D.Root>
    );
}

function Group({ heading, children }: { heading: string; children: ReactNode }) {
    return (
        <Command.Group
            heading={heading}
            className="mb-2 [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:font-display [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:tracking-widest [&_[cmdk-group-heading]]:text-accent [&_[cmdk-group-heading]]:uppercase"
        >
            {children}
        </Command.Group>
    );
}

interface Pinning {
    isPinned: (to: string) => boolean;
    toggle: (pin: Pin) => void;
    register: (value: string, pin: Pin) => void;
}

function Item({
    value,
    keywords,
    tag,
    pin,
    pinning,
    onSelect,
    children,
}: {
    value: string;
    /** A record's name first, then what else finds it */
    keywords?: (string | null)[];
    tag: string;
    /** What pinning it to the Navigation page pins */
    pin?: Pin;
    pinning?: Pinning;
    onSelect: () => void;
    children: ReactNode;
}) {
    if (pin && pinning) pinning.register(value, pin);
    const pinned = !!pin && !!pinning?.isPinned(pin.to);
    return (
        <Command.Item
            value={value}
            keywords={keywords?.filter((k): k is string => !!k)}
            onSelect={onSelect}
            // One highlight, as in every menu (optionClass): the mouse moves the selection here too
            className="group flex cursor-pointer items-center gap-3 px-3 py-1.5 text-sm outline-none data-[selected=true]:bg-primary data-[selected=true]:text-primary-foreground"
        >
            <span className="min-w-0 flex-1 truncate">{children}</span>
            <span className="shrink-0 text-xs tracking-widest text-muted-foreground group-data-[selected=true]:text-primary-foreground/70">{tag}</span>
            {pin && pinning && (
                // Its own button: pressing it pins or unpins without opening the page
                <button
                    type="button"
                    aria-label={pinned ? `Unpin ${pin.label}` : `Pin ${pin.label} to Navigation`}
                    title={pinned ? 'Unpin' : 'Pin to Navigation'}
                    aria-pressed={pinned}
                    onPointerDown={(e) => e.preventDefault()}
                    onClick={(e) => {
                        e.stopPropagation();
                        pinning.toggle(pin);
                    }}
                    className={cn(
                        '-my-1 -mr-2 grid size-8 shrink-0 cursor-pointer place-items-center outline-none hover:text-foreground group-data-[selected=true]:hover:text-primary-foreground',
                        pinned ? 'text-primary group-data-[selected=true]:text-primary-foreground' : 'text-muted-foreground/60 group-data-[selected=true]:text-primary-foreground/70',
                    )}
                >
                    <PinIcon className={cn('size-4', pinned && 'fill-current')} />
                </button>
            )}
        </Command.Item>
    );
}
