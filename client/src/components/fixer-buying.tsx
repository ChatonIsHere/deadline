import { type FixerBuyingView, MAX_CLIENTS, type PurchaseDealInput, splitPurchase } from '@shared/fixer-buying';
import { eb } from '@shared/money';
import type { ChatMessageView, ChatPurchaseView } from '@shared/schemas';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmButton, Eb, FieldError, Money } from '@/components/common';
import { RunnerAvatar } from '@/components/runner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { type Tag, TagInput } from '@/components/ui/tag-input';
import { api, useAction, useCrews, useFixerBuying, useRunners, useUser } from '@/lib/api';
import { useUnsavedChanges } from '@/lib/unsaved';
import { cn } from '@/lib/utils';

/** A Fixer's list of who they buy for, in a window. */
export function ClientsButton({ runnerId, name }: { runnerId: string; name: string }) {
    const [open, setOpen] = useState(false);
    const { data } = useFixerBuying(runnerId);
    const clients = data?.clients;
    const count = clients ? clients.runners.length + clients.crews.length : 0;
    return (
        <>
            <Button variant="outline" size="sm" className="w-full" onClick={() => setOpen(true)}>
                Will buy for{clients ? `: ${count || 'nobody'}` : ''}
            </Button>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent aria-describedby={undefined}>
                    <DialogTitle help={`anyone here can pick ${name} under Buy through when they spend money. ${name} is asked in the chat between them each time, and can say no. a crew covers whoever is in it at the time.`}>Who {name} will buy for</DialogTitle>
                    {open && clients && <ClientsForm key={JSON.stringify(clients)} runnerId={runnerId} clients={clients} onDone={() => setOpen(false)} />}
                </DialogContent>
            </Dialog>
        </>
    );
}

function ClientsForm({ runnerId, clients, onDone }: { runnerId: string; clients: NonNullable<FixerBuyingView['clients']>; onDone: () => void }) {
    const { data: runners } = useRunners();
    const { data: crews } = useCrews();
    const saved = [...clients.runners.map((r) => `runner:${r.id}`), ...clients.crews.map((c) => `crew:${c.id}`)];
    const [value, setValue] = useState(saved);
    const changed = JSON.stringify(value) !== JSON.stringify(saved);
    useUnsavedChanges(changed);
    // Those on the list already stay on it, retired or not, until they're taken off
    const people = new Map([...clients.runners, ...(runners ?? []).filter((r) => r.status === 'active' && r.ownerId && r.id !== runnerId)].map((r) => [r.id, r]));
    const groups = new Map([...clients.crews, ...(crews ?? [])].map((c) => [c.id, c.name]));
    const options: Tag[] = [
        ...[...people.values()].map((r) => ({ key: `runner:${r.id}`, label: r.handle, handle: r.slug, kind: 'runner', icon: <RunnerAvatar runner={r} className="size-4" /> })),
        ...[...groups].map(([id, label]) => ({ key: `crew:${id}`, label, kind: 'crew' })),
    ];
    const ids = (kind: string) => value.filter((k) => k.startsWith(`${kind}:`)).map((k) => k.slice(kind.length + 1));
    const over = ids('runner').length > MAX_CLIENTS || ids('crew').length > MAX_CLIENTS;
    const save = useAction(() => api(`/api/bank/runners/${runnerId}/clients`, 'PUT', { runnerIds: ids('runner'), crewIds: ids('crew') }), 'list saved.', onDone);
    return (
        <form
            className="mt-4 space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                if (changed && !over) save.mutate();
            }}
        >
            <div>
                <Label htmlFor="buys-for">Runners and crews</Label>
                <TagInput id="buys-for" options={options} value={value} onChange={setValue} placeholder="Runner or crew" />
                {over && <FieldError className="mt-1">{MAX_CLIENTS} runners and {MAX_CLIENTS} crews at most.</FieldError>}
            </div>
            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onDone}>
                    Cancel
                </Button>
                <Button type="submit" disabled={!changed || over || save.isPending}>
                    Save
                </Button>
            </div>
        </form>
    );
}

const PARTS = [
    { part: 1, label: 'All' },
    { part: 0.5, label: 'Half' },
    { part: 0, label: 'None' },
];

/**
 * The Fixer's side of a purchase, as typed: their discount (what their rank gets them, to start
 * with) and how much of it goes back to the buyer. Until an amount is typed, that's all, half or
 * none of it, and follows the discount.
 */
