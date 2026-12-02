import { periodName } from '@shared/downtime';
import { type BankAccountView, type BankEntryKind, MAX_ACCOUNT_NAME, MAX_BANK_AMOUNT, MAX_BANK_NOTE, type RunnerBankView, type RunnerCard } from '@shared/schemas';
import { Star } from 'lucide-react';
import { type FormEvent, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { ConfirmButton, Loading, Money, Say } from '@/components/common';
import { RunnerAvatar, RunnerChip } from '@/components/runner';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Combobox, type Suggestion } from '@/components/ui/combobox';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { api, useAction, useChatCharacters, useRunner, useRunnerBank, useUser } from '@/lib/api';
import { itemFacts, itemKey, useItemCatalog } from '@/lib/items';
import { useTimeZone } from '@/lib/time';
import { useUnsavedChanges } from '@/lib/unsaved';
import { cn } from '@/lib/utils';

const KIND_LABEL: Record<BankEntryKind, string> = {
    opening: 'Opening balance',
    gig: 'Gig pay',
    transferIn: 'Sent to them',
    transferOut: 'Sent',
    spend: 'Spent',
    crewDonation: 'Into a crew fund',
    crewWithdrawal: 'From a crew fund',
    rent: 'HQ rent',
    admin: 'Admin correction',
    bills: 'Living costs',
};

/** Signed, with thousands: +1,200eb, −300eb */
const money = (n: number) => `${n < 0 ? '−' : '+'}${Math.abs(n).toLocaleString('en-GB')}eb`;
const whole = (s: string) => Number.isInteger(Number(s)) && Number(s) > 0;

/**
 * A runner's bank accounts, on their own page off their profile. Optional: a runner is in once
 * they open an account. Only their player and admins get it.
 */
export function RunnerBankPage() {
    const { id } = useParams();
    const { data: runner, isError } = useRunner(id);
    const { data: bank, isError: noBank } = useRunnerBank(runner?.id, !!runner?.downtime);

    if (isError) return <Say>no such runner.</Say>;
    if (!runner) return <Loading>pulling records...</Loading>;
    // Only the runner's player and admins get private things like downtime, and banking with them
    if (!runner.downtime || !runner.ownerId || noBank) return <Navigate to={`/runners/${runner.slug}`} replace />;
    if (!bank) return <Loading>pulling records...</Loading>;

    const open = bank.accounts.filter((a) => !a.closed);
    const closed = bank.accounts.filter((a) => a.closed);
    const total = open.reduce((sum, a) => sum + a.balance, 0);
    const active = runner.status === 'active';

    return (
        <div className="space-y-5">
            <Link to={`/runners/${runner.slug}`} className="group flex w-fit items-center gap-3">
                <RunnerAvatar runner={runner} large className="size-12 text-xl [--cut:6px]" />
                <div>
                    <p className="text-xs tracking-widest text-muted-foreground">// BANK</p>
                    <h1 className="text-2xl text-primary group-hover:underline">{runner.handle}</h1>
                </div>
            </Link>

            {open.length > 0 && (
                <div className="space-y-1 text-sm text-muted-foreground">
                    <p>
                        <Money amount={total} className="text-lg" /> across {open.length} account{open.length === 1 ? '' : 's'}
                    </p>
                    <p>gig pay and money sent to {runner.handle} go into {open.length === 1 ? open[0].name : 'the starred one'}.</p>
                </div>
            )}

            {bank.owed.length > 0 && <OwedBills bank={bank} accounts={open} />}

            {bank.invites.length > 0 && <Invites bank={bank} />}

            {!open.length && !closed.length && (
                <Card className="max-w-2xl space-y-3">
                    <CardTitle>Banking</CardTitle>
                    <Say>optional. open an account and {runner.handle}'s gig pay, money sent to them and what they spend gets kept here. leave it and nothing changes on their profile.</Say>
                </Card>
            )}

            <div className="grid items-start gap-5 lg:grid-cols-2">
                {open.map((a) => (
                    <AccountCard key={a.id} account={a} runner={bank.runner} />
                ))}
                {active && <OpenAccount runnerId={runner.id} first={!open.length} />}
                {bank.crewFunds.length > 0 && (
                    <Card className="space-y-3">
                        <CardTitle help="put money in from the HQ page. founders can pay it out into a runner's account.">Crew funds</CardTitle>
                        <ul className="space-y-1">
                            {bank.crewFunds.map((f) => (
                                <li key={f.crewId} className="flex items-center justify-between gap-3 text-sm">
                                    <Link to={`/crews/${f.slug}/hq`} className="text-accent hover:underline">
                                        {f.name}
                                    </Link>
                                    <Money amount={f.balance} />
                                </li>
                            ))}
                        </ul>
                    </Card>
                )}
            </div>

            {closed.length > 0 && (
                <details className="max-w-2xl">
                    <summary className="cursor-pointer text-sm text-muted-foreground">closed accounts ({closed.length})</summary>
                    <div className="mt-3 space-y-5">
                        {closed.map((a) => (
                            <AccountCard key={a.id} account={a} runner={bank.runner} />
                        ))}
                    </div>
                </details>
            )}
        </div>
    );
}

