import { canManageCrew } from '@shared/permissions';
import { CHAT_CARD_KINDS, type ChatCardKind, type ChatCardRef, type ChatMessageView, type ChatRequestView, type ChatRunner, type ChatSummary, MAX_BANK_AMOUNT, MAX_BANK_NOTE, MAX_CHAT_CARDS } from '@shared/schemas';
import { useQueryClient } from '@tanstack/react-query';
import { type FormEvent, type KeyboardEvent, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { ConfirmButton, ConfirmDialog, Eb, Money } from '@/components/common';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { optionClass, Select } from '@/components/ui/select';
import { MIN_SEARCH } from '@/components/ui/tag-input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SquareCrop } from '@/components/picture';
import { RunnerAvatar } from '@/components/runner';
import { api, artThumbUrl, thumbUrl, useBankChoices, useCrew, useCrewHq, useFixers, useGigs, useNews, useRunners, useUser } from '@/lib/api';
import { useOldGigSearch, withOlder } from '@/lib/old-gigs';
import { upsertMessage } from '@/lib/live';
import { cn, searchable } from '@/lib/utils';

/** A card picked to send, with what to call it until it's sent. */
export type PickedCard = ChatCardRef & { label: string };

const KIND_NAME: Record<ChatCardKind, string> = { gig: 'Gig', runner: 'Runner', fixer: 'Fixer', news: 'News' };
/** Gigs anyone can see: posted ones */
const POSTED = new Set(['open', 'closed', 'completed', 'cancelled']);

/** Pick a gig, runner or fixer to attach to the message. It shows as a card here and in Discord. */
export function CardPicker({ open, onOpenChange, onPick, picked }: { open: boolean; onOpenChange: (open: boolean) => void; onPick: (card: PickedCard) => void; picked: PickedCard[] }) {
    const [kind, setKind] = useState<ChatCardKind>('gig');
    const [typed, setTyped] = useState('');
    const { data: boardGigs } = useGigs();
    // The board's list has only the newest finished gigs: older ones are searched for
    const oldGigs = useOldGigSearch(typed, open && kind === 'gig');
    const gigs = useMemo(() => withOlder(boardGigs, oldGigs), [boardGigs, oldGigs]);
    const { data: runners } = useRunners();
    const { data: fixers } = useFixers();
    const { data: news } = useNews();
    const items = useMemo(() => {
        const all =
            kind === 'gig'
                ? (gigs ?? []).filter((g) => POSTED.has(g.status)).map((g) => ({ id: g.id, label: g.name, hint: g.status, imageId: g.imageId }))
                : kind === 'runner'
                  ? (runners ?? []).map((r) => ({ id: r.id, label: r.handle, hint: [r.role, ...r.extraRoles].join(', '), imageId: r.imageId }))
                  : kind === 'fixer'
                    ? (fixers ?? []).map((f) => ({ id: f.id, label: f.fixerName, hint: f.ownerId ? 'Fixer' : 'NPC fixer', imageId: f.imageId }))
                    : (news ?? []).filter((a) => a.published).map((a) => ({ id: a.id, label: a.headline, hint: a.desk || 'News', imageId: a.imageId }));
        const q = searchable(typed);
        // Nothing until MIN_SEARCH characters, like every picker on the board
        if (q.length < MIN_SEARCH) return [];
        const taken = new Set(picked.filter((p) => p.kind === kind).map((p) => p.id));
        return all.filter((i) => !taken.has(i.id) && searchable(i.label).includes(q)).slice(0, 30);
    }, [kind, typed, gigs, runners, fixers, news, picked]);
    const full = picked.length >= MAX_CHAT_CARDS;
    const [active, setActive] = useState(0);
    const choose = (i: (typeof items)[number]) => {
        onPick({ kind, id: i.id, label: i.label });
        onOpenChange(false);
    };
    // Up and down through the list from the search box, Enter to attach
    const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (!items.length) return;
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            setActive((n) => (n + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length);
        } else if (e.key === 'Enter' && !full) {
            e.preventDefault();
            choose(items[Math.min(active, items.length - 1)]);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent aria-describedby={undefined}>
                <DialogTitle help={`it shows in the chat, here and on Discord, as it is now. up to ${MAX_CHAT_CARDS} a message.`}>Attach record</DialogTitle>
                <Tabs
                    value={kind}
                    onValueChange={(k) => {
                        setKind(k as ChatCardKind);
                        setActive(0);
                    }}
                >
                    <TabsList className="mt-4 mb-0">
                        {CHAT_CARD_KINDS.map((k) => (
                            <TabsTrigger key={k} value={k}>
                                {KIND_NAME[k]}
                            </TabsTrigger>
                        ))}
                    </TabsList>
                </Tabs>
                <Input
                    className="mt-3"
                    value={typed}
                    onChange={(e) => {
                        setTyped(e.target.value);
                        setActive(0);
                    }}
                    onKeyDown={onKeyDown}
                    placeholder={kind === 'news' ? 'Search headlines' : `Search ${KIND_NAME[kind].toLowerCase()}s`}
                    aria-label="Search"
                    autoFocus
                />
                <ul role="listbox" aria-label="Records" className="mt-2 max-h-72 space-y-0.5 overflow-y-auto">
                    {items.map((i, n) => (
                        <li
                            key={i.id}
                            role="option"
                            aria-selected={n === active}
                            aria-disabled={full || undefined}
                            onMouseEnter={() => setActive(n)}
                            onClick={() => !full && choose(i)}
                            className={cn(optionClass, 'gap-3 px-2', full && 'cursor-default opacity-50')}
                        >
                            {i.imageId && (kind === 'gig' || kind === 'news') ? (
                                <SquareCrop src={kind === 'news' ? artThumbUrl(i.imageId) : thumbUrl(i.imageId)} className="size-8" />
                            ) : (
                                <RunnerAvatar runner={{ handle: i.label, imageId: i.imageId }} className="size-8 text-base" />
                            )}
                            <span className="min-w-0 flex-1 truncate">{i.label}</span>
                            <span className="shrink-0 text-xs text-muted-foreground group-aria-selected:text-primary-foreground/70">{i.hint}</span>
                        </li>
                    ))}
                    {!items.length && searchable(typed).length >= MIN_SEARCH && <li className="px-2 py-1.5 text-sm text-muted-foreground">nothing by that name.</li>}
                </ul>
            </DialogContent>
        </Dialog>
    );
}

/**
 * Sends money to the other character in a direct chat, with what it's for. A runner who banks
 * picks which account it comes out of; one who doesn't just says they sent it. NPC fixers' money
 * comes from the GMs.
 */
export function SendMoneyDialog({ open, onOpenChange, chat, as }: { open: boolean; onOpenChange: (open: boolean) => void; chat: ChatSummary; as: ChatRunner | undefined }) {
    const queryClient = useQueryClient();
    const { data: choices } = useBankChoices(open);
    const accounts = (choices ?? []).filter((a) => a.runnerId === as?.id);
    const [picked, setPicked] = useState('');
    const account = accounts.find((a) => a.id === picked) ?? accounts.find((a) => a.primary) ?? accounts[0];
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');
    const [busy, setBusy] = useState(false);
    const to = chat.members.find((m) => m.id !== as?.id);
    const n = Number(amount);
    const short = !!account && n > account.balance;
    const valid = Number.isInteger(n) && n >= 1 && n <= MAX_BANK_AMOUNT && !!note.trim() && !short && !!as;

    // Sending asks first: once it's theirs, only they can send it back
    const [asking, setAsking] = useState(false);
    const send = async () => {
        if (!valid || busy || !as) return;
        setBusy(true);
        try {
            const message = await api<ChatMessageView>(`/api/chats/${chat.id}/messages`, 'POST', {
                asRunnerId: as.id,
                body: '',
                imageIds: [],
                stickerIds: [],
                transfer: { amount: n, note: note.trim(), fromAccountId: account?.id ?? null },
            });
            upsertMessage(queryClient, message);
            void queryClient.invalidateQueries({ queryKey: ['chats'] });
            void queryClient.invalidateQueries({ queryKey: ['bank'] });
            toast.success(`${n.toLocaleString('en-GB')}eb sent to ${to?.handle ?? 'them'}.`);
            setAmount('');
            setNote('');
            onOpenChange(false);
        } catch (err) {
            toast.error((err as Error).message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent aria-describedby={undefined}>
                <DialogTitle
                    help={`${
                        as?.isNpc
                            ? `as ${as.handle}. it comes from the GMs, and lands in ${to?.handle}'s account if they bank.`
                            : accounts.length
                              ? `from ${as?.handle}'s account. it lands in ${to?.handle}'s primary account if they bank.`
                              : `${as?.handle ?? 'your character'} doesn't bank, so nothing comes out of an account: the message says you sent it. it lands in ${to?.handle}'s account if they bank.`
                    } money that's been sent stays on the record: if it's wrong, ask for it back.`}
                >
                    Send eb to {to?.handle ?? '...'}
                </DialogTitle>
                <ConfirmDialog
                    open={asking}
                    onOpenChange={setAsking}
                    variant="default"
                    focusConfirm
                    title={`Send ${n.toLocaleString('en-GB')}eb to ${to?.handle ?? 'them'}?`}
                    description={`${account ? `From ${account.name}, for` : 'For'} "${note.trim()}". Only ${to?.handle ?? 'they'} can send it back.`}
                    onConfirm={() => void send()}
                />
                <form
                    className="mt-4 space-y-3"
                    onSubmit={(e: FormEvent) => {
                        e.preventDefault();
                        if (valid && !busy) setAsking(true);
                    }}
                >
                    {accounts.length > 0 && account && (
                        <div>
                            <Label htmlFor="send-from">From</Label>
                            <Select id="send-from" value={account.id} onChange={setPicked} options={accounts.map((a) => ({ value: a.id, label: a.name, hint: `${a.balance.toLocaleString('en-GB')}eb` }))} />
                        </div>
                    )}
                    <div className="grid grid-cols-[8rem_1fr] gap-3">
                        <div>
                            <Label htmlFor="send-amount">Amount (eb)</Label>
                            <Input id="send-amount" type="number" inputMode="numeric" min={1} max={account?.balance ?? MAX_BANK_AMOUNT} value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus />
                        </div>
                        <div>
                            <Label htmlFor="send-note">What for</Label>
                            <Input id="send-note" value={note} maxLength={MAX_BANK_NOTE} onChange={(e) => setNote(e.target.value)} placeholder="e.g. your cut of the Kabuki job" />
                        </div>
                    </div>
                    {account && (
                        <div className="flex flex-wrap items-center gap-2">
                            <p className={cn('flex-1 text-xs', short ? 'text-destructive' : 'text-muted-foreground')}>
                                {account.name} has <Money amount={account.balance} className={cn('text-xs', short && 'text-destructive')} />.
                            </p>
                            {as && !as.isNpc && (
                                <Button asChild variant="outline" size="sm">
                                    <Link to={`/runners/${as.slug}/bank`} onClick={() => onOpenChange(false)}>
                                        Bank
                                    </Link>
                                </Button>
                            )}
                        </div>
                    )}
                    <div className="flex justify-end">
                        <Button type="submit" disabled={!valid || busy}>
                            Send{valid ? ` ${n.toLocaleString('en-GB')}eb` : ''}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

const eb = (n: number) => `${n.toLocaleString('en-GB')}eb`;

/**
 * Asks for money in the chat: from the other character in a direct chat, or from the crew in its
 * chat (a founder pays it out of one of the crew's accounts). It shows as a request they pay or
 * decline; you can take it back until then.
 */
export function RequestMoneyDialog({ open, onOpenChange, chat, as }: { open: boolean; onOpenChange: (open: boolean) => void; chat: ChatSummary; as: ChatRunner | undefined }) {
    const queryClient = useQueryClient();
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');
    const [busy, setBusy] = useState(false);
    const crew = chat.kind === 'crew';
    const of = crew ? chat.title : (chat.members.find((m) => m.id !== as?.id)?.handle ?? 'them');
    const n = Number(amount);
    const valid = Number.isInteger(n) && n >= 1 && n <= MAX_BANK_AMOUNT && !!note.trim() && !!as;

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        if (!valid || busy || !as) return;
        setBusy(true);
        try {
            const message = await api<ChatMessageView>(`/api/chats/${chat.id}/messages`, 'POST', { asRunnerId: as.id, body: '', imageIds: [], stickerIds: [], request: { amount: n, note: note.trim() } });
            upsertMessage(queryClient, message);
            void queryClient.invalidateQueries({ queryKey: ['chats'] });
            toast.success(`asked ${of} for ${eb(n)}.`);
            setAmount('');
            setNote('');
            onOpenChange(false);
        } catch (err) {
            toast.error((err as Error).message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent aria-describedby={undefined}>
                <DialogTitle>Ask {of} for eb</DialogTitle>
                <form className="mt-4 space-y-3" onSubmit={(e) => void submit(e)}>
                    <div className="grid grid-cols-[8rem_1fr] gap-3">
                        <div>
                            <Label htmlFor="ask-amount">Amount (eb)</Label>
                            <Input id="ask-amount" type="number" inputMode="numeric" min={1} max={MAX_BANK_AMOUNT} value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus />
                        </div>
                        <div>
                            <Label htmlFor="ask-note" help={crew ? "a founder pays it from a crew account, into your primary. you can take it back until then." : `${of} pays it or declines. you can take it back until then.`}>
                                What for
                            </Label>
                            <Input id="ask-note" value={note} maxLength={MAX_BANK_NOTE} onChange={(e) => setNote(e.target.value)} placeholder="e.g. the ammo I fronted you" />
                        </div>
                    </div>
                    <div className="flex justify-end">
                        <Button type="submit" disabled={!valid || busy}>
                            Ask{valid ? ` for ${eb(n)}` : ''}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

const REQUEST_STATUS: Record<ChatRequestView['status'], string> = { open: 'waiting', paid: 'paid', declined: 'declined', cancelled: 'taken back' };

/**
 * Money asked for in a chat: how much, of whom and what for. Whoever was asked (the character's
 * player, or a founder for a crew) gets Pay and Decline; the asker can take it back. Once it's
 * answered, it says how.
 */
export function RequestCard({ request: r, asker, askedBy, onChange }: { request: ChatRequestView; asker: string; askedBy: string; onChange: (m: ChatMessageView) => void }) {
    const me = useUser();
    const queryClient = useQueryClient();
    const { data: crew } = useCrew(r.status === 'open' ? (r.crew?.id ?? undefined) : undefined);
    const [paying, setPaying] = useState(false);
    const [busy, setBusy] = useState(false);
    const open = r.status === 'open';
    const payer = open && (r.to ? me.isAdmin || r.to.ownerId === me.id : !!crew && canManageCrew(me, crew));
    const takeBack = open && (askedBy === me.id || me.isAdmin) && !payer;
    const of = r.to?.handle ?? r.crew?.name ?? 'them';

    const answer = async (what: 'decline' | 'cancel') => {
        setBusy(true);
        try {
            const message = await api<ChatMessageView | null>(`/api/bank/requests/${r.id}/${what}`, 'POST');
            if (message) onChange(message);
        } catch (err) {
            toast.error((err as Error).message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className={cn('cut-frame my-2 max-w-md space-y-2 px-4 py-3 [--cut:10px]', open ? '[--frame:var(--color-accent)]' : '[--frame:var(--color-border)]')}>
            <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-lg">🪙</span>
                <Money amount={r.amount} className={cn('text-xl', !open && r.status !== 'paid' && 'text-muted-foreground line-through')} />
                <span className="text-sm text-muted-foreground">
                    {asker} asks {of}
                </span>
                <Badge variant={open ? 'accent' : r.status === 'paid' ? 'success' : 'muted'} className="ml-auto self-center">
                    {REQUEST_STATUS[r.status]}
                </Badge>
            </p>
            {r.note && <p className="text-sm break-words">{r.note}</p>}
            {(payer || takeBack) && (
                <div className="flex justify-end gap-2">
                    {takeBack && (
                        <Button size="sm" variant="ghost" disabled={busy} onClick={() => void answer('cancel')}>
                            Take back
                        </Button>
                    )}
                    {payer && (
                        <>
                            <ConfirmButton size="sm" disabled={busy} label="Decline" title={`Decline ${asker}'s request?`} description={`${eb(r.amount)}${r.note ? ` for ${r.note}` : ''}. ${asker} can ask again.`} onConfirm={() => void answer('decline')} />
                            <Button size="sm" variant="accent" disabled={busy} onClick={() => setPaying(true)}>
                                Pay <Eb amount={r.amount} />
                            </Button>
                        </>
                    )}
                </div>
            )}
            {payer && (
                <PayRequestDialog
                    open={paying}
                    onOpenChange={setPaying}
                    request={r}
                    asker={asker}
                    onPaid={(m) => {
                        if (m) onChange(m);
                        void queryClient.invalidateQueries({ queryKey: ['bank'] });
                        void queryClient.invalidateQueries({ queryKey: ['crews'] });
                    }}
                />
            )}
        </div>
    );
}

