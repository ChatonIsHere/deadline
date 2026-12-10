import { canCreateCrew, canCreateGig } from '@shared/permissions';
import { useQuery } from '@tanstack/react-query';
import { Command } from 'cmdk';
import { Dialog as D } from 'radix-ui';
import { type ReactNode, useState } from 'react';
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

/** Records, as against pages: their values start with what they are */
const RECORD = /^(gig|runner|fixer|crew) /;
/** Lowercase words with anything but letters and numbers between them, padded with a space so ` ${word}` finds a word's start */
const words = (text: string) => ` ${text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;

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
    const change = (next: boolean) => {
        if (!next) setTyped('');
        onOpenChange(next);
    };

    const pages = [
        { to: '/gigs', label: 'Gigs' },
        { to: '/runners', label: 'Runners' },
        { to: '/fixers', label: 'Fixers' },
        { to: '/crews', label: 'Crews' },
        { to: '/net', label: 'NET Architectures' },
        { to: '/news', label: 'News' },
        { to: '/me', label: 'Me' },
        ...(me.isAdmin ? [{ to: '/admin/settings', label: 'Settings' }, { to: '/admin/library', label: 'Image library' }, { to: '/admin/availability', label: 'Player availability' }, { to: '/admin/costs', label: 'Living costs' }, { to: '/admin/downtime', label: 'Downtime activities' }, { to: '/admin/chats', label: 'All chats' }] : []),
        ...(canCreateGig(me) ? [{ to: '/gigs/new', label: 'New gig' }] : []),
        { to: '/runners/new', label: 'New runner' },
        ...(canCreateCrew(me) ? [{ to: '/crews/new', label: 'Register a crew' }] : []),
        ...(me.isAdmin ? [{ to: '/fixers/new', label: 'New NPC fixer' }, { to: '/news/new', label: 'New news story' }] : []),
    ];
    // Live gigs first, finished ones after
    const live = (s: string) => s === 'open' || s === 'closed' || s === 'pending' || s === 'draft';
    const sortedGigs = [...gigs].sort((a, b) => Number(live(b.status)) - Number(live(a.status)));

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
                    <Command loop filter={paletteMatch} className="flex max-h-[70vh] flex-col" style={phone && visible ? { maxHeight: visible.height - 32 } : undefined}>
                        <div className="flex items-center gap-2 border-b-2 border-border px-4">
                            <span className="font-display text-primary">&gt;</span>
                            <Command.Input autoFocus value={typed} onValueChange={setTyped} placeholder="jump to..." className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
                            <kbd className="hidden text-xs text-muted-foreground sm:block">esc</kbd>
                        </div>
                        <Command.List className="overflow-y-auto p-2">
                            <Command.Empty className="px-3 py-6 text-center text-sm text-muted-foreground">{!searching ? `// DEADLINE: type ${MIN_SEARCH} letters to search records.` : loading ? '// DEADLINE: pulling records...' : '// DEADLINE: no match on the wire.'}</Command.Empty>
                            {/* Records first once searching: someone typing a name wants them over the pages */}
                            {searching && (
                                <>
                            <Group heading="Gigs">
                                {sortedGigs.map((g) => (
                                    <Item key={g.id} value={`gig ${g.ref}`} keywords={[g.name, g.fixerName, g.location]} tag={g.status.toUpperCase()} onSelect={() => go(`/gigs/${g.ref}`)}>
                                        {g.name}
                                    </Item>
                                ))}
                            </Group>
                            <Group heading="Runners">
                                {runners.map((r) => (
                                    <Item key={r.id} value={`runner ${r.slug}`} keywords={[r.handle, r.role]} tag={r.role.toUpperCase()} onSelect={() => go(`/runners/${r.slug}`)}>
                                        {r.handle}
                                    </Item>
                                ))}
                            </Group>
                            <Group heading="Fixers">
                                {/* Player fixers without an alias are under Runners, with the same name */}
                                {fixers
                                    .filter((f) => !f.ownerId || f.fixerName !== f.handle)
                                    .map((f) => (
                                        <Item key={f.id} value={`fixer ${f.fixerSlug}`} keywords={[f.fixerName]} tag={f.ownerId ? 'FIXER' : 'NPC'} onSelect={() => go(`/fixers/${f.fixerSlug}`)}>
                                            {f.fixerName}
                                        </Item>
                                    ))}
                            </Group>
                            <Group heading="Crews">
                                {crews.map((c) => (
                                    <Item key={c.id} value={`crew ${c.slug}`} keywords={[c.name]} tag="CREW" onSelect={() => go(`/crews/${c.slug}`)}>
                                        {c.name}
                                    </Item>
                                ))}
                            </Group>
                                </>
                            )}
                            <Group heading="Pages">
                                {pages.map((p) => (
                                    <Item key={p.to} value={`page ${p.label}`} tag="PAGE" onSelect={() => go(p.to)}>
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
                                <Item value="quick reference rules contents" tag="RULES" onSelect={() => go(referenceUrl())}>
                                    Quick reference
                                </Item>
                                {REFERENCE_LIST.filter((p) => !isHidden(pageAddon(p.slug))).map((p) => (
                                    <Item key={p.slug} value={`quick reference rules ${p.title} ${p.words}`} tag="RULES" onSelect={() => go(referenceUrl(p))}>
                                        {p.title} quick reference
                                    </Item>
                                ))}
                            </Group>
                            <Group heading="Compendium">
                                <Item value="compendium items gear search everything" tag="BOOKS" onSelect={() => go('/compendium')}>
                                    Compendium
                                </Item>
                                {COMPENDIUM_LIST.map((k) => (
                                    <Item key={k.kind} value={`compendium ${k.title} ${k.words}`} tag="BOOKS" onSelect={() => go(`/compendium/${k.kind}`)}>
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

function Item({ value, keywords, tag, onSelect, children }: { value: string; /** A record's name first, then what else finds it */ keywords?: (string | null)[]; tag: string; onSelect: () => void; children: ReactNode }) {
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
        </Command.Item>
    );
}