/**
 * Months of living costs the month start couldn't take from the starred account, to pay from
 * any of the runner's accounts. Earlier months stay due until they're paid.
 */
function OwedBills({ bank, accounts }: { bank: RunnerBankView; accounts: BankAccountView[] }) {
    const [picked, setPicked] = useState('');
    const from = accounts.find((a) => a.id === picked) ?? accounts.find((a) => a.primary) ?? accounts[0];
    const pay = useAction((month: string) => api(`/api/runners/${bank.runner.id}/downtime/bills`, 'POST', { month, accountId: from?.id }), 'paid.');
    return (
        <Card role="alert" className="max-w-2xl space-y-3 [--frame:var(--color-destructive)]">
            <CardTitle help="rent and lifestyle, each month. it comes out of the starred account at the month start when that has enough. skipping a month owes nothing.">Living costs due</CardTitle>
            <ul className="space-y-2">
                {bank.owed.map((b) => (
                    <li key={b.month} className="flex flex-wrap items-center gap-3">
                        <span className="min-w-0 flex-1 text-sm">{periodName(b.month)}</span>
                        <Money amount={b.amount} />
                        <Button size="sm" onClick={() => pay.mutate(b.month)} disabled={!from || from.balance < b.amount || pay.isPending}>
                            Pay
                        </Button>
                    </li>
                ))}
            </ul>
            {accounts.length > 1 && from && (
                <div>
                    <Label>Pay from</Label>
                    <Select value={from.id} onChange={setPicked} options={accounts.map((a) => ({ value: a.id, label: a.name, hint: `${a.balance.toLocaleString('en-GB')}eb` }))} />
                </div>
            )}
            {!from ? (
                <Say>no open account to pay from. open one below.</Say>
            ) : (
                bank.owed.some((b) => b.amount > from.balance) && (
                    <p className="text-xs text-muted-foreground">
                        {from.name} has {from.balance.toLocaleString('en-GB')}eb.
                    </p>
                )
            )}
        </Card>
    );
}

/** Accounts other runners asked this one to share. */
function Invites({ bank }: { bank: RunnerBankView }) {
    const accept = useAction((accountId: string) => api(`/api/bank/accounts/${accountId}/accept`, 'POST', { runnerId: bank.runner.id }), 'account shared. it shows here now.');
    const decline = useAction((accountId: string) => api(`/api/bank/accounts/${accountId}/decline`, 'POST', { runnerId: bank.runner.id }), 'invite turned down.');
    return (
        <Card className="max-w-2xl space-y-3 [--frame:var(--color-accent)]">
            <CardTitle>Shared with {bank.runner.handle}</CardTitle>
            <ul className="space-y-3">
                {bank.invites.map((i) => (
                    <li key={i.accountId} className="flex flex-wrap items-center gap-3">
                        <span className="min-w-0 flex-1 text-sm">
                            <span className="font-semibold">{i.by}</span> asked {bank.runner.handle} to share <span className="text-primary">{i.name}</span>, held by {i.holders.map((h) => h.handle).join(', ')}.
                        </span>
                        <Button size="sm" onClick={() => accept.mutate(i.accountId)} disabled={accept.isPending}>
                            Accept
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => decline.mutate(i.accountId)} disabled={decline.isPending}>
                            Decline
                        </Button>
                    </li>
                ))}
            </ul>
        </Card>
    );
}