export function useDeal(amount: number, usual: number) {
    const [typedOff, setDiscount] = useState<string | null>(null);
    const [part, setPart] = useState(1);
    const [typed, setBack] = useState<string | null>(null);
    const discount = typedOff ?? String(usual);
    const percent = /^\d{1,2}$/.test(discount.trim()) ? Number(discount) : null;
    const { off } = splitPurchase(amount, percent ?? 0, 0);
    const back = typed ?? String(Math.floor(off * part));
    const n = /^\d+$/.test(back.trim()) ? Number(back) : null;
    const deal: PurchaseDealInput | null = percent !== null && n !== null && n <= off ? { discount: percent, back: n } : null;
    return {
        amount,
        discount,
        setDiscount,
        setBack,
        part: typed === null ? part : null,
        pick: (p: number) => {
            setPart(p);
            setBack(null);
        },
        /** Null while something typed isn't right */
        deal,
        problem: percent === null ? 'The discount is a whole number from 0 to 99.' : n === null ? 'Enter how much goes back, 0 or more.' : n > off ? `The discount is ${eb(off)}, so that's the most that can go back.` : null,
        ...splitPurchase(amount, percent ?? 0, Math.min(n ?? 0, off)),
        /** As typed */
        back,
        reset: () => {
            setDiscount(null);
            setPart(1);
            setBack(null);
        },
    };
}

/** The discount and who gets how much of it, with what each ends up paying and keeping. */
export function DealFields({ split: s, buyer, fixer }: { split: ReturnType<typeof useDeal>; buyer: string; fixer: string }) {
    return (
        <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
                <div>
                    <Label htmlFor="deal-off" help={`what ${fixer} got off the full price. it starts at their Operator deal: 10% from Rank 1, 20% from Rank 9. put 0 if the Haggle roll failed.`}>
                        Discount
                    </Label>
                    <Input id="deal-off" type="number" min={0} max={99} value={s.discount} onChange={(e) => s.setDiscount(e.target.value)} after="%" />
                </div>
                <div>
                    <Label htmlFor="deal-back" help={`how much of the discount comes off what ${buyer} pays. ${fixer} keeps the rest.`}>
                        Back to {buyer}
                    </Label>
                    <Input id="deal-back" type="number" min={0} max={s.off} value={s.back} onChange={(e) => s.setBack(e.target.value)} after="eb" />
                </div>
            </div>
            <div role="group" aria-label={`How much of the discount goes back to ${buyer}`} className="grid grid-cols-3 gap-2">
                {PARTS.map((p) => (
                    <Button key={p.label} type="button" size="sm" variant={s.part === p.part ? 'accent' : 'outline'} aria-pressed={s.part === p.part} onClick={() => s.pick(p.part)}>
                        {p.label}
                    </Button>
                ))}
            </div>
            {s.problem ? (
                <FieldError>{s.problem}</FieldError>
            ) : (
                <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 text-sm">
                    <dt className="text-muted-foreground">The seller gets</dt>
                    <dd className="text-right">
                        <Eb amount={s.seller} />
                    </dd>
                    <dt className="text-muted-foreground">{fixer} keeps</dt>
                    <dd className="text-right">
                        <Eb amount={s.kept} />
                    </dd>
                    <dt>{buyer} pays</dt>
                    <dd className="text-right">
                        <Eb amount={s.pays} className="text-base" />
                    </dd>
                </dl>
            )}
        </div>
    );
}

const STATUS: Record<ChatPurchaseView['status'], string> = { open: 'waiting', paid: 'bought', declined: 'declined', cancelled: 'cancelled' };

/**
 * Something a runner asked a Fixer to buy for them, in their chat. The Fixer's player buys it or
 * declines; the buyer can cancel it until then, and after a no pays the full price or cancels.
 * Once bought, it says who got what.
 */
