import type { ChatKind } from '@shared/schemas';
import { useState } from 'react';
import { Outlet, useMatch } from 'react-router';
import { AdminTabs } from '@/components/admin-tabs';
import { PageFrame } from '@/components/page-nav';
import { Loading, Say } from '@/components/common';
import { Input } from '@/components/ui/input';
import { useAllChats, useUser } from '@/lib/api';
import { useMediaQuery } from '@/lib/media';
import { cn } from '@/lib/utils';
import { ChatRow } from '@/pages/messages';

type Filter = 'all' | ChatKind | 'archived';

const FILTERS: { value: Filter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'direct', label: 'Direct' },
    { value: 'group', label: 'Groups' },
    { value: 'crew', label: 'Crews' },
    { value: 'gig', label: 'Gigs' },
    { value: 'archived', label: 'Archived' },
];

/**
 * Admins: every chat on the board, players' own included, to read. Opening one doesn't add it
 * to their Messages or count as unread, and players can't tell. Like Messages, the open one
 * sits beside the list on desktop; phones show one or the other.
 */
export function AllChatsPage() {
    const me = useUser();
    const open = useMatch('/admin/chats/:id');
    const desktop = useMediaQuery('(min-width: 1280px)');
    const [filter, setFilter] = useState<Filter>('all');
    const [search, setSearch] = useState('');
    const live = useAllChats();
    const archived = useAllChats(filter === 'archived');
    if (!me.isAdmin) return <Say>admins only.</Say>;

    const chats = (filter === 'archived' ? archived.data?.filter((c) => c.archived) : live.data) ?? [];
    const term = search.trim().toLowerCase();
    const shown = chats.filter((c) => {
        if (filter !== 'all' && filter !== 'archived' && c.kind !== filter) return false;
        return !term || c.title.toLowerCase().includes(term) || c.members.some((m) => m.handle.toLowerCase().includes(term));
    });

    const list = (
        <div className="flex min-h-0 flex-col gap-3">
            <Say>every chat on the board, players' own too. reading one doesn't tell anyone.</Say>
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name or character" aria-label="Search chats" />
            <div className="flex flex-wrap gap-1">
                {FILTERS.map((f) => (
                    <button
                        key={f.value}
                        type="button"
                        aria-pressed={filter === f.value}
                        onClick={() => setFilter(f.value)}
                        className={cn('cut cursor-pointer px-2 py-1 pointer-coarse:min-h-8 font-display text-xs tracking-wider uppercase [--cut:5px]', filter === f.value ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground hover:text-foreground')}
                    >
                        {f.label}
                    </button>
                ))}
            </div>
            {(filter === 'archived' ? archived : live).isPending ? (
                <Loading>opening channels...</Loading>
            ) : shown.length ? (
                <ul className="-mx-1 min-h-0 flex-1 space-y-1 overflow-y-auto px-1">
                    {shown.map((c) => (
                        <li key={c.id}>
                            <ChatRow chat={c} active={open?.params.id === c.id} to={`/admin/chats/${c.id}`} />
                        </li>
                    ))}
                </ul>
            ) : (
                <Say>nothing here.</Say>
            )}
        </div>
    );

    if (!desktop)
        return open ? (
            <Outlet />
        ) : (
            <PageFrame nav={<AdminTabs />}>{list}</PageFrame>
        );
    return (
        <div className="flex h-[calc(100dvh-7.5rem)] min-h-[28rem] flex-col gap-5">
            <AdminTabs />
            <div className="grid min-h-0 flex-1 grid-cols-[18rem_minmax(0,1fr)] gap-6 3xl:grid-cols-[22rem_minmax(0,1fr)]">
                {list}
                <div className="min-h-0 min-w-0">{open ? <Outlet /> : <Say className="pt-12 text-center">pick a chat to read.</Say>}</div>
            </div>
        </div>
    );
}
