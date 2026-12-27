import type { HomeRentView, RunnerBankView, RunnerView, SharingView } from '@shared/schemas';
import { MAX_ACCOUNT_NAME, MAX_BANK_AMOUNT } from '@shared/schemas';
import { eb } from '@shared/money';
import { useState } from 'react';
import { Link } from 'react-router';
import { ConfirmDialog, Eb, FieldError, Money } from '@/components/common';
import { Bar } from '@/components/goal';
import { RoomForm } from '@/components/shared-rooms';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { MoreMenu } from '@/components/ui/menu';
import { Select } from '@/components/ui/select';
import { api, useAction } from '@/lib/api';
import { useUnsavedChanges } from '@/lib/unsaved';

type Person = HomeRentView['people'][number];

/** "1 January" */
const dueDay = (month: string) => new Date(`${month}-01T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const wholeOr0 = (s: string) => s === '' || (Number.isInteger(Number(s)) && Number(s) >= 0);

/**
 * The rent on the place a runner lives in, on their Home page: what's due, and with a rent
 * account, what each person living there has paid in toward their own share. Whoever has the place
 * opens and runs the account.
 */
export function RentCard({ runner, bank, sharing }: { runner: RunnerView; bank: RunnerBankView | undefined; sharing: SharingView | undefined }) {
    const [open, setOpen] = useState<'open' | 'pay' | 'split' | 'rename' | 'close' | null>(null);
    const rent = bank?.rent;
    const done = () => setOpen(null);
    const close = useAction(() => api(`/api/bank/runners/${runner.id}/rent`, 'DELETE'), 'rent account closed.');
    if (!bank || !rent) return null;
    const accounts = bank.accounts.filter((a) => !a.closed);
    const active = runner.status === 'active';
    const manages = rent.canManage && active;
    const lets = sharing?.home?.rooms.filter((r) => r.tenant) ?? [];
    const mine = rent.people.find((p) => p.runner.id === runner.id);
    const payer = accounts.find((a) => a.bills) ?? accounts.find((a) => a.primary);
    return (
        <Card id="rent" className="scroll-mt-16 space-y-4">
            <CardTitle
                private
                help={
                    rent.account
                        ? `on the 1st, everyone's share comes out of their own money in here, never anyone else's. what's extra stays theirs for the next month. if someone's money here doesn't cover their share, all of it comes out of their primary account, and if that's short too, only they owe it. to take yours back out, transfer it on Banking. moving out gives it back.${rent.owned ? ` the rent goes to ${rent.host.handle}, who owns the place.` : ''}`
                        : manages
                          ? `a rent account is for saving up for the rent, together or alone. it keeps track of who paid in what, and on the 1st everyone's share comes out of their own money in it. without one, each share comes out of that runner's own accounts.`
                          : `their share comes out of their own accounts on the 1st, with the rest of their living costs. ${rent.host.handle} can open a rent account for the place, for everyone living there to pay into.`
                }
                actions={
                    manages &&
                    rent.account && (
                        <MoreMenu
                            items={[
                                { key: 'rename', label: 'Rename', onSelect: () => setOpen('rename') },
                                { key: 'close', label: 'Close the account', hint: 'everyone gets back what they have in it', danger: true, onSelect: () => setOpen('close') },
                            ]}
                        />
                    )
                }
            >
                Rent
            </CardTitle>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
                <p>
                    {rent.canManage || rent.account ? '' : `${runner.handle}'s share: `}
                    <Eb amount={rent.due} /> due {dueDay(rent.month)}
                </p>
                {rent.account && (
                    <p className="flex items-baseline gap-2 text-xs text-muted-foreground">
                        in {rent.account.name} <Money roll amount={rent.account.balance} className="text-xl" />
                    </p>
                )}
            </div>
            <ul className="space-y-3">
                {rent.people.map((p) => (
                    <PersonRow key={p.runner.id} person={p} rent={rent} />
                ))}
            </ul>
            {!rent.account && !rent.canManage && payer && <p className="text-xs text-muted-foreground">comes out of {payer.name}.</p>}
            {!accounts.length && active && (
                <p className="text-xs text-muted-foreground">{runner.handle} doesn't bank, so nothing comes out by itself. open an account on Banking to use this.</p>
            )}
            {active && (
                <div className="flex flex-wrap justify-end gap-2">
                    {manages && lets.length > 0 && (
                        <Button variant="outline" onClick={() => setOpen('split')}>
                            Change the split
                        </Button>
                    )}
                    {!accounts.length ? (
                        <Button asChild variant="outline">
                            <Link to={`/runners/${runner.slug}/bank`}>Open Banking</Link>
                        </Button>
                    ) : rent.account ? (
                        <Button onClick={() => setOpen('pay')}>Pay in</Button>
                    ) : (
                        manages && <Button onClick={() => setOpen('open')}>Open a rent account</Button>
                    )}
                </div>
            )}
            <Dialog open={open !== null && open !== 'close'} onOpenChange={(o) => !o && done()}>
                <DialogContent className="max-w-lg" aria-describedby={undefined}>
                    {open === 'pay' && <PayIn bank={bank} rent={rent} mine={mine} onDone={done} />}
                    {open === 'open' && <OpenRent bank={bank} rent={rent} onDone={done} />}
                    {open === 'rename' && rent.account && <RenameRent runner={runner} name={rent.account.name} onDone={done} />}
                    {open === 'split' && sharing?.home && <Split runner={runner} home={sharing.home} rent={rent} onDone={done} />}
                </DialogContent>
            </Dialog>
            {rent.account && (
                <ConfirmDialog
                    open={open === 'close'}
                    onOpenChange={(o) => !o && done()}
                    title={`Close ${rent.account.name}?`}
                    description="Everyone gets back what they have in it, and the rent comes out of their own accounts again. Its history stays."
                    confirmLabel="Close it"
                    onConfirm={() => close.mutate()}
                />
            )}
        </Card>
    );
}

