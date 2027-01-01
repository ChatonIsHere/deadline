import { type ChatEmoji, type ChatSticker, decodeText, encodeText, oocText, stickerUrl } from '@shared/chat-text';
import type { ChatGif, ChatMessageView, ChatRunner, ChatSummary, TypingEvent } from '@shared/schemas';
import { MAX_BANK_NOTE, MAX_CHAT_CARDS, MAX_CHAT_IMAGES, MAX_CHAT_NAME, MAX_MESSAGE } from '@shared/schemas';
import { fileName, MAX_CHAT_FILES } from '@shared/files';
import { isUuid } from '@shared/slug';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, ArchiveRestore, ArrowLeft, Banknote, Bell, Film, HandCoins, BellOff, ImagePlus, Link2, type LucideIcon, MessageSquareDashed, MessageSquareText, Paperclip, Pencil, Plus, RotateCw, SendHorizontal, Smile, Trash2, Users, X } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import { createContext, type KeyboardEvent, memo, type ReactNode, type RefObject, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { ChatIcon, DeadlineMark, KIND_LABEL } from '@/components/chat';
import { AttachedCards, MessageBody, profilePath, MoneyCard, NoticeCard, Stickers, TransferCard, useHandleOf } from '@/components/chat-body';
import { ExpressionPicker, GifPicker, type Suggestion, SuggestionList, useSuggestions } from '@/components/chat-compose';
import { ChatFiles, FilePicker, type PickedFile } from '@/components/files/chat-files';
import { CardPicker, type PickedCard, RequestCard, RequestMoneyDialog, SendMoneyDialog } from '@/components/chat-extras';
import { PurchaseCard } from '@/components/fixer-buying';
import { ConfirmButton, ConfirmDialog, DiscordIcon, Loading, Say } from '@/components/common';
import { squareCut } from '@/components/picture';
import { RunnerAvatar } from '@/components/runner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { CharCount, fieldClass, Input, Label, Textarea } from '@/components/ui/input';
import { MoreMenu } from '@/components/ui/menu';
import { optionClass, panelClass, Select } from '@/components/ui/select';
import { TagInput } from '@/components/ui/tag-input';
import { api, artPreviewUrl, artUrl, uploadImage, useChat, useChatCharacters, useChatExpressions, useChatMessages, usePrefs, useUser } from '@/lib/api';
import { sendTyping, upsertMessage, useLiveEvent, useViewing } from '@/lib/live';
import { isTouchKeyboard, useMediaQuery, usePhone, useTouchKeyboard, useVisualViewport } from '@/lib/media';
import { useOffline } from '@/lib/offline';
import { inPanel } from '@/lib/panel';
import { discard, type QueuedMessage, retry, sendMessage, useQueued } from '@/lib/outbox';
import { enablePush, needsHomeScreen, pushState } from '@/lib/push';
import { isOldOoc, setShowOoc, useMinute, useShowOoc } from '@/lib/ooc';
import { overlineClass } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { shortTime } from '@/pages/messages';

/** Messages from the same character this close together sit under one name. */
const GROUP_MS = 5 * 60_000;
const TYPING_SEND_MS = 3000;
const TYPING_SHOW_MS = 5000;


/** Whether the page is on screen (not a background tab or a locked phone). */
function useVisible() {
    const [visible, setVisible] = useState(() => document.visibilityState === 'visible');
    useEffect(() => {
        const update = () => setVisible(document.visibilityState === 'visible');
        document.addEventListener('visibilitychange', update);
        return () => document.removeEventListener('visibilitychange', update);
    }, []);
    return visible;
}

/**
 * One chat. On phones it fills the space between the prompt bar and the channel bar (and sits
 * above the keyboard when it's up); on desktop it's the right-hand side of the Messages page.
 */
export function ChatPage({ back = '/messages' }: { back?: string }) {
    const params = useParams();
    // /messages/<readable address> (see ChatSummary.path) or an ID: /admin/chats/<id>, old links, notifications
    const at = params.id ?? params['*'] ?? '';
    const byId = isUuid(at);
    const found = useQuery({ queryKey: ['chats', 'at', at], queryFn: () => api<ChatSummary>(`/api/chats/find?path=${encodeURIComponent(at)}`), enabled: !!at && !byId, retry: false });
    const id = byId ? at : found.data?.id;
    const { data: chat, isError: missing } = useChat(id);
    const isError = missing || found.isError;
    const navigate = useNavigate();
    const { pathname } = useLocation();
    // On the Messages page, the readable address in place of an ID (or an old name)
    useEffect(() => {
        if (chat && pathname.startsWith('/messages/') && pathname !== chat.path) void navigate(chat.path, { replace: true });
    }, [chat, pathname, navigate]);
    const desktop = useMediaQuery('(min-width: 1280px)');
    const box = useVisualViewport();
    const keyboard = box ? Math.max(0, window.innerHeight - box.height - box.offsetTop) : 0;

    const frame = (children: ReactNode) =>
        desktop ? (
            <div className="flex h-full min-h-0 flex-col">{children}</div>
        ) : (
            <div
                className="fixed inset-x-0 top-12 bottom-16 z-20 flex flex-col bg-background px-3 pt-3 md:px-6"
                // Above the keyboard, which covers the page without shrinking it
                style={keyboard > 80 ? { bottom: keyboard, top: 48 + (box?.offsetTop ?? 0) } : undefined}
            >
                {children}
            </div>
        );

    if (isError) return frame(<Say>no such chat.</Say>);
    if (!chat || !id) return frame(<Loading>opening channel...</Loading>);
    return frame(<ChatView key={chat.id} chat={chat} back={back} />);
}

/** A chat in the panel beside the side tab: no header of its own (the panel has one), and the composer's extras in its + menu, as on phones. */
const Compact = createContext(false);

/** One chat in the panel beside the side tab (see ChatFlyout): the same as on the Messages page, made to fit. */
export function MiniChatView({ chat }: { chat: ChatSummary }) {
    return (
        <Compact.Provider value>
            <ChatView chat={chat} back="/messages" />
        </Compact.Provider>
    );
}

function ChatView({ chat, back }: { chat: ChatSummary; back: string }) {
    const compact = useContext(Compact);
    const me = useUser();
    const visible = useVisible();
    const queryClient = useQueryClient();
    const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isPending } = useChatMessages(chat.id, chat.overseen);
    const messages = useMemo(() => (data ? [...data.pages].reverse().flatMap((p) => p.messages) : []), [data]);
    const byId = useMemo(() => new Map(chat.members.map((m) => [m.id, m])), [chat.members]);
    // Stable, so a message that hasn't changed doesn't render again
    const onChange = useCallback((next: ChatMessageView) => upsertMessage(queryClient, next), [queryClient]);
    // Up in an empty message box edits your last message; when that's done the box has the focus again
    const composer = useRef<HTMLTextAreaElement>(null);
    const [editLast, setEditLast] = useState<{ id: string; at: number } | null>(null);
    const onEditDone = useCallback(() => composer.current?.focus(), []);

    // This chat's open: no notifications for it, and it's read
    useViewing(chat.id, visible);
    useEffect(() => {
        if (visible && chat.unread > 0) void api(`/api/chats/${chat.id}/read`, 'POST').catch(() => undefined);
    }, [chat.id, chat.unread, visible]);

    // Scrolling: start at the newest, follow new ones while you're at the bottom, and keep your place when older ones load in above
    const scroller = useRef<HTMLDivElement>(null);
    const atBottom = useRef(true);
    const before = useRef<number | null>(null);
    const firstId = messages[0]?.id;
    const lastId = messages.at(-1)?.id;
    useLayoutEffect(() => {
        const el = scroller.current;
        if (!el) return;
        if (before.current !== null) {
            el.scrollTop += el.scrollHeight - before.current;
            before.current = null;
        }
    }, [firstId]);
    const queued = useQueued(chat.id);
    useLayoutEffect(() => {
        const el = scroller.current;
        if (el && (atBottom.current || messages.at(-1)?.sentBy === me.id)) el.scrollTop = el.scrollHeight;
    }, [lastId]); // eslint-disable-line react-hooks/exhaustive-deps
    // Still at the newest when the room or what's in it changes size: the keyboard opening, a picture loading in
    useEffect(() => {
        const el = scroller.current;
        if (!el) return;
        const sizes = new ResizeObserver(() => {
            if (atBottom.current) el.scrollTop = el.scrollHeight;
        });
        sizes.observe(el);
        for (const child of el.children) sizes.observe(child);
        return () => sizes.disconnect();
    }, []);
    // A message queued offline goes at the bottom, and you wrote it: show it
    useLayoutEffect(() => {
        const el = scroller.current;
        if (el && queued.length) el.scrollTop = el.scrollHeight;
    }, [queued.length]);
    const loadOlder = () => {
        before.current = scroller.current?.scrollHeight ?? null;
        void fetchNextPage();
    };

    // OOC messages over a day old are tucked away, a line for each run of them, unless you've asked to see them
    const showOoc = useShowOoc();
    const now = useMinute();
    const shown = useMemo(() => {
        const rows: ({ kind: 'message'; message: ChatMessageView } | { kind: 'tucked'; first: string; count: number })[] = [];
        for (const m of messages) {
            if (showOoc || !isOldOoc(m, now)) {
                rows.push({ kind: 'message', message: m });
                continue;
            }
            const last = rows.at(-1);
            if (last?.kind === 'tucked') last.count++;
            else rows.push({ kind: 'tucked', first: m.id, count: 1 });
        }
        return rows;
    }, [messages, showOoc, now]);

    return (
        <>
            {!compact && <ChatHeader chat={chat} back={back} />}
            <div
                ref={scroller}
                onScroll={(e) => {
                    const el = e.currentTarget;
                    atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
                    if (el.scrollTop < 40 && hasNextPage && !isFetchingNextPage) loadOlder();
                }}
                className="min-h-0 flex-1 overflow-y-auto py-3 pr-1"
            >
                {hasNextPage && (
                    <div className="pb-3 text-center">
                        <Button variant="ghost" size="sm" disabled={isFetchingNextPage} onClick={loadOlder}>
                            {isFetchingNextPage ? 'Loading...' : 'Older messages'}
                        </Button>
                    </div>
                )}
                {isPending && <Loading>decrypting...</Loading>}
                {!isPending && !messages.length && <Say className="text-center">no messages yet. say something.</Say>}
                <ol className="chat-log space-y-0.5">
                    {shown.map((row, i) => {
                        if (row.kind === 'tucked') {
                            return (
                                <li key={`tucked-${row.first}`}>
                                    <div className="my-1 flex items-center gap-2 px-1 text-xs text-muted-foreground">
                                        <span className="h-px flex-1 border-t border-dashed border-border" />
                                        {row.count} OOC message{row.count === 1 ? '' : 's'} tucked away
                                        <Button type="button" variant="ghost" size="sm" onClick={() => setShowOoc(true)}>
                                            Show
                                        </Button>
                                        <span className="h-px flex-1 border-t border-dashed border-border" />
                                    </div>
                                </li>
                            );
                        }
                        const m = row.message;
                        const above = shown[i - 1];
                        const prev = above?.kind === 'message' ? above.message : undefined;
                        const grouped = !!prev && prev.runner.id === m.runner.id && prev.ooc === m.ooc && (!m.ooc || prev.sentBy === m.sentBy) && m.createdAt - prev.createdAt < GROUP_MS;
                        const newDay = !prev || new Date(prev.createdAt).toDateString() !== new Date(m.createdAt).toDateString();
                        return (
                            <li key={m.id}>
                                {newDay && <DayLine at={m.createdAt} />}
                                <Message message={m} runner={byId.get(m.runner.id)} grouped={grouped && !newDay} chat={chat} onChange={onChange} editNow={editLast?.id === m.id ? editLast.at : undefined} onEditDone={onEditDone} />
                            </li>
                        );
                    })}
                </ol>
                <Queued messages={queued} chat={chat} />
            </div>
            <TypingLine chatId={chat.id} lastRunner={messages.at(-1)?.runner.id} count={messages.length} />
            {chat.overseen && <Say className="border-t-2 border-primary/40 py-3">admin view: the players' own chat. they can't see you here{chat.readOnly ? '.' : ' until you write, as yourself.'}</Say>}
            {chat.overseen && chat.readOnly ? null : chat.readOnly ? (
                <Say className="border-t-2 border-primary/40 py-3">
                    {chat.kind === 'system'
                        ? "DEADLINE doesn't take replies."
                        : chat.archived
                          ? 'this chat is archived. it stays here to read.'
                          : chat.speakable.length
                            ? 'nobody else here can answer.'
                            : 'read-only: none of your characters can speak here.'}
                </Say>
            ) : chat.speakable.length || me.isAdmin ? (
                // Admins can talk in any chat, as themselves when there's nobody in it for them to play
                <Composer
                    chat={chat}
                    box={composer}
                    onEditLast={() => {
                        const last = [...shown].reverse().find((r) => r.kind === 'message' && r.message.sentBy === me.id && !r.message.deleted && !r.message.system);
                        if (last?.kind !== 'message') return false;
                        setEditLast({ id: last.message.id, at: Date.now() });
                        return true;
                    }}
                />
            ) : (
                <Say className="border-t-2 border-primary/40 py-3">you're watching this one. none of your characters are in it.</Say>
            )}
        </>
    );
}

