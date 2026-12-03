import { type ChatSticker, decodeText, encodeText, stickerUrl } from '@shared/chat-text';
import type { ChatMessageView, ChatRunner, ChatSummary, TypingEvent } from '@shared/schemas';
import { MAX_BANK_NOTE, MAX_CHAT_CARDS, MAX_CHAT_IMAGES, MAX_CHAT_NAME, MAX_MESSAGE } from '@shared/schemas';
import { useQueryClient } from '@tanstack/react-query';
import { Archive, ArchiveRestore, ArrowLeft, Banknote, Bell, BellOff, ImagePlus, Link2, Pencil, RotateCw, SendHorizontal, Trash2, Users, X } from 'lucide-react';
import { type KeyboardEvent, type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { ChatIcon, KIND_LABEL } from '@/components/chat';
import { AttachedCards, MessageBody, profilePath, Stickers, TransferCard, useHandleOf } from '@/components/chat-body';
import { ExpressionPicker, type Suggestion, SuggestionList, useSuggestions } from '@/components/chat-compose';
import { CardPicker, type PickedCard, SendMoneyDialog } from '@/components/chat-extras';
import { ConfirmButton, DiscordIcon, Loading, Say } from '@/components/common';
import { RunnerAvatar } from '@/components/runner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { CharCount, Input, Label, Textarea } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { api, artPreviewUrl, artUrl, OfflineError, uploadImage, useChat, useChatCharacters, useChatExpressions, useChatMessages, useUser } from '@/lib/api';
import { sendTyping, setViewing, upsertMessage, useLiveEvent } from '@/lib/live';
import { useMediaQuery, useVisualViewport } from '@/lib/media';
import { discard, enqueue, type QueuedMessage, retry, useQueued } from '@/lib/outbox';
import { enablePush, needsHomeScreen, pushState } from '@/lib/push';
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
    const { id } = useParams();
    const { data: chat, isError } = useChat(id);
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

function ChatView({ chat, back }: { chat: ChatSummary; back: string }) {
    const me = useUser();
    const visible = useVisible();
    const queryClient = useQueryClient();
    const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isPending } = useChatMessages(chat.id, chat.overseen);
    const messages = useMemo(() => (data ? [...data.pages].reverse().flatMap((p) => p.messages) : []), [data]);
    const byId = useMemo(() => new Map(chat.members.map((m) => [m.id, m])), [chat.members]);
    const [typing, setTyping] = useState<Record<string, { handle: string; until: number }>>({});

    // This chat's open: no notifications for it, and it's read
    useEffect(() => {
        setViewing(visible ? chat.id : null);
        return () => setViewing(null);
    }, [chat.id, visible]);
    useEffect(() => {
        if (visible && chat.unread > 0) void api(`/api/chats/${chat.id}/read`, 'POST').catch(() => undefined);
    }, [chat.id, chat.unread, visible]);

    useLiveEvent<TypingEvent>('typing', (t) => {
        if (t.chatId !== chat.id) return;
        setTyping((now) => ({ ...now, [t.runnerId]: { handle: t.handle, until: Date.now() + TYPING_SHOW_MS } }));
    });
    // Whoever just said something has stopped typing
    const lastRunner = messages.at(-1)?.runner.id;
    useEffect(() => {
        if (lastRunner) setTyping(({ [lastRunner]: _, ...rest }) => rest);
    }, [lastRunner, messages.length]);
    useEffect(() => {
        if (!Object.keys(typing).length) return;
        const timer = setInterval(() => setTyping((now) => Object.fromEntries(Object.entries(now).filter(([, t]) => t.until > Date.now()))), 1000);
        return () => clearInterval(timer);
    }, [typing]);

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
    // A message queued offline goes at the bottom, and you wrote it: show it
    useLayoutEffect(() => {
        const el = scroller.current;
        if (el && queued.length) el.scrollTop = el.scrollHeight;
    }, [queued.length]);
    const loadOlder = () => {
        before.current = scroller.current?.scrollHeight ?? null;
        void fetchNextPage();
    };

    const typingNames = Object.entries(typing)
        .filter(([, t]) => t.until > Date.now())
        .map(([, t]) => t.handle);

    return (
        <>
            <ChatHeader chat={chat} back={back} />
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
                    {messages.map((m, i) => {
                        const prev = messages[i - 1];
                        const grouped = !!prev && prev.runner.id === m.runner.id && m.createdAt - prev.createdAt < GROUP_MS;
                        const newDay = !prev || new Date(prev.createdAt).toDateString() !== new Date(m.createdAt).toDateString();
                        return (
                            <li key={m.id}>
                                {newDay && <DayLine at={m.createdAt} />}
                                <Message message={m} runner={byId.get(m.runner.id)} grouped={grouped && !newDay} chat={chat} onChange={(next) => upsertMessage(queryClient, next)} />
                            </li>
                        );
                    })}
                </ol>
                <Queued messages={queued} chat={chat} />
            </div>
            <p className="h-5 truncate text-xs text-accent" aria-live="polite">
                {typingNames.length ? `${typingNames.join(', ')} ${typingNames.length === 1 ? 'is' : 'are'} typing...` : ''}
            </p>
            {chat.overseen ? (
                <Say className="border-t-2 border-primary/40 py-3">admin view: the players' own chat. you can read it and delete messages; they can't see you here.</Say>
            ) : chat.readOnly ? (
                <Say className="border-t-2 border-primary/40 py-3">{chat.archived ? 'this chat is archived. it stays here to read.' : chat.speakable.length ? 'nobody else here can answer.' : "read-only: none of your characters can speak here."}</Say>
            ) : chat.speakable.length ? (
                <Composer chat={chat} />
            ) : (
                <Say className="border-t-2 border-primary/40 py-3">you're watching this one. none of your characters are in it.</Say>
            )}
        </>
    );
}