/** One person living there: what of the account is theirs, against their share */
function PersonRow({ person: p, rent }: { person: Person; rent: HomeRentView }) {
    const covered = p.balance >= p.due;
    const left = p.due - p.balance;
    const gets = rent.owned && p.runner.id === rent.host.id;
    return (
        <li className="space-y-1 text-sm">
            <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                <Link to={`/runners/${p.runner.slug}`} className="min-w-0 truncate text-primary underline underline-offset-2">
                    {p.runner.handle}
                </Link>
                {rent.account && (p.due > 0 || p.balance > 0) ? (
                    <span>
                        <Eb amount={p.balance} /> paid in{p.due > 0 && <> of <Eb amount={p.due} /></>}
                    </span>
                ) : p.due > 0 ? (
                    <span>
                        <Eb amount={p.due} /> a month
                    </span>
                ) : (
                    <span className="text-muted-foreground">{gets ? 'gets the rent' : 'pays nothing'}</span>
                )}
            </p>
            {rent.account && p.due > 0 && (
                <>
                    <Bar part={p.balance / p.due} tone={covered ? 'success' : 'destructive'} label={`${p.runner.handle}: ${eb(p.balance)} paid in of ${eb(p.due)}`} />
                    <p className={covered ? 'text-xs text-success' : 'text-xs text-destructive'}>
                        {covered ? 'covered' : <><Eb amount={left} /> short</>}
                        {p.balance > p.due && <>, <Eb amount={p.balance - p.due} /> extra</>}
                    </p>
                </>
            )}
            {p.owed > 0 && (
                <p className="text-xs text-destructive">
                    owes <Eb amount={p.owed} /> from earlier months
                </p>
            )}
        </li>
    );
}