/**
 * Who's typing, under the messages. It keeps its own state and its once-a-second tidy, so
 * someone typing doesn't render the whole chat again.
 */
function TypingLine({ chatId, lastRunner, count }: { chatId: string; lastRunner?: string; count: number }) {
    const [typing, setTyping] = useState<Record<string, { handle: string; until: number }>>({});
    useLiveEvent<TypingEvent>('typing', (t) => {
        if (t.chatId !== chatId) return;
        setTyping((now) => ({ ...now, [t.runnerId]: { handle: t.handle, until: Date.now() + TYPING_SHOW_MS } }));
    });
    // Whoever just said something has stopped typing
    useEffect(() => {
        if (lastRunner) setTyping(({ [lastRunner]: _, ...rest }) => rest);
    }, [lastRunner, count]);
    const any = Object.keys(typing).length > 0;
    useEffect(() => {
        if (!any) return;
        const timer = setInterval(() => setTyping((now) => {
            const left = Object.entries(now).filter(([, t]) => t.until > Date.now());
            return left.length === Object.keys(now).length ? now : Object.fromEntries(left);
        }), 1000);
        return () => clearInterval(timer);
    }, [any]);
    const names = Object.values(typing)
        .filter((t) => t.until > Date.now())
        .map((t) => t.handle);
    return (
        <p className="h-5 truncate text-xs text-accent" aria-live="polite">
            {names.length ? `${names.join(', ')} ${names.length === 1 ? 'is' : 'are'} typing...` : ''}
        </p>
    );
}