export function PurchaseCard({ purchase: p, buyer, onChange }: { purchase: ChatPurchaseView; buyer: string; onChange: (m: ChatMessageView) => void }) {
    const me = useUser();
    const queryClient = useQueryClient();
    const [buying, setBuying] = useState(false);
    const [busy, setBusy] = useState(false);
    const open = p.status === 'open';
    const answers = open && (p.fixer.ownerId ? p.fixer.ownerId === me.id : me.isAdmin);
    const buyers = p.buyerOwnerId === me.id || me.isAdmin;
    const declined = p.status === 'declined' && buyers;
    const cancels = (open && !answers && buyers) || declined;
    const answer = async (what: 'decline' | 'cancel' | 'pay') => {
        setBusy(true);
        try {
            const message = await api<ChatMessageView | null>(`/api/bank/purchases/${p.id}/${what}`, 'POST');
            if (message) onChange(message);
            if (what === 'pay') {
                toast.success(`${eb(p.amount)} paid.`);
                void queryClient.invalidateQueries({ queryKey: ['bank'] });
            }
        } catch (err) {
            toast.error((err as Error).message);
        } finally {
            setBusy(false);
        }
    };
    return (
        <div className={cn('cut-frame my-2 max-w-md space-y-2 px-4 py-3 [--cut:10px]', open || declined ? '[--frame:var(--color-accent)]' : '[--frame:var(--color-border)]')}>
            <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-lg">🤝</span>
                <Money amount={p.amount} className={cn('text-xl', (p.status === 'cancelled' || (p.status === 'declined' && !declined)) && 'text-muted-foreground line-through')} />
                <span className="text-sm text-muted-foreground">
                    {buyer} asks {p.fixer.handle} to buy
                </span>
                <Badge variant={open ? 'accent' : p.status === 'paid' ? 'success' : 'muted'} className="ml-auto self-center">
                    {STATUS[p.status]}
                </Badge>
            </p>
            <p className="text-sm break-words">{p.note}</p>
            {p.deal && (
                <p className="text-sm text-muted-foreground">
                    {p.deal.discount}% off. <Eb amount={p.deal.back} /> back to {buyer}, <Eb amount={p.deal.kept} /> to {p.fixer.handle}.
                </p>
            )}
            {p.status === 'paid' && !p.deal && (
                <p className="text-sm text-muted-foreground">
                    {buyer} paid the full price without {p.fixer.handle}.
                </p>
            )}
            {(answers || cancels) && (
                <div className="flex justify-end gap-2">
                    {cancels && (
                        <Button size="sm" variant="ghost" disabled={busy} onClick={() => void answer('cancel')}>
                            Cancel
                        </Button>
                    )}
                    {declined && <ConfirmButton size="sm" variant="accent" disabled={busy} label="Pay full price" title="Pay it yourself?" description={`${p.note}. ${eb(p.amount)} comes out of the account ${buyer} picked when they asked.`} onConfirm={() => void answer('pay')} />}
                    {answers && (
                        <>
                            <ConfirmButton size="sm" disabled={busy} label="Decline" title={`Decline ${buyer}'s request?`} description={`${p.note}, ${eb(p.amount)}. ${buyer} can still pay the full price themselves.`} onConfirm={() => void answer('decline')} />
                            <Button size="sm" variant="accent" disabled={busy} onClick={() => setBuying(true)}>
                                Buy it
                            </Button>
                        </>
                    )}
                </div>
            )}
            {answers && <BuyDialog open={buying} onOpenChange={setBuying} purchase={p} buyer={buyer} onBought={onChange} />}
        </div>
    );
}

/** The Fixer buying it: their discount, and how it's shared. */
function BuyDialog({ open, onOpenChange, purchase: p, buyer, onBought }: { open: boolean; onOpenChange: (open: boolean) => void; purchase: ChatPurchaseView; buyer: string; onBought: (m: ChatMessageView) => void }) {
    const queryClient = useQueryClient();
    const split = useDeal(p.amount, p.fixer.deal);
    const [busy, setBusy] = useState(false);
    const buy = async () => {
        setBusy(true);
        try {
            const message = await api<ChatMessageView | null>(`/api/bank/purchases/${p.id}/buy`, 'POST', split.deal);
            toast.success(`bought for ${buyer}.`);
            onOpenChange(false);
            if (message) onBought(message);
            void queryClient.invalidateQueries({ queryKey: ['bank'] });
        } catch (err) {
            toast.error((err as Error).message);
        } finally {
            setBusy(false);
        }
    };
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent aria-describedby={undefined}>
                <DialogTitle help={`takes what ${buyer} pays out of the account they picked, and puts what ${p.fixer.handle} keeps in their primary account, if they bank.`}>Buy for {buyer}</DialogTitle>
                <form
                    className="mt-4 space-y-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (split.deal && !busy) void buy();
                    }}
                >
                    <p className="text-sm break-words">
                        {p.note}, <Eb amount={p.amount} />
                    </p>
                    <DealFields split={split} buyer={buyer} fixer={p.fixer.handle} />
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={!split.deal || busy}>
                            Buy it
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