/** Messages written offline, waiting for the link (lib/outbox.ts). Dimmed, with what's holding them up. */
function Queued({ messages, chat }: { messages: QueuedMessage[]; chat: ChatSummary }) {
    const me = useUser();
    const queryClient = useQueryClient();
    if (!messages.length) return null;
    return (
        <ol className="mt-2 space-y-1" aria-label="Queued messages">
            {messages.map((m) => {
                const runner = chat.members.find((r) => r.id === m.payload.asRunnerId);
                return (
                    <li key={m.id} className={cn('enter flex gap-3 border-l-2 px-1 py-1 pl-2', m.error ? 'border-destructive' : 'border-accent/60 opacity-70')}>
                        <div className="w-9 shrink-0">{runner && <RunnerAvatar runner={runner} className="size-9 [--cut:6px]" />}</div>
                        <div className="min-w-0 flex-1">
                            <p className="flex flex-wrap items-baseline gap-x-2">
                                <span className="font-display font-semibold text-primary">{runner?.handle ?? 'You'}</span>
                                {m.error ? (
                                    <span className="text-xs tracking-wider text-destructive uppercase">not sent: {m.error}</span>
                                ) : (
                                    <span className="text-xs tracking-wider text-accent uppercase">
                                        queued<span className="blink">_</span> sends when the link is back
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
                                <Button variant="ghost" size="icon" className="size-7" aria-label="Try again" title="Try again" onClick={() => retry(m.id, queryClient, me.id)}>
                                    <RotateCw className="size-3.5" />
                                </Button>
                            )}
                            <Button variant="ghost" size="icon" className="size-7" aria-label="Don't send" title="Don't send" onClick={() => discard(m.id)}>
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
        <div className="my-3 flex items-center gap-3 text-xs tracking-widest text-muted-foreground uppercase">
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
    return (
        <div className="flex shrink-0 items-center gap-3 border-b-2 border-primary/40 pb-3">
            <Link to={back} className="text-muted-foreground hover:text-foreground xl:hidden" aria-label="All messages">
                <ArrowLeft className="size-5" />
            </Link>
            <ChatIcon chat={chat} className={cn('size-10 text-base [--cut:6px]', chat.archived && 'opacity-60 grayscale')} />
            <div className="min-w-0 flex-1">
                <h1 className="truncate font-display text-lg text-primary">{where ? <Link to={where} className="hover:underline">{chat.title}</Link> : chat.title}</h1>
                <p className="truncate text-xs text-muted-foreground">
                    <span className="tracking-wider uppercase">{KIND_LABEL[chat.kind]}</span>
                    {chat.archived && <Badge variant="muted" className="ml-2">archived</Badge>} · {handles}
                </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
                {!chat.archived && !chat.overseen && <NotifyToggle chat={chat} />}
                {chat.discordUrl && (
                    <Button asChild variant="ghost" size="icon" title="Open in Discord" aria-label="Open in Discord">
                        <a href={chat.discordUrl} target="_blank" rel="noreferrer">
                            <DiscordIcon />
                        </a>
                    </Button>
                )}
                <Button variant="ghost" size="icon" title="Who's here" aria-label="Who's here" onClick={() => setPeople(true)}>
                    <Users className="size-4" />
                </Button>
                {(chat.kind === 'direct' || chat.kind === 'group') && !chat.overseen && <CloseToggle chat={chat} back={back} />}
            </div>
            <PeopleDialog chat={chat} open={people} onOpenChange={setPeople} />
        </div>
    );
}

/** Closes the chat: off your list until someone says something, or you reopen it from Closed. */
function CloseToggle({ chat, back }: { chat: ChatSummary; back: string }) {
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const toggle = async () => {
        try {
            await api(`/api/chats/${chat.id}/closed`, 'PUT', { on: !chat.closed });
            await queryClient.invalidateQueries({ queryKey: ['chats'] });
            toast.success(chat.closed ? 'chat reopened.' : "chat closed. it's back when someone says something.");
            if (!chat.closed) void navigate(back);
        } catch (err) {
            toast.error((err as Error).message);
        }
    };
    return (
        <Button variant="ghost" size="icon" onClick={() => void toggle()} title={chat.closed ? 'Reopen' : 'Close chat'} aria-label={chat.closed ? 'Reopen chat' : 'Close chat'}>
            {chat.closed ? <ArchiveRestore className="size-4" /> : <Archive className="size-4" />}
        </Button>
    );
}

/** The bell: push notifications for this chat. The first time, the browser asks. */
function NotifyToggle({ chat }: { chat: ChatSummary }) {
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
    return (
        <Button variant="ghost" size="icon" disabled={busy} onClick={() => void toggle()} title={chat.notify ? 'Notifications on' : 'Notify me'} aria-label={chat.notify ? 'Turn notifications off' : 'Turn notifications on'} aria-pressed={chat.notify}>
            {chat.notify ? <Bell className="size-4 text-accent" /> : <BellOff className="size-4" />}
        </Button>
    );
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
                    {chat.kind === 'crew'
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
                            <Input id="chat-rename" value={name} maxLength={MAX_CHAT_NAME} onChange={(e) => setName(e.target.value)} placeholder="No name: the handles" />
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
                                <RunnerAvatar runner={m} className={cn('size-8 [--cut:5px]', m.status !== 'active' && 'opacity-60 grayscale')} />
                                <Link to={profilePath(m)} className="min-w-0 flex-1 truncate text-accent hover:underline" onClick={() => onOpenChange(false)}>
                                    {m.handle}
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
                            <Select id="chat-add" value={adding} onChange={setAdding} placeholder="Pick a character" options={addable.map((r) => ({ value: r.id, label: r.handle, hint: r.isNpc ? 'npc' : undefined }))} />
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

/** One message, under its character's name and picture unless it follows on from theirs. */
function Message({ message: m, runner, grouped, chat, onChange }: { message: ChatMessageView; runner?: ChatRunner; grouped: boolean; chat: ChatSummary; onChange: (m: ChatMessageView) => void }) {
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
    const canDelete = (mine || me.isAdmin) && !m.deleted && !m.transfer;
    // A message with nothing but money or cards can have no words
    const wordsOptional = !!m.transfer || m.cards.length > 0 || m.imageIds.length > 0 || m.stickers.length > 0;
    const canSave = (!!draft.trim() || wordsOptional) && (!m.transfer || !!note.trim());
    const who = runner ?? { ...m.runner, fixerSlug: null };

    const save = async () => {
        try {
            onChange(
                await api<ChatMessageView>(`/api/chats/${chat.id}/messages/${m.id}`, 'PATCH', {
                    body: encodeText(draft.trim(), chat.members, expressions?.emojis),
                    ...(m.transfer && { note: note.trim() }),
                }),
            );
            setEditing(false);
        } catch (err) {
            toast.error((err as Error).message);
        }
    };
    const remove = async () => {
        try {
            onChange(await api<ChatMessageView>(`/api/chats/${chat.id}/messages/${m.id}`, 'DELETE'));
        } catch (err) {
            toast.error((err as Error).message);
        }
    };

    return (
        <div className={cn('group relative flex gap-3 px-1 hover:bg-muted/40', grouped ? 'py-0.5' : 'mt-2 pt-1.5 pb-0.5')}>
            <div className="w-9 shrink-0">
                {!grouped && (
                    <Link to={profilePath(who)}>
                        <RunnerAvatar runner={m.runner} className="size-9 [--cut:6px]" />
                    </Link>
                )}
            </div>
            <div className="min-w-0 flex-1">
                {!grouped && (
                    <p className="flex items-baseline gap-2">
                        <Link to={profilePath(who)} className={cn('font-display font-semibold hover:underline', mine ? 'text-primary' : 'text-accent')}>
                            {m.runner.handle}
                        </Link>
                        <span className="text-xs text-muted-foreground" title={new Date(m.createdAt).toLocaleString()}>
                            {shortTime(m.createdAt)}
                        </span>
                    </p>
                )}
                {editing ? (
                    <div className="space-y-2 py-1">
                        <Textarea
                            value={draft}
                            maxLength={MAX_MESSAGE}
                            autoFocus
                            onChange={(e) => setDraft(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    if (canSave) void save();
                                } else if (e.key === 'Escape') setEditing(false);
                            }}
                            className="min-h-16"
                        />
                        {m.transfer && <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={MAX_BANK_NOTE} aria-label="What the money was for" placeholder="What it's for" />}
                        <div className="flex gap-2">
                            <Button size="sm" disabled={!canSave} onClick={() => void save()}>
                                Save
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
                                Cancel
                            </Button>
                        </div>
                    </div>
                ) : m.deleted ? (
                    <>
                        <p className="text-sm text-muted-foreground italic">message deleted</p>
                        {m.transfer && <TransferCard transfer={m.transfer} mine={mine} />}
                    </>
                ) : (
                    <>
                        {m.transfer && <TransferCard transfer={m.transfer} mine={mine} />}
                        <MessageBody body={m.body} members={chat.members} after={m.editedAt && <span className="ml-1 text-[10px] tracking-wider text-muted-foreground uppercase">(edited)</span>} />
                        <Stickers stickers={m.stickers} />
                        <AttachedCards cards={m.cards} />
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
                <div className="absolute top-0 right-1 hidden gap-1 group-focus-within:flex group-hover:flex">
                    {canEdit && (
                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-7"
                            aria-label="Edit"
                            title="Edit"
                            onClick={() => {
                                setDraft(typed());
                                setNote(m.transfer?.note ?? '');
                                setEditing(true);
                            }}
                        >
                            <Pencil className="size-3.5" />
                        </Button>
                    )}
                    {canDelete && (
                        <ConfirmButton
                            size="icon"
                            className="size-7"
                            label={<Trash2 className="size-3.5" />}
                            title="Delete this message?"
                            description="It goes here and on Discord. Everyone sees that a message was deleted."
                            onConfirm={() => void remove()}
                        />
                    )}
                </div>
            )}
        </div>
    );
}

/**
 * Where you type. Enter sends, Shift+Enter is a new line. With more than one character you
 * can speak as here, the one speaking is picked under the box (and remembered for this chat).
 */
function Composer({ chat }: { chat: ChatSummary }) {
    const me = useUser();
    const queryClient = useQueryClient();
    const storageKey = `chat-as:${chat.id}`;
    const options = chat.speakable.map((id) => chat.members.find((m) => m.id === id)).filter((m): m is ChatRunner => !!m);
    const [as, setAs] = useState(() => {
        const saved = localStorage.getItem(storageKey);
        return saved && chat.speakable.includes(saved) ? saved : (chat.speakable[0] ?? '');
    });
    const speaking = chat.speakable.includes(as) ? as : (chat.speakable[0] ?? '');
    const [body, setBody] = useState('');
    const [images, setImages] = useState<{ id: string; preview: string }[]>([]);
    const [sticker, setSticker] = useState<ChatSticker | null>(null);
    const [cards, setCards] = useState<PickedCard[]>([]);
    const [picking, setPicking] = useState(false);
    const [paying, setPaying] = useState(false);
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
    const [sending, setSending] = useState(false);
    const lastTyping = useRef(0);
    const file = useRef<HTMLInputElement>(null);
    const box = useRef<HTMLTextAreaElement>(null);

    // The box grows with what's typed, up to a point
    useLayoutEffect(() => {
        const el = box.current;
        if (!el) return;
        el.style.height = 'auto';
        el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
    }, [body]);

    const pick = (runnerId: string) => {
        setAs(runnerId);
        localStorage.setItem(storageKey, runnerId);
    };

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

    const send = async () => {
        const text = body.trim();
        if ((!text && !images.length && !sticker && !cards.length) || sending || uploading || !speaking) return;
        setSending(true);
        try {
            const message = await api<ChatMessageView>(`/api/chats/${chat.id}/messages`, 'POST', {
                asRunnerId: speaking,
                body: encodeText(text, chat.members, expressions?.emojis),
                imageIds: images.map((i) => i.id),
                stickerIds: sticker ? [sticker.id] : [],
                cards: cards.map(({ kind, id }) => ({ kind, id })),
            });
            upsertMessage(queryClient, message);
            setBody('');
            setImages([]);
            setSticker(null);
            setCards([]);
            setDismissed(null);
            void queryClient.invalidateQueries({ queryKey: ['chats'] });
        } catch (err) {
            if (!(err instanceof OfflineError)) toast.error((err as Error).message);
            else {
                // Offline: it waits and goes when the link is back (lib/outbox.ts)
                enqueue({
                    userId: me.id,
                    chatId: chat.id,
                    payload: {
                        asRunnerId: speaking,
                        body: encodeText(text, chat.members, expressions?.emojis),
                        imageIds: images.map((i) => i.id),
                        stickerIds: sticker ? [sticker.id] : [],
                        cards: cards.map(({ kind, id }) => ({ kind, id })),
                    },
                    stickers: sticker ? [sticker] : [],
                    cardLabels: cards.map((c) => `${c.kind}: ${c.label}`),
                });
                setBody('');
                setImages([]);
                setSticker(null);
                setCards([]);
                setDismissed(null);
                toast('no carrier. message queued: it sends when the link is back.');
            }
        } finally {
            setSending(false);
            box.current?.focus();
        }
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
        if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            void send();
        }
    };

    return (
        <div className="shrink-0 space-y-2 border-t-2 border-primary/40 pt-3 pb-3">
            {cards.length > 0 && (
                <div className="flex flex-wrap gap-2">
                    {cards.map((c) => (
                        <span key={`${c.kind}:${c.id}`} className="cut inline-flex items-center gap-2 bg-muted py-1 pr-1 pl-2 text-xs [--cut:4px]">
                            <span className="tracking-widest text-muted-foreground uppercase">{c.kind}</span>
                            <span className="text-primary">{c.label}</span>
                            <button type="button" aria-label={`Remove ${c.label}`} onClick={() => setCards((now) => now.filter((x) => x !== c))} className="grid size-5 cursor-pointer place-items-center hover:bg-destructive hover:text-destructive-foreground">
                                <X className="size-3" />
                            </button>
                        </span>
                    ))}
                </div>
            )}
            {(images.length > 0 || uploading > 0 || sticker) && (
                <div className="flex flex-wrap gap-2">
                    {sticker && (
                        <span className="relative">
                            {stickerUrl(sticker) ? (
                                <img src={stickerUrl(sticker)!} alt={sticker.name} title={sticker.name} className="size-16 object-contain" />
                            ) : (
                                <span className="cut grid size-16 place-items-center bg-muted p-1 text-center text-xs [--cut:6px]">{sticker.name}</span>
                            )}
                            <button
                                type="button"
                                aria-label="Remove sticker"
                                onClick={() => setSticker(null)}
                                className="absolute -top-1 -right-1 grid size-5 cursor-pointer place-items-center bg-destructive text-destructive-foreground"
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
                                className="absolute -top-1 -right-1 grid size-5 cursor-pointer place-items-center bg-destructive text-destructive-foreground"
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
                <Button variant="ghost" size="icon" className="mb-0.5 shrink-0" aria-label="Attach pictures" title="Attach pictures" disabled={images.length + uploading >= MAX_CHAT_IMAGES} onClick={() => file.current?.click()}>
                    <ImagePlus className="size-4" />
                </Button>
                <input ref={file} type="file" accept="image/*" multiple hidden onChange={(e) => void attach(e.target.files)} />
                <Button variant="ghost" size="icon" className="mb-0.5 shrink-0" aria-label="Attach a gig, runner or fixer" title="Attach a gig, runner or fixer" disabled={cards.length >= MAX_CHAT_CARDS} onClick={() => setPicking(true)}>
                    <Link2 className="size-4" />
                </Button>
                {chat.kind === 'direct' && (
                    <Button variant="ghost" size="icon" className="mb-0.5 shrink-0" aria-label="Send eb" title="Send eb" disabled={!speaking} onClick={() => setPaying(true)}>
                        <Banknote className="size-4" />
                    </Button>
                )}
                <ExpressionPicker
                    onEmoji={(e) => insert(`${body && !/\s$/.test(body.slice(0, caret)) ? ' ' : ''}:${e.name}: `)}
                    onSticker={(s) => {
                        setSticker(s);
                        box.current?.focus();
                    }}
                />
                <textarea
                    ref={box}
                    rows={1}
                    value={body}
                    maxLength={MAX_MESSAGE}
                    placeholder={`Message as ${options.find((o) => o.id === speaking)?.handle ?? '...'}`}
                    onChange={(e) => {
                        setBody(e.target.value);
                        setCaret(e.target.selectionStart);
                        if (Date.now() - lastTyping.current > TYPING_SEND_MS && e.target.value) {
                            lastTyping.current = Date.now();
                            sendTyping(chat.id, speaking);
                        }
                    }}
                    onKeyDown={onKeyDown}
                    onSelect={(e) => setCaret(e.currentTarget.selectionStart)}
                    onBlur={() => setDismissed(at?.start ?? null)}
                    onFocus={() => setDismissed(null)}
                    className="cut max-h-50 min-h-9 w-full resize-none border-b-3 border-input bg-muted px-3 py-2 text-sm outline-none [--cut:8px] placeholder:text-muted-foreground focus:border-primary"
                />
                <Button size="icon" className="mb-0.5 shrink-0" aria-label="Send" title="Send (Enter)" disabled={sending || uploading > 0 || (!body.trim() && !images.length && !sticker && !cards.length)} onClick={() => void send()}>
                    <SendHorizontal className="size-4" />
                </Button>
            </div>
            <CardPicker open={picking} onOpenChange={setPicking} picked={cards} onPick={(c) => setCards((now) => [...now, c])} />
            {chat.kind === 'direct' && <SendMoneyDialog open={paying} onOpenChange={setPaying} chat={chat} as={options.find((o) => o.id === speaking)} />}
            {(options.length > 1 || body.length > MAX_MESSAGE * 0.9) && (
                <div className="flex items-center gap-2">
                    {options.length > 1 && (
                        <>
                            <span className="text-xs tracking-widest text-muted-foreground uppercase">As</span>
                            <Select
                                value={speaking}
                                onChange={pick}
                                className="h-7 w-auto min-w-40 text-xs"
                                options={options.map((o) => ({ value: o.id, label: o.handle, hint: o.ownerId === me.id ? undefined : 'GM' }))}
                            />
                        </>
                    )}
                    <CharCount length={body.length} max={MAX_MESSAGE} className="ml-auto" />
                </div>
            )}
        </div>
    );
}