/** Messages on their way out (lib/outbox.ts): dimmed, saying whether they're sending, waiting for the link, or turned down. */
function Queued({ messages, chat }: { messages: QueuedMessage[]; chat: ChatSummary }) {
    const me = useUser();
    const queryClient = useQueryClient();
    const offline = useOffline();
    if (!messages.length) return null;
    return (
        <ol className="mt-2 space-y-1" aria-label="Queued messages">
            {messages.map((m) => {
                const runner = chat.members.find((r) => r.id === m.payload.asRunnerId);
                return (
                    <li key={m.id} className={cn('flex gap-3 border-l-2 px-1 py-1 pl-2', m.error ? 'border-destructive' : offline ? 'enter border-accent/60 text-muted-foreground' : 'border-transparent text-muted-foreground')}>
                        <div className="w-9 shrink-0">{runner && <RunnerAvatar runner={runner} className="size-9" />}</div>
                        <div className="min-w-0 flex-1">
                            <p className="flex flex-wrap items-baseline gap-x-2">
                                <span className="font-display font-semibold text-primary">{runner?.handle ?? 'You'}</span>
                                {m.error ? (
                                    <span className="text-xs tracking-wider text-destructive uppercase">not sent: {m.error}</span>
                                ) : offline ? (
                                    <span className="text-xs tracking-wider text-accent uppercase">
                                        queued<span className="blink">_</span> sends when the link is back
                                    </span>
                                ) : (
                                    <span className="text-xs tracking-wider text-muted-foreground uppercase">
                                        sending<span className="blink">_</span>
                                    </span>
                                )}
                            </p>
                            {m.payload.body && <MessageBody body={m.payload.body} members={chat.members} />}
                            <Stickers stickers={m.stickers} />
                            {(m.cardLabels.length > 0 || m.payload.imageIds.length > 0) && (
                                <p className="text-xs text-muted-foreground">
                                    {[...m.cardLabels, m.payload.imageIds.length && `${m.payload.imageIds.length} picture${m.payload.imageIds.length === 1 ? '' : 's'}`].filter(Boolean).join(' · ')}
                                </p>
                            )}
                        </div>
                        <div className="flex shrink-0 items-start gap-1">
                            {m.error && (
                                <Button variant="ghost" size="icon-sm" aria-label="Try again" title="Try again" onClick={() => retry(m.id, queryClient, me.id)}>
                                    <RotateCw className="size-3.5" />
                                </Button>
                            )}
                            <Button variant="ghost" size="icon-sm" aria-label="Don't send" title="Don't send" onClick={() => discard(m.id)}>
                                <X className="size-3.5" />
                            </Button>
                        </div>
                    </li>
                );
            })}
        </ol>
    );
}

function DayLine({ at }: { at: number }) {
    return (
        <div className={cn('my-3 flex items-center gap-3', overlineClass)}>
            <span className="h-px flex-1 bg-border" />
            {new Date(at).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short', year: new Date(at).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' })}
            <span className="h-px flex-1 bg-border" />
        </div>
    );
}

/** The chat's name and picture, who's in it, and its switches. */
function ChatHeader({ chat, back }: { chat: ChatSummary; back: string }) {
    const [people, setPeople] = useState(false);
    const where = chat.crewId ? `/crews/${chat.crewId}` : chat.gigId ? `/gigs/${chat.gigId}` : null;
    const handles = chat.members.map((m) => m.handle).join(', ');
    // Phones: there's no room for the name beside everything, so who you are goes under it and the switches in a menu
    const phone = usePhone();
    const oocShown = useShowOoc();
    const notify = useNotifyToggle(chat);
    const close = useCloseToggle(chat, back);
    const canNotify = !chat.archived && !chat.overseen;
    const canClose = (chat.kind === 'direct' || chat.kind === 'group' || chat.kind === 'system' || chat.visiting) && !chat.overseen;
    return (
        <div className="flex shrink-0 items-center gap-3 border-b-2 border-primary/40 pb-3">
            <Link to={back} className="-m-2 grid size-9 shrink-0 place-items-center text-muted-foreground hover:text-foreground xl:hidden" aria-label="All messages">
                <ArrowLeft className="size-5" />
            </Link>
            <ChatIcon chat={chat} className={cn('size-10 text-base', chat.archived && 'opacity-60 grayscale')} />
            <div className="min-w-0 flex-1">
                <h1 className="truncate font-display text-lg text-primary">{where ? <Link to={where} className="hover:underline">{chat.title}</Link> : chat.title}</h1>
                <p className="truncate text-xs text-muted-foreground">
                    <span className="tracking-wider uppercase">{KIND_LABEL[chat.kind]}</span>
                    {chat.archived && <Badge variant="muted" className="ml-2">archived</Badge>}
                    {handles && ` · ${handles}`}
                </p>
                {phone && <SpeakingAs chat={chat} className="mt-1 max-w-full" />}
            </div>
            <div className="flex shrink-0 items-center gap-1">
                {!phone && (
                    <>
                        <SpeakingAs chat={chat} className="mr-1 max-w-40" />
                        <OocToggle />
                        {canNotify && (
                            <Button variant="ghost" size="icon" disabled={notify.busy} onClick={() => void notify.toggle()} title={chat.notify ? 'Notifications on' : 'Notify me'} aria-label={chat.notify ? 'Turn notifications off' : 'Turn notifications on'} aria-pressed={chat.notify}>
                                {chat.notify ? <Bell className="size-4 text-accent" /> : <BellOff className="size-4" />}
                            </Button>
                        )}
                    </>
                )}
                {!phone && chat.discordUrl && (
                    <Button asChild variant="ghost" size="icon" title="Open in Discord" aria-label="Open in Discord">
                        <a href={chat.discordUrl} target="_blank" rel="noreferrer">
                            <DiscordIcon />
                        </a>
                    </Button>
                )}
                {chat.kind !== 'system' && (
                    <Button variant="ghost" size="icon" title="Who's here" aria-label="Who's here" onClick={() => setPeople(true)}>
                        <Users className="size-4" />
                    </Button>
                )}
                {!phone && canClose && (
                    <Button variant="ghost" size="icon" onClick={() => void close()} title={chat.closed ? 'Reopen' : 'Close chat'} aria-label={chat.closed ? 'Reopen chat' : 'Close chat'}>
                        {chat.closed ? <ArchiveRestore className="size-4" /> : <Archive className="size-4" />}
                    </Button>
                )}
                {phone && (
                    <MoreMenu
                        size="icon"
                        label="More for this chat"
                        items={[
                            canNotify && { key: 'notify', label: chat.notify ? 'Turn notifications off' : 'Turn notifications on', disabled: notify.busy, onSelect: () => void notify.toggle() },
                            { key: 'ooc', label: oocShown ? 'Tuck away old OOC' : 'Show old OOC', hint: 'out of character messages over a day old', onSelect: () => setShowOoc(!oocShown) },
                            !!chat.discordUrl && { key: 'discord', label: 'Open in Discord', onSelect: () => void window.open(chat.discordUrl!, '_blank', 'noreferrer') },
                            canClose && { key: 'close', label: chat.closed ? 'Reopen chat' : 'Close chat', hint: chat.closed ? undefined : 'off your list until someone says something', onSelect: () => void close() },
                        ]}
                    />
                )}
            </div>
            <PeopleDialog chat={chat} open={people} onOpenChange={setPeople} />
        </div>
    );
}

/** Shows or tucks away OOC messages more than a day old, in every chat (this device). */
export function OocToggle({ className }: { className?: string }) {
    const on = useShowOoc();
    return (
        <Button
            variant="ghost"
            size="icon"
            className={className}
            onClick={() => setShowOoc(!on)}
            title={on ? 'Tuck away OOC messages over a day old' : 'Show OOC messages over a day old'}
            aria-label={on ? 'Tuck away old OOC messages' : 'Show old OOC messages'}
            aria-pressed={on}
        >
            {on ? <MessageSquareText className="size-4" /> : <MessageSquareDashed className="size-4" />}
        </Button>
    );
}