/** Into the rent account. Whoever has the place says whose share it counts for. */
function PayIn({ bank, rent, mine, onDone }: { bank: RunnerBankView; rent: HomeRentView; mine: Person | undefined; onDone: () => void }) {
    const accounts = bank.accounts.filter((a) => !a.closed);
    const toGo = (p: Person | undefined) => (p && p.due > p.balance ? String(p.due - p.balance) : '');
    const [from, setFrom] = useState((accounts.find((a) => a.primary) ?? accounts[0]).id);
    const [who, setWho] = useState(bank.runner.id);
    const [amount, setAmount] = useState(toGo(mine));
    const [touched, setTouched] = useState(false);
    const [error, setError] = useState('');
    useUnsavedChanges(touched);
    const account = accounts.find((a) => a.id === from) ?? accounts[0];
    const n = Number(amount);
    const pay = useAction(() => api(`/api/bank/runners/${bank.runner.id}/rent/pay`, 'POST', { accountId: account.id, amount: n, forId: who === bank.runner.id ? null : who }), 'paid in.', onDone);
    const submit = () => {
        if (!Number.isInteger(n) || n < 1) return setError('Give an amount in whole eb.');
        if (n > account.balance) return setError(`${account.name} has ${eb(account.balance)}. Pay in less, or from another account.`);
        setError('');
        pay.mutate();
    };
    const others = rent.canManage && rent.people.length > 1;
    return (
        <form
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                submit();
            }}
        >
            <DialogTitle help={others ? "it's theirs once it's in: it goes toward that person's share, and back to them if they move out. money the others put in stays theirs." : `it goes toward ${bank.runner.handle}'s own share, and stays theirs until it's used.`}>Pay in</DialogTitle>
            {others && (
                <div>
                    <Label htmlFor="rent-for">Counts for</Label>
                    <Select
                        id="rent-for"
                        value={who}
                        onChange={(id) => {
                            setWho(id);
                            if (!touched) setAmount(toGo(rent.people.find((p) => p.runner.id === id)));
                        }}
                        options={rent.people.map((p) => ({ value: p.runner.id, label: p.runner.handle, hint: p.due > p.balance ? `${eb(p.due - p.balance)} short` : p.due ? 'covered' : undefined }))}
                    />
                </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
                <div>
                    <Label htmlFor="rent-from">From</Label>
                    <Select id="rent-from" value={account.id} onChange={setFrom} options={accounts.map((a) => ({ value: a.id, label: a.name, hint: eb(a.balance) }))} />
                </div>
                <div>
                    <Label htmlFor="rent-amount">Amount</Label>
                    <Input
                        id="rent-amount"
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={MAX_BANK_AMOUNT}
                        value={amount}
                        onChange={(e) => {
                            setAmount(e.target.value);
                            setTouched(true);
                        }}
                        after="eb"
                    />
                </div>
            </div>
            <FieldError>{error}</FieldError>
            <Buttons label="Pay in" busy={pay.isPending} onCancel={onDone} />
        </form>
    );
}

/** The place's rent account: a new one, or one of theirs, with what's in it shared out between the people living there */
function OpenRent({ bank, rent, onDone }: { bank: RunnerBankView; rent: HomeRentView; onDone: () => void }) {
    const accounts = bank.accounts.filter((a) => !a.closed);
    const [accountId, setAccountId] = useState('');
    const [name, setName] = useState('');
    const [shares, setShares] = useState<Record<string, string>>({});
    const [error, setError] = useState('');
    useUnsavedChanges(!!accountId || !!name.trim());
    const account = accounts.find((a) => a.id === accountId);
    const sum = rent.people.reduce((total, p) => total + Number(shares[p.runner.id] || 0), 0);
    const save = useAction(
        () => api(`/api/bank/runners/${bank.runner.id}/rent`, 'POST', { name: name.trim(), accountId: accountId || null, shares: account ? rent.people.map((p) => ({ runnerId: p.runner.id, amount: Number(shares[p.runner.id] || 0) })) : [] }),
        'rent account opened.',
        onDone,
    );
    const pick = (id: string) => {
        const a = accounts.find((x) => x.id === id);
        setAccountId(id);
        if (a && !name.trim()) setName(a.name);
        // All theirs, until they say otherwise
        setShares(a ? { [bank.runner.id]: String(a.balance) } : {});
    };
    const submit = () => {
        if (!name.trim()) return setError('Name the account.');
        if (account && rent.people.some((p) => !wholeOr0(shares[p.runner.id] ?? ''))) return setError('Give amounts in whole eb.');
        if (account && sum !== account.balance) return setError(`${account.name} has ${eb(account.balance)}, and this shares out ${eb(sum)}. Make them match.`);
        setError('');
        save.mutate();
    };
    return (
        <form
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                submit();
            }}
        >
            <DialogTitle help="everyone living there sees it and can pay in, and it keeps track of who paid in what. an account you already use for the rent can become it: say how much of what's in it is whose. after that nobody can spend from it, only pay in, and take their own back out.">Open a rent account</DialogTitle>
            {accounts.length > 1 && (
                <div>
                    <Label htmlFor="rent-account">Account</Label>
                    <Select id="rent-account" value={accountId} onChange={pick} options={[{ value: '', label: 'A new one' }, ...accounts.map((a) => ({ value: a.id, label: a.name, hint: eb(a.balance) }))]} />
                </div>
            )}
            <div>
                <Label htmlFor="rent-name">Name</Label>
                <Input id="rent-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={MAX_ACCOUNT_NAME} placeholder="e.g. Apartment rent" />
            </div>
            {account && account.balance > 0 && (
                <fieldset className="space-y-3">
                    <legend className="mb-2 text-sm">
                        Whose is the <Eb amount={account.balance} /> in it?
                    </legend>
                    <div className="grid gap-3 sm:grid-cols-2">
                        {rent.people.map((p) => (
                            <div key={p.runner.id}>
                                <Label htmlFor={`rent-share-${p.runner.id}`}>{p.runner.handle}</Label>
                                <Input id={`rent-share-${p.runner.id}`} type="number" inputMode="numeric" min={0} max={account.balance} value={shares[p.runner.id] ?? ''} onChange={(e) => setShares((now) => ({ ...now, [p.runner.id]: e.target.value }))} placeholder="0" after="eb" />
                            </div>
                        ))}
                    </div>
                </fieldset>
            )}
            <FieldError>{error}</FieldError>
            <Buttons label="Open it" busy={save.isPending} onCancel={onDone} />
        </form>
    );
}

