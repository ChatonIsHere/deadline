import { type BoughtThrough, discountOff, fixerDeal, withoutDeal } from '@shared/fixer-buying';
import { periodName } from '@shared/downtime';
import { daysUnpaid, GRACE_DAYS } from '@shared/subscriptions';
import { type BankAccountView, type BankHistoryEntry, type IncomeType, MAX_ACCOUNT_NAME, MAX_ACCOUNTS, MAX_BANK_AMOUNT, MAX_BANK_NOTE, type RunnerBankView, type RunnerCard } from '@shared/schemas';
import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { Plus, SlidersHorizontal, X } from 'lucide-react';
import { Popover } from 'radix-ui';
import { Link, Navigate, useParams } from 'react-router';
import { ConfirmButton, ConfirmDialog, Eb, Help, Loading, Money, Say } from '@/components/common';
import { Bar, Goal, ShareStanding } from '@/components/goal';
import { ClientsButton, DealFields, useDeal } from '@/components/fixer-buying';
import { LendSettings, LoansCard, OfferPlanDialog, RequestLoanDialog } from '@/components/loans';
import { RunnerMoneyChart } from '@/components/money-chart';
import { WillButton } from '@/components/will';
import { contributeEnds, crewEnds, PaySplitButton, rentEnds, shareEnds, SplitBar, Swatch } from '@/components/pay-split';
import { RunnerAvatar, RunnerChip } from '@/components/runner';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, overlineClass } from '@/components/ui/card';
import { RunnerPage } from '@/components/runner-tabs';
import { Combobox, type Suggestion } from '@/components/ui/combobox';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { type MenuItem, MoreMenu } from '@/components/ui/menu';
import { Select, type SelectOption } from '@/components/ui/select';
import { SteadyPanels, SteadyTabsContent, Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { type Tag, TagInput } from '@/components/ui/tag-input';
import { api, useAction, useBankHistory, useChatCharacters, useCrews, useFixerBuying, useRunner, useRunnerBank, useRunnerLoans, useUser } from '@/lib/api';
import { itemFacts, itemKey, useItemCatalog } from '@/lib/items';
import { fromInput, useTimeZone } from '@/lib/time';
import { useUnsavedChanges } from '@/lib/unsaved';
import { cn } from '@/lib/utils';
import { eb } from '@shared/money';

const KIND_LABEL: Record<BankHistoryEntry['kind'], string> = {
    opening: 'Opening balance',
    gig: 'Gig pay',
    transferIn: 'Transfer in',
    transferOut: 'Transfer out',
    spend: 'Spent',
    crewDonation: 'Into a crew account',
    crewWithdrawal: 'From a crew account',
    rent: 'HQ rent',
    admin: 'Admin correction',
    bills: 'Living costs',
    fund: 'Crew account',
    loan: 'Loan',
    repayment: 'Loan or plan payment',
    inheritance: 'Inheritance',
    downtime: 'Downtime pay',
    income: 'Added',
    reward: 'Reward',
};

const whole = (s: string) => Number.isInteger(Number(s)) && Number(s) > 0;
/** "account:<id>", "crew:<id>", "rent:<id>" or "share:<crew account id>", as the pickers hold them, to what the server takes */
const end = (key: string) => ({ kind: key.slice(0, key.indexOf(':')) as 'account' | 'crew' | 'share' | 'contribute' | 'rent', id: key.slice(key.indexOf(':') + 1) });

/**
 * A runner's bank, on its own page off their profile. Optional: a runner is in once they open
 * an account. Only their player and admins get it. Accounts (and their crews') down the left,
 * the history in the middle, moving and sending money on the right.
 */
export function RunnerBankPage() {
    const { id } = useParams();
    // Keyed by runner, so an account picked or a form half filled in for one never carries to another
    return <BankPage key={id} />;
}

function BankPage() {
    const { id } = useParams();
    const me = useUser();
    const { data: runner, isError } = useRunner(id);
    const { data: bank, isError: noBank } = useRunnerBank(runner?.id, !!runner?.downtime);
    /** What the history shows: '' for every account, or "account:<id>" / "crew:<id>" */
    const [picked, setPicked] = useState('');

    if (isError) return <Say>no such runner.</Say>;
    if (!runner) return <Loading>pulling records...</Loading>;
    // Only the runner's player and admins get private things like downtime, and banking with them
    if (!runner.downtime || !runner.ownerId || noBank) return <Navigate to={`/runners/${runner.slug}`} replace />;
    if (!bank) return <Loading>pulling records...</Loading>;

    const open = bank.accounts.filter((a) => !a.closed);
    const closed = bank.accounts.filter((a) => a.closed);
    const total = open.reduce((sum, a) => sum + a.balance, 0);
    const active = runner.status === 'active';
    const pick = (key: string) => setPicked((now) => (now === key ? '' : key));
    const crewAccounts = crewEnds(bank);
    const shares = shareEnds(bank);
    const rents = rentEnds(bank);
    const moneyCard = active && open.length > 0;

    return (
        <RunnerPage
            runner={runner}
            label="BANKING"
            aside={
                open.length > 0 && (
                    <div className="sm:text-right">
                        <Money roll amount={total} className="text-2xl" />
                        <p className="text-xs text-muted-foreground">
                            across {open.length} account{open.length === 1 ? '' : 's'}
                        </p>
                    </div>
                )
            }
        >

            {bank.owed.length > 0 && <OwedBills bank={bank} accounts={open} />}

            {bank.invites.length > 0 && <Invites bank={bank} />}

            {!open.length && !closed.length ? (
                <div className="grid max-w-3xl items-start gap-5 md:grid-cols-[3fr_2fr]" data-tour="bank-optin">
                    <OptIn handle={runner.handle} />
                    <div className="space-y-5">
                        {active && <OpenAccount runnerId={runner.id} first />}
                        <WillButton bank={bank} />
                    </div>
                </div>
            ) : (
                // Accounts, money over time with the history, and the money card, about 1 : 3 : 1, with the sides never too narrow for their tabs and tiles
                <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(11rem,1fr)_minmax(0,3fr)_minmax(18.5rem,1fr)]">
                    <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
                        {open.map((a, n) => (
                            <AccountTile
                                key={a.id}
                                account={a}
                                runner={bank.runner}
                                selected={picked === `account:${a.id}`}
                                onSelect={() => pick(`account:${a.id}`)}
                                // An odd one out at the end fills the row on phones
                                className={cn(n === open.length - 1 && open.length % 2 === 1 && 'col-span-2 lg:col-span-1')}
                            />
                        ))}
                        {rents.map((r) => (
                            <Card key={r.id} className={cn('col-span-2 space-y-2 p-4 lg:col-span-1', picked === `account:${r.id}` && '[--frame:var(--color-primary)]')}>
                                <button type="button" className="block w-full cursor-pointer text-left" aria-pressed={picked === `account:${r.id}`} onClick={() => pick(`account:${r.id}`)}>
                                    <span className="flex items-baseline justify-between gap-2">
                                        <span className="flex min-w-0 items-center gap-1.5">
                                            <Swatch colour={r.colour} />
                                            <span className="truncate text-xs text-accent">{r.name}</span>
                                        </span>
                                        <span className="shrink-0 text-2xs tracking-wider text-success uppercase">rent</span>
                                    </span>
                                    <Money roll amount={r.balance} className="text-xl" />
                                </button>
                                {/* Everyone who pays toward it, how far each has got */}
                                <ul className="space-y-2">
                                    {bank.rent!.people
                                        .filter((p) => p.due > 0 || p.balance > 0)
                                        .sort((a, b) => Number(b.runner.id === runner.id) - Number(a.runner.id === runner.id))
                                        .map((p) => (
                                            <li key={p.runner.id} className="text-xs">
                                                <span className="flex flex-wrap justify-between gap-x-2">
                                                    <span className="min-w-0 truncate">{p.runner.id === runner.id ? 'you' : p.runner.handle}</span>
                                                    <span className="text-muted-foreground">
                                                        <Eb amount={p.balance} />
                                                        {p.due > 0 && (
                                                            <>
                                                                {' '}of <Eb amount={p.due} />
                                                            </>
                                                        )}
                                                    </span>
                                                </span>
                                                {p.due > 0 && <Bar part={p.balance / p.due} tone={p.balance >= p.due ? 'success' : 'destructive'} label={`${p.runner.handle}: ${eb(p.balance)} paid in of ${eb(p.due)}`} className="mt-1" />}
                                            </li>
                                        ))}
                                </ul>
                                <Button asChild variant="outline" size="sm" className="w-full">
                                    <Link to={`/runners/${runner.slug}/bedroom#rent`} aria-label={`Details of ${r.name}`}>
                                        Details
                                    </Link>
                                </Button>
                            </Card>
                        ))}
                        {crewAccounts.map((f) => (
                            <Card key={f.id} className={cn('col-span-2 p-4 lg:col-span-1', picked === `crew:${f.id}` && '[--frame:var(--color-primary)]')}>
                                <button type="button" className="block w-full cursor-pointer text-left" aria-pressed={picked === `crew:${f.id}`} onClick={() => pick(`crew:${f.id}`)}>
                                    <span className="flex items-baseline justify-between gap-2">
                                        <span className="flex min-w-0 items-center gap-1.5">
                                            <Swatch colour={f.colour} crew />
                                            <span className="truncate text-xs text-accent">{f.crew}</span>
                                        </span>
                                        <span className="shrink-0 text-2xs tracking-wider text-muted-foreground uppercase">crew</span>
                                    </span>
                                    <span className="block truncate text-xs text-muted-foreground">{f.name}</span>
                                    <Money roll amount={f.balance} className="text-xl" />
                                    {f.goal && <Goal balance={f.balance} goal={f.goal} className="mt-1" />}
                                </button>
                            </Card>
                        ))}
                        {shares.map((s) => (
                            <Card key={`share:${s.crewAccountId}`} className="col-span-2 p-4 lg:col-span-1">
                                <span className="flex items-baseline justify-between gap-2">
                                    <span className="flex min-w-0 items-center gap-1.5">
                                        <Swatch colour={s.colour} crew />
                                        <span className="truncate text-xs text-accent">{s.crew}</span>
                                    </span>
                                    <span className="shrink-0 text-2xs tracking-wider text-muted-foreground uppercase">crew</span>
                                </span>
                                <span className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                                    <span className="truncate">Rent share</span>
                                    <Help end>{`${bank.runner.handle}'s part of ${s.crew}'s HQ rent is ${eb(s.due)} a month. the money sits in the crew's rent account but counts as theirs: each month's rent takes their part out, so extra carries into next month and a shortfall shows as owing. it only takes money in: transfer into it from your own accounts, or point gig pay at it.`}</Help>
                                </span>
                                <Money roll amount={Math.max(0, s.balance)} className="text-xl" />
                                {s.balance >= 0 && s.due > 0 && <Goal balance={s.balance} goal={s.due} className="mt-1" />}
                                {(s.balance < 0 || s.balance > s.due || (s.balance > 0 && s.owed > 0)) && <ShareStanding share={s} barred={s.due > 0} className="mt-1 text-xs" />}
                            </Card>
                        ))}
                    </div>

                    <div className="order-3 space-y-5 lg:order-2">
                        <RunnerMoneyChart runnerId={runner.id} />
                        <History bank={bank} picked={picked} onPick={setPicked} />
                    </div>

                    <div className="order-2 space-y-5 lg:order-3">
                        {moneyCard && <MoneyCard bank={bank} accounts={open} runner={runner} transfer={open.length + rents.length + crewAccounts.length + shares.length + bank.crews.length > 1} send={runner.ownerId === me.id} />}
                        <Card data-tour="bank-manage">
                            <CardTitle help={`your accounts: open, rename, share and close them. gig pay split: where ${runner.handle}'s gig pay goes, and how much. will: who gets what ${runner.handle} has if they die.${fixerDeal(bank.runner) !== null ? ` will buy for: who can ask ${runner.handle} to buy things with their Fixer discount.` : ''}`}>Manage</CardTitle>
                            <div className="flex flex-col gap-2">
                                <ManageAccounts bank={bank} />
                                {active && open.some((a) => a.primary) && <PaySplitButton bank={bank} className="w-full" />}
                                {bank.splits.length > 0 && <SplitBar bank={bank} />}
                                <WillButton bank={bank} />
                                {active && fixerDeal(bank.runner) !== null && <ClientsButton runnerId={runner.id} name={runner.handle} />}
                            </div>
                        </Card>
                        {active && open.length > 0 && <AskOrOffer bank={bank} ask={runner.ownerId === me.id} />}
                        <LoansCard bank={bank} />
                    </div>
                </div>
            )}
        </RunnerPage>
    );
}