/** Closes the chat: off your list until someone says something, or you reopen it from Closed. */
function useCloseToggle(chat: ChatSummary, back: string) {
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    return async () => {
        try {
            await api(`/api/chats/${chat.id}/closed`, 'PUT', { on: !chat.closed });
            await queryClient.invalidateQueries({ queryKey: ['chats'] });
            toast.success(chat.visiting ? "you've left. it's still in All chats." : chat.closed ? 'chat reopened.' : "chat closed. it's back when someone says something.");
            if (!chat.closed) void navigate(back);
        } catch (err) {
            toast.error((err as Error).message);
        }
    };
}

/** The bell: push notifications for this chat. The first time, the browser asks. */
function useNotifyToggle(chat: ChatSummary) {
    const queryClient = useQueryClient();
    const [busy, setBusy] = useState(false);
    const toggle = async () => {
        setBusy(true);
        try {
            if (!chat.notify) {
                let state = await pushState();
                if (state === 'ask') state = await enablePush();
                if (state !== 'on') {
                    toast.error(
                        state === 'off'
                            ? "push notifications aren't set up on this server."
                            : state === 'blocked'
                              ? 'notifications are blocked for this site. allow them in your browser settings.'
                              : needsHomeScreen()
                                ? 'add Deadline to your Home Screen (Share, then Add to Home Screen), then turn this on from there.'
                                : "this browser can't do push notifications.",
                    );
                    return;
                }
            }
            await api(`/api/chats/${chat.id}/notify`, 'PUT', { on: !chat.notify });
            await queryClient.invalidateQueries({ queryKey: ['chats'] });
            toast.success(chat.notify ? 'notifications off for this chat.' : "notifications on. you'll hear about new messages here.");
        } catch (err) {
            toast.error((err as Error).message);
        } finally {
            setBusy(false);
        }
    };
    return { busy, toggle };
}