/** Paying a request: from one of the asked character's accounts (if they bank), or one of the crew's. */
function PayRequestDialog({ open, onOpenChange, request: r, asker, onPaid }: { open: boolean; onOpenChange: (open: boolean) => void; request: ChatRequestView; asker: string; onPaid: (m: ChatMessageView | null) => void }) {
    const { data: choices } = useBankChoices(open && !!r.to);
    const { data: hq } = useCrewHq(r.crew?.id ?? '', open && !!r.crew);
    const accounts = r.to ? (choices ?? []).filter((a) => a.runnerId === r.to!.id) : (hq?.accounts ?? []).map((a) => ({ id: a.id, name: a.name, balance: a.balance, primary: false }));
    const [picked, setPicked] = useState('');
    const account = accounts.find((a) => a.id === picked) ?? accounts.find((a) => a.primary) ?? accounts.find((a) => a.balance >= r.amount) ?? accounts[0];
    const [busy, setBusy] = useState(false);
    const short = !!account && r.amount > account.balance;
    // A crew pays from an account; a character who doesn't bank (or an NPC fixer) needn't
    const ready = r.crew ? !!account && !short : !short;

    const pay = async () => {
        setBusy(true);
        try {
            const message = await api<ChatMessageView | null>(`/api/bank/requests/${r.id}/pay`, 'POST', r.crew ? { crewAccountId: account?.id ?? null } : { accountId: account?.id ?? null });
            onPaid(message);
            toast.success(`${eb(r.amount)} paid to ${asker}.`);
            onOpenChange(false);
        } catch (err) {
            toast.error((err as Error).message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogTitle>
                    Pay {asker} <Eb amount={r.amount} />
                </DialogTitle>
                <DialogDescription>
                    {r.note}
                    {r.crew ? ` · out of ${r.crew.name}'s account, into ${asker}'s primary.` : accounts.length ? ` · from ${r.to?.handle}'s account.` : ` · ${r.to?.handle} doesn't bank here, so nothing comes out of an account.`}
                </DialogDescription>
                <div className="mt-4 space-y-3">
                    {accounts.length > 0 && account && (
                        <div>
                            <Label htmlFor="pay-from">From</Label>
                            <Select id="pay-from" value={account.id} onChange={setPicked} options={accounts.map((a) => ({ value: a.id, label: a.name, hint: eb(a.balance) }))} />
                        </div>
                    )}
                    {short && account && <p className="text-xs text-destructive">{account.name} has <Eb amount={account.balance} />.</p>}
                    {r.crew && hq && !accounts.length && <p className="text-xs text-destructive">{r.crew.name} has no open accounts.</p>}
                    <div className="flex justify-end gap-2">
                        <Button variant="ghost" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button variant="accent" disabled={!ready || busy} onClick={() => void pay()}>
                            Pay <Eb amount={r.amount} />
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