/** The number of history entries that fit the window: 10 to 20. */
function usePageSize() {
    const pick = () => (window.innerHeight >= 1150 ? 20 : window.innerHeight >= 850 ? 15 : 10);
    const [size, setSize] = useState(pick);
    useEffect(() => {
        const resized = () => setSize(pick());
        window.addEventListener('resize', resized);
        return () => window.removeEventListener('resize', resized);
    }, []);
    return size;
}

/** What's typed, once typing stops for a moment */
function useSettled(value: string, ms = 300) {
    const [settled, setSettled] = useState(value);
    useEffect(() => {
        const t = setTimeout(() => setSettled(value), ms);
        return () => clearTimeout(t);
    }, [value, ms]);
    return settled;
}

/** Every entry across the runner's accounts, or one account or crew account, a page at a time, newest first. */
function History({ bank, picked, onPick, className }: { bank: RunnerBankView; picked: string; onPick: (key: string) => void; className?: string }) {
    const tz = useTimeZone();
    const [words, setWords] = useState('');
    const [whom, setWhom] = useState('');
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');
    /** Phones: the account, who and date filters fold away under the search box */
    const [filtering, setFiltering] = useState(false);
    const q = useSettled(words.trim());
    const size = usePageSize();
    const crew = picked.startsWith('crew:');

    const filters: Record<string, string> = {
        ...(picked && { [crew ? 'crewAccountId' : 'accountId']: end(picked).id }),
        ...(whom && !crew && { with: whom }),
        ...(q && { q }),
        ...(from && { from: String(fromInput(`${from}T00:00`, tz)) }),
        ...(to && { to: String(fromInput(`${to}T23:59`, tz) + 59_999) }),
    };
    // A new filter starts back on the first page
    const filterKey = new URLSearchParams({ ...filters, size: String(size) }).toString();
    const [paging, setPaging] = useState({ key: filterKey, page: 1 });
    const page = paging.key === filterKey ? paging.page : 1;
    const { data, isFetching } = useBankHistory(bank.runner.id, `${filterKey}&page=${page}`);

    const accountOptions: SelectOption[] = [
        { value: '', label: 'Every account' },
        ...bank.accounts.map((a) => ({ value: `account:${a.id}`, label: a.name, hint: a.closed ? 'closed' : undefined })),
        ...rentEnds(bank).map((r) => ({ value: `account:${r.id}`, label: r.name, hint: 'rent' })),
        ...crewEnds(bank).map((f) => ({ value: `crew:${f.id}`, label: `${f.crew}: ${f.name}`, hint: 'crew' })),
    ];
    const whomOptions: SelectOption[] = [
        { value: '', label: 'Anyone, anything' },
        ...bank.parties.runners.map((r) => ({ value: `runner:${r.id}`, label: r.handle, handle: r.slug, hint: 'runner' })),
        ...bank.parties.crews.map((c) => ({ value: `crew:${c.id}`, label: c.name, hint: 'crew' })),
        ...bank.parties.kinds.map((k) => ({ value: `kind:${k}`, label: KIND_LABEL[k], hint: 'kind' })),
    ];
    const narrowed = !!(picked || whom || words.trim() || from || to);
    const folded = [picked, whom, from, to].filter(Boolean).length;
    const clear = () => {
        onPick('');
        setWhom('');
        setWords('');
        setFrom('');
        setTo('');
    };
    const first = data && data.total ? (data.page - 1) * data.size + 1 : 0;
    const last = data ? Math.min(data.page * data.size, data.total) : 0;

    return (
        <Card className={cn('space-y-4', className)}>
            <CardTitle
                className="mb-0"
                help={`every payment in and out of ${bank.runner.handle}'s accounts, newest first. pick an account on the left to see only its history; search the references, or filter by account, who or what, and dates.`}
                actions={
                    narrowed && (
                        <Button type="button" size="sm" variant="ghost" onClick={clear}>
                            Clear filters
                        </Button>
                    )
                }
            >
                History
            </CardTitle>
            {/* The search, and the rest of the filters in a popover off it, so the list starts right under */}
            <div className="flex gap-2">
                <Input className="min-w-0 flex-1" value={words} onChange={(e) => setWords(e.target.value)} placeholder="Search" aria-label="Search the history: what it was for, or who" />
                <Popover.Root open={filtering} onOpenChange={setFiltering}>
                    <Popover.Trigger asChild>
                        <Button type="button" variant="outline" className="mt-0.5 shrink-0">
                            <SlidersHorizontal className="size-3.5" aria-hidden /> Filter{folded ? ` (${folded})` : ''}
                        </Button>
                    </Popover.Trigger>
                    <Popover.Portal>
                        <Popover.Content align="end" sideOffset={6} collisionPadding={16} className="z-40 w-[min(24rem,calc(100vw-2rem))]">
                            <div className="cut-frame space-y-3 p-4 [--cut:10px] [--frame:var(--color-primary)]">
                                <div className="grid gap-x-3 gap-y-2 sm:grid-cols-2">
                                    <div>
                                        <Label htmlFor="history-account">Account</Label>
                                        <Select id="history-account" value={picked} onChange={onPick} options={accountOptions} />
                                    </div>
                                    <div>
                                        <Label htmlFor="history-with">With</Label>
                                        <Select id="history-with" value={crew ? '' : whom} onChange={setWhom} options={whomOptions} disabled={crew} />
                                    </div>
                                    <div>
                                        <Label htmlFor="history-from">From</Label>
                                        <Input id="history-from" type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
                                    </div>
                                    <div>
                                        <Label htmlFor="history-to">To</Label>
                                        <Input id="history-to" type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
                                    </div>
                                </div>
                                <div className="flex justify-end gap-2">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        disabled={!folded}
                                        onClick={() => {
                                            onPick('');
                                            setWhom('');
                                            setFrom('');
                                            setTo('');
                                        }}
                                    >
                                        Clear
                                    </Button>
                                    <Popover.Close asChild>
                                        <Button type="button" size="sm">
                                            Done
                                        </Button>
                                    </Popover.Close>
                                </div>
                            </div>
                        </Popover.Content>
                    </Popover.Portal>
                </Popover.Root>
            </div>

            {!data ? (
                <Loading>pulling records...</Loading>
            ) : data.entries.length ? (
                <ul className={cn('space-y-2.5', isFetching && 'opacity-70')}>
                    {data.entries.map((e) => (
                        <li key={e.id} className="live-in flex items-start gap-3 text-sm">
                            {/* Phones: the amount on the right, so the words get the width */}
                            <span className={cn('order-last shrink-0 text-right font-display sm:order-none sm:w-24', e.amount < 0 ? 'text-destructive' : 'text-primary')}><Eb amount={e.amount} signed /></span>
                            <span className="min-w-0 flex-1">
                                <span className="break-words">{e.note ?? KIND_LABEL[e.kind]}</span>
                                <span className="block text-xs text-muted-foreground">
                                    {[e.note ? KIND_LABEL[e.kind] : null, picked ? null : e.account, e.by, new Date(e.at).toLocaleDateString('en-GB', { timeZone: tz })].filter(Boolean).join(' · ')}
                                </span>
                            </span>
                        </li>
                    ))}
                </ul>
            ) : (
                <Say>{narrowed ? 'nothing matches.' : 'nothing yet.'}</Say>
            )}

            {data && data.total > data.size && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-xs text-muted-foreground">
                    <span>
                        {first}–{last} of {data.total.toLocaleString('en-GB')}
                    </span>
                    <div className="flex gap-2">
                        <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPaging({ key: filterKey, page: page - 1 })}>
                            Newer
                        </Button>
                        <Button size="sm" variant="outline" disabled={last >= data.total} onClick={() => setPaging({ key: filterKey, page: page + 1 })}>
                            Older
                        </Button>
                    </div>
                </div>
            )}
        </Card>
    );
}

