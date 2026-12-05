import { Maximize2, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router';
import { chatPath, ChatIcon } from '@/components/chat';
import { Loading, Say } from '@/components/common';
import { Button } from '@/components/ui/button';
import { closeChatFlyout, useChatFlyout } from '@/lib/chat-flyout';
import { useChat } from '@/lib/api';
import { useMediaQuery } from '@/lib/media';
import { MiniChatView, OocToggle, SpeakingAs } from '@/pages/chat';

/** Pop-ups a chat opens outside its panel (menus, the emoji picker, dialogs) and toasts: clicks in them aren't clicks away. */
const LAYERS = '[data-radix-popper-content-wrapper], [role="dialog"], [role="alertdialog"], [data-sonner-toaster]';
/** One of them is open: a click away closes it first, not the chat. */
const layerOpen = () => !!document.querySelector('[data-radix-popper-content-wrapper], [role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]');

/**
 * Desktop: the chat picked in the side tab, in a panel that slides out to its left, so the page
 * stays up. One at a time. It closes on a click anywhere else, Escape, going to another page, or
 * picking it in the tab again. Not on the Messages page or All chats, which show chats themselves.
 * While it's open it counts as reading the chat.
 */
export function ChatFlyout() {
    const { pathname } = useLocation();
    const desktop = useMediaQuery('(min-width: 1280px)');
    const id = useChatFlyout();
    const shown = desktop && !!id && !pathname.startsWith('/messages') && !pathname.startsWith('/admin/chats');

    // Another page: the chat goes with the one it was opened on
    useEffect(() => closeChatFlyout(), [pathname]);

    if (!shown) return null;
    return <Panel id={id} />;
}

function Panel({ id }: { id: string }) {
    const { data: chat, isError } = useChat(id);
    const panel = useRef<HTMLElement>(null);
    const title = chat?.title ?? (isError ? 'Chat' : '...');

    useEffect(() => {
        const away = (e: PointerEvent) => {
            const target = e.target as Element | null;
            // The side tab handles its own clicks: another chat switches, the same one closes
            if (!target || panel.current?.contains(target) || target.closest('[data-chat-tab]') || target.closest(LAYERS) || layerOpen()) return;
            closeChatFlyout();
        };
        const escape = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !layerOpen()) closeChatFlyout();
        };
        document.addEventListener('pointerdown', away, true);
        document.addEventListener('keydown', escape);
        return () => {
            document.removeEventListener('pointerdown', away, true);
            document.removeEventListener('keydown', escape);
        };
    }, []);

    return (
        // Its right edge meets the side tab (13rem), centred on the same line
        <section
            ref={panel}
            aria-label={`Chat: ${title}`}
            className="cut-frame fixed top-[calc(50%-1.5rem)] right-52 z-30 flex h-[min(38rem,calc(100vh-8rem))] w-[26rem] -translate-y-1/2 flex-col bg-background [--cut:16px] [--frame:color-mix(in_oklab,var(--color-primary)_60%,transparent)]"
        >
            <div className="flex h-12 shrink-0 items-center gap-2 border-b-2 border-primary/40 pr-2 pl-4">
                {chat && <ChatIcon chat={chat} />}
                <span className="min-w-0 flex-1 truncate font-display text-sm tracking-wider text-primary">{title}</span>
                {chat && <SpeakingAs chat={chat} className="max-w-[45%]" />}
                <OocToggle />
                <Button asChild variant="ghost" size="icon">
                    <Link to={chatPath(chat ?? id)} aria-label={`Open ${title} on the Messages page`} title="Open on the Messages page">
                        <Maximize2 className="size-4" />
                    </Link>
                </Button>
                <Button variant="ghost" size="icon" aria-label={`Close ${title}`} title="Close (Esc)" onClick={closeChatFlyout}>
                    <X className="size-4" />
                </Button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col px-4 pb-3">
                {chat ? <MiniChatView key={chat.id} chat={chat} /> : isError ? <Say className="py-3">no such chat. it may have been closed to you.</Say> : <Loading>opening channel...</Loading>}
            </div>
        </section>
    );
}