function OpenAccount({ runnerId, first }: { runnerId: string; first: boolean }) {
    const [shown, setShown] = useState(first);
    const [name, setName] = useState(first ? 'Main' : '');
    const [opening, setOpening] = useState('');
    const save = useAction(
        () => api('/api/bank/accounts', 'POST', { runnerId, name: name.trim(), opening: Number(opening || 0) }),
        'account opened.',
        () => {
            setName('');
            setOpening('');
            setShown(false);
        },
    );
    const valid = !!name.trim() && Number.isInteger(Number(opening || 0)) && Number(opening || 0) >= 0;
    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (valid) save.mutate();
    };
    if (!shown) {
        return (
            <Button variant="outline" className="w-fit" onClick={() => setShown(true)}>
                Open another account
            </Button>
        );
    }
    return (
        <Card className="space-y-3">
            <CardTitle help="what's in it to start is set once, now. after that money only comes in from gigs, other runners and crew funds.">Open an account</CardTitle>
            <form onSubmit={submit} className="grid gap-3 sm:grid-cols-[1fr_9rem_auto] sm:items-end">
                <div>
                    <Label htmlFor="open-name">Name</Label>
                    <Input id="open-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={MAX_ACCOUNT_NAME} placeholder="Main" />
                </div>
                <div>
                    <Label htmlFor="open-balance">Starts with (eb)</Label>
                    <Input id="open-balance" type="number" min={0} max={MAX_BANK_AMOUNT} value={opening} onChange={(e) => setOpening(e.target.value)} placeholder="0" />
                </div>
                <Button type="submit" disabled={!valid || save.isPending}>
                    Open
                </Button>
            </form>
        </Card>
    );
}