/** Who's in the chat. Groups can be renamed, added to and left from here. */
function PeopleDialog({ chat, open, onOpenChange }: { chat: ChatSummary; open: boolean; onOpenChange: (open: boolean) => void }) {
    const me = useUser();
    const queryClient = useQueryClient();
    const { data: others } = useChatCharacters('to');
    const [name, setName] = useState(chat.name ?? '');
    const [adding, setAdding] = useState('');
    useEffect(() => setName(chat.name ?? ''), [chat.name, open]);
    const isGroup = chat.kind === 'group';
    const canChange = isGroup && chat.speakable.length > 0;
    const refresh = () => queryClient.invalidateQueries({ queryKey: ['chats'] });
    const run = async (fn: () => Promise<unknown>, done: string) => {
        try {
            await fn();
            await refresh();
            toast.success(done);
        } catch (err) {
            toast.error((err as Error).message);
        }
    };
    const memberIds = new Set(chat.members.map((m) => m.id));
    const addable = (others ?? []).filter((r) => !memberIds.has(r.id));

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg">
                <DialogTitle>{chat.title}</DialogTitle>
                <DialogDescription>
                    {chat.kind === 'system'
                        ? "notices from DEADLINE itself, like a fixer's cut, for all your characters. it doesn't take replies."
                        : chat.kind === 'crew'
                        ? "the crew's chat. it follows the roster."
                        : chat.kind === 'gig'
                          ? "the gig's chat: its runners and fixer, from when the gig starts. it's archived when the gig is done."
                          : chat.kind === 'direct'
                            ? 'just the two of you.'
                            : 'a group chat. anyone in it can rename it or bring someone in.'}
                </DialogDescription>
                {canChange && (
                    <form
                        className="mt-4 flex items-end gap-2"
                        onSubmit={(e) => {
                            e.preventDefault();
                            void run(() => api(`/api/chats/${chat.id}`, 'PATCH', { name: name.trim() || null }), 'renamed.');
                        }}
                    >
                        <div className="flex-1">
                            <Label htmlFor="chat-rename">Name</Label>
                            <Input id="chat-rename" value={name} maxLength={MAX_CHAT_NAME} onChange={(e) => setName(e.target.value)} placeholder="No name: the aliases" />
                        </div>
                        <Button type="submit" variant="outline" disabled={(name.trim() || null) === chat.name}>
                            Save
                        </Button>
                    </form>
                )}
                <ul className="mt-4 max-h-72 space-y-2 overflow-y-auto">
                    {chat.members.map((m) => {
                        const mine = m.ownerId === me.id || (me.isAdmin && m.isNpc);
                        return (
                            <li key={m.id} className="flex items-center gap-3">
                                <Link to={profilePath(m)} className="-mx-2 flex min-w-0 flex-1 items-center gap-3 px-2 py-1 outline-none hover:bg-muted focus-visible:bg-muted focus-visible:shadow-[inset_0_0_0_2px_var(--color-accent)]" onClick={() => onOpenChange(false)}>
                                    <RunnerAvatar runner={m} className={cn('size-8', m.status !== 'active' && 'opacity-60 grayscale')} />
                                    <span className="truncate">{m.handle}</span>
                                </Link>
                                {m.isNpc && <Badge variant="muted">npc</Badge>}
                                {m.status !== 'active' && <Badge variant="muted">{m.status}</Badge>}
                                {isGroup && mine && (
                                    <ConfirmButton
                                        size="sm"
                                        label="Leave"
                                        title={`Take ${m.handle} out?`}
                                        description="They won't see this chat any more. Someone in it can bring them back."
                                        onConfirm={() => void run(() => api(`/api/chats/${chat.id}/members/${m.id}`, 'DELETE'), `${m.handle} left.`)}
                                    />
                                )}
                            </li>
                        );
                    })}
                </ul>
                {canChange && (
                    <div className="mt-4 flex items-end gap-2">
                        <div className="flex-1">
                            <Label htmlFor="chat-add">Bring someone in</Label>
                            <TagInput
                                id="chat-add"
                                single
                                value={adding ? [adding] : []}
                                onChange={(keys) => setAdding(keys[0] ?? '')}
                                placeholder="Start typing a name or @handle"
                                options={addable.map((r) => ({ key: r.id, label: r.handle, handle: r.slug, kind: r.isNpc ? 'npc' : 'runner', icon: <RunnerAvatar runner={r} className="size-4" /> }))}
                            />
                        </div>
                        <Button
                            variant="outline"
                            disabled={!adding}
                            onClick={() =>
                                void run(async () => {
                                    await api(`/api/chats/${chat.id}/members`, 'POST', { runnerId: adding });
                                    setAdding('');
                                }, 'added.')
                            }
                        >
                            Add
                        </Button>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}

/** A GIF in a message, at its own shape, no wider than a picture. */
function GifImage({ gif }: { gif: ChatGif }) {
    return <img src={gif.url} alt={gif.title} title={gif.title} loading="lazy" width={gif.width} height={gif.height} className="cut mt-1 h-auto max-h-64 w-auto max-w-[min(20rem,100%)] object-contain [--cut:8px]" />;
}

/** A player's Discord picture (or their initial), for out-of-character messages. */
function PlayerAvatar({ player }: { player: { name: string; avatar: string | null } }) {
    return player.avatar ? (
        <img src={player.avatar} alt="" loading="lazy" decoding="async" className={cn(squareCut, 'size-9 object-cover')} />
    ) : (
        <span className={cn(squareCut, 'grid size-9 place-items-center bg-muted font-display text-sm text-muted-foreground not-italic')}>{player.name.slice(0, 1).toUpperCase()}</span>
    );
}

/** One message, under its character's name and picture unless it follows on from theirs. Memoised: a new message, a typing line or the minute ticking over doesn't render every other one again. */
const Message = memo(function Message({
    message: m,
    runner,
    grouped,
    chat,
    onChange,
    editNow,
    onEditDone,
}: {
    message: ChatMessageView;
    runner?: ChatRunner;
    grouped: boolean;
    chat: ChatSummary;
    onChange: (m: ChatMessageView) => void;
    /** Set (to when) to start editing it from the keyboard: Up in the empty message box */
    editNow?: number;
    onEditDone?: () => void;
}) {
    const me = useUser();
    const handleOf = useHandleOf(chat.members);
    const { data: expressions } = useChatExpressions();
    const [editing, setEditing] = useState(false);
    // As it would be typed: "@Handle" and ":name:"
    const typed = () => decodeText(m.body, handleOf);
    const [draft, setDraft] = useState(typed);
    const [note, setNote] = useState(m.transfer?.note ?? '');
    const mine = m.sentBy === me.id;
    const canEdit = mine && !m.deleted && !chat.readOnly;
    // Money that's been sent stays on the record
    const canDelete = (mine || me.isAdmin) && !m.deleted && !m.transfer && m.request?.status !== 'paid' && m.purchase?.status !== 'paid';
    // A message with nothing but money or cards can have no words
    const wordsOptional = !!m.transfer || !!m.money || !!m.notice || !!m.request || !!m.purchase || m.cards.length > 0 || m.imageIds.length > 0 || m.stickers.length > 0 || !!m.gif;
    const canSave = (!!draft.trim() || wordsOptional) && (!m.transfer || !!note.trim());
    // Every word taken out of a message that's only words: saving it is deleting it (after asking)
    const emptyDeletes = canDelete && !draft.trim() && !wordsOptional;
    const [confirmDelete, setConfirmDelete] = useState(false);
    const who = runner ?? { ...m.runner, fixerSlug: null };
    const startEditing = () => {
        setDraft(typed());
        setNote(m.transfer?.note ?? '');
        setEditing(true);
    };
    useEffect(() => {
        if (editNow && canEdit) startEditing();
    }, [editNow]); // eslint-disable-line react-hooks/exhaustive-deps
    // Back to the message box, on a keyboard (on a phone it would bring up the keyboard)
    const finish = () => {
        setEditing(false);
        if (!isTouchKeyboard()) onEditDone?.();
    };

    const save = async () => {
        try {
            onChange(
                await api<ChatMessageView>(`/api/chats/${chat.id}/messages/${m.id}`, 'PATCH', {
                    body: encodeText(draft.trim(), chat.members, expressions?.emojis),
                    ...(m.transfer && { note: note.trim() }),
                }),
            );
            finish();
        } catch (err) {
            toast.error((err as Error).message);
        }
    };
    const remove = async () => {
        try {
            onChange(await api<ChatMessageView>(`/api/chats/${chat.id}/messages/${m.id}`, 'DELETE'));
            if (editing) finish();
        } catch (err) {
            toast.error((err as Error).message);
        }
    };

    return (
        <div className={cn('group relative flex gap-3 px-1 hover:bg-muted/40', grouped ? 'py-0.5' : 'mt-2 pt-1.5 pb-0.5', m.ooc && 'text-muted-foreground italic')}>
            <div className="w-9 shrink-0">
                {!grouped &&
                    (m.system ? (
                        <DeadlineMark className="size-9" />
                    ) : m.player ? (
                        // Out of character: the player, not the character
                        <PlayerAvatar player={m.player} />
                    ) : (
                        // The name beside it is the same link: this one's skipped by keyboards and screen readers
                        <Link to={profilePath(who)} tabIndex={-1} aria-hidden>
                            <RunnerAvatar runner={m.runner} className="size-9" />
                        </Link>
                    ))}
            </div>
            <div className="min-w-0 flex-1">
                {!grouped && (
                    <p className="flex items-baseline gap-2">
                        {m.system ? (
                            <span className="font-display font-semibold text-primary">{m.runner.handle}</span>
                        ) : m.player ? (
                            <span className={cn('font-display font-semibold not-italic', mine ? 'text-primary' : 'text-accent')} title={`${m.player.name}, out of character${m.runner.slug ? ` (playing ${m.runner.handle})` : ''}`}>
                                {m.player.name}
                            </span>
                        ) : (
                            <Link to={profilePath(who)} className={cn('font-display font-semibold hover:underline', mine ? 'text-primary' : 'text-accent')}>
                                {m.runner.handle}
                            </Link>
                        )}
                        {m.ooc && (
                            <Badge variant="muted" title="Out of character: the player talking. Tucked away after a day.">
                                OOC
                            </Badge>
                        )}
                        <span className="text-xs text-muted-foreground" title={new Date(m.createdAt).toLocaleString()}>
                            {shortTime(m.createdAt)}
                        </span>
                    </p>
                )}
                {editing ? (
                    <div className="space-y-2 py-1">
                        <Textarea
                            aria-label="Edit message"
                            value={draft}
                            maxLength={MAX_MESSAGE}
                            autoFocus
                            onChange={(e) => setDraft(e.target.value)}
                            onKeyDown={(e) => {
                                // A phone's Enter is a new line: Save is the button
                                if (e.key === 'Enter' && !e.shiftKey && !isTouchKeyboard()) {
                                    e.preventDefault();
                                    if (emptyDeletes) setConfirmDelete(true);
                                    else if (canSave) void save();
                                } else if (e.key === 'Escape') finish();
                            }}
                            className="min-h-16"
                        />
                        {m.transfer && <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={MAX_BANK_NOTE} aria-label="What the money was for" placeholder="What it's for" />}
                        <div className="flex justify-end gap-2">
                            <Button size="sm" variant="ghost" onClick={finish}>
                                Cancel
                            </Button>
                            {emptyDeletes ? (
                                <Button size="sm" variant="danger" onClick={() => setConfirmDelete(true)}>
                                    Delete
                                </Button>
                            ) : (
                                <Button size="sm" disabled={!canSave} onClick={() => void save()}>
                                    Save
                                </Button>
                            )}
                        </div>
                        <ConfirmDialog
                            open={confirmDelete}
                            onOpenChange={setConfirmDelete}
                            title="Delete this message?"
                            description="Everyone in the chat sees that a message was deleted."
                            onConfirm={() => void remove()}
                            focusConfirm
                        />
                    </div>
                ) : m.deleted ? (
                    <>
                        <p className="text-sm text-muted-foreground italic">message deleted</p>
                        {m.transfer && <TransferCard transfer={m.transfer} members={chat.members} />}
                    </>
                ) : (
                    <>
                        {m.transfer && <TransferCard transfer={m.transfer} members={chat.members} />}
                        {m.money && <MoneyCard money={m.money} />}
                        {m.notice && <NoticeCard notice={m.notice} />}
                        {m.request && <RequestCard request={m.request} asker={m.runner.handle} askedBy={m.sentBy} onChange={onChange} />}
                        {m.purchase && <PurchaseCard purchase={m.purchase} buyer={m.runner.handle} askedBy={m.sentBy} onChange={onChange} />}
                        <MessageBody body={m.body} members={chat.members} after={m.editedAt && <span className="ml-1 text-2xs tracking-wider text-muted-foreground uppercase">(edited)</span>} />
                        <Stickers stickers={m.stickers} />
                        {m.gif && <GifImage gif={m.gif} />}
                        <AttachedCards cards={m.cards} />
                        <ChatFiles chatId={chat.id} files={m.files} />
                        {m.imageIds.length > 0 && (
                            <div className="mt-1 flex flex-wrap gap-2">
                                {m.imageIds.map((id) => (
                                    <a key={id} href={artUrl(id)} target="_blank" rel="noreferrer">
                                        <img src={artPreviewUrl(id)} alt="" loading="lazy" className="cut max-h-64 max-w-[min(20rem,100%)] object-contain [--cut:8px]" />
                                    </a>
                                ))}
                            </div>
                        )}
                    </>
                )}
            </div>
            {!editing && (canEdit || canDelete) && (
                // See-through, not hidden, until pointed at: the keyboard can still reach them. Nothing to press by accident meanwhile
                <div className="pointer-events-none absolute top-0 right-1 flex gap-1 opacity-0 group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100">
                    {canEdit && (
                        <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label="Edit"
                            title="Edit"
                            onClick={startEditing}
                        >
                            <Pencil className="size-3.5" />
                        </Button>
                    )}
                    {canDelete && (
                        <ConfirmButton
                            size="icon-sm"
                            aria-label="Delete message"
                            label={<Trash2 />}
                            title="Delete this message?"
                            description="It goes here and on Discord. Everyone sees that a message was deleted."
                            onConfirm={() => void remove()}
                        />
                    )}
                </div>
            )}
        </div>
    );
});

interface ComposerAction {
    label: string;
    icon: LucideIcon;
    run: () => void;
    disabled?: boolean;
    /** It opens something over the composer: focus mustn't jump back to the + and close it */
    keepFocus?: boolean;
}

/** The composer's extras on phones: a + that opens them as a menu, upwards. */
function ComposerMenu({ actions }: { actions: ComposerAction[] }) {
    const next = useRef<ComposerAction | null>(null);
    return (
        <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
                <Button variant="ghost" size="icon" aria-label="Attach and more" title="Attach and more" className="data-[state=open]:bg-muted data-[state=open]:text-primary">
                    <Plus className="size-4 transition-transform duration-150 in-data-[state=open]:rotate-45" />
                </Button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
                <DropdownMenu.Content
                    side="top"
                    align="start"
                    sideOffset={6}
                    collisionPadding={8}
                    className="z-50 min-w-52"
                    onCloseAutoFocus={(e) => {
                        const picked = next.current;
                        next.current = null;
                        if (!picked) return;
                        if (picked.keepFocus) e.preventDefault();
                        // After the menu has gone, so it doesn't take what opens with it
                        setTimeout(picked.run);
                    }}
                >
                    <div className={panelClass}>
                        {actions.map((a) => (
                            <DropdownMenu.Item key={a.label} disabled={a.disabled} onSelect={() => (next.current = a)} className={cn(optionClass, 'gap-3 py-2.5 data-disabled:cursor-default data-disabled:opacity-40')}>
                                <a.icon className="size-4" />
                                {a.label}
                            </DropdownMenu.Item>
                        ))}
                    </div>
                </DropdownMenu.Content>
            </DropdownMenu.Portal>
        </DropdownMenu.Root>
    );
}

/** Who's speaking in each chat, remembered on this device: the header's picker and the composer share it. */
const speakingListeners = new Set<() => void>();
const onSpeaking = (listener: () => void) => {
    speakingListeners.add(listener);
    return () => void speakingListeners.delete(listener);
};

/** The characters you can speak as in a chat, which one is speaking, and picking another. */
export function useSpeakingAs(chat: ChatSummary) {
    const key = `chat-as:${chat.id}`;
    const saved = useSyncExternalStore(onSpeaking, () => localStorage.getItem(key));
    const options = chat.speakable.map((id) => chat.members.find((m) => m.id === id)).filter((m): m is ChatRunner => !!m);
    const speaking = saved && chat.speakable.includes(saved) ? saved : (chat.speakable[0] ?? '');
    const pick = (runnerId: string) => {
        localStorage.setItem(key, runnerId);
        speakingListeners.forEach((l) => l());
    };
    return { options, speaking, pick };
}

/**
 * "as Cass" in a chat's header (the panel's, the Messages page's), for players with more than one
 * character, in any kind of chat. With more than one of theirs who can speak there, it's a picker,
 * and the composer speaks as whoever's picked.
 */
export function SpeakingAs({ chat, className }: { chat: ChatSummary; className?: string }) {
    const me = useUser();
    const { data: mine } = useChatCharacters('as');
    const { options, speaking, pick } = useSpeakingAs(chat);
    if (options.length > 1) {
        return (
            <span className={cn('flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground', className)}>
                as
                <Select aria-label="Speak as" value={speaking} onChange={pick} className="h-7 w-auto min-w-28 text-xs" options={options.map((o) => ({ value: o.id, label: o.handle, hint: o.ownerId === me.id ? undefined : 'GM' }))} />
            </span>
        );
    }
    // One of theirs here: named only when they've others it could have been
    const names = options.length ? options.map((o) => o.handle) : chat.as;
    if (!names.length || (mine && mine.length < 2 && !chat.as.length)) return null;
    return (
        <span className={cn('min-w-0 shrink-0 truncate text-xs text-muted-foreground', className)} title={`You're ${names.join(', ')} here`}>
            as <span className="text-primary/80">{names.join(', ')}</span>
        </span>
    );
}

/** Lines the message box grows to before it scrolls */
const MAX_LINES = 6;

/**
 * Where you type. Enter sends, Shift+Enter is a new line; on a touch screen's keyboard Enter is a new line and the button sends. With more than one character you
 * can speak as here, the one speaking is picked in the chat's header (and remembered for this chat). An
 * admin with none to speak as talks as themselves, always out of character: no files or money.
 */
function Composer({ chat, box, onEditLast }: { chat: ChatSummary; box: RefObject<HTMLTextAreaElement | null>; onEditLast: () => boolean }) {
    const me = useUser();
    const touch = useTouchKeyboard();
    const queryClient = useQueryClient();
    const { options, speaking } = useSpeakingAs(chat);
    // What's typed and not sent is kept for this tab's session, so clicking away from the side panel (or another page) doesn't lose it
    const draftKey = `chat-draft:${chat.id}`;
    const [body, setBody] = useState(() => sessionStorage.getItem(draftKey) ?? '');
    useEffect(() => {
        try {
            if (body) sessionStorage.setItem(draftKey, body);
            else sessionStorage.removeItem(draftKey);
        } catch {
            // Storage full or blocked: the draft just isn't kept
        }
    }, [draftKey, body]);
    // The next message only: the player talking, out of character. "((like this))" or "/ooc like this" does it too.
    const [oocNext, setOoc] = useState(false);
    const ooc = oocNext || !speaking;
    const typedOoc = oocText(body);
    const [images, setImages] = useState<{ id: string; preview: string }[]>([]);
    const [sticker, setSticker] = useState<ChatSticker | null>(null);
    const [gif, setGif] = useState<ChatGif | null>(null);
    const [gifPicking, setGifPicking] = useState(false);
    const [cards, setCards] = useState<PickedCard[]>([]);
    const [picking, setPicking] = useState(false);
    const [files, setFiles] = useState<PickedFile[]>([]);
    const [filing, setFiling] = useState(false);
    const [paying, setPaying] = useState(false);
    const [asking, setAsking] = useState(false);
    const [uploading, setUploading] = useState(0);
    const { data: expressions } = useChatExpressions();
    // "@", ":" and "#" suggestions for what's typed at the caret
    const [caret, setCaret] = useState(0);
    const [active, setActive] = useState(0);
    const [dismissed, setDismissed] = useState<number | null>(null);
    const { at, items } = useSuggestions(body, caret, chat.members, dismissed);
    useEffect(() => setActive(0), [at?.start, at?.query]);

    /** Puts text in place of `from` to the caret, and the caret after it. */
    const insert = (text: string, from = caret) => {
        const next = body.slice(0, from) + text + body.slice(caret);
        setBody(next.slice(0, MAX_MESSAGE));
        const to = from + text.length;
        setCaret(to);
        requestAnimationFrame(() => {
            box.current?.focus();
            box.current?.setSelectionRange(to, to);
        });
    };
    const pickSuggestion = (s: Suggestion) => {
        if (at) insert(s.insert, at.start);
    };
    const lastTyping = useRef(0);
    const file = useRef<HTMLInputElement>(null);

    // The box grows with what's typed, up to MAX_LINES, then scrolls
    const sized = useRef(false);
    const growing = useRef<Animation | null>(null);
    useLayoutEffect(() => {
        const el = box.current;
        const row = el?.parentElement;
        if (!el || !row) return;
        const from = el.offsetHeight;
        // Measuring takes the box down to a line. The row keeps its height meanwhile, or the messages above would move.
        row.style.minHeight = `${row.offsetHeight}px`;
        growing.current?.cancel();
        el.style.height = 'auto';
        const css = getComputedStyle(el);
        const border = el.offsetHeight - el.clientHeight;
        const most = parseFloat(css.lineHeight) * MAX_LINES + parseFloat(css.paddingTop) + parseFloat(css.paddingBottom);
        const fits = el.scrollHeight <= most;
        el.style.height = `${(fits ? el.scrollHeight : most) + border}px`;
        el.style.overflowY = fits ? 'hidden' : 'auto';
        const to = el.offsetHeight;
        // A draft that was already there just shows
        if (sized.current && from !== to && !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
            growing.current = el.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: 120, easing: 'ease-out' });
        row.style.minHeight = '';
        sized.current = true;
    }, [body, box]);


    const attach = async (files: FileList | null) => {
        const list = [...(files ?? [])].slice(0, MAX_CHAT_IMAGES - images.length);
        for (const f of list) {
            setUploading((n) => n + 1);
            try {
                const id = await uploadImage(f, { kind: 'art' });
                setImages((now) => [...now, { id, preview: URL.createObjectURL(f) }]);
            } catch (err) {
                toast.error((err as Error).message);
            } finally {
                setUploading((n) => n - 1);
            }
        }
        if (file.current) file.current.value = '';
    };

    /** Shows at once and goes in the background, or when the link is back (lib/outbox.ts). */
    const send = () => {
        const text = body.trim();
        if (((typedOoc ?? text) === '' && !images.length && !sticker && !cards.length && !files.length && !gif) || uploading) return;
        sendMessage(queryClient, {
            userId: me.id,
            chatId: chat.id,
            payload: {
                asRunnerId: speaking || null,
                body: encodeText(typedOoc ?? text, chat.members, expressions?.emojis),
                ooc: ooc || typedOoc !== null,
                imageIds: images.map((i) => i.id),
                stickerIds: sticker ? [sticker.id] : [],
                cards: cards.map(({ kind, id }) => ({ kind, id })),
                files: files.map(({ id, link, draft }) => (draft ? { file: draft } : { id, link })),
                gifId: gif?.id ?? null,
            },
            stickers: sticker ? [sticker] : [],
            cardLabels: [...cards.map((c) => `${c.kind}: ${c.label}`), ...files.map((f) => `${f.link ? 'link' : 'file'}: ${fileName(f)}`), ...(gif ? ['GIF'] : [])],
        });
        setBody('');
        setOoc(false);
        setImages([]);
        setSticker(null);
        setGif(null);
        setCards([]);
        setFiles([]);
        setDismissed(null);
        box.current?.focus();
    };

    const compact = useContext(Compact);
    const phone = usePhone() || compact;
    const [expressing, setExpressing] = useState(false);
    const hasExpressions = !!(expressions?.emojis.length || expressions?.stickers.length);
    // The GIF keyboard: for players who turned it on (Me page), once an admin has added a GIPHY key
    const gifsOn = !!usePrefs().data?.gifs && !!expressions?.gifs;
    const canAttach = images.length + uploading < MAX_CHAT_IMAGES;
    const canCard = cards.length < MAX_CHAT_CARDS;
    const canFile = !!speaking && files.length < MAX_CHAT_FILES;
    // Money can be asked for of the other character in a direct chat, or of the crew in its chat. Not from the sidebar, which only sends words, records and expressions
    const canAsk = !inPanel && !!speaking && (chat.kind === 'direct' || chat.kind === 'crew');
    const onEmoji = (e: ChatEmoji) => insert(`${body && !/\s$/.test(body.slice(0, caret)) ? ' ' : ''}:${e.name}: `);
    const onSticker = (s: ChatSticker) => {
        setSticker(s);
        box.current?.focus();
    };

    const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
        if (items.length && !e.nativeEvent.isComposing) {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                setActive((i) => (i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length);
                return;
            }
            if ((e.key === 'Enter' && !e.shiftKey) || e.key === 'Tab') {
                e.preventDefault();
                pickSuggestion(items[active] ?? items[0]);
                return;
            }
            if (e.key === 'Escape') {
                e.preventDefault();
                setDismissed(at?.start ?? null);
                return;
            }
        }
        // Up with nothing typed: edit your last message
        if (e.key === 'ArrowUp' && !body && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey && !e.nativeEvent.isComposing && onEditLast()) {
            e.preventDefault();
            return;
        }
        // On a phone or tablet's on-screen keyboard Enter is a new line, and the button sends
        if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && !touch) {
            e.preventDefault();
            send();
        }
    };

    return (
        <div className="shrink-0 space-y-2 border-t-2 border-primary/40 pt-3 pb-3">
            {(cards.length > 0 || files.length > 0) && (
                <div className="flex flex-wrap gap-2">
                    {files.map((f) => (
                        <span key={f.id} className="cut inline-flex max-w-full items-center gap-2 bg-muted py-1 pr-1 pl-2 text-xs [--cut:4px]">
                            <span className="tracking-widest text-muted-foreground uppercase">{f.draft ? 'new' : f.link ? 'link' : 'copy'}</span>
                            <span className="min-w-0 truncate text-primary">{fileName(f)}</span>
                            <button type="button" aria-label={`Remove ${fileName(f)}`} onClick={() => setFiles((now) => now.filter((x) => x !== f))} className="grid size-5 shrink-0 cursor-pointer pointer-coarse:size-8 place-items-center hover:bg-destructive hover:text-destructive-foreground">
                                <X className="size-3" />
                            </button>
                        </span>
                    ))}
                    {cards.map((c) => (
                        <span key={`${c.kind}:${c.id}`} className="cut inline-flex items-center gap-2 bg-muted py-1 pr-1 pl-2 text-xs [--cut:4px]">
                            <span className="tracking-widest text-muted-foreground uppercase">{c.kind}</span>
                            <span className="text-primary">{c.label}</span>
                            <button type="button" aria-label={`Remove ${c.label}`} onClick={() => setCards((now) => now.filter((x) => x !== c))} className="grid size-5 cursor-pointer pointer-coarse:size-8 place-items-center hover:bg-destructive hover:text-destructive-foreground">
                                <X className="size-3" />
                            </button>
                        </span>
                    ))}
                </div>
            )}
            {(images.length > 0 || uploading > 0 || sticker || gif) && (
                <div className="flex flex-wrap gap-2">
                    {gif && (
                        <span className="relative">
                            <img src={gif.url} alt={gif.title} title={gif.title} loading="lazy" decoding="async" className="h-16 w-auto max-w-32 object-contain" />
                            <button
                                type="button"
                                aria-label="Remove GIF"
                                onClick={() => setGif(null)}
                                className="absolute -top-1 -right-1 grid size-5 cursor-pointer pointer-coarse:size-8 place-items-center bg-destructive text-destructive-foreground"
                            >
                                <X className="size-3" />
                            </button>
                        </span>
                    )}
                    {sticker && (
                        <span className="relative">
                            {stickerUrl(sticker) ? (
                                <img src={stickerUrl(sticker)!} alt={sticker.name} title={sticker.name} loading="lazy" decoding="async" className="size-16 object-contain" />
                            ) : (
                                <span className="cut grid size-16 place-items-center bg-muted p-1 text-center text-xs [--cut:6px]">{sticker.name}</span>
                            )}
                            <button
                                type="button"
                                aria-label="Remove sticker"
                                onClick={() => setSticker(null)}
                                className="absolute -top-1 -right-1 grid size-5 cursor-pointer pointer-coarse:size-8 place-items-center bg-destructive text-destructive-foreground"
                            >
                                <X className="size-3" />
                            </button>
                        </span>
                    )}
                    {images.map((img) => (
                        <span key={img.id} className="relative">
                            <img src={img.preview} alt="" className="cut size-16 object-cover [--cut:6px]" />
                            <button
                                type="button"
                                aria-label="Remove picture"
                                onClick={() => setImages((now) => now.filter((i) => i.id !== img.id))}
                                className="absolute -top-1 -right-1 grid size-5 cursor-pointer pointer-coarse:size-8 place-items-center bg-destructive text-destructive-foreground"
                            >
                                <X className="size-3" />
                            </button>
                        </span>
                    ))}
                    {uploading > 0 && <span className="cut grid size-16 place-items-center bg-muted text-xs text-muted-foreground [--cut:6px]">uploading</span>}
                </div>
            )}
            <div className="relative flex items-end gap-2">
                <SuggestionList items={items} active={active} onPick={pickSuggestion} onHover={setActive} />
                <input ref={file} type="file" accept="image/*" multiple hidden onChange={(e) => void attach(e.target.files)} />
                {phone ? (
                    // Phones: one + opening a menu upwards, so the box keeps its width
                    <ExpressionPicker
                        open={expressing}
                        onOpenChange={setExpressing}
                        onEmoji={onEmoji}
                        onSticker={onSticker}
                        anchor={
                            <span className="mb-0.5 shrink-0">
                                <ComposerMenu
                                    actions={[
                                        ...(inPanel ? [] : [{ label: 'Pictures', icon: ImagePlus, disabled: !canAttach, run: () => file.current?.click() }]),
                                        { label: 'Attach record', icon: Link2, disabled: !canCard, run: () => setPicking(true) },
                                        ...(speaking && !inPanel ? [{ label: 'Send a file', icon: Paperclip, disabled: !canFile, run: () => setFiling(true) }] : []),
                                        ...(chat.kind === 'direct' && speaking && !inPanel ? [{ label: 'Send eb', icon: Banknote, run: () => setPaying(true) }] : []),
                                        ...(canAsk ? [{ label: 'Ask for eb', icon: HandCoins, disabled: ooc, run: () => setAsking(true) }] : []),
                                        ...(hasExpressions ? [{ label: 'Emoji and stickers', icon: Smile, run: () => setExpressing(true), keepFocus: true }] : []),
                                        ...(gifsOn ? [{ label: 'GIFs', icon: Film, run: () => setGifPicking(true) }] : []),
                                    ]}
                                />
                            </span>
                        }
                    />
                ) : (
                    <>
                        <Button variant="ghost" size="icon" className="mb-0.5 shrink-0" aria-label="Attach pictures" title="Attach pictures" disabled={!canAttach} onClick={() => file.current?.click()}>
                            <ImagePlus className="size-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="mb-0.5 shrink-0" aria-label="Attach record" title="Attach record: a gig, runner, fixer or news story" disabled={!canCard} onClick={() => setPicking(true)}>
                            <Link2 className="size-4" />
                        </Button>
                        {speaking && (
                            <Button variant="ghost" size="icon" className="mb-0.5 shrink-0" aria-label="Send a file" title="Send a file: a copy, or a link to it" disabled={!canFile} onClick={() => setFiling(true)}>
                                <Paperclip className="size-4" />
                            </Button>
                        )}
                        {chat.kind === 'direct' && speaking && (
                            <Button variant="ghost" size="icon" className="mb-0.5 shrink-0" aria-label="Send eb" title="Send eb" onClick={() => setPaying(true)}>
                                <Banknote className="size-4" />
                            </Button>
                        )}
                        {canAsk && (
                            <Button variant="ghost" size="icon" className="mb-0.5 shrink-0" aria-label="Ask for eb" title="Ask for eb" disabled={ooc} onClick={() => setAsking(true)}>
                                <HandCoins className="size-4" />
                            </Button>
                        )}
                        <ExpressionPicker onEmoji={onEmoji} onSticker={onSticker} />
                        {gifsOn && <GifPicker button onPick={setGif} />}
                    </>
                )}
                {phone && gifsOn && <GifPicker open={gifPicking} onOpenChange={setGifPicking} onPick={setGif} />}
                <textarea
                    ref={box}
                    aria-label="Message"
                    rows={1}
                    value={body}
                    maxLength={MAX_MESSAGE}
                    placeholder={ooc ? 'Out of character, as yourself' : `Message as ${options.find((o) => o.id === speaking)?.handle ?? '...'}`}
                    onChange={(e) => {
                        setBody(e.target.value);
                        setCaret(e.target.selectionStart);
                        if (speaking && Date.now() - lastTyping.current > TYPING_SEND_MS && e.target.value) {
                            lastTyping.current = Date.now();
                            sendTyping(chat.id, speaking);
                        }
                    }}
                    onKeyDown={onKeyDown}
                    enterKeyHint={touch ? 'enter' : 'send'}
                    onSelect={(e) => setCaret(e.currentTarget.selectionStart)}
                    onBlur={() => setDismissed(at?.start ?? null)}
                    onFocus={() => setDismissed(null)}
                    className={cn(
                        fieldClass,
                        'min-h-9 resize-none py-2',
                        (ooc || typedOoc !== null) && 'border-dashed border-accent italic focus:border-accent',
                    )}
                />
                {speaking && (
                    <Button
                        variant={ooc ? 'accent' : 'ghost'}
                        size="sm"
                        className={cn('mb-0.5 h-8 shrink-0 px-2', !ooc && 'text-muted-foreground')}
                        aria-pressed={ooc}
                        title={ooc ? 'Back in character' : 'Send the next message out of character (or type ((like this)))'}
                        onClick={() => {
                            setOoc((on) => !on);
                            box.current?.focus();
                        }}
                    >
                        OOC
                    </Button>
                )}
                <Button size="icon" className="mb-0.5 shrink-0" aria-label="Send" title="Send (Enter)" disabled={uploading > 0 || (!body.trim() && !images.length && !sticker && !cards.length && !files.length && !gif)} onClick={send}>
                    <SendHorizontal className="size-4" />
                </Button>
            </div>
            {speaking && <FilePicker open={filing} onOpenChange={setFiling} asRunnerId={speaking} npc={!!options.find((o) => o.id === speaking)?.isNpc} crewChat={chat.kind === 'crew'} picked={files} onPick={(f) => setFiles((now) => [...now, f])} />}
            <CardPicker open={picking} onOpenChange={setPicking} picked={cards} onPick={(c) => setCards((now) => [...now, c])} />
            {chat.kind === 'direct' && <SendMoneyDialog open={paying} onOpenChange={setPaying} chat={chat} as={options.find((o) => o.id === speaking)} />}
            {canAsk && <RequestMoneyDialog open={asking} onOpenChange={setAsking} chat={chat} as={options.find((o) => o.id === speaking)} />}
            {body.length > MAX_MESSAGE * 0.9 && (
                <div className="flex items-center gap-2">
                    <CharCount length={body.length} max={MAX_MESSAGE} className="ml-auto" />
                </div>
            )}
        </div>
    );
}