/** One account down the left. Picking it shows only its history; picking it again shows every account's. */
function AccountTile({ account: a, runner, selected, onSelect, className }: { account: BankAccountView; runner: RunnerCard; selected: boolean; onSelect: () => void; className?: string }) {
    const others = a.holders.filter((h) => h.id !== runner.id);
    return (
        <Card className={cn('p-4', selected && '[--frame:var(--color-primary)]', className)}>
            <button type="button" className="block w-full cursor-pointer text-left" aria-pressed={selected} onClick={onSelect}>
                {/* The tags go under a name that needs the whole row */}
                <span className="flex flex-wrap items-baseline justify-between gap-x-2">
                    <span className="flex max-w-full min-w-0 items-center gap-1.5">
                        <Swatch colour={a.colour} />
                        <span className="truncate text-xs text-accent">{a.name}</span>
                    </span>
                    <Tags account={a} />
                </span>
                <Money roll amount={a.balance} className="text-xl" />
                {a.goal && <Goal balance={a.balance} goal={a.goal} className="mt-1" />}
                {others.length > 0 && <span className="mt-1 block truncate text-xs text-muted-foreground">with {others.map((h) => h.handle).join(', ')}</span>}
            </button>
        </Card>
    );
}

/** PRIMARY (gig pay and money sent land here) and BILLS (living costs come out of it) */
function Tags({ account: a }: { account: BankAccountView }) {
    if (!a.primary && !a.bills) return null;
    return (
        <span className="flex shrink-0 gap-1.5 text-2xs tracking-wider uppercase">
            {a.primary && <span className="text-primary">primary</span>}
            {a.bills && <span className="text-success">bills</span>}
        </span>
    );
}