/** One account: what's in it, who holds it, spending, sharing, and its history. */
function AccountCard({ account: a, runner }: { account: BankAccountView; runner: RunnerCard }) {
    const me = useUser();
    const tz = useTimeZone();
    const url = `/api/bank/accounts/${a.id}`;
    const as = { runnerId: runner.id };
    const primary = useAction(() => api(`${url}/primary`, 'POST', as), `${a.name} is ${runner.handle}'s primary account now.`);
    const leave = useAction(() => api(`${url}/leave`, 'POST', as), `${runner.handle} is off ${a.name}.`);
    const close = useAction(() => api(`${url}/close`, 'POST', as), `${a.name} closed.`);
    const uninvite = useAction((runnerId: string) => api(`${url}/uninvite`, 'POST', { asRunnerId: runner.id, runnerId }), 'invite taken back.');
    const shared = a.holders.length > 1;
    const active = runner.status === 'active';

    return (
        <Card className={cn('space-y-4', a.closed && 'opacity-70')}>
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                    <CardTitle>
                        <span className="inline-flex items-center gap-2">
                            {a.primary && <Star className="size-4 fill-primary text-primary" aria-label="Primary" />}
                            {a.name}
                            {a.closed && <span className="text-xs text-muted-foreground">closed</span>}
                        </span>
                    </CardTitle>
                    <p className="font-display text-3xl">
                        <Money amount={a.balance} className="text-3xl" />
                    </p>
                </div>
                {!a.closed && active && (
                    <div className="flex flex-wrap gap-2">
                        {!a.primary && (
                            <Button size="sm" variant="outline" onClick={() => primary.mutate()} disabled={primary.isPending}>
                                Make primary
                            </Button>
                        )}
                        <Rename account={a} runnerId={runner.id} />
                        {shared ? (
                            <ConfirmButton size="sm" label="Leave" title={`Take ${runner.handle} off ${a.name}?`} description="The others keep it, and what's in it." onConfirm={() => leave.mutate()} />
                        ) : (
                            <ConfirmButton
                                size="sm"
                                label="Close"
                                title={`Close ${a.name}?`}
                                description="Only an empty account closes. Its history stays here."
                                onConfirm={() => close.mutate()}
                                disabled={a.balance !== 0}
                            />
                        )}
                    </div>
                )}
            </div>

            <div className="space-y-1">
                <p className="text-xs text-muted-foreground">{shared ? 'held by' : 'held by only'}</p>
                <div className="flex flex-wrap gap-2">
                    {a.holders.map((h) => (
                        <RunnerChip key={h.id} runner={h} />
                    ))}
                    {a.invited.map((h) => (
                        <span key={h.id} className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            {h.handle} (asked)
                            {!a.closed && active && (
                                <button type="button" className="text-accent hover:underline" onClick={() => uninvite.mutate(h.id)}>
                                    take back
                                </button>
                            )}
                        </span>
                    ))}
                </div>
            </div>

            {!a.closed && active && (
                <>
                    <Spend account={a} runnerId={runner.id} />
                    <Invite account={a} runnerId={runner.id} />
                </>
            )}
            {!a.closed && me.isAdmin && <Adjust account={a} runnerId={runner.id} />}

            <div className="space-y-2">
                <p className="text-xs tracking-widest text-muted-foreground">HISTORY</p>
                {a.entries.length ? (
                    <ul className="space-y-2">
                        {a.entries.map((e) => (
                            <li key={e.id} className="live-in flex items-start gap-3 text-sm">
                                <span className={cn('w-24 shrink-0 text-right font-display', e.amount < 0 ? 'text-destructive' : 'text-primary')}>{money(e.amount)}</span>
                                <span className="min-w-0 flex-1">
                                    <span className="break-words">{e.note ?? KIND_LABEL[e.kind]}</span>
                                    <span className="block text-xs text-muted-foreground">
                                        {[e.note ? KIND_LABEL[e.kind] : null, e.by, new Date(e.at).toLocaleDateString('en-GB', { timeZone: tz })].filter(Boolean).join(' · ')}
                                    </span>
                                </span>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <Say>nothing yet.</Say>
                )}
            </div>
        </Card>
    );
}

function Rename({ account, runnerId }: { account: BankAccountView; runnerId: string }) {
    const [editing, setEditing] = useState(false);
    const [name, setName] = useState(account.name);
    const save = useAction(() => api(`/api/bank/accounts/${account.id}`, 'PATCH', { runnerId, name: name.trim() }), 'renamed.', () => setEditing(false));
    if (!editing) {
        return (
            <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
                Rename
            </Button>
        );
    }
    return (
        <form
            className="flex gap-2"
            onSubmit={(e) => {
                e.preventDefault();
                if (name.trim()) save.mutate();
            }}
        >
            <Input className="h-8 w-36" value={name} onChange={(e) => setName(e.target.value)} maxLength={MAX_ACCOUNT_NAME} aria-label="Account name" autoFocus />
            <Button size="sm" type="submit" disabled={!name.trim() || save.isPending}>
                Save
            </Button>
        </form>
    );
}

/** What the "what for" box suggests: what this account paid for before, then the books' items. */
function useSpendSuggestions(spentOn: string[]): Suggestion[] {
    const catalog = useItemCatalog();
    return useMemo(() => {
        const have = new Set(spentOn.map(itemKey));
        return [...spentOn.map((value) => ({ value, hint: 'before' })), ...(catalog?.items ?? []).filter((i) => !have.has(itemKey(i.name))).map((i) => ({ value: i.name, hint: itemFacts(i) }))];
    }, [spentOn, catalog]);
}

/** Money out: how much and what for. Picking an item from the books fills in its price. */
function Spend({ account, runnerId }: { account: BankAccountView; runnerId: string }) {
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');
    const catalog = useItemCatalog();
    const suggestions = useSpendSuggestions(account.spentOn);
    useUnsavedChanges(!!amount || !!note.trim());
    const save = useAction(
        () => api(`/api/bank/accounts/${account.id}/spend`, 'POST', { asRunnerId: runnerId, amount: Number(amount), note: note.trim() }),
        'spend recorded.',
        () => {
            setAmount('');
            setNote('');
        },
    );
    const pickNote = (value: string) => {
        setNote(value);
        const known = catalog?.byName.get(itemKey(value));
        if (known?.price && !amount) setAmount(String(known.price));
    };
    const valid = whole(amount) && Number(amount) <= account.balance && !!note.trim();
    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                if (valid) save.mutate();
            }}
        >
            <Label htmlFor={`spend-${account.id}`}>Spend</Label>
            <div className="flex gap-2">
                <div className="min-w-0 flex-1">
                    <Combobox id={`spend-${account.id}`} value={note} onChange={pickNote} suggestions={suggestions} maxLength={MAX_BANK_NOTE} placeholder="What on? Search the books or type anything" openEmpty={false} />
                </div>
                <Input className="w-24 shrink-0" type="number" min={1} max={account.balance} value={amount} onChange={(e) => setAmount(e.target.value)} aria-label="Spend: amount" placeholder="eb" />
                <Button type="submit" variant="outline" className="mt-0.5 shrink-0" disabled={!valid || save.isPending}>
                    Record
                </Button>
            </div>
            {whole(amount) && Number(amount) > account.balance && <p className="mt-1 text-xs text-destructive">{account.name} only has {account.balance.toLocaleString('en-GB')}eb.</p>}
        </form>
    );
}

