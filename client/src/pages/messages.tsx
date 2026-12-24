import type { ChatKind, ChatSummary } from '@shared/schemas';
import { useQueryClient } from '@tanstack/react-query';
import { ArchiveRestore, Bell, MessageSquarePlus, X } from 'lucide-react';
import { toast } from 'sonner';
import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { byCharacter, ChatIcon, chatPath, firstName, KIND_LABEL, NewChatDialog, UnreadBadge } from '@/components/chat';
import { Loading, Say } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { api, useChats, useUser } from '@/lib/api';
import { useMediaQuery } from '@/lib/media';
import { cn } from '@/lib/utils';

type Filter = 'all' | ChatKind | 'watching' | 'archived' | 'closed';

/** "14:02" today, "Mon" this week, "3 Nov" before that. */
export function shortTime(ms: number) {
    const d = new Date(ms);
    const now = new Date();
    if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (now.getTime() - ms < 6 * 86_400_000) return d.toLocaleDateString([], { weekday: 'short' });
    return d.toLocaleDateString([], { day: 'numeric', month: 'short' });
}

/**
 * Every chat, newest first, and the open one beside the list on desktop. Phones show one or
 * the other. Admins also see gig chats they only oversee, under Watching.
 */
export function MessagesPage() {
    const me = useUser();
    const { pathname } = useLocation();
    const open = pathname.replace(/\/+$/, '') !== '/messages';
    const desktop = useMediaQuery('(min-width: 1280px)');
    const [filter, setFilter] = useState<Filter>('all');
    const [newChat, setNewChat] = useState(false);
    const live = useChats();
    const archived = useChats(filter === 'archived');
    const closed = useChats(false, filter === 'closed');
    const chats = (filter === 'archived' ? archived.data?.filter((c) => c.archived) : filter === 'closed' ? closed.data?.filter((c) => c.closed) : live.data) ?? [];
    const shown = chats.filter((c) => {
        if (filter === 'archived' || filter === 'closed') return true;
        if (filter === 'watching') return c.watching;
        if (c.watching) return false;
        return filter === 'all' || c.kind === filter;
    });
    const groups = byCharacter(shown, me.id);
    const filters: { value: Filter; label: string }[] = [
        { value: 'all', label: 'All' },
        { value: 'direct', label: 'Direct' },
        { value: 'group', label: 'Groups' },
        { value: 'crew', label: 'Crews' },
        { value: 'gig', label: 'Gigs' },
        ...(me.isAdmin ? [{ value: 'watching' as const, label: 'Watching' }] : []),
        { value: 'archived', label: 'Archived' },
        { value: 'closed', label: 'Closed' },
    ];

    const list = (
        <div className="flex min-h-0 flex-col gap-3" data-tour="chats">
            <div className="flex items-end gap-2">
                <div className="flex-1">
                    <p className="text-xs tracking-widest text-muted-foreground">// COMMS</p>
                    <h1 className="text-2xl text-primary">Messages</h1>
                </div>
                <Button size="sm" onClick={() => setNewChat(true)}>
                    <MessageSquarePlus className="size-4" /> New chat
                </Button>
            </div>
            <label htmlFor="chat-filter" className="sr-only">
                Show
            </label>
            <Select id="chat-filter" value={filter} onChange={(v) => setFilter(v as Filter)} options={filters} />
            {live.isPending ? (
                <Loading>opening channels...</Loading>
            ) : shown.length ? (
                // Under each of your characters, like the side tab: the one with the newest chat first
                <div className="-mx-1 min-h-0 flex-1 space-y-4 overflow-y-auto px-1">
                    {groups.map(([who, list]) => (
                        <section key={who} className="space-y-1">
                            {(who || groups.length > 1) && <p className="truncate pb-1 text-xs tracking-widest text-muted-foreground">// {who ? firstName(who) : 'OTHERS'}</p>}
                            <ul className="space-y-1">
                                {list.map((c) => (
                                    <li key={c.id}>
                                        <ChatRow chat={c} active={pathname === c.path || pathname === chatPath(c.id)} closable />
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ))}
                </div>
            ) : (
                <Say>{filter === 'all' ? 'no chats yet. message someone from their page, or start one here.' : filter === 'closed' ? "nothing closed. close a direct or group chat to tidy it away until someone says something." : 'nothing here.'}</Say>
            )}
            <NewChatDialog open={newChat} onOpenChange={setNewChat} />
        </div>
    );

    if (!desktop) return open ? <Outlet /> : list;
    return (
        <div className="grid h-[calc(100dvh-7.5rem)] min-h-[28rem] grid-cols-[18rem_minmax(0,1fr)] gap-6 3xl:grid-cols-[22rem_minmax(0,1fr)]">
            {list}
            <div className="min-h-0 min-w-0">{open ? <Outlet /> : <Say className="pt-12 text-center">pick a chat, or start one.</Say>}</div>
        </div>
    );
}

export function ChatRow({
    chat,
    active,
    to = chatPath(chat),
    closable,
    onOpen,
}: {
    chat: ChatSummary;
    active: boolean;
    to?: string;
    /** Shows close (or reopen) for direct and group chats */
    closable?: boolean;
    /** Opens it where the list is (the sidebar), in place of going to it */
    onOpen?: () => void;
}) {
    const className = cn(
        'cut-frame flex items-center gap-3 p-2.5 [--cut:8px] hover:[--frame:var(--color-primary)]',
        onOpen && 'w-full cursor-pointer text-left outline-none focus-visible:[--frame:var(--color-accent)]',
        active && '[--fill:color-mix(in_oklab,var(--color-primary)_15%,var(--color-card))] [--frame:var(--color-primary)]',
    );
    const inner = (
        <>
            <ChatIcon chat={chat} className={cn('size-10 text-base', chat.archived && 'opacity-60 grayscale')} />
            <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                    <span className={cn('min-w-0 flex-1 truncate', chat.unread ? 'font-semibold text-foreground' : 'text-foreground/90')}>{chat.title}</span>
                    {chat.notify && <Bell className="size-3 shrink-0 text-accent" aria-label="Notifications on" />}
                    {chat.last && <span className="shrink-0 text-xs text-muted-foreground">{shortTime(chat.last.at)}</span>}
                </span>
                <span className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
                        {chat.last ? `${chat.last.handle}: ${chat.last.body}` : <span className="tracking-wider uppercase">{KIND_LABEL[chat.kind]} · no messages</span>}
                    </span>
                    <UnreadBadge count={chat.unread} />
                </span>
            </span>
        </>
    );
    const row = onOpen ? (
        <button type="button" onClick={onOpen} className={className}>
            {inner}
        </button>
    ) : (
        <Link to={to} className={className}>
            {inner}
        </Link>
    );
    if (!closable || (chat.kind !== 'direct' && chat.kind !== 'group' && !chat.visiting) || chat.overseen) return row;
    return (
        <div className="group relative">
            {row}
            <CloseButton chat={chat} />
        </div>
    );
}

/** Closes a chat (off the list until someone says something), or reopens a closed one. */
function CloseButton({ chat }: { chat: ChatSummary }) {
    const queryClient = useQueryClient();
    const toggle = async () => {
        try {
            await api(`/api/chats/${chat.id}/closed`, 'PUT', { on: !chat.closed });
            await queryClient.invalidateQueries({ queryKey: ['chats'] });
            toast.success(chat.visiting ? "you've left. it's still in All chats." : chat.closed ? 'chat reopened.' : "chat closed. it's back when someone says something.");
        } catch (err) {
            toast.error((err as Error).message);
        }
    };
    return (
        <button
            type="button"
            onClick={() => void toggle()}
            title={chat.visiting ? 'Leave chat' : chat.closed ? 'Reopen' : 'Close chat'}
            aria-label={chat.closed ? `Reopen ${chat.title}` : `${chat.visiting ? 'Leave' : 'Close'} ${chat.title}`}
            className={cn(
                'absolute top-1 right-1 grid size-6 pointer-coarse:size-8 cursor-pointer place-items-center bg-card text-muted-foreground hover:text-foreground focus-visible:flex',
                chat.closed ? 'flex' : 'hidden group-focus-within:grid group-hover:grid',
            )}
        >
            {chat.closed ? <ArchiveRestore className="size-3.5" /> : <X className="size-3.5" />}
        </button>
    );
}