function RenameRent({ runner, name: was, onDone }: { runner: RunnerView; name: string; onDone: () => void }) {
    const [name, setName] = useState(was);
    const save = useAction(() => api(`/api/bank/runners/${runner.id}/rent`, 'PATCH', { name: name.trim() }), 'renamed.', onDone);
    return (
        <form
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                if (name.trim()) save.mutate();
            }}
        >
            <DialogTitle>Rename the rent account</DialogTitle>
            <div>
                <Label htmlFor="rent-rename">Name</Label>
                <Input id="rent-rename" value={name} onChange={(e) => setName(e.target.value)} maxLength={MAX_ACCOUNT_NAME} />
            </div>
            <Buttons label="Rename" busy={save.isPending || !name.trim()} onCancel={onDone} />
        </form>
    );
}

/** Each tenant's share, to change. One tenant: straight to theirs. */
function Split({ runner, home, rent, onDone }: { runner: RunnerView; home: NonNullable<SharingView['home']>; rent: HomeRentView; onDone: () => void }) {
    const lets = home.rooms.filter((r) => r.tenant);
    const [id, setId] = useState(lets.length === 1 ? lets[0].id : '');
    const room = lets.find((r) => r.id === id);
    if (room) return <RoomForm runner={runner} home={home} room={room} onDone={onDone} />;
    return (
        <div className="space-y-4">
            <DialogTitle help={rent.owned ? 'what each of them pays you a month. they agree to a change first.' : `each tenant pays their share, and ${runner.handle} pays what's left. they agree to a change first.`}>Change the split</DialogTitle>
            <ul className="space-y-2">
                {lets.map((r) => (
                    <li key={r.id} className="flex flex-wrap items-center gap-3 text-sm">
                        <span className="min-w-0 flex-1">
                            {r.tenant!.handle}: <Eb amount={r.part} />
                        </span>
                        <Button size="sm" variant="outline" aria-label={`Change ${r.tenant!.handle}'s share`} onClick={() => setId(r.id)}>
                            Change
                        </Button>
                    </li>
                ))}
            </ul>
            <p className="text-sm">
                {runner.handle}: {rent.owned ? 'nothing, they own it' : <Eb amount={home.part} />}
            </p>
        </div>
    );
}

function Buttons({ label, busy, onCancel }: { label: string; busy: boolean; onCancel: () => void }) {
    return (
        <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onCancel}>
                Cancel
            </Button>
            <Button type="submit" disabled={busy}>
                {label}
            </Button>
        </div>
    );
}
