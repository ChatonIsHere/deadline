import { CHAT_CARD_KINDS, type ChatCardKind, type ChatCardRef, type ChatMessageView, type ChatRunner, type ChatSummary, MAX_BANK_AMOUNT, MAX_BANK_NOTE, MAX_CHAT_CARDS } from '@shared/schemas';
import { useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { Money } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { api, thumbUrl, useBankChoices, useFixers, useGigs, useRunners } from '@/lib/api';
import { upsertMessage } from '@/lib/live';
import { cn, searchable } from '@/lib/utils';

/** A card picked to send, with what to call it until it's sent. */
export type PickedCard = ChatCardRef & { label: string };

const KIND_NAME: Record<ChatCardKind, string> = { gig: 'Gig', runner: 'Runner', fixer: 'Fixer' };
/** Gigs anyone can see: posted ones */
const POSTED = new Set(['open', 'closed', 'completed', 'cancelled']);

/** Pick a gig, runner or fixer to attach to the message. It shows as a card here and in Discord. */
export function CardPicker({ open, onOpenChange, onPick, picked }: { open: boolean; onOpenChange: (open: boolean) => void; onPick: (card: PickedCard) => void; picked: PickedCard[] }) {
    const [kind, setKind] = useState<ChatCardKind>('gig');
    const [typed, setTyped] = useState('');
    const { data: gigs } = useGigs();
    const { data: runners } = useRunners();
    const { data: fixers } = useFixers();
    const items = useMemo(() => {
        const all =
            kind === 'gig'
                ? (gigs ?? []).filter((g) => POSTED.has(g.status)).map((g) => ({ id: g.id, label: g.name, hint: g.status, imageId: g.imageId }))
                : kind === 'runner'
                  ? (runners ?? []).map((r) => ({ id: r.id, label: r.handle, hint: [r.role, ...r.extraRoles].join(', '), imageId: r.imageId }))
                  : (fixers ?? []).map((f) => ({ id: f.id, label: f.fixerName, hint: f.ownerId ? 'Fixer' : 'NPC fixer', imageId: f.imageId }));
        const q = searchable(typed);
        const taken = new Set(picked.filter((p) => p.kind === kind).map((p) => p.id));
        return all.filter((i) => !taken.has(i.id) && (!q || searchable(i.label).includes(q))).slice(0, 30);
    }, [kind, typed, gigs, runners, fixers, picked]);
    const full = picked.length >= MAX_CHAT_CARDS;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg">
                <DialogTitle>Attach a card</DialogTitle>
                <DialogDescription>it shows in the chat, here and on Discord, as it is now. up to {MAX_CHAT_CARDS} a message.</DialogDescription>
                <div className="mt-4 flex gap-1" role="tablist">
                    {CHAT_CARD_KINDS.map((k) => (
                        <Button key={k} size="sm" role="tab" aria-selected={kind === k} variant={kind === k ? 'default' : 'ghost'} onClick={() => setKind(k)}>
                            {KIND_NAME[k]}
                        </Button>
                    ))}
                </div>
                <Input className="mt-3" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={`Search ${KIND_NAME[kind].toLowerCase()}s`} aria-label="Search" autoFocus />
                <ul className="mt-2 max-h-72 space-y-0.5 overflow-y-auto">
                    {items.map((i) => (
                        <li key={i.id}>
                            <button
                                type="button"
                                disabled={full}
                                className="flex w-full cursor-pointer items-center gap-3 px-2 py-1.5 text-left hover:bg-muted disabled:cursor-default disabled:opacity-50"
                                onClick={() => {
                                    onPick({ kind, id: i.id, label: i.label });
                                    onOpenChange(false);
                                }}
                            >
                                {i.imageId ? <img src={thumbUrl(i.imageId)} alt="" className="cut size-8 shrink-0 object-cover [--cut:4px]" /> : <span className="cut grid size-8 shrink-0 place-items-center bg-muted font-display text-primary [--cut:4px]">{i.label[0]}</span>}
                                <span className="min-w-0 flex-1 truncate">{i.label}</span>
                                <span className="shrink-0 text-xs text-muted-foreground">{i.hint}</span>
                            </button>
                        </li>
                    ))}
                    {!items.length && <li className="px-2 py-1.5 text-sm text-muted-foreground">nothing by that name.</li>}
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

    const submit = async (e: FormEvent) => {
        e.preventDefault();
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
            <DialogContent className="max-w-md">
                <DialogTitle>Send eb to {to?.handle ?? '...'}</DialogTitle>
                <DialogDescription>
                    {as?.isNpc
                        ? `as ${as.handle}. it comes from the GMs, and lands in ${to?.handle}'s account if they bank.`
                        : accounts.length
                          ? `from ${as?.handle}'s account. it lands in ${to?.handle}'s primary account if they bank.`
                          : `${as?.handle ?? 'your character'} doesn't bank, so nothing comes out of an account: the message says you sent it. it lands in ${to?.handle}'s account if they bank.`}
                </DialogDescription>
                <form className="mt-4 space-y-3" onSubmit={(e) => void submit(e)}>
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
                        <p className={cn('text-xs', short ? 'text-destructive' : 'text-muted-foreground')}>
                            {account.name} has <Money amount={account.balance} className={cn('text-xs', short && 'text-destructive')} />.{' '}
                            {as && !as.isNpc && (
                                <Link to={`/runners/${as.slug}/bank`} className="text-accent hover:underline" onClick={() => onOpenChange(false)}>
                                    bank page
                                </Link>
                            )}
                        </p>
                    )}
                    <p className="text-xs text-muted-foreground">money that's been sent stays on the record. if it's wrong, ask for it back.</p>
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
