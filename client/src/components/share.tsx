import { encodeText } from '@shared/chat-text';
import type { ChatCardRef, ChatSummary } from '@shared/schemas';
import { useQueryClient } from '@tanstack/react-query';
import { Check, Link2, Search, Share2, Upload } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { ChatIcon } from '@/components/chat';
import { Say } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useChatExpressions, useChats, useUser } from '@/lib/api';
import { sendMessage } from '@/lib/outbox';

/** How many recent chats to offer before searching. */
const RECENT = 6;

/** Who you'd speak as in a chat: the one you last used there, or your first. */
const speakingIn = (chat: ChatSummary) => {
    const saved = localStorage.getItem(`chat-as:${chat.id}`);
    return saved && chat.speakable.includes(saved) ? saved : chat.speakable[0];
};

/**
 * Shares a gig, runner or fixer into one of your Deadline chats, as a card (the same as
 * attaching one in the composer), with a line of your own if you like. Your most recent
 * chats come first. Copying the link, or the phone's own share sheet, are there too.
 */
export function ShareButton({ card, name, path, size }: { card: ChatCardRef; name: string; path: string; size?: 'action' }) {
    const me = useUser();
    const queryClient = useQueryClient();
    const { data: chats } = useChats();
    const { data: expressions } = useChatExpressions();
    const [open, setOpen] = useState(false);
    const [note, setNote] = useState('');
    const [search, setSearch] = useState('');
    const [sent, setSent] = useState<string[]>([]);
    const [copied, setCopied] = useState(false);
    const url = `${window.location.origin}${path}`;

    const usable = (chats ?? []).filter((c) => !c.readOnly && !c.archived && !c.closed && c.speakable.length > 0).sort((a, b) => b.lastMessageAt - a.lastMessageAt);
    const term = search.trim().toLowerCase();
    const shown = term ? usable.filter((c) => c.title.toLowerCase().includes(term)) : usable.slice(0, RECENT);

    const share = (chat: ChatSummary) => {
        const asRunnerId = speakingIn(chat);
        sendMessage(queryClient, {
            userId: me.id,
            chatId: chat.id,
            payload: { asRunnerId, body: encodeText(note.trim(), chat.members, expressions?.emojis), imageIds: [], stickerIds: [], cards: [card] },
            stickers: [],
            cardLabels: [`${card.kind}: ${name}`],
        });
        // The button turning to Sent says so: no notification to cover the list
        setSent((now) => [...now, chat.id]);
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(next) => {
                setOpen(next);
                if (!next) {
                    setSent([]);
                    setCopied(false);
                    setNote('');
                    setSearch('');
                }
            }}
        >
            <DialogTrigger asChild>
                <Button variant="outline" size={size} className={size ? undefined : 'max-sm:px-3'} title="Share" aria-label="Share">
                    <Share2 className="size-4" />
                    <span className={size ? undefined : 'max-sm:hidden'}>Share</span>
                </Button>
            </DialogTrigger>
            {/* Nothing focused on opening: the keyboard would come up over the chats on a phone */}
            <DialogContent className="max-w-lg" onOpenAutoFocus={(e) => e.preventDefault()}>
                <DialogTitle>Share {name}</DialogTitle>
                <DialogDescription>Drop it into a chat as a card.</DialogDescription>
                <div className="mt-4 space-y-3">
                    <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a message (optional)" aria-label="Message to send with it" maxLength={500} />
                    {usable.length > RECENT && (
                        <div className="relative">
                            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find a chat" aria-label="Find a chat" className="pl-9" />
                        </div>
                    )}
                    {shown.length ? (
                        <ul className="max-h-72 space-y-1 overflow-y-auto">
                            {shown.map((chat) => {
                                const done = sent.includes(chat.id);
                                const as = chat.members.find((m) => m.id === speakingIn(chat));
                                return (
                                    <li key={chat.id} className="flex items-center gap-3 px-1 py-1">
                                        <ChatIcon chat={chat} />
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate">{chat.title}</span>
                                            {as && <span className="block truncate text-xs text-muted-foreground">as {as.handle}</span>}
                                        </span>
                                        <Button key={String(done)} size="sm" variant={done ? 'ghost' : 'default'} disabled={done} className={done ? 'pop' : undefined} onClick={() => share(chat)}>
                                            {done ? (
                                                <>
                                                    <Check className="size-3.5" /> Sent
                                                </>
                                            ) : (
                                                'Send'
                                            )}
                                        </Button>
                                    </li>
                                );
                            })}
                        </ul>
                    ) : (
                        <Say>{term ? 'no chat by that name.' : 'no chats to share into yet.'}</Say>
                    )}
                </div>
                <div className="mt-5 flex flex-wrap justify-end gap-2 border-t-2 border-border pt-4">
                    <Button
                        key={String(copied)}
                        variant="ghost"
                        size="sm"
                        className={copied ? 'pop' : undefined}
                        onClick={() =>
                            void navigator.clipboard.writeText(url).then(
                                () => setCopied(true),
                                () => toast.error("couldn't copy the link."),
                            )
                        }
                    >
                        {copied ? <Check className="size-3.5" /> : <Link2 className="size-3.5" />} {copied ? 'Copied' : 'Copy link'}
                    </Button>
                    {'share' in navigator && (
                        <Button variant="ghost" size="sm" onClick={() => void navigator.share({ title: name, url }).catch(() => undefined)}>
                            <Upload className="size-3.5" /> Elsewhere
                        </Button>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