/** Opening, renaming, setting goals, closing and sharing the runner's accounts, in a window off the accounts column. */
function ManageAccounts({ bank, className }: { bank: RunnerBankView; className?: string }) {
    const [open, setOpen] = useState(false);
    const accounts = bank.accounts.filter((a) => !a.closed);
    const closed = bank.accounts.filter((a) => a.closed);
    const active = bank.runner.status === 'active';
    return (
        <>
            <Button variant="outline" size="sm" className={cn('w-full', className)} onClick={() => setOpen(true)}>
                Manage accounts
            </Button>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-w-2xl" aria-describedby={undefined}>
                    <DialogTitle help={`gig pay and money sent to ${bank.runner.handle} go into the primary one. living costs come out of the bills one, or the primary if none is. an account always has someone holding it, and ${bank.runner.handle} always keeps one.`}>
                        {bank.runner.handle}'s accounts
                    </DialogTitle>
                    <div className="mt-5 space-y-4">
                        {accounts.map((a) => (
                            <ManageAccount key={a.id} account={a} runner={bank.runner} onlyOne={accounts.length === 1} />
                        ))}
                        {active &&
                            (accounts.length >= MAX_ACCOUNTS ? (
                                <Say>{MAX_ACCOUNTS} accounts is the most a runner holds. close one to open another.</Say>
                            ) : (
                                <OpenAccount runnerId={bank.runner.id} first={false} count={accounts.length} />
                            ))}
                        {active && accounts.length > 1 && <MoneyRoles key={accounts.map((a) => `${a.id}:${a.primary}:${a.bills}`).join()} runner={bank.runner} accounts={accounts} hasRent={!!bank.rent?.account} />}
                        {closed.length > 0 && (
                            <div className="space-y-1">
                                <p className={overlineClass}>Closed</p>
                                <p className="text-sm text-muted-foreground">{closed.map((a) => a.name).join(', ')}. their history stays on the bank page.</p>
                            </div>
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}

/**
 * Which account gig pay and money sent go into, and which one living costs come out of: picked
 * together at the bottom of Manage accounts rather than with buttons on every account.
 */
function MoneyRoles({ runner, accounts, hasRent }: { runner: RunnerCard; accounts: BankAccountView[]; /** Where they live has a rent account, so the bills are the rest */ hasRent: boolean }) {
    const was = { primary: accounts.find((a) => a.primary)?.id ?? '', bills: accounts.find((a) => a.bills && !a.primary)?.id ?? '' };
    const [primary, setPrimary] = useState(was.primary);
    const [bills, setBills] = useState(was.bills);
    // The primary paying them is the same as none picked
    const billsNow = bills === primary ? '' : bills;
    const dirty = primary !== was.primary || billsNow !== was.bills;
    useUnsavedChanges(dirty);
    const save = useAction(() => api(`/api/bank/runners/${runner.id}/roles`, 'PUT', { primary, bills: billsNow || null }), 'money settings saved.');
    const options = accounts.map((a) => ({ value: a.id, label: a.name }));
    return (
        <Card className="space-y-3 p-4">
            <CardTitle help="the primary gets gig pay (after any pay split) and money sent to them. living costs come out of the bills account at the month start, or the primary if none is picked.">Where money goes</CardTitle>
            <div className="grid gap-3 sm:grid-cols-2">
                <div>
                    <Label htmlFor="roles-primary">Primary: gig pay and money sent</Label>
                    <Select id="roles-primary" value={primary} onChange={setPrimary} options={options} />
                </div>
                <div>
                    <Label htmlFor="roles-bills">{hasRent ? 'Bills: lifestyle and the rest' : 'Bills: rent and lifestyle'}</Label>
                    <Select id="roles-bills" value={billsNow} onChange={setBills} options={[{ value: '', label: 'The primary' }, ...options.filter((o) => o.value !== primary)]} />
                </div>
            </div>
            <div className="flex justify-end">
                <Button size="sm" onClick={() => save.mutate()} disabled={!dirty || !primary || save.isPending}>
                    Save
                </Button>
            </div>
        </Card>
    );
}

/** One account in Manage accounts: who holds it, and renaming, setting a goal, closing or leaving, sharing and correcting it. */
function ManageAccount({ account: a, runner, onlyOne }: { account: BankAccountView; runner: RunnerCard; onlyOne: boolean }) {
    const me = useUser();
    const [correcting, setCorrecting] = useState(false);
    const url = `/api/bank/accounts/${a.id}`;
    const as = { runnerId: runner.id };
    const leave = useAction(() => api(`${url}/leave`, 'POST', as), `${runner.handle} is off ${a.name}.`);
    const close = useAction(() => api(`${url}/close`, 'POST', as), `${a.name} closed.`);
    const remove = useAction((runnerId: string) => api(`${url}/remove`, 'POST', { asRunnerId: runner.id, runnerId }), 'taken off the account.');
    const uninvite = useAction((runnerId: string) => api(`${url}/uninvite`, 'POST', { asRunnerId: runner.id, runnerId }), 'invite taken back.');
    const shared = a.holders.length > 1;
    const active = runner.status === 'active';
    // Players only close an empty account nobody else holds, and never the runner's last; admins close anything
    const closeWhy = me.isAdmin ? null : shared ? 'others hold it: leave instead.' : a.balance ? 'only an empty account closes.' : onlyOne ? `${runner.handle}'s only account. only an admin can close it.` : null;
    const leaveWhy = !me.isAdmin && onlyOne ? `${runner.handle}'s only account.` : null;

    return (
        <Card className="space-y-3 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="flex items-baseline gap-2 text-xs text-accent">
                        <span className="truncate">{a.name}</span>
                        <Tags account={a} />
                    </p>
                    <Money roll amount={a.balance} className="text-xl" />
                    {a.goal ? <Goal balance={a.balance} goal={a.goal} className="mt-1 w-40" /> : null}
                    {a.goalFrom === 'bills' && <p className="mt-1 text-xs text-muted-foreground">its goal follows living costs: <Eb amount={a.goal ?? 0} /> a month</p>}
                </div>
                {active && (
                    <div className="flex flex-wrap gap-2">
                        <Rename account={a} runnerId={runner.id} />
                        {a.goalFrom === 'own' && <SetGoal account={a} runnerId={runner.id} />}
                        {shared && (
                            <ConfirmButton size="sm" label="Leave" title={`Take ${runner.handle} off ${a.name}?`} description="The others keep it, and what's in it." onConfirm={() => leave.mutate()} disabled={!!leaveWhy} />
                        )}
                        {(!shared || me.isAdmin) && (
                            <ConfirmButton
                                size="sm"
                                label="Close"
                                title={`Close ${a.name}?`}
                                description={
                                    me.isAdmin && a.balance
                                        ? `What's in it (${eb(a.balance)}) is written off. Its history stays.${onlyOne ? ` It's ${runner.handle}'s only account, so they're out of banking.` : ''}`
                                        : `It takes no more money. Its history stays.${me.isAdmin && onlyOne ? ` It's ${runner.handle}'s only account, so they're out of banking.` : ''}`
                                }
                                onConfirm={() => close.mutate()}
                                disabled={!!closeWhy}
                            />
                        )}
                    </div>
                )}
            </div>
            {active && (closeWhy || leaveWhy) && <p className="text-xs text-muted-foreground">{shared ? leaveWhy && `can't leave: ${leaveWhy}` : `can't close: ${closeWhy}`}</p>}

            <div className="space-y-1">
                <p className="text-xs text-muted-foreground">{shared ? 'held by' : 'held by only'}</p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    {a.holders.map((h) => (
                        <span key={h.id} className="inline-flex items-center gap-1.5">
                            <RunnerChip runner={h} />
                            {active && h.id !== runner.id && (
                                <ConfirmButton
                                    size="sm"
                                    variant="outline"
                                    label="Remove"
                                    title={`Take ${h.handle} off ${a.name}?`}
                                    description={`${h.handle} loses it, and what's in it stays with the rest of you. It can't be ${h.handle}'s only account.`}
                                    onConfirm={() => remove.mutate(h.id)}
                                />
                            )}
                        </span>
                    ))}
                    {a.invited.map((h) => (
                        <span key={h.id} className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            {h.handle} (asked)
                            {active && (
                                <Button type="button" size="sm" variant="outline" disabled={uninvite.isPending} onClick={() => uninvite.mutate(h.id)}>
                                    Take back
                                </Button>
                            )}
                        </span>
                    ))}
                </div>
            </div>
            {active && <Invite account={a} runnerId={runner.id} />}
            {active && <LendSettings account={a} runner={runner} />}
            {me.isAdmin && (
                <div>
                    <Button type="button" size="sm" variant="ghost" aria-expanded={correcting} onClick={() => setCorrecting(!correcting)}>
                        Correct the balance (admin)
                    </Button>
                    {correcting && (
                        <div className="mt-2 max-w-xs">
                            <Adjust account={a} runnerId={runner.id} />
                        </div>
                    )}
                </div>
            )}
        </Card>
    );
}

/** What the money card and each tab of its More window do, behind their "?" */
const MONEY_HELP: Record<string, string> = {
    quick: "moves money between this runner's accounts and their crews'. taking it back out of a crew account is up to the founders, who can let members take out some each week. More is for sending money to someone, spending it, or adding money that came in.",
    transfer: "moves money between this runner's accounts and their crews'. pick a crew's name to put money in for the whole crew: it's split between the crew's accounts the way its founders set. taking it back out of a crew account is up to the founders, who can let members take out some each week.",
    send: "pays another runner, a fixer or a crew. runners and fixers see it in your chat with them. another of your own runners gets it straight in their primary account, and a crew's is split between its accounts the way its founders set.",
    spend: 'records what you bought and takes the total out of one account. pick an item the books have and its price fills in. change it if you paid something else.',
    add: "records money that came in. gig pay lands by itself, so leave that out. for things you sold, pick an item the books have and its market price fills in. change it to what you really got: a Fixer usually buys for 10 to 20% less.",
};

function MoneyCard({ bank, accounts, runner, transfer, send }: { bank: RunnerBankView; accounts: BankAccountView[]; runner: RunnerCard; transfer: boolean; send: boolean }) {
    const [more, setMore] = useState<MoneyTab | null>(null);
    const moreButton = (
        <Button type="button" variant="outline" onClick={() => setMore(send ? 'send' : 'spend')} className="flex-auto px-3">
            More
        </Button>
    );
    return (
        <Card>
            <CardTitle help={MONEY_HELP.quick}>Transfer</CardTitle>
            {transfer ? (
                <Transfer bank={bank} accounts={accounts} quick more={moreButton} />
            ) : (
                <div className="space-y-3">
                    <Say>one account, and no crew account to move money to.</Say>
                    <div className="flex">{moreButton}</div>
                </div>
            )}
            <MoneyDialog bank={bank} accounts={accounts} runner={runner} transfer={transfer} send={send} tab={more} onTab={setMore} />
        </Card>
    );
}

type MoneyTab = 'transfer' | 'send' | 'spend' | 'add';

/**
 * Everything the money card's quick transfer doesn't do, in one window: a transfer with a
 * reference, sending money to someone, spending it (an order of several things) and adding it
 * (something sold, a reward).
 */
function MoneyDialog({ bank, accounts, runner, transfer, send, tab, onTab }: { bank: RunnerBankView; accounts: BankAccountView[]; runner: RunnerCard; transfer: boolean; send: boolean; tab: MoneyTab | null; onTab: (tab: MoneyTab | null) => void }) {
    const tabs: { key: MoneyTab; label: string }[] = [
        ...(transfer ? [{ key: 'transfer' as const, label: 'Transfer' }] : []),
        ...(send ? [{ key: 'send' as const, label: 'Send' }] : []),
        { key: 'spend', label: 'Spend' },
        { key: 'add', label: 'Add money' },
    ];
    const done = () => onTab(null);
    return (
        <Dialog open={!!tab} onOpenChange={(o) => !o && onTab(null)}>
            <DialogContent className="max-w-2xl" aria-describedby={undefined}>
                <DialogTitle help={MONEY_HELP[tab ?? tabs[0].key]}>Money</DialogTitle>
                <Tabs value={tab ?? tabs[0].key} onValueChange={(t) => onTab(t as MoneyTab)} className="mt-4">
                    <TabsList className="mb-5 gap-2">
                        {tabs.map((t) => (
                            <TabsTrigger key={t.key} value={t.key} className="flex-auto px-2">
                                {t.label}
                            </TabsTrigger>
                        ))}
                    </TabsList>
                    {/* Every tab as tall as the tallest, so changing tab moves nothing. What's typed in one stays while the window's open */}
                    <SteadyPanels>
                        {transfer && (
                            <SteadyTabsContent value="transfer">
                                <Transfer bank={bank} accounts={accounts} onDone={done} />
                            </SteadyTabsContent>
                        )}
                        {send && (
                            <SteadyTabsContent value="send">
                                <Send bank={bank} accounts={accounts} onDone={done} />
                            </SteadyTabsContent>
                        )}
                        <SteadyTabsContent value="spend">
                            <Spend bank={bank} accounts={accounts} runner={runner} onDone={done} />
                        </SteadyTabsContent>
                        <SteadyTabsContent value="add">
                            <AddMoney bank={bank} accounts={accounts} runner={runner} onDone={done} />
                        </SteadyTabsContent>
                    </SteadyPanels>
                </Tabs>
            </DialogContent>
        </Dialog>
    );
}

/**
 * Under the money card, the less everyday moves, each in a window: asking someone for money (a
 * request in the chat with them), asking an account that lends for a loan, and offering someone a
 * payment plan. Live loans and plans show on the Loans and plans card.
 */
function AskOrOffer({ bank, ask }: { bank: RunnerBankView; ask: boolean }) {
    const { data: loans } = useRunnerLoans(bank.runner.id);
    const [open, setOpen] = useState<'request' | 'loan' | 'plan' | null>(null);
    const dialog = (which: typeof open) => ({ open: open === which, onOpenChange: (o: boolean) => setOpen(o ? which : null) });
    const canBorrow = bank.accounts.some((a) => a.primary && !a.closed);
    return (
        <Card>
            <CardTitle help="asking someone for money goes in your chat with them (or the crew chat) for them to pay or decline. a payment plan is for something you sell or make that they pay off over time.">Ask or offer</CardTitle>
            <div className="flex flex-col gap-2">
                {ask && (
                    <Button variant="outline" size="sm" onClick={() => setOpen('request')}>
                        Request money
                    </Button>
                )}
                {canBorrow && (
                    <Button variant="outline" size="sm" onClick={() => setOpen('loan')}>
                        Ask for a loan
                    </Button>
                )}
                <Button variant="outline" size="sm" onClick={() => setOpen('plan')}>
                    Offer a payment plan
                </Button>
            </div>
            {ask && <RequestMoneyDialog bank={bank} {...dialog('request')} />}
            {canBorrow && <RequestLoanDialog bank={bank} pools={loans?.pools ?? []} {...dialog('loan')} />}
            <OfferPlanDialog bank={bank} {...dialog('plan')} />
        </Card>
    );
}

/** Asking a runner, a fixer or one of the runner's crews for money: a request in the chat with them, which they pay or decline. */
function RequestMoneyDialog({ bank, open, onOpenChange }: { bank: RunnerBankView; open: boolean; onOpenChange: (open: boolean) => void }) {
    const me = useUser();
    const { data: people } = useChatCharacters('to');
    const [to, setTo] = useState<string[]>([]);
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');
    useUnsavedChanges(open && (!!amount || !!note.trim() || !!to.length));
    const crews = [...new Map(bank.crews.map((c) => [c.crewId, c.name])).entries()];
    const options: Tag[] = [
        ...(people ?? [])
            .filter((r) => r.ownerId !== me.id && r.status === 'active')
            .map((r) => ({ key: `runner:${r.id}`, label: r.handle, handle: r.slug, kind: r.isNpc ? 'fixer' : 'runner', icon: <RunnerAvatar runner={r} className="size-4" /> })),
        ...crews.map(([id, name]) => ({ key: `crew:${id}`, label: name, kind: 'crew' })),
    ];
    const who = options.find((o) => o.key === to[0]);
    const save = useAction(
        () => {
            const [kind, id] = [to[0].slice(0, to[0].indexOf(':')), to[0].slice(to[0].indexOf(':') + 1)];
            return api(`/api/bank/runners/${bank.runner.id}/request`, 'POST', { to: { kind, id }, amount: Number(amount), note: note.trim() });
        },
        () => (who?.kind === 'crew' ? `asked. it's in ${who.label}'s chat.` : `asked. it's in your chat with ${who?.label}.`),
        () => {
            setTo([]);
            setAmount('');
            setNote('');
            onOpenChange(false);
        },
    );
    const valid = !!who && whole(amount) && Number(amount) <= MAX_BANK_AMOUNT && !!note.trim();
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent aria-describedby={undefined}>
                <DialogTitle>Request money</DialogTitle>
                <form
                    className="mt-4 space-y-3"
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (valid) save.mutate();
                    }}
                >
                    <div>
                        <Label htmlFor="ask-from" help="a runner or fixer is asked in your chat with them; a crew in its chat, for a founder to pay from a crew account. it lands in your primary account, and you can take it back until they answer.">
                            From
                        </Label>
                        <TagInput id="ask-from" options={options} value={to} onChange={setTo} single placeholder="Runner, fixer or crew" />
                    </div>
                    <div className="grid grid-cols-[8rem_1fr] gap-3">
                        <div>
                            <Label htmlFor="ask-amount">Amount (eb)</Label>
                            <Input id="ask-amount" type="number" min={1} max={MAX_BANK_AMOUNT} value={amount} onChange={(e) => setAmount(e.target.value)} />
                        </div>
                        <div>
                            <Label htmlFor="ask-note">What for</Label>
                            <Input id="ask-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={MAX_BANK_NOTE} placeholder="e.g. the ammo I fronted you" />
                        </div>
                    </div>
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={!valid || save.isPending}>
                            Ask
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

/**
 * Money between the runner's own accounts, into an account of a crew they're in, and (founders)
 * out of one or between their crew's accounts. `quick`, on the money card: no reference (the
 * history says where it went) and no shortcuts, with `more` (the More button) beside Transfer.
 * In the More window, with a reference.
 */
function Transfer({ bank, accounts, quick, more, onDone }: { bank: RunnerBankView; accounts: BankAccountView[]; quick?: boolean; more?: React.ReactNode; onDone?: () => void }) {
    const own = accounts.map((a) => ({ value: `account:${a.id}`, label: a.name, hint: eb(a.balance), balance: a.balance, crewId: null as string | null }));
    const crews = crewEnds(bank).map((f) => ({ value: `crew:${f.id}`, label: `${f.crew}: ${f.name}`, hint: `crew · ${eb(f.balance)}`, balance: f.balance, crewId: f.crewId, founder: f.founder, memberLeft: f.memberLeft }));
    // Members take out of an account the founders gave a weekly limit, into their own accounts, up to what's left of it this week
    const petty = crews.flatMap((c) => (!c.founder && c.memberLeft != null ? [{ ...c, balance: Math.min(c.balance, c.memberLeft), hint: `crew · ${eb(Math.min(c.balance, c.memberLeft))} left`, member: true }] : []));
    // Their own money in the rent account of where they live: in from their accounts, and back out to them
    const rent = rentEnds(bank).map((r) => ({ value: `rent:${r.id}`, label: r.name, hint: `rent · ${eb(r.mine)} yours`, balance: r.mine, crewId: null as string | null }));
    // Rent shares only take money in, and only from the runner's own accounts
    const shares = shareEnds(bank).map((s) => ({ value: `share:${s.crewAccountId}`, label: `${s.crew}: Rent share`, hint: s.balance < 0 ? `owes ${eb(-s.balance)}` : `share · ${eb(s.balance)}`, balance: s.balance, crewId: s.crewId }));
    // A crew as a whole, from the runner's own accounts: its income split divides it
    const contribs = contributeEnds(bank).map((c) => ({ value: `contribute:${c.crewId}`, label: c.crew, hint: 'the whole crew', balance: 0, crewId: c.crewId }));
    // Anyone puts money into their crews' accounts; founders take it out, and members within their limit
    const ends = [...own, ...rent.filter((r) => r.balance > 0), ...crews.filter((c) => c.founder), ...petty];
    const [from, setFrom] = useState(ends[0].value);
    const [to, setTo] = useState('');
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');
    useUnsavedChanges(!!amount || !!note.trim());
    const source = ends.find((e) => e.value === from) ?? ends[0];
    // Out of a crew account: into the runner's own, or (founders) another of that crew's
    const member = 'member' in source;
    const back = source.value.startsWith('rent:');
    const targets = [...own, ...(member || back ? [] : crews), ...(source.crewId || back ? [] : [...rent, ...contribs, ...shares])].filter((e) => e.value !== source.value && (!source.crewId || !e.crewId || e.crewId === source.crewId));
    const target = targets.find((e) => e.value === to);
    // Shortcuts: where money usually goes, out of one of the runner's own accounts (the primary, or the first)
    const aim = (key: string) => {
        const primary = accounts.find((a) => a.primary);
        if (!own.some((o) => o.value === from)) setFrom(primary ? `account:${primary.id}` : own[0].value);
        setTo(key);
    };
    const several = bank.crews.length > 1;
    const shortcuts: MenuItem[] = [
        ...rentEnds(bank).map((r) => ({ key: `rent:${r.id}`, label: 'Pay into the rent', hint: r.mine < r.due ? `${eb(r.due - r.mine)} to go this month` : 'covered this month', onSelect: () => aim(`rent:${r.id}`) })),
        ...shareEnds(bank).map((s) => ({ key: `share:${s.crewAccountId}`, label: several ? `Pay into ${s.crew} rent share` : 'Pay into rent share', hint: s.balance < s.due ? `${eb(s.due - Math.max(0, s.balance))} to go this month` : 'covered this month', onSelect: () => aim(`share:${s.crewAccountId}`) })),
        ...contributeEnds(bank).map((c) => ({ key: `contribute:${c.crewId}`, label: several ? `Contribute to ${c.crew}` : 'Contribute to crew', hint: 'split between its accounts', onSelect: () => aim(`contribute:${c.crewId}`) })),
    ];
    const save = useAction(
        () => api(`/api/bank/runners/${bank.runner.id}/move`, 'POST', { from: end(source.value), to: end(target!.value), amount: Number(amount), note: note.trim() }),
        () => `moved to ${target?.label}.`,
        () => {
            setAmount('');
            setNote('');
            onDone?.();
        },
    );
    const short = whole(amount) && Number(amount) > source.balance;
    const valid = !!target && whole(amount) && !short;
    const problem = short && (member ? <>You can take <Eb amount={source.balance} /> more out of {source.label} this week.</> : <>{source.label} only has <Eb amount={source.balance} />.</>);
    // Into an account the runner can't take it back out of (a crew they don't found) asks first: into their own, or their crew's, they can put right themselves
    const crewOf = target?.crewId ? bank.crews.find((c) => c.crewId === target.crewId) : undefined;
    const ask = !!crewOf && !crewOf.founder;
    const [asking, setAsking] = useState(false);
    // The quick card and the window are on the page at once
    const at = quick ? 'move' : 'money-move';
    const where = !target ? '' : target.value.startsWith('contribute:') ? `it's split between ${crewOf?.name}'s accounts` : target.value.startsWith('share:') ? `it goes toward your share of ${crewOf?.name}'s rent` : `it goes into ${target.label}`;
    return (
        // As tall as the tallest tab: the fields spread out to fill it, the button at the bottom
        <div className="flex h-full flex-col gap-3">
            <form
                className={cn('flex flex-1 flex-col justify-between', quick ? 'gap-2' : 'gap-4')}
                onSubmit={(e) => {
                    e.preventDefault();
                    if (!valid) return;
                    if (ask) setAsking(true);
                    else save.mutate();
                }}
            >
                <ConfirmDialog
                    open={asking}
                    onOpenChange={setAsking}
                    variant="default"
                    focusConfirm
                    title={`Move ${eb(Number(amount))} to ${crewOf?.name ?? ''}?`}
                    description={`From ${source.label}: ${where}. Only ${crewOf?.name}'s founders can move it back out.`}
                    onConfirm={() => save.mutate()}
                />
                {/* In the window: from and to side by side, then the amount and the reference */}
                <div className={cn('grid gap-2', !quick && 'gap-4 sm:grid-cols-2')}>
                    <div>
                        <Label htmlFor={`${at}-from`}>From</Label>
                        <Select id={`${at}-from`} value={source.value} onChange={setFrom} options={ends} />
                    </div>
                    <div>
                        <Label htmlFor={`${at}-to`}>To</Label>
                        <Select id={`${at}-to`} value={target ? target.value : ''} onChange={setTo} options={targets} placeholder="Pick one" />
                    </div>
                </div>
                {quick ? (
                    <Input type="number" min={1} max={source.balance} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="eb" aria-label="Transfer: amount" />
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <Label htmlFor={`${at}-amount`}>Amount</Label>
                            <Input id={`${at}-amount`} type="number" min={1} max={source.balance} value={amount} onChange={(e) => setAmount(e.target.value)} after="eb" />
                        </div>
                        <div>
                            <Label htmlFor={`${at}-note`}>Reference</Label>
                            <Input id={`${at}-note`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={MAX_BANK_NOTE} placeholder="What it's for (optional)" />
                        </div>
                    </div>
                )}
                {quick && problem && <p className="text-xs text-destructive">{problem}</p>}
                {/* Shortcuts (or More, on the card) beside Transfer, half each, set apart from the fields */}
                <div className={cn('flex items-center justify-end gap-2', quick && 'mt-2')}>
                    {!quick && <Problem>{problem}</Problem>}
                    {quick ? more : shortcuts.length > 0 && own.length > 0 && <MoreMenu items={shortcuts} label="Shortcuts" size="default" className="[&_svg]:shrink-0" />}
                    <Button type="submit" disabled={!valid || save.isPending} className={quick ? 'flex-auto px-3' : undefined}>
                        Transfer
                    </Button>
                </div>
            </form>
        </div>
    );
}

/**
 * Money to another runner or a fixer (a money message in the chat between them, like sending it
 * from the chat), another of the player's own runners (straight into their primary: there's no
 * chat between them), or a crew (into its fund). The reference shows on both sides.
 */
function Send({ bank, accounts, onDone }: { bank: RunnerBankView; accounts: BankAccountView[]; onDone?: () => void }) {
    const me = useUser();
    const { data: others } = useChatCharacters('to');
    const { data: own } = useChatCharacters('as');
    const people = useMemo(() => [...(own ?? []), ...(others ?? [])], [own, others]);
    const { data: crews } = useCrews();
    const [to, setTo] = useState<string[]>([]);
    const [picked, setPicked] = useState('');
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');
    useUnsavedChanges(!!amount || !!note.trim() || !!to.length);
    // Everyone but this runner: the player's other runners too (the chat list has them as well as everyone else's)
    const options: Tag[] = [
        ...[...new Map(people.map((r) => [r.id, r])).values()]
            .filter((r) => r.id !== bank.runner.id && r.status === 'active')
            .map((r) => ({ key: `runner:${r.id}`, label: r.handle, handle: r.slug, kind: r.ownerId === me.id ? 'your runner' : r.isNpc ? 'fixer' : 'runner', icon: <RunnerAvatar runner={r} className="size-4" /> })),
        ...(crews ?? []).map((c) => ({ key: `crew:${c.id}`, label: c.name, kind: 'crew' })),
    ];
    const who = options.find((o) => o.key === to[0]);
    const from = accounts.find((a) => a.id === picked) ?? accounts.find((a) => a.primary) ?? accounts[0];
    const save = useAction(
        () => {
            const [kind, id] = [to[0].slice(0, to[0].indexOf(':')), to[0].slice(to[0].indexOf(':') + 1)];
            return api(`/api/bank/runners/${bank.runner.id}/send`, 'POST', { accountId: from.id, to: { kind, id }, amount: Number(amount), note: note.trim() });
        },
        () => (who?.kind === 'crew' ? `sent to ${who.label}.` : who?.kind === 'your runner' ? `sent to ${who.label}'s primary account.` : `sent. it's in your chat with ${who?.label}.`),
        () => {
            setTo([]);
            setAmount('');
            setNote('');
            onDone?.();
        },
    );
    const short = whole(amount) && Number(amount) > from.balance;
    const valid = !!who && whole(amount) && !short && !!note.trim();
    // Money to someone else asks first; into a crew the runner founds, or another of the player's runners, they can move it back themselves
    const founds = (who?.kind === 'crew' && bank.crews.some((c) => `crew:${c.crewId}` === who.key && c.founder)) || who?.kind === 'your runner';
    const [asking, setAsking] = useState(false);
    return (
        // As tall as the tallest tab: the fields spread out to fill it, the button at the bottom
        <div className="flex h-full flex-col gap-3">
            <form
                className="flex flex-1 flex-col justify-between gap-4"
                onSubmit={(e) => {
                    e.preventDefault();
                    if (!valid) return;
                    if (founds) save.mutate();
                    else setAsking(true);
                }}
            >
                <ConfirmDialog
                    open={asking}
                    onOpenChange={setAsking}
                    variant="default"
                    focusConfirm
                    title={`Send ${eb(Number(amount))} to ${who?.label ?? ''}?`}
                    description={`From ${from.name}, for "${note.trim()}". ${who?.kind === 'crew' ? `Only ${who.label}'s founders` : `Only ${who?.label}`} can send it back.`}
                    onConfirm={() => save.mutate()}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className={cn(accounts.length < 2 && 'sm:col-span-2')}>
                        <Label htmlFor="money-send-to">To</Label>
                        <TagInput id="money-send-to" options={options} value={to} onChange={setTo} single placeholder="Runner, fixer or crew" />
                    </div>
                    {accounts.length > 1 && (
                        <div>
                            <Label htmlFor="money-send-from">From</Label>
                            <Select id="money-send-from" value={from.id} onChange={setPicked} options={accounts.map((a) => ({ value: a.id, label: a.name, hint: eb(a.balance) }))} />
                        </div>
                    )}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <Label htmlFor="money-send-amount">Amount</Label>
                        <Input id="money-send-amount" type="number" min={1} max={from.balance} value={amount} onChange={(e) => setAmount(e.target.value)} after="eb" />
                    </div>
                    <div>
                        <Label htmlFor="money-send-note">Reference</Label>
                        <Input id="money-send-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={MAX_BANK_NOTE} placeholder="What it's for" />
                    </div>
                </div>
                <div className="flex items-center justify-end gap-3">
                    <Problem>{short && <>{from.name} only has <Eb amount={from.balance} />.</>}</Problem>
                    <Button type="submit" disabled={!valid || save.isPending}>
                        Send
                    </Button>
                </div>
            </form>
        </div>
    );
}

/** What the "what for" box suggests: what this account paid for before, then the books' items. */
function useSpendSuggestions(spentOn: string[]): Suggestion[] {
    const catalog = useItemCatalog();
    return useMemo(() => {
        // An order's note lists its things ("Heavy Pistol ×2, Medtech Bag (Fixer −10%)"): each is suggested on its own
        const before = [...new Set(spentOn.flatMap((n) => withoutDeal(n).split(', ')).map((n) => n.replace(/ ×\d+$/, '').replace(/…$/, '').trim()).filter(Boolean))];
        const have = new Set(before.map(itemKey));
        return [...before.map((value) => ({ value, hint: 'before' })), ...(catalog?.items ?? []).filter((i) => !have.has(itemKey(i.name))).map((i) => ({ value: i.name, hint: itemFacts(i) }))];
    }, [spentOn, catalog]);
}

/** The note for an order or a sale: its lines, cut to fit with "…" if it's long. */
function linesNote(lines: { name: string; qty: number }[], extra = '') {
    const list = lines.map((l) => (l.qty > 1 ? `${l.name} ×${l.qty}` : l.name)).join(', ');
    const full = `${list}${extra}`;
    return full.length <= MAX_BANK_NOTE ? full : `${full.slice(0, MAX_BANK_NOTE - extra.length - 1)}…${extra}`;
}

/** What's stopping a form, beside its button: the row is there either way, so it moves nothing when it shows. */
function Problem({ children }: { children: React.ReactNode }) {
    return (
        <p role="status" className="mr-auto min-w-0 text-xs text-destructive">
            {children}
        </p>
    );
}

interface Line {
    key: number;
    name: string;
    /** Eb each, as typed */
    each: string;
    qty: string;
    /** The price the books filled in, while it's still theirs: it goes when the name stops being that item */
    filled: string;
    /** How many the book's price is for (ammo by the box), for the hint */
    per: number;
}

let lineKeys = 0;
const newLine = (): Line => ({ key: ++lineKeys, name: '', each: '', qty: '1', filled: '', per: 1 });
/** A row nobody's filled in: left out of the order */
const isBlank = (l: Line) => !l.name.trim() && !l.each;

const lineCount = (l: Line) => (whole(l.qty) ? Number(l.qty) : NaN);
/** 0 is a price (it was free); nothing typed isn't */
const lineEach = (l: Line) => (/^\d+$/.test(l.each) ? Number(l.each) : NaN);
const lineTotal = (l: Line) => lineCount(l) * lineEach(l);
/** What the filled in rows come to. NaN when one's missing its name, price or quantity. */
const linesTotal = (lines: Line[]) => lines.filter((l) => !isBlank(l)).reduce((sum, l) => sum + (l.name.trim() ? lineTotal(l) : NaN), 0);

const digits = (s: string) => s.replace(/\D/g, '');
const cellClass = 'py-0.5 pr-1.5 align-top';

/**
 * What was bought or sold, as a table: a row each with the item, its price and how many. There's
 * always a row to type in, and Add item (or Enter) adds another. Naming something the books have
 * fills in its price, unless one's typed already.
 */
function Lines({ id, lines, onChange, suggestions, children }: { id: string; lines: Line[]; onChange: (lines: Line[]) => void; suggestions: Suggestion[]; /** Between Add item and the total */ children?: React.ReactNode }) {
    const catalog = useItemCatalog();
    const set = (key: number, patch: Partial<Line>) => onChange(lines.map((l) => (l.key === key ? { ...l, ...patch } : l)));
    const rename = (l: Line, name: string) => {
        const known = catalog?.byName.get(itemKey(name));
        const open = !l.each || l.each === l.filled;
        const price = known?.price ? String(known.price) : '';
        set(l.key, { name, per: known?.per ?? 1, ...(open && { each: price, filled: price }) });
    };
    const box = (key: number) => `${id}-${key}`;
    const focus = (key: number) => requestAnimationFrame(() => document.getElementById(box(key))?.focus());
    const add = () => {
        // A row still waiting for a name is the one to type in
        const empty = lines.find(isBlank);
        if (empty) return focus(empty.key);
        const line = newLine();
        onChange([...lines, line]);
        focus(line.key);
    };
    const remove = (key: number) => {
        const left = lines.filter((l) => l.key !== key);
        onChange(left.length ? left : [newLine()]);
    };
    return (
        <div
            // Enter moves on to the next row rather than recording half an order
            onKeyDown={(e) => {
                if (e.key !== 'Enter' || e.defaultPrevented || !(e.target instanceof HTMLInputElement)) return;
                e.preventDefault();
                add();
            }}
        >
            <table className="w-full table-fixed text-sm">
                <thead>
                    <tr className={cn('text-left [&>th]:pb-1 [&>th]:font-normal', overlineClass)}>
                        <th scope="col">Item</th>
                        <th scope="col" className="w-20 sm:w-28">
                            Price
                        </th>
                        <th scope="col" className="w-12 sm:w-16">
                            Qty
                        </th>
                        <th scope="col" className="w-24 pr-2 text-right max-sm:hidden">
                            Total
                        </th>
                        <th scope="col" className="w-8">
                            <span className="sr-only">Remove</span>
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {lines.map((l, i) => {
                        const what = l.name.trim() || `Row ${i + 1}`;
                        const total = lineTotal(l);
                        return (
                            <tr key={l.key}>
                                <td className={cellClass}>
                                    <Combobox id={box(l.key)} value={l.name} onChange={(name) => rename(l, name)} suggestions={suggestions} maxLength={MAX_BANK_NOTE} placeholder="Name it" />
                                    {l.per > 1 && <p className="text-xs text-muted-foreground">price per {l.per}</p>}
                                </td>
                                <td className={cellClass}>
                                    <Input inputMode="numeric" value={l.each} onChange={(e) => set(l.key, { each: digits(e.target.value).slice(0, 8) })} placeholder="eb" aria-label={`${what}: price each, in eb`} className="px-2 text-right tabular-nums" />
                                </td>
                                <td className={cellClass}>
                                    <Input inputMode="numeric" value={l.qty} onChange={(e) => set(l.key, { qty: digits(e.target.value).slice(0, 5) })} aria-label={`${what}: how many`} className="px-2 text-center tabular-nums" />
                                </td>
                                <td className={cn(cellClass, 'pt-2.5 pr-2 text-right max-sm:hidden')}>{Number.isFinite(total) ? <Eb amount={total} /> : <span className="text-muted-foreground">–</span>}</td>
                                <td className="py-0.5 align-top">
                                    <Button type="button" variant="ghost" size="icon" onClick={() => remove(l.key)} disabled={lines.length === 1 && isBlank(l)} aria-label={`Remove ${what}`} title="Remove" className="h-9 w-8">
                                        <X />
                                    </Button>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
                <Button type="button" variant="outline" size="sm" onClick={add}>
                    <Plus /> Add item
                </Button>
                {children}
            </div>
        </div>
    );
}

/** The order's or sale's total, at the end of the table's foot. `deal`: what the Fixer's deal took off or put on. */
function LinesTotal({ total, deal }: { total: number; deal?: string }) {
    return (
        <p className="ml-auto text-sm sm:pr-10">
            <span className={cn('mr-2', overlineClass)}>Total</span>
            {Number.isFinite(total) ? <Eb amount={total} className="text-base" /> : <span className="text-muted-foreground">–</span>}
            {deal && <span className="text-xs text-muted-foreground"> {deal}</span>}
        </p>
    );
}

/** A Fixer's Operator deal, to tick on the order or sale */
function DealTick({ checked, onChange, label, help }: { checked: boolean; onChange: (on: boolean) => void; label: string; help: string }) {
    return (
        <span className="flex items-center gap-2">
            <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
                {label}
            </label>
            <Help>{help}</Help>
        </span>
    );
}

/** One account, for the order or the sale. */
function AccountPick({ id, label, accounts, value, onChange }: { id: string; label: string; accounts: BankAccountView[]; value: string; onChange: (id: string) => void }) {
    if (accounts.length < 2) return null;
    return (
        <div>
            <Label htmlFor={id}>{label}</Label>
            <Select id={id} value={value} onChange={onChange} options={accounts.map((a) => ({ value: a.id, label: a.name, hint: eb(a.balance) }))} />
        </div>
    );
}

/** What's wrong with a table of things bought or sold, once something's in it. */
const linesProblem = (lines: Line[], total: number) => {
    if (lines.every(isBlank)) return null;
    if (!Number.isFinite(total)) return 'Every item needs a name, a price and a quantity.';
    if (total > MAX_BANK_AMOUNT) return `${eb(MAX_BANK_AMOUNT)} at most in one go.`;
    return null;
};

/**
 * Money out on an order: one or more things, each with its price and count, out of one account.
 * A Fixer can take their Operator discount off the total, and anyone on a Fixer's list can ask
 * them to buy it instead: that goes in the chat between them, and the money waits for their yes.
 * The history notes what was in it.
 */
function Spend({ bank, accounts, runner, onDone }: { bank: RunnerBankView; accounts: BankAccountView[]; runner: RunnerCard; onDone?: () => void }) {
    const [picked, setPicked] = useState('');
    const [lines, setLines] = useState<Line[]>(() => [newLine()]);
    const deal = fixerDeal(runner);
    const [discount, setDiscount] = useState(false);
    const { data: buying } = useFixerBuying(bank.runner.id);
    const fixers = buying?.through ?? [];
    const [fixerId, setFixerId] = useState('');
    const through = fixers.find((f) => f.fixer.id === fixerId);
    const account = accounts.find((a) => a.id === picked) ?? accounts.find((a) => a.primary) ?? accounts[0];
    const suggestions = useSpendSuggestions(account.spentOn);
    const order = lines.filter((l) => !isBlank(l));
    useUnsavedChanges(order.length > 0);
    const subtotal = linesTotal(lines);
    // One Fixer deal to a purchase: theirs, or another's
    const off = deal && discount && !through && Number.isFinite(subtotal) ? discountOff(subtotal, deal) : 0;
    const total = subtotal - off;
    const split = useDeal(Number.isFinite(total) ? total : 0, through?.deal ?? 0);
    const done = () => {
        setLines([newLine()]);
        setDiscount(false);
        split.reset();
        onDone?.();
    };
    const items = order.map((l) => ({ name: l.name.trim(), qty: lineCount(l) }));
    const ask = useAction(
        () => api<BoughtThrough>(`/api/bank/accounts/${account.id}/buy-through`, 'POST', { asRunnerId: bank.runner.id, fixerId: through!.fixer.id, amount: total, note: linesNote(items), deal: through!.own ? split.deal : null }),
        () => (through!.own ? `bought through ${through!.fixer.handle}.` : `asked. it's in ${runner.handle}'s chat with ${through!.fixer.handle}.`),
        done,
    );
    const save = useAction(
        () => api(`/api/bank/accounts/${account.id}/spend`, 'POST', { asRunnerId: bank.runner.id, amount: total, note: linesNote(items, off ? ` (Fixer −${deal}%)` : '') }),
        () => `${eb(total)} spent from ${account.name}.`,
        done,
    );
    // Through a Fixer it can come to less: with all of their discount at best
    const least = !through ? total : through.own ? split.pays : total - discountOff(total, through.deal);
    const short = Number.isFinite(least) && least > account.balance;
    const problem = linesProblem(lines, total) ?? (short && <>{account.name} only has <Eb amount={account.balance} />.</>);
    const valid = order.length > 0 && total > 0 && !problem && (!through?.own || !!split.deal);
    return (
        <form
            className="flex h-full flex-col justify-between gap-4"
            onSubmit={(e) => {
                e.preventDefault();
                if (valid) (through ? ask : save).mutate();
            }}
        >
            <div className="space-y-4">
                {(accounts.length > 1 || fixers.length > 0) && (
                    <div className="grid gap-4 sm:grid-cols-2">
                        <AccountPick id="spend-from" label="Pay from" accounts={accounts} value={account.id} onChange={setPicked} />
                        {fixers.length > 0 && (
                            <div>
                                <Label htmlFor="spend-through" help="a Fixer who buys for them gets a discount. put in the full price: the Fixer is asked in the chat between them, and says how much of the discount comes back and how much they keep. nothing leaves the account until they say yes.">
                                    Buy through
                                </Label>
                                <Select id="spend-through" value={through?.fixer.id ?? ''} onChange={setFixerId} options={[{ value: '', label: 'No Fixer' }, ...fixers.map((f) => ({ value: f.fixer.id, label: f.fixer.handle, hint: `${f.deal}% off` }))]} />
                            </div>
                        )}
                    </div>
                )}
                <Lines id="spend-on" lines={lines} onChange={setLines} suggestions={suggestions}>
                    {deal && !through && <DealTick checked={discount} onChange={setDiscount} label={`Fixer discount (${deal}%)`} help={`${runner.handle}'s Operator deal: they buy for ${deal}% under market price (10% from Rank 1, 20% from Rank 9). ticked, it comes off the total.`} />}
                    <LinesTotal total={total} deal={off > 0 ? `(${eb(off)} off)` : undefined} />
                </Lines>
                {through?.own && total > 0 && <DealFields split={split} buyer={runner.handle} fixer={through.fixer.handle} />}
            </div>
            <div className="flex items-center justify-end gap-3">
                <Problem>{problem}</Problem>
                <Button type="submit" disabled={!valid || save.isPending || ask.isPending}>
                    {through && !through.own ? `Ask ${through.fixer.handle}` : 'Spend'}
                </Button>
            </div>
        </form>
    );
}

/** Where added money came from, as the form asks. INCOME_TYPES has what the history calls each. */
const INCOME_LABELS: Record<IncomeType, string> = { sold: 'Something sold', reward: 'A reward', found: 'Found it', job: 'Paid for work', other: 'Something else' };
const INCOME_EXAMPLES: Record<IncomeType, string> = { sold: '', reward: 'e.g. bounty on the Maelstrom boss', found: 'e.g. a cred chip off a ganger', job: "e.g. fixing Dex's car", other: 'e.g. won it at cards' };

/**
 * Money in that isn't gig pay: something sold (a table of what, like an order, a Fixer getting
 * their Operator deal on top), a reward, money found, pay for work, anything else.
 */
function AddMoney({ bank, accounts, runner, onDone }: { bank: RunnerBankView; accounts: BankAccountView[]; runner: RunnerCard; onDone?: () => void }) {
    const [picked, setPicked] = useState('');
    const [type, setType] = useState<IncomeType>('sold');
    const [lines, setLines] = useState<Line[]>(() => [newLine()]);
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');
    const deal = fixerDeal(runner);
    const [bonus, setBonus] = useState(false);
    const catalog = useItemCatalog();
    const suggestions = useMemo(() => (catalog?.items ?? []).map((i) => ({ value: i.name, hint: itemFacts(i) })), [catalog]);
    const account = accounts.find((a) => a.id === picked) ?? accounts.find((a) => a.primary) ?? accounts[0];
    const sold = lines.filter((l) => !isBlank(l));
    useUnsavedChanges(sold.length > 0 || !!amount || !!note.trim());
    const selling = type === 'sold';
    const subtotal = selling ? linesTotal(lines) : Number(amount);
    const extra = selling && deal && bonus && Number.isFinite(subtotal) ? Math.floor((subtotal * deal) / 100) : 0;
    const total = subtotal + extra;
    const text = selling ? linesNote(sold.map((l) => ({ name: l.name.trim(), qty: lineCount(l) })), extra ? ` (Fixer +${deal}%)` : '') : note.trim();
    const save = useAction(
        () => api(`/api/bank/accounts/${account.id}/income`, 'POST', { asRunnerId: bank.runner.id, amount: total, type, note: text }),
        () => `${eb(total)} added to ${account.name}.`,
        () => {
            setLines([newLine()]);
            setAmount('');
            setNote('');
            setBonus(false);
            onDone?.();
        },
    );
    const problem = selling ? linesProblem(lines, total) : null;
    const valid = Number.isInteger(total) && total > 0 && total <= MAX_BANK_AMOUNT && !!text && !problem;
    return (
        <form
            className="flex h-full flex-col justify-between gap-4"
            onSubmit={(e) => {
                e.preventDefault();
                if (valid) save.mutate();
            }}
        >
            <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <Label htmlFor="add-type">Where it's from</Label>
                        <Select id="add-type" value={type} onChange={(t) => setType(t as IncomeType)} options={Object.entries(INCOME_LABELS).map(([value, label]) => ({ value, label }))} />
                    </div>
                    <AccountPick id="add-to" label="Pay into" accounts={accounts} value={account.id} onChange={setPicked} />
                </div>
                {selling ? (
                    <Lines id="add-sold" lines={lines} onChange={setLines} suggestions={suggestions}>
                        {deal && <DealTick checked={bonus} onChange={setBonus} label={`Fixer markup (${deal}%)`} help={`${runner.handle}'s Operator deal: they sell for ${deal}% over market price (10% from Rank 1, 20% from Rank 9). ticked, it goes on top of the total.`} />}
                        <LinesTotal total={total} deal={extra > 0 ? `(${eb(extra)} on top)` : undefined} />
                    </Lines>
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <Label htmlFor="add-amount">Amount</Label>
                            <Input id="add-amount" type="number" min={1} max={MAX_BANK_AMOUNT} value={amount} onChange={(e) => setAmount(e.target.value)} after="eb" />
                        </div>
                        <div>
                            <Label htmlFor="add-note">What for</Label>
                            <Input id="add-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={MAX_BANK_NOTE} placeholder={INCOME_EXAMPLES[type]} />
                        </div>
                    </div>
                )}
            </div>
            <div className="flex items-center justify-end gap-3">
                <Problem>{problem}</Problem>
                <Button type="submit" disabled={!valid || save.isPending}>
                    Add money
                </Button>
            </div>
        </form>
    );
}

/**
 * Months of living costs the month start couldn't take from the account bills come out of, to
 * pay from any of the runner's accounts. Earlier months stay due until they're paid.
 */
function OwedBills({ bank, accounts }: { bank: RunnerBankView; accounts: BankAccountView[] }) {
    const [picked, setPicked] = useState('');
    // The rent part can come out of their own money in the rent account, too
    const rent = bank.owed.some((b) => b.rent > 0) ? rentEnds(bank).map((r) => ({ id: r.id, name: r.name, balance: r.mine })) : [];
    const from = rent.find((r) => r.id === picked) ?? accounts.find((a) => a.id === picked) ?? accounts.find((a) => a.primary) ?? accounts[0];
    const rentOnly = rent.some((r) => r.id === from?.id);
    const part = (b: RunnerBankView['owed'][number]) => (rentOnly ? b.rent : b.amount);
    const pay = useAction((month: string) => api(`/api/runners/${bank.runner.id}/downtime/bills`, 'POST', { month, accountId: from?.id }), 'paid.');
    return (
        <Card role="alert" className="max-w-2xl space-y-3 [--frame:var(--color-destructive)]">
            <CardTitle help="rent, lifestyle and subscriptions, each month. it comes out of the bills account at the month start when that has enough, otherwise out of the primary when that does. all of it from one account, never the others. if where they live has a rent account, their rent comes out of their own money in there first. there's a week to pay, then a death save every day until it's paid. skipping a month owes nothing.">Living costs due</CardTitle>
            <ul className="space-y-2">
                {bank.owed.map((b) => (
                    <li key={b.month} className="flex flex-wrap items-center gap-3">
                        <span className="min-w-0 flex-1 text-sm">
                            {periodName(b.month)}
                            {daysUnpaid(b.since) >= GRACE_DAYS && <span className="text-destructive"> · {daysUnpaid(b.since)} days: a death save a day</span>}
                        </span>
                        <Money amount={b.amount} />
                        <Button size="sm" variant="accent" onClick={() => pay.mutate(b.month)} disabled={!from || !part(b) || from.balance < part(b) || pay.isPending}>
                            {rentOnly && b.rent < b.amount ? 'Pay the rent' : 'Pay'}
                        </Button>
                    </li>
                ))}
            </ul>
            {accounts.length + rent.length > 1 && from && (
                <div>
                    <Label htmlFor="bills-from">Pay from</Label>
                    <Select id="bills-from" value={from.id} onChange={setPicked} options={[...accounts.map((a) => ({ value: a.id, label: a.name, hint: eb(a.balance) })), ...rent.map((r) => ({ value: r.id, label: r.name, hint: `rent · ${eb(r.balance)} yours` }))]} />
                </div>
            )}
            {!from ? (
                <Say>no open account to pay from. open one first.</Say>
            ) : (
                bank.owed.some((b) => part(b) > from.balance) && (
                    <p className="text-xs text-muted-foreground">
                        {rentOnly ? `${bank.runner.handle} has` : `${from.name} has`} <Eb amount={from.balance} />{rentOnly && ` in ${from.name}`}.
                    </p>
                )
            )}
        </Card>
    );
}

/** Accounts other runners asked this one to share. */
function Invites({ bank }: { bank: RunnerBankView }) {
    const full = bank.accounts.filter((a) => !a.closed).length >= MAX_ACCOUNTS;
    const accept = useAction((accountId: string) => api(`/api/bank/accounts/${accountId}/accept`, 'POST', { runnerId: bank.runner.id }), 'account shared. it shows here now.');
    const decline = useAction((accountId: string) => api(`/api/bank/accounts/${accountId}/decline`, 'POST', { runnerId: bank.runner.id }), 'invite turned down.');
    return (
        <Card className="max-w-2xl space-y-3 [--frame:var(--color-accent)]">
            <CardTitle>Shared with {bank.runner.handle}</CardTitle>
            <ul className="space-y-3">
                {bank.invites.map((i) => (
                    <li key={i.accountId} className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
                        <span className="min-w-0 text-sm sm:flex-1">
                            <span className="font-semibold">{i.by}</span> asked {bank.runner.handle} to share <span className="text-primary">{i.name}</span>, held by {i.holders.map((h) => h.handle).join(', ')}.
                        </span>
                        <div className="flex shrink-0 gap-2">
                            <ConfirmButton size="sm" label="Decline" title={`Turn down ${i.name}?`} description={`${i.by} can ask ${bank.runner.handle} again.`} disabled={decline.isPending} onConfirm={() => decline.mutate(i.accountId)} />
                            <Button size="sm" variant="accent" onClick={() => accept.mutate(i.accountId)} disabled={accept.isPending || full} title={full ? `${bank.runner.handle} holds ${MAX_ACCOUNTS} accounts already. close one first.` : undefined}>
                                Accept
                            </Button>
                        </div>
                    </li>
                ))}
            </ul>
        </Card>
    );
}

/** What opting in to banking means, before a runner's first account. */
function OptIn({ handle }: { handle: string }) {
    return (
        <Card className="space-y-3 [--frame:var(--color-accent)]">
            <CardTitle>Opt in to the money system?</CardTitle>
            <p className="text-sm">
                Banking is optional. Right now nothing tracks {handle}'s eddies: you keep them on the sheet. Opening an account opts {handle} in, and from then on the board keeps the money:
            </p>
            <ul className="list-disc space-y-1 pl-5 text-sm">
                <li>gig pay goes straight into their account (or split between accounts, as you pick)</li>
                <li>rent and lifestyle come out at the start of each month. if there isn't enough, it's owed until paid</li>
                <li>money sent to and from other runners, fixers and crews moves between accounts</li>
                <li>what they spend is recorded, and only what's there can be spent</li>
            </ul>
            <p className="text-sm text-muted-foreground">their first account starts with what they have now. once in, only an admin can take {handle} out again.</p>
        </Card>
    );
}

/** The runner's first account (opting in, with what they have now) or another, which opens empty. */
function OpenAccount({ runnerId, first, count = 0 }: { runnerId: string; first: boolean; count?: number }) {
    const [shown, setShown] = useState(first);
    const [name, setName] = useState(first ? 'Main' : '');
    const [opening, setOpening] = useState('');
    const save = useAction(
        () => api('/api/bank/accounts', 'POST', { runnerId, name: name.trim(), opening: first ? Number(opening || 0) : 0 }),
        first ? 'opted in. the board keeps their money now.' : 'account opened.',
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
    const form = (
            <form onSubmit={submit} className="space-y-2">
                <div>
                    <Label htmlFor="open-name">Name</Label>
                    <Input id="open-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={MAX_ACCOUNT_NAME} placeholder="Main" />
                </div>
                {first && (
                    <div>
                        <Label htmlFor="open-balance">Starts with (eb)</Label>
                        <Input id="open-balance" type="number" min={0} max={MAX_BANK_AMOUNT} value={opening} onChange={(e) => setOpening(e.target.value)} placeholder="0" />
                    </div>
                )}
                <div className="flex justify-end gap-2">
                    {!first && (
                        <Button type="button" variant="ghost" onClick={() => setShown(false)}>
                            Cancel
                        </Button>
                    )}
                    <Button type="submit" disabled={!valid || save.isPending}>
                        {first ? 'Opt in and open' : 'Open'}
                    </Button>
                </div>
            </form>
    );
    if (first) {
        return (
            <Card className="space-y-3">
                <CardTitle help="what's in it to start is set once, now: what they have on their sheet. after that money only comes in from gigs, other runners and crews.">First account</CardTitle>
                {form}
            </Card>
        );
    }
    // Another one opens in a window, so the accounts beside it don't move
    return (
        <>
            <Button variant="outline" size="sm" className="w-full" onClick={() => setShown(true)}>
                Open another account
                <span className="text-muted-foreground">
                    ({count} of {MAX_ACCOUNTS})
                </span>
            </Button>
            <Dialog open={shown} onOpenChange={setShown}>
                <DialogContent>
                    <DialogTitle>Open an account</DialogTitle>
                    <DialogDescription className="text-sm">it opens empty. move money in from their other accounts.</DialogDescription>
                    <div className="mt-4">{form}</div>
                </DialogContent>
            </Dialog>
        </>
    );
}

/** What the account is saving up to, shown on its card. Empty takes it off. */
function SetGoal({ account, runnerId }: { account: BankAccountView; runnerId: string }) {
    const [editing, setEditing] = useState(false);
    const [goal, setGoal] = useState(account.goal ? String(account.goal) : '');
    const save = useAction(
        () => api(`/api/bank/accounts/${account.id}/goal`, 'POST', { runnerId, goal: goal ? Number(goal) : null }),
        () => (goal ? 'goal set.' : 'goal taken off.'),
        () => setEditing(false),
    );
    if (!editing) {
        return (
            <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
                {account.goal ? 'Goal' : 'Set a goal'}
            </Button>
        );
    }
    const valid = !goal || (whole(goal) && Number(goal) <= MAX_BANK_AMOUNT);
    return (
        <form
            className="flex w-full gap-2"
            onSubmit={(e) => {
                e.preventDefault();
                if (valid) save.mutate();
            }}
        >
            <Input className="h-8 min-w-0 flex-1" type="number" min={1} max={MAX_BANK_AMOUNT} value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Saving up to (eb). Empty: no goal" aria-label="Goal (eb)" autoFocus />
            <Button size="sm" type="submit" disabled={!valid || save.isPending}>
                Save
            </Button>
        </form>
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
            className="flex w-full gap-2"
            onSubmit={(e) => {
                e.preventDefault();
                if (name.trim()) save.mutate();
            }}
        >
            <Input className="h-8 min-w-0 flex-1" value={name} onChange={(e) => setName(e.target.value)} maxLength={MAX_ACCOUNT_NAME} aria-label="Account name" autoFocus />
            <Button size="sm" type="submit" disabled={!name.trim() || save.isPending}>
                Save
            </Button>
        </form>
    );
}

/** Ask another runner to share the account. Their player says yes or no. */
function Invite({ account, runnerId }: { account: BankAccountView; runnerId: string }) {
    const [open, setOpen] = useState(false);
    const [who, setWho] = useState('');
    const { data: others } = useChatCharacters('to');
    const taken = new Set([...account.holders, ...account.invited].map((r) => r.id));
    const options = (others ?? []).filter((r) => !r.isNpc && !taken.has(r.id)).map((r) => ({ key: r.id, label: r.handle, handle: r.slug, kind: 'runner' }));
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
            <div>
                <Button type="button" size="sm" variant="outline" onClick={() => setOpen(true)}>
                    Share with a runner
                </Button>
            </div>
        );
    }
    return (
        <div>
            <Label htmlFor={`share-${account.id}`} help="once they say yes, they can do everything you can with it.">
                Share with
            </Label>
            <div className="flex gap-2">
                <div className="min-w-0 flex-1">
                    <TagInput id={`share-${account.id}`} single options={options} value={who ? [who] : []} onChange={(keys) => setWho(keys[0] ?? '')} placeholder="Type a runner" />
                </div>
                <Button variant="outline" className="shrink-0" disabled={!who || save.isPending} onClick={() => save.mutate()}>
                    Ask
                </Button>
            </div>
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
    // Out: no more than is in it
    const valid = Number.isInteger(n) && n !== 0 && n >= -account.balance && n <= MAX_BANK_AMOUNT && !!note.trim();
    return (
        <form
            className="space-y-2"
            onSubmit={(e) => {
                e.preventDefault();
                if (valid) save.mutate();
            }}
        >
            <Label>Correct (admin)</Label>
            <Input type="number" min={-account.balance} max={MAX_BANK_AMOUNT} value={amount} onChange={(e) => setAmount(e.target.value)} aria-label="Correction: amount, minus to take away" placeholder="±eb" />
            <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={MAX_BANK_NOTE} placeholder="Why?" aria-label="Correction: why" />
            <div className="flex justify-end">
                <Button type="submit" size="sm" variant="outline" disabled={!valid || save.isPending}>
                    Apply
                </Button>
            </div>
        </form>
    );
}
