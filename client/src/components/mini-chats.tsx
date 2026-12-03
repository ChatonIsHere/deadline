import { ChevronDown, ChevronUp, Maximize2, X } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { chatPath, ChatIcon, UnreadBadge } from '@/components/chat';
import { Loading, Say } from '@/components/common';
import { Button } from '@/components/ui/button';
import { useChat, useChats } from '@/lib/api';
import { useMediaQuery } from '@/lib/media';
import { closeMiniChat, type MiniChat, toggleMiniChat, useMiniChats } from '@/lib/mini-chats';
import { cn } from '@/lib/utils';
import { MiniChatView } from '@/pages/chat';

/**
 * Desktop: chats opened from the side tab, in small windows along the bottom of the screen,
 * left of the tab and above the prompt bar, so a page stays up while you talk. Each folds down
 * to its title bar, opens on the Messages page, or closes. Not on the Messages page or All chats,
 * which show chats themselves. An open, unfolded window counts as reading it.
 */
export function MiniChats() {
    const { pathname } = useLocation();
    const desktop = useMediaQuery('(min-width: 1280px)');
    const open = useMiniChats();
    if (!desktop || !open.length || pathname.startsWith('/messages') || pathname.startsWith('/admin/chats')) return null;
    return (
        // Clear of the side tab (13rem) and the prompt bar (3rem); the newest nearest the tab
        <div className="pointer-events-none fixed right-[14rem] bottom-[3.75rem] z-30 flex items-end gap-3">
            {[...open].reverse().map((c) => (
                <MiniWindow key={c.id} mini={c} />
            ))}
        </div>
    );
}

function MiniWindow({ mini }: { mini: MiniChat }) {
    const { data: chat, isError } = useChat(mini.id);
    // The list has the live unread count
    const unread = useChats().data?.find((c) => c.id === mini.id)?.unread ?? 0;
    const title = chat?.title ?? (isError ? 'Chat' : '...');

    return (
        <section aria-label={`Chat: ${title}`} className="cut-frame pointer-events-auto flex w-80 flex-col bg-background [--cut:12px] [--frame:color-mix(in_oklab,var(--color-primary)_60%,transparent)]">
            <div className="flex h-10 shrink-0 items-center gap-1 border-b-2 border-primary/40 pr-1 pl-3">
                <button type="button" className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left" onClick={() => toggleMiniChat(mini.id)} aria-expanded={!mini.min} title={mini.min ? 'Open it up' : 'Fold it down'}>
                    {chat && <ChatIcon chat={chat} className="size-5" />}
                    <span className={cn('min-w-0 flex-1 truncate font-display text-sm tracking-wider', unread ? 'text-foreground' : 'text-primary')}>{title}</span>
                    {mini.min && <UnreadBadge count={unread} />}
                </button>
                <Button variant="ghost" size="icon" className="size-7" aria-label={mini.min ? `Open ${title}` : `Fold ${title} down`} title={mini.min ? 'Open it up' : 'Fold it down'} onClick={() => toggleMiniChat(mini.id)}>
                    {mini.min ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                </Button>
                <Button asChild variant="ghost" size="icon" className="size-7">
                    <Link to={chatPath(mini.id)} aria-label={`Open ${title} on the Messages page`} title="Open on the Messages page">
                        <Maximize2 className="size-3.5" />
                    </Link>
                </Button>
                <Button variant="ghost" size="icon" className="size-7" aria-label={`Close ${title}`} title="Close" onClick={() => closeMiniChat(mini.id)}>
                    <X className="size-4" />
                </Button>
            </div>
            {!mini.min && (
                <div className="flex h-[30rem] max-h-[calc(100vh-9rem)] min-h-0 flex-col px-3 pb-2">
                    {chat ? <MiniChatView key={chat.id} chat={chat} /> : isError ? <Say className="py-3">no such chat. it may have been closed to you.</Say> : <Loading>opening channel...</Loading>}
                </div>
            )}
        </section>
    );
}