/** Ask another runner to share the account. Their player says yes or no. */
function Invite({ account, runnerId }: { account: BankAccountView; runnerId: string }) {
    const [open, setOpen] = useState(false);
    const [who, setWho] = useState('');
    const { data: others } = useChatCharacters('to');
    const taken = new Set([...account.holders, ...account.invited].map((r) => r.id));
    const options = (others ?? []).filter((r) => !r.isNpc && !taken.has(r.id)).map((r) => ({ value: r.id, label: r.handle }));
    const save = useAction(
        () => api(`/api/bank/accounts/${account.id}/invite`, 'POST', { asRunnerId: runnerId, runnerId: who }),
        'asked. their player says yes or no.',
        () => {
            setWho('');
            setOpen(false);
        },
    );
    if (!open) {
        return (
            <button type="button" className="text-sm text-accent hover:underline" onClick={() => setOpen(true)}>
                share this account with another runner
            </button>
        );
    }
    return (
        <div>
            <Label>Share with</Label>
            <div className="flex gap-2">
                <Select value={who} onChange={setWho} options={options} placeholder="Pick a runner" className="min-w-0 flex-1" />
                <Button variant="outline" className="shrink-0" disabled={!who || save.isPending} onClick={() => save.mutate()}>
                    Ask
                </Button>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">once they say yes, they can do everything you can with it.</p>
        </div>
    );
}

/** Admins: money in or out, and why. */
function Adjust({ account, runnerId }: { account: BankAccountView; runnerId: string }) {
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');
    const n = Number(amount);
    const save = useAction(
        () => api(`/api/bank/accounts/${account.id}/adjust`, 'POST', { runnerId, amount: n, note: note.trim() }),
        'balance corrected.',
        () => {
            setAmount('');
            setNote('');
        },
    );
    const valid = Number.isInteger(n) && n !== 0 && !!note.trim();
    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                if (valid) save.mutate();
            }}
        >
            <Label>Correct (admin)</Label>
            <div className="flex gap-2">
                <Input className="w-24 shrink-0" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} aria-label="Correction: amount, minus to take away" placeholder="±eb" />
                <Input className="min-w-0 flex-1" value={note} onChange={(e) => setNote(e.target.value)} maxLength={MAX_BANK_NOTE} placeholder="Why?" aria-label="Correction: why" />
                <Button type="submit" variant="outline" className="mt-0.5 shrink-0" disabled={!valid || save.isPending}>
                    Apply
                </Button>
            </div>
        </form>
    );
}
