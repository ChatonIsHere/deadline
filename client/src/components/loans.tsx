import { type BankAccountView, LOAN_INTEREST_STYLES, LOAN_REPAYMENTS, type LoanInterestStyle, type LoanPoolInput, type LoanPoolView, type LoanRepayment, type LoanView, MAX_BANK_AMOUNT, MAX_BANK_NOTE, MAX_LOAN_WEEKS, type RunnerBankView, type RunnerCard } from '@shared/schemas';
import { useState } from 'react';
import { ConfirmButton, ConfirmDialog, Eb, FieldError, Help, Money } from '@/components/common';
import { Badge } from '@/components/ui/badge';
import { RunnerAvatar, RunnerChip } from '@/components/runner';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { type Tag, TagInput } from '@/components/ui/tag-input';
import { api, useAction, useChatCharacters, useRunnerLoans, useUser } from '@/lib/api';
import { daysAway, formatDay, useTimeZone } from '@/lib/time';
import { useUnsavedChanges } from '@/lib/unsaved';
import { cn } from '@/lib/utils';

const eb = (n: number) => `${n.toLocaleString('en-GB')}eb`;
const whole = (s: string, min = 1) => s !== '' && Number.isInteger(Number(s)) && Number(s) >= min;
const REPAYMENT_LABEL: Record<LoanRepayment, string> = { weekly: 'Weekly instalments', end: 'All at the end' };
const REPAYMENT_OPTIONS = LOAN_REPAYMENTS.map((r) => ({ value: r, label: REPAYMENT_LABEL[r] }));
const STYLE_LABEL: Record<LoanInterestStyle, string> = { compound: 'Compounding', simple: 'Simple' };
const STYLE_OPTIONS = LOAN_INTEREST_STYLES.map((v) => ({ value: v, label: STYLE_LABEL[v], hint: v === 'compound' ? 'on everything owed' : 'on what is left of the loan' }));
const STYLE_HELP =
    "added each week at noon on the borrower's clock, on the day of the week it started. compounding: a percent of everything owed, fee and interest too. simple: a percent of what's left of the loan itself (payments clear the fee and interest first).";
/** A plan's fee is a week's interest owed from the start (Interest from the start), so it says so. */
const terms = (t: { kind?: 'loan' | 'plan'; fee: number; interest: number; interestStyle: LoanInterestStyle; termWeeks: number; repayment: LoanRepayment }) =>
    `${t.fee ? (t.kind === 'plan' ? 'interest from the start · ' : `${t.fee}% up front · `) : ''}${t.interest}% a week${t.interest ? ` ${t.interestStyle === 'simple' ? 'simple' : 'compounding'}` : ''} · ${t.termWeeks} week${t.termWeeks === 1 ? '' : 's'} · ${t.repayment === 'weekly' ? 'weekly instalments' : 'all at the end'}`;
/** What the fee comes to on a loan of `amount` */
const feeOn = (amount: number, fee: number) => Math.round((amount * fee) / 100);
const pct = (s: string) => whole(s, 0) && Number(s) <= 100;
const day = formatDay;
const STATUS_LABEL: Record<LoanView['status'], string> = {
    requested: 'asked',
    countered: 'new terms',
    declined: 'declined',
    cancelled: 'taken back',
    active: 'active',
    repaid: 'paid off',
    forgiven: 'forgiven',
    offered: 'offered',
    building: 'waiting on delivery',
    calledOff: 'called off',
};
/** A plan's price, deposit and terms */
const planTerms = (l: LoanView) => `${eb(l.amount)}${l.deposit ? ` · ${eb(l.deposit)} down` : ''} · ${terms(l)}${l.onDelivery ? ' · starts on delivery' : ''}`;
/** Who's on the other side of a plan, from the seller's account */
const sellers = (l: LoanView) => l.account.holders.map((h) => h.handle).join(', ');
const depositWord = (l: LoanView) =>
    !l.deposit
        ? null
        : l.depositRefunded === null
          ? `the ${eb(l.deposit)} deposit: kept unless the seller gives it back`
          : l.depositRefunded === 0
            ? `the ${eb(l.deposit)} deposit: kept`
            : l.depositRefunded === l.deposit
              ? `the ${eb(l.deposit)} deposit: given back`
              : `${eb(l.depositRefunded)} of the ${eb(l.deposit)} deposit given back`;
/** Still going: being asked for or offered, waiting on delivery, being paid, or called off with the deposit still to decide */
export const isLive = (l: LoanView) => ['requested', 'countered', 'active', 'offered', 'building'].includes(l.status) || (l.status === 'calledOff' && !!l.turn);

// Lending from an account

/** In Manage accounts: whether the account lends, and on what terms. Any holder sets it. */
export function LendSettings({ account, runner }: { account: BankAccountView; runner: RunnerCard }) {
    const pool = account.pool?.open ? account.pool : null;
    const [open, setOpen] = useState(false);
    const stop = useAction(() => api(`/api/bank/accounts/${account.id}/pool`, 'PUT', { runnerId: runner.id, pool: null }), `${account.name} stopped lending.`);
    return (
        <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">
                    {pool ? (
                        <>
                            lends up to <Eb amount={pool.max} />
                            {pool.autoMax ? `, ${eb(pool.autoMax)} without asking` : ''} · {terms(pool)}
                        </>
                    ) : (
                        "doesn't lend"
                    )}
                </p>
                <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
                        {pool ? 'Lending terms' : 'Lend from it'}
                    </Button>
                    {pool && <ConfirmButton size="sm" label="Stop lending" title={`Stop lending from ${account.name}?`} description="Requests still waiting are declined. Loans out are still paid back to it." onConfirm={() => stop.mutate()} />}
                </div>
            </div>
            {open && <PoolForm account={account} runner={runner} pool={pool} onDone={() => setOpen(false)} />}
        </div>
    );
}

function PoolForm({ account, runner, pool, onDone }: { account: BankAccountView; runner: RunnerCard; pool: LoanPoolInput | null; onDone: () => void }) {
    const was = { fee: String(pool?.fee ?? 0), interest: String(pool?.interest ?? 2), interestStyle: pool?.interestStyle ?? ('compound' as LoanInterestStyle), termWeeks: String(pool?.termWeeks ?? 4), repayment: pool?.repayment ?? ('weekly' as LoanRepayment), max: pool ? String(pool.max) : '', autoMax: pool?.autoMax ? String(pool.autoMax) : '', note: pool?.note ?? '' };
    const [form, setForm] = useState(was);
    const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
    const changed = JSON.stringify(form) !== JSON.stringify(was);
    useUnsavedChanges(changed);
    const save = useAction(
        () =>
            api(`/api/bank/accounts/${account.id}/pool`, 'PUT', {
                runnerId: runner.id,
                pool: { fee: Number(form.fee), interest: Number(form.interest), interestStyle: form.interestStyle, termWeeks: Number(form.termWeeks), repayment: form.repayment, max: Number(form.max), autoMax: form.autoMax ? Number(form.autoMax) : null, note: form.note },
            }),
        `${account.name} lends on these terms.`,
        onDone,
    );
    const valid =
        pct(form.fee) && pct(form.interest) && whole(form.termWeeks) && Number(form.termWeeks) <= MAX_LOAN_WEEKS && whole(form.max) && Number(form.max) <= MAX_BANK_AMOUNT && (!form.autoMax || (whole(form.autoMax) && Number(form.autoMax) <= Number(form.max)));
    const f = account.id;
    return (
        <form
            className="cut-frame space-y-3 p-3 [--cut:6px]"
            onSubmit={(e) => {
                e.preventDefault();
                if (valid) save.mutate();
            }}
        >
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div>
                    <Label htmlFor={`fee-${f}`} help="a percent of the loan owed on top as soon as it starts, even if it's paid back the next day. due with the first payment.">
                        Fee % up front
                    </Label>
                    <Input id={`fee-${f}`} type="number" min={0} max={100} value={form.fee} onChange={(e) => set({ fee: e.target.value })} />
                </div>
                <div>
                    <Label htmlFor={`interest-${f}`} help={STYLE_HELP}>
                        Interest % a week
                    </Label>
                    <Input id={`interest-${f}`} type="number" min={0} max={100} value={form.interest} onChange={(e) => set({ interest: e.target.value })} />
                </div>
                <div>
                    <Label htmlFor={`style-${f}`} help={STYLE_HELP}>
                        Interest
                    </Label>
                    <Select id={`style-${f}`} value={form.interestStyle} onChange={(v) => set({ interestStyle: v as LoanInterestStyle })} options={STYLE_OPTIONS} />
                </div>
                <div>
                    <Label htmlFor={`term-${f}`}>Weeks to pay back</Label>
                    <Input id={`term-${f}`} type="number" min={1} max={MAX_LOAN_WEEKS} value={form.termWeeks} onChange={(e) => set({ termWeeks: e.target.value })} />
                </div>
                <div className="col-span-2 sm:col-span-1">
                    <Label htmlFor={`repay-${f}`}>Paid back</Label>
                    <Select id={`repay-${f}`} value={form.repayment} onChange={(v) => set({ repayment: v as LoanRepayment })} options={REPAYMENT_OPTIONS} />
                </div>
                <div>
                    <Label htmlFor={`max-${f}`} help="the most one loan can be. borrowers never see more than what's in the account.">
                        Most a loan can be
                    </Label>
                    <Input id={`max-${f}`} type="number" min={1} max={MAX_BANK_AMOUNT} value={form.max} onChange={(e) => set({ max: e.target.value })} />
                </div>
                <div>
                    <Label htmlFor={`auto-${f}`} help="loans up to this go through on their own when the money's there. leave empty to answer every one.">
                        Without asking, up to
                    </Label>
                    <Input id={`auto-${f}`} type="number" min={1} max={MAX_BANK_AMOUNT} value={form.autoMax} placeholder="Ask every time" onChange={(e) => set({ autoMax: e.target.value })} />
                </div>
            </div>
            <div>
                <Label htmlFor={`pnote-${f}`}>Note for borrowers</Label>
                <Input id={`pnote-${f}`} value={form.note} maxLength={200} placeholder="Optional" onChange={(e) => set({ note: e.target.value })} />
            </div>
            {form.autoMax && Number(form.autoMax) > Number(form.max || 0) && <FieldError>without asking can't be more than the most a loan can be.</FieldError>}
            <div className="flex justify-end gap-2">
                <Button type="button" size="sm" variant="ghost" onClick={onDone}>
                    Cancel
                </Button>
                <Button type="submit" size="sm" disabled={!valid || (!changed && !!pool) || save.isPending}>
                    {pool ? 'Save' : 'Start lending'}
                </Button>
            </div>
        </form>
    );
}

// Borrowing

/** The runner's loans and payment plans, either side. Shown when there are any. Asking for a loan and offering a plan are on the Ask or offer card. */
export function LoansCard({ bank, className }: { bank: RunnerBankView; className?: string }) {
    const { data } = useRunnerLoans(bank.runner.id);
    const [showPast, setShowPast] = useState(false);
    if (!data) return null;
    const live = data.loans.filter(isLive);
    const past = data.loans.filter((l) => !live.includes(l));
    if (!live.length && !past.length) return null;
    // Their move first, then late ones, then the rest
    const order = (l: LoanView) => (l.turn === l.side ? 0 : l.overdue ? 1 : 2);
    live.sort((a, b) => order(a) - order(b));
    return (
        <Card className={cn('space-y-3 p-4', live.some((l) => l.overdue) && '[--frame:var(--color-destructive)]', className)}>
            <CardTitle help="borrowing from other runners' accounts and lending from yours (turn lending on for an account in Manage accounts), and payment plans: paying for something over time.">
                Loans and plans
            </CardTitle>
            {!live.length && <p className="text-sm text-muted-foreground">nothing owed or offered right now.</p>}
            <ul className="space-y-3">
                {live.map((l) => (
                    <LoanItem key={l.id} loan={l} bank={bank} />
                ))}
            </ul>
            {past.length > 0 && (
                <div className="space-y-2">
                    <Button variant="ghost" size="sm" onClick={() => setShowPast((s) => !s)} aria-expanded={showPast}>
                        {showPast ? 'Hide' : 'Show'} past ones ({past.length})
                    </Button>
                    {showPast && (
                        <ul className="space-y-1">
                            {past.map((l) => (
                                <li key={l.id} className="flex flex-wrap items-baseline justify-between gap-x-2 text-xs text-muted-foreground">
                                    <span>
                                        {l.kind === 'plan' ? `plan: "${l.note}", ${l.side === 'borrower' ? `from ${sellers(l)}` : `to ${l.borrower.handle}`}` : l.side === 'borrower' ? `from ${l.account.name}` : `${l.borrower.handle}, from ${l.account.name}`} · <Eb amount={l.amount} />
                                    </span>
                                    <span>{STATUS_LABEL[l.status]}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </Card>
    );
}

function LoanItem({ loan: l, bank }: { loan: LoanView; bank: RunnerBankView }) {
    const tz = useTimeZone();
    const as = { runnerId: bank.runner.id };
    const url = `/api/loans/${l.id}`;
    const approve = useAction(() => api(`${url}/approve`, 'POST', as), 'loan approved: the money has moved.');
    const accept = useAction(() => api(`${url}/accept`, 'POST', { ...as, terms: { amount: l.amount, fee: l.fee, interest: l.interest, interestStyle: l.interestStyle, termWeeks: l.termWeeks, repayment: l.repayment } }), 'terms taken: the money is in.');
    const decline = useAction(() => api(`${url}/decline`, 'POST', as), l.side === 'borrower' && l.status === 'requested' ? 'request taken back.' : 'declined.');
    const forgive = useAction(() => api(`${url}/forgive`, 'POST', as), l.kind === 'plan' ? 'the rest forgiven.' : 'loan forgiven.');
    const take = useAction(() => api(`${url}/take`, 'POST', { ...as, accountId: null }), l.onDelivery ? 'plan taken: it starts when it is delivered.' : 'plan taken: payments start now.');
    const deliver = useAction(() => api(`${url}/deliver`, 'POST', as), 'delivered: the plan starts now.');
    const [mode, setMode] = useState<'counter' | 'repay' | 'take' | 'calloff' | null>(null);
    const active = bank.runner.status === 'active';
    const yours = l.turn === l.side;
    const lender = l.side === 'lender';
    const plan = l.kind === 'plan';
    // What's in the lending account, for its holders: they can't approve more than that
    const lendable = lender ? (bank.accounts.find((a) => a.id === l.account.id)?.balance ?? 0) : 0;
    const short = lender && l.status === 'requested' && l.amount > lendable;

    return (
        <li className={cn('cut-frame space-y-2 p-3 [--cut:6px]', yours && '[--frame:var(--color-accent)]', l.overdue && '[--frame:var(--color-destructive)]')}>
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 space-y-1">
                    <p className="text-xs text-accent">
                        {plan ? (
                            lender ? (
                                <>
                                    <span className="text-muted-foreground">payment plan:</span> <RunnerChip runner={l.borrower} /> <span className="text-muted-foreground">paying into</span> {l.account.name}
                                </>
                            ) : (
                                <>
                                    <span className="text-muted-foreground">payment plan with</span> {sellers(l)}
                                </>
                            )
                        ) : lender ? (
                            <>
                                <RunnerChip runner={l.borrower} /> <span className="text-muted-foreground">borrowing from</span> {l.account.name}
                            </>
                        ) : (
                            <>from {l.account.name}</>
                        )}
                    </p>
                    <p className="text-xs text-muted-foreground">{plan ? planTerms(l) : `${eb(l.amount)} · ${terms(l)}`}</p>
                </div>
                <Badge variant={l.overdue ? 'destructive' : yours ? 'accent' : 'muted'} className="shrink-0">
                    {l.overdue ? 'late' : yours ? 'your move' : STATUS_LABEL[l.status]}
                </Badge>
            </div>
            {l.note && <p className="text-sm">"{l.note}"</p>}
            {l.status === 'countered' && l.counterNote && <p className="text-sm text-muted-foreground">lender: "{l.counterNote}"</p>}
            {l.status === 'building' && <p className="text-xs text-muted-foreground">agreed{l.deposit ? `, ${eb(l.deposit)} paid down` : ''}. nothing is due until {lender ? 'you mark it' : "it's"} delivered; until then either side can call it off.</p>}
            {l.status === 'calledOff' && (
                <p className="text-xs text-muted-foreground">
                    called off by {l.calledOffBy === l.side ? 'you' : l.calledOffBy === 'lender' ? 'the seller' : l.borrower.handle}
                    {l.callOffNote && `: "${l.callOffNote}"`}. nothing more owed{depositWord(l) ? `; ${depositWord(l)}` : ''}.
                </p>
            )}

            {l.status === 'active' && (
                <div className="flex flex-wrap items-end justify-between gap-2">
                    <div>
                        <p className="text-xs text-muted-foreground">owed</p>
                        <Money roll amount={l.owed} className="text-lg" />
                    </div>
                    {l.next && (
                        <p className={cn('text-right text-xs', l.overdue ? 'text-destructive' : 'text-muted-foreground')}>
                            {l.overdue ? 'was due' : 'next'}: <Eb amount={l.next.amount} /> by {day(l.next.at, tz)}
                            <br />
                            {l.overdue ? 'payment late' : l.next.at <= Date.now() ? 'due today' : daysAway(l.next.at, tz)} · payment {l.next.n} of {l.termWeeks}
                        </p>
                    )}
                </div>
            )}

            {active && short && <FieldError className="text-right">{l.account.name} has <Eb amount={lendable} />: top it up to approve, or send new terms.</FieldError>}
            {active && (
                <div className="flex flex-wrap justify-end gap-2">
                    {lender && l.status === 'requested' && (
                        <>
                            <Button size="sm" variant="outline" onClick={() => setMode(mode === 'counter' ? null : 'counter')}>
                                New terms
                            </Button>
                            <ConfirmButton size="sm" label="Decline" title={`Decline ${l.borrower.handle}'s request?`} description="They hear it was declined." onConfirm={() => decline.mutate()} />
                            <ConfirmButton size="sm" variant="accent" label="Approve" disabled={short} title={`Lend ${eb(l.amount)} to ${l.borrower.handle}?`} description={`It comes out of ${l.account.name} now. ${terms(l)}.`} onConfirm={() => approve.mutate()} />
                        </>
                    )}
                    {lender && l.status === 'countered' && (
                        <>
                            <Button size="sm" variant="outline" onClick={() => setMode(mode === 'counter' ? null : 'counter')}>
                                Change terms
                            </Button>
                            <ConfirmButton size="sm" label="Withdraw" title="Withdraw your terms?" description="The request is declined." onConfirm={() => decline.mutate()} />
                        </>
                    )}
                    {!lender && l.status === 'requested' && <ConfirmButton size="sm" label="Take back" title="Take back the request?" description="The lender hears you took it back." onConfirm={() => decline.mutate()} />}
                    {!lender && l.status === 'countered' && (
                        <>
                            <ConfirmButton size="sm" label="Say no" title="Say no to these terms?" description="The request is off. You can ask again." onConfirm={() => decline.mutate()} />
                            <ConfirmButton size="sm" variant="accent" label="Accept" title={`Borrow ${eb(l.amount)} on these terms?`} description={`${terms(l)}. It goes into ${bank.runner.handle}'s primary account now${l.fee ? `, and ${eb(l.amount + feeOn(l.amount, l.fee))} is owed straight away` : ''}.`} onConfirm={() => accept.mutate()} />
                        </>
                    )}
                    {!lender && l.status === 'offered' && (
                        <>
                            <ConfirmButton size="sm" label="Decline" title="Decline this payment plan?" description={`${sellers(l)} hears you said no.`} onConfirm={() => decline.mutate()} />
                            {l.deposit ? (
                                <Button size="sm" variant="accent" onClick={() => setMode(mode === 'take' ? null : 'take')}>
                                    Accept
                                </Button>
                            ) : (
                                <ConfirmButton size="sm" variant="accent" label="Accept" title={`Take this plan for "${l.note}"?`} description={`${planTerms(l)}. ${l.onDelivery ? 'Nothing is due until it is delivered.' : 'Payments start now.'}`} onConfirm={() => take.mutate()} />
                            )}
                        </>
                    )}
                    {lender && l.status === 'offered' && <ConfirmButton size="sm" label="Take back" title="Take back this offer?" description={`${l.borrower.handle} hears it was taken back.`} onConfirm={() => decline.mutate()} />}
                    {l.status === 'building' && (
                        <>
                            <Button size="sm" variant="danger" onClick={() => setMode(mode === 'calloff' ? null : 'calloff')}>
                                Call off
                            </Button>
                            {lender && (
                                <ConfirmButton size="sm" variant="default" label="Delivered" title={`Mark "${l.note}" delivered?`} description={`The plan starts now: ${eb(l.amount - l.deposit)} to pay, ${terms(l)}. It can't be called off after this.`} onConfirm={() => deliver.mutate()} />
                            )}
                        </>
                    )}
                    {!lender && l.status === 'active' && (
                        <Button size="sm" variant="accent" onClick={() => setMode(mode === 'repay' ? null : 'repay')}>
                            Pay back
                        </Button>
                    )}
                    {lender && l.status === 'active' && (
                        <ConfirmButton size="sm" label="Forgive" title={`Let ${l.borrower.handle} off ${eb(l.owed)}?`} description="The loan closes with nothing more owed. The money doesn't come back." onConfirm={() => forgive.mutate()} />
                    )}
                </div>
            )}
            {mode === 'counter' && <CounterForm loan={l} runnerId={bank.runner.id} lendable={lendable} onDone={() => setMode(null)} />}
            {mode === 'repay' && <RepayForm loan={l} bank={bank} onDone={() => setMode(null)} />}
            {mode === 'take' && <TakePlanForm loan={l} bank={bank} onDone={() => setMode(null)} />}
            {mode === 'calloff' && <CallOffForm loan={l} bank={bank} onDone={() => setMode(null)} />}
            {active && lender && l.status === 'calledOff' && yours && <DepositForm loan={l} bank={bank} />}
        </li>
    );
}

function CounterForm({ loan, runnerId, lendable, onDone }: { loan: LoanView; runnerId: string; lendable: number; onDone: () => void }) {
    const [form, setForm] = useState({ amount: String(loan.amount), fee: String(loan.fee), interest: String(loan.interest), interestStyle: loan.interestStyle, termWeeks: String(loan.termWeeks), repayment: loan.repayment, note: loan.counterNote ?? '' });
    const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
    const send = useAction(
        () => api(`/api/loans/${loan.id}/counter`, 'POST', { runnerId, amount: Number(form.amount), fee: Number(form.fee), interest: Number(form.interest), interestStyle: form.interestStyle, termWeeks: Number(form.termWeeks), repayment: form.repayment, note: form.note }),
        'new terms sent.',
        onDone,
    );
    const over = whole(form.amount) && Number(form.amount) > lendable;
    const valid = whole(form.amount) && Number(form.amount) <= MAX_BANK_AMOUNT && !over && pct(form.fee) && pct(form.interest) && whole(form.termWeeks) && Number(form.termWeeks) <= MAX_LOAN_WEEKS;
    const f = loan.id;
    return (
        <form
            className="space-y-3 border-t border-border pt-3"
            onSubmit={(e) => {
                e.preventDefault();
                if (valid) send.mutate();
            }}
        >
            <div className="grid grid-cols-2 gap-3">
                <div>
                    <Label htmlFor={`camount-${f}`}>Amount (eb)</Label>
                    <Input id={`camount-${f}`} type="number" min={1} max={MAX_BANK_AMOUNT} value={form.amount} onChange={(e) => set({ amount: e.target.value })} />
                </div>
                <div>
                    <Label htmlFor={`cfee-${f}`}>Fee % up front</Label>
                    <Input id={`cfee-${f}`} type="number" min={0} max={100} value={form.fee} onChange={(e) => set({ fee: e.target.value })} />
                </div>
                <div>
                    <Label htmlFor={`cinterest-${f}`}>Interest % a week</Label>
                    <Input id={`cinterest-${f}`} type="number" min={0} max={100} value={form.interest} onChange={(e) => set({ interest: e.target.value })} />
                </div>
                <div className="col-span-2">
                    <Label htmlFor={`cstyle-${f}`} help={STYLE_HELP}>
                        Interest
                    </Label>
                    <Select id={`cstyle-${f}`} value={form.interestStyle} onChange={(v) => set({ interestStyle: v as LoanInterestStyle })} options={STYLE_OPTIONS} />
                </div>
                <div>
                    <Label htmlFor={`cterm-${f}`}>Weeks</Label>
                    <Input id={`cterm-${f}`} type="number" min={1} max={MAX_LOAN_WEEKS} value={form.termWeeks} onChange={(e) => set({ termWeeks: e.target.value })} />
                </div>
                <div>
                    <Label htmlFor={`crepay-${f}`}>Paid back</Label>
                    <Select id={`crepay-${f}`} value={form.repayment} onChange={(v) => set({ repayment: v as LoanRepayment })} options={REPAYMENT_OPTIONS} />
                </div>
            </div>
            <Input value={form.note} maxLength={200} placeholder="Why (optional)" aria-label="Note" onChange={(e) => set({ note: e.target.value })} />
            {over && <FieldError>{loan.account.name} has <Eb amount={lendable} />: top it up or offer less.</FieldError>}
            <div className="flex justify-end gap-2">
                <Button type="button" size="sm" variant="ghost" onClick={onDone}>
                    Cancel
                </Button>
                <Button type="submit" size="sm" disabled={!valid || send.isPending}>
                    Send terms
                </Button>
            </div>
        </form>
    );
}

function RepayForm({ loan, bank, onDone }: { loan: LoanView; bank: RunnerBankView; onDone: () => void }) {
    const accounts = bank.accounts.filter((a) => !a.closed);
    const [from, setFrom] = useState(accounts.find((a) => a.primary)?.id ?? accounts[0]?.id ?? '');
    const [amount, setAmount] = useState(String(loan.next?.amount ?? loan.owed));
    const balance = accounts.find((a) => a.id === from)?.balance ?? 0;
    const pay = useAction(() => api(`/api/loans/${loan.id}/repay`, 'POST', { runnerId: bank.runner.id, accountId: from, amount: Number(amount) }), () => (Number(amount) === loan.owed ? 'loan paid off.' : `${eb(Number(amount))} paid back.`), onDone);
    const valid = whole(amount) && Number(amount) <= loan.owed && Number(amount) <= balance && !!from;
    // It goes to the lender: asks first
    const [asking, setAsking] = useState(false);
    const lender = loan.account.holders.map((h) => h.handle).join(', ');
    return (
        <form
            className="space-y-3 border-t border-border pt-3"
            onSubmit={(e) => {
                e.preventDefault();
                if (valid) setAsking(true);
            }}
        >
            <ConfirmDialog
                open={asking}
                onOpenChange={setAsking}
                variant="default"
                focusConfirm
                title={`Pay ${lender} ${eb(Number(amount))}?`}
                description={`From ${accounts.find((a) => a.id === from)?.name ?? 'your account'}, toward ${loan.kind === 'plan' ? 'the plan' : 'the loan'}${Number(amount) === loan.owed ? ': that pays it off' : ''}. Only ${lender} can send it back.`}
                onConfirm={() => pay.mutate()}
            />
            <div className="grid grid-cols-2 gap-3">
                <div>
                    <Label htmlFor={`rfrom-${loan.id}`}>From</Label>
                    <Select id={`rfrom-${loan.id}`} value={from} onChange={setFrom} options={accounts.map((a) => ({ value: a.id, label: a.name, hint: eb(a.balance) }))} />
                </div>
                <div>
                    <Label htmlFor={`ramount-${loan.id}`}>Amount (eb)</Label>
                    <Input id={`ramount-${loan.id}`} type="number" min={1} max={loan.owed} value={amount} onChange={(e) => setAmount(e.target.value)} />
                </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-2">
                    {loan.next && loan.next.amount !== loan.owed && (
                        <Button type="button" size="sm" variant="outline" onClick={() => setAmount(String(loan.next!.amount))}>
                            This payment (<Eb amount={loan.next.amount} />)
                        </Button>
                    )}
                    <Button type="button" size="sm" variant="outline" onClick={() => setAmount(String(loan.owed))}>
                        All of it (<Eb amount={loan.owed} />)
                    </Button>
                </div>
                <div className="flex gap-2">
                    <Button type="button" size="sm" variant="ghost" onClick={onDone}>
                        Cancel
                    </Button>
                    <Button type="submit" size="sm" disabled={!valid || pay.isPending}>
                        Pay
                    </Button>
                </div>
            </div>
            {whole(amount) && Number(amount) > balance && <FieldError>not that much in it.</FieldError>}
        </form>
    );
}

/** Picking an account that lends, and asking it for a loan on its terms. */
export function RequestLoanDialog({ bank, pools, open, onOpenChange }: { bank: RunnerBankView; pools: LoanPoolView[]; open: boolean; onOpenChange: (open: boolean) => void }) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-xl" aria-describedby={undefined}>
                <DialogTitle help="accounts other runners lend from, and their terms. the money goes into your primary account once the lender says yes, or straight away under their no-asking limit. pay it back from the bank page.">Ask for a loan</DialogTitle>
                {!pools.length && <p className="text-sm text-muted-foreground">nobody is lending right now.</p>}
                {open && pools.length > 0 && <RequestForm bank={bank} pools={pools} onDone={() => onOpenChange(false)} />}
            </DialogContent>
        </Dialog>
    );
}

function RequestForm({ bank, pools, onDone }: { bank: RunnerBankView; pools: LoanPoolView[]; onDone: () => void }) {
    const [accountId, setAccountId] = useState(pools[0]?.accountId ?? '');
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');
    useUnsavedChanges(!!amount || !!note);
    const pool = pools.find((p) => p.accountId === accountId);
    const ask = useAction(
        () => api<{ status: 'active' | 'requested' }>('/api/loans', 'POST', { runnerId: bank.runner.id, accountId, amount: Number(amount), note }),
        (r) => (r.status === 'active' ? `${eb(Number(amount))} borrowed: it's in ${bank.runner.handle}'s primary account.` : 'loan asked for. you hear when they answer.'),
        onDone,
    );
    const valid = !!pool && whole(amount) && Number(amount) <= pool.max;
    return (
        <form
            className="mt-4 space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                if (valid) ask.mutate();
            }}
        >
            <ul className="space-y-2" role="radiogroup" aria-label="Lender">
                {pools.map((p) => (
                    <li key={p.accountId}>
                        <button
                            type="button"
                            role="radio"
                            aria-checked={p.accountId === accountId}
                            onClick={() => setAccountId(p.accountId)}
                            className={cn('cut-frame w-full cursor-pointer space-y-1 p-3 text-left [--cut:6px]', p.accountId === accountId && '[--frame:var(--color-primary)]')}
                        >
                            <span className="flex flex-wrap items-baseline justify-between gap-2">
                                <span className="text-sm text-accent">{p.name}</span>
                                <span className="text-xs text-muted-foreground">up to <Eb amount={p.available} /></span>
                            </span>
                            <span className="flex flex-wrap gap-2">
                                {p.holders.map((h) => (
                                    <RunnerChip key={h.id} runner={h} />
                                ))}
                            </span>
                            <span className="block text-xs text-muted-foreground">
                                {terms(p)}
                            </span>
                            {p.note && <span className="block text-xs">"{p.note}"</span>}
                        </button>
                    </li>
                ))}
            </ul>
            <div className="grid gap-3 sm:grid-cols-[8rem_minmax(0,1fr)]">
                <div>
                    <Label htmlFor="loan-amount">Amount (eb)</Label>
                    <Input id="loan-amount" type="number" min={1} max={pool?.max} value={amount} onChange={(e) => setAmount(e.target.value)} />
                </div>
                <div>
                    <Label htmlFor="loan-note">What for</Label>
                    <Input id="loan-note" value={note} maxLength={MAX_BANK_NOTE} placeholder="Optional" onChange={(e) => setNote(e.target.value)} />
                </div>
            </div>
            {pool && whole(amount) && Number(amount) > pool.max && <FieldError>{pool.name} lends <Eb amount={pool.max} /> at most.</FieldError>}
            {pool && pool.fee > 0 && whole(amount) && <p className="text-xs text-muted-foreground">with their {pool.fee}% fee, <Eb amount={Number(amount) + feeOn(Number(amount), pool.fee)} /> is owed straight away, even if it's paid back the next day.</p>}
            <div className="mt-6 flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onDone}>
                    Cancel
                </Button>
                <Button type="submit" disabled={!valid || ask.isPending}>
                    Ask
                </Button>
            </div>
        </form>
    );
}

// Payment plans

/** The buyer taking a plan with a deposit: which account it comes out of. */
function TakePlanForm({ loan, bank, onDone }: { loan: LoanView; bank: RunnerBankView; onDone: () => void }) {
    const accounts = bank.accounts.filter((a) => !a.closed);
    const [from, setFrom] = useState(accounts.find((a) => a.primary)?.id ?? accounts[0]?.id ?? '');
    const balance = accounts.find((a) => a.id === from)?.balance ?? 0;
    const take = useAction(() => api(`/api/loans/${loan.id}/take`, 'POST', { runnerId: bank.runner.id, accountId: from }), loan.onDelivery ? 'plan taken: it starts when it is delivered.' : 'plan taken: payments start now.', onDone);
    const short = loan.deposit > balance;
    return (
        <form
            className="space-y-3 border-t border-border pt-3"
            onSubmit={(e) => {
                e.preventDefault();
                if (!short && from) take.mutate();
            }}
        >
            <p className="text-xs text-muted-foreground">
                <Eb amount={loan.deposit} /> down now, then <Eb amount={loan.amount - loan.deposit} /> {loan.onDelivery ? 'once it is delivered' : 'from now'}: {terms(loan)}.
            </p>
            <div>
                <Label htmlFor={`tfrom-${loan.id}`}>Deposit from</Label>
                <Select id={`tfrom-${loan.id}`} value={from} onChange={setFrom} options={accounts.map((a) => ({ value: a.id, label: a.name, hint: eb(a.balance) }))} />
            </div>
            {short && <FieldError>not that much in it.</FieldError>}
            <div className="flex justify-end gap-2">
                <Button type="button" size="sm" variant="ghost" onClick={onDone}>
                    Cancel
                </Button>
                <Button type="submit" size="sm" variant="accent" disabled={short || !from || take.isPending}>
                    Pay <Eb amount={loan.deposit} /> and accept
                </Button>
            </div>
        </form>
    );
}

/** Either side calling a plan off before delivery, saying why. The seller says then how much of any deposit goes back. */
function CallOffForm({ loan, bank, onDone }: { loan: LoanView; bank: RunnerBankView; onDone: () => void }) {
    const seller = loan.side === 'lender';
    const accounts = bank.accounts.filter((a) => !a.closed);
    const [note, setNote] = useState('');
    const [refund, setRefund] = useState('0');
    const [from, setFrom] = useState(accounts.find((a) => a.id === loan.account.id)?.id ?? accounts[0]?.id ?? '');
    useUnsavedChanges(!!note.trim());
    const r = seller && loan.deposit ? Number(refund) : 0;
    const balance = accounts.find((a) => a.id === from)?.balance ?? 0;
    const send = useAction(() => api(`/api/loans/${loan.id}/call-off`, 'POST', { runnerId: bank.runner.id, note: note.trim(), refund: r, accountId: r ? from : null }), 'plan called off.', onDone);
    const valid = !!note.trim() && (!seller || !loan.deposit || whole(refund, 0)) && r <= loan.deposit && (!r || r <= balance);
    return (
        <form
            className="space-y-3 border-t border-border pt-3"
            onSubmit={(e) => {
                e.preventDefault();
                if (valid) send.mutate();
            }}
        >
            <div>
                <Label htmlFor={`cowhy-${loan.id}`}>Why</Label>
                <Input id={`cowhy-${loan.id}`} value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder={seller ? "e.g. can't get the parts" : 'e.g. found one elsewhere'} autoFocus />
            </div>
            {seller && loan.deposit > 0 && (
                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <Label htmlFor={`corefund-${loan.id}`} help={`how much of the deposit goes back to ${loan.borrower.handle}'s primary account. 0 keeps it.`}>
                            Give back (of <Eb amount={loan.deposit} />)
                        </Label>
                        <Input id={`corefund-${loan.id}`} type="number" min={0} max={loan.deposit} value={refund} onChange={(e) => setRefund(e.target.value)} />
                    </div>
                    {r > 0 && (
                        <div>
                            <Label htmlFor={`cofrom-${loan.id}`}>From</Label>
                            <Select id={`cofrom-${loan.id}`} value={from} onChange={setFrom} options={accounts.map((a) => ({ value: a.id, label: a.name, hint: eb(a.balance) }))} />
                        </div>
                    )}
                </div>
            )}
            {!seller && loan.deposit > 0 && <p className="text-xs text-muted-foreground">the seller decides whether the <Eb amount={loan.deposit} /> deposit comes back.</p>}
            {r > balance && <FieldError>not that much in it.</FieldError>}
            <div className="flex justify-end gap-2">
                <Button type="button" size="sm" variant="ghost" onClick={onDone}>
                    Cancel
                </Button>
                <Button type="submit" size="sm" variant="danger" disabled={!valid || send.isPending}>
                    Call it off
                </Button>
            </div>
        </form>
    );
}

/** The seller deciding on the deposit of a plan the buyer called off: keep it, or give some or all of it back. */
function DepositForm({ loan, bank }: { loan: LoanView; bank: RunnerBankView }) {
    const accounts = bank.accounts.filter((a) => !a.closed);
    const [amount, setAmount] = useState(String(loan.deposit));
    const [from, setFrom] = useState(accounts.find((a) => a.id === loan.account.id)?.id ?? accounts[0]?.id ?? '');
    const balance = accounts.find((a) => a.id === from)?.balance ?? 0;
    const decide = useAction((n: number) => api(`/api/loans/${loan.id}/deposit`, 'POST', { runnerId: bank.runner.id, amount: n, accountId: n ? from : null }), 'done.');
    const n = Number(amount);
    const valid = whole(amount) && n <= loan.deposit && n <= balance;
    return (
        <div className="space-y-3 border-t border-border pt-3">
            <p className="text-xs">the deposit was <Eb amount={loan.deposit} />: keep it, or give some or all of it back.</p>
            <div className="grid grid-cols-2 gap-3">
                <div>
                    <Label htmlFor={`damount-${loan.id}`}>Give back</Label>
                    <Input id={`damount-${loan.id}`} type="number" min={1} max={loan.deposit} value={amount} onChange={(e) => setAmount(e.target.value)} />
                </div>
                <div>
                    <Label htmlFor={`dfrom-${loan.id}`}>From</Label>
                    <Select id={`dfrom-${loan.id}`} value={from} onChange={setFrom} options={accounts.map((a) => ({ value: a.id, label: a.name, hint: eb(a.balance) }))} />
                </div>
            </div>
            {whole(amount) && n > balance && <FieldError>not that much in it.</FieldError>}
            <div className="flex justify-end gap-2">
                <ConfirmButton size="sm" variant="outline" label="Keep it" title={`Keep the ${eb(loan.deposit)} deposit?`} description={`${loan.borrower.handle} hears you kept it.`} onConfirm={() => decide.mutate(0)} />
                <Button size="sm" variant="accent" disabled={!valid || decide.isPending} onClick={() => decide.mutate(n)}>
                    Give back {valid ? eb(n) : ''}
                </Button>
            </div>
        </div>
    );
}

/**
 * The runner offering someone a payment plan: paying for something (gear, work they're making)
 * over time, into one of the runner's accounts. Only the deposit moves, when they agree.
 */
export function OfferPlanDialog({ bank, open, onOpenChange }: { bank: RunnerBankView; open: boolean; onOpenChange: (open: boolean) => void }) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-xl" aria-describedby={undefined}>
                <DialogTitle help="for something you sell or make: another runner pays it off over time. no money moves but the deposit, when they accept. after that it's owed like a loan: due dates, interest and reminders.">Offer a payment plan</DialogTitle>
                {open && <OfferPlanForm bank={bank} onDone={() => onOpenChange(false)} />}
            </DialogContent>
        </Dialog>
    );
}

function OfferPlanForm({ bank, onDone }: { bank: RunnerBankView; onDone: () => void }) {
    const me = useUser();
    const { data: people } = useChatCharacters('to');
    const accounts = bank.accounts.filter((a) => !a.closed);
    const [form, setForm] = useState({ buyer: [] as string[], accountId: accounts.find((a) => a.primary)?.id ?? accounts[0]?.id ?? '', note: '', amount: '', deposit: '', interest: '0', termWeeks: '4', repayment: 'weekly' as LoanRepayment, onDelivery: false, interestNow: false });
    const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
    useUnsavedChanges(!!form.note.trim() || !!form.amount || form.buyer.length > 0);
    const options: Tag[] = (people ?? [])
        .filter((r) => r.ownerId !== me.id && r.status === 'active' && !r.isNpc)
        .map((r) => ({ key: r.id, label: r.handle, handle: r.slug, kind: 'runner', icon: <RunnerAvatar runner={r} className="size-4" /> }));
    const buyer = options.find((o) => o.key === form.buyer[0]);
    const deposit = form.deposit === '' ? 0 : Number(form.deposit);
    const interestNow = form.interestNow && pct(form.interest) && Number(form.interest) > 0;
    const send = useAction(
        () =>
            api('/api/plans', 'POST', {
                runnerId: bank.runner.id,
                accountId: form.accountId,
                buyerId: form.buyer[0],
                note: form.note.trim(),
                amount: Number(form.amount),
                deposit,
                interest: Number(form.interest),
                // A week's interest owed the moment it starts: the same percent, as the up-front fee
                fee: interestNow ? Number(form.interest) : 0,
                termWeeks: Number(form.termWeeks),
                repayment: form.repayment,
                onDelivery: form.onDelivery,
            }),
        () => `plan offered to ${buyer?.label}. you hear when they answer.`,
        onDone,
    );
    const priceOk = whole(form.amount) && Number(form.amount) <= MAX_BANK_AMOUNT;
    const depositOk = form.deposit === '' || (whole(form.deposit, 0) && (!priceOk || deposit < Number(form.amount)));
    const valid = !!buyer && !!form.accountId && !!form.note.trim() && priceOk && depositOk && pct(form.interest) && whole(form.termWeeks) && Number(form.termWeeks) <= MAX_LOAN_WEEKS;
    return (
        <form
            className="mt-4 space-y-3"
            onSubmit={(e) => {
                e.preventDefault();
                if (valid) send.mutate();
            }}
        >
            <div className="grid gap-3 sm:grid-cols-2">
                <div>
                    <Label htmlFor="plan-buyer" help="the runner who pays it off.">
                        Paid off by
                    </Label>
                    <TagInput id="plan-buyer" options={options} value={form.buyer} onChange={(keys) => set({ buyer: keys })} placeholder="Runner" single />
                </div>
                <div>
                    <Label htmlFor="plan-account" help="the payments, and the deposit, go into it.">
                        Paid into
                    </Label>
                    <Select id="plan-account" value={form.accountId} onChange={(v) => set({ accountId: v })} options={accounts.map((a) => ({ value: a.id, label: a.name }))} />
                </div>
            </div>
            <div>
                <Label htmlFor="plan-note">What it's for</Label>
                <Input id="plan-note" value={form.note} maxLength={MAX_BANK_NOTE} onChange={(e) => set({ note: e.target.value })} placeholder="e.g. a custom smart rifle, built to order" />
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div>
                    <Label htmlFor="plan-amount">Price (eb)</Label>
                    <Input id="plan-amount" type="number" min={1} max={MAX_BANK_AMOUNT} value={form.amount} onChange={(e) => set({ amount: e.target.value })} />
                </div>
                <div>
                    <Label htmlFor="plan-deposit" help="paid when they accept, out of the price. optional.">
                        Deposit (eb)
                    </Label>
                    <Input id="plan-deposit" type="number" min={0} max={Number(form.amount) > 0 ? Number(form.amount) : MAX_BANK_AMOUNT} value={form.deposit} placeholder="None" onChange={(e) => set({ deposit: e.target.value })} />
                </div>
                <div>
                    <Label htmlFor="plan-interest" help={`a percent a week, ${STYLE_HELP}`}>
                        Interest %
                    </Label>
                    <Input id="plan-interest" type="number" min={0} max={100} value={form.interest} onChange={(e) => set({ interest: e.target.value })} />
                </div>
                <div>
                    <Label htmlFor="plan-term">Weeks to pay</Label>
                    <Input id="plan-term" type="number" min={1} max={MAX_LOAN_WEEKS} value={form.termWeeks} onChange={(e) => set({ termWeeks: e.target.value })} />
                </div>
                <div className="col-span-2">
                    <Label htmlFor="plan-repay">Paid</Label>
                    <Select id="plan-repay" value={form.repayment} onChange={(v) => set({ repayment: v as LoanRepayment })} options={REPAYMENT_OPTIONS} />
                </div>
            </div>
            <div className="flex items-center gap-2">
                <label className={cn('flex items-center gap-2 text-sm', Number(form.interest) > 0 ? 'cursor-pointer' : 'opacity-50')}>
                    <input type="checkbox" checked={interestNow} disabled={!(Number(form.interest) > 0)} onChange={(e) => set({ interestNow: e.target.checked })} />
                    Interest from the start
                </label>
                <Help end>a week's interest is owed as soon as it starts (when they accept, or on delivery), as well as each week after.</Help>
            </div>
            <div className="flex items-center gap-2">
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                    <input type="checkbox" checked={form.onDelivery} onChange={(e) => set({ onDelivery: e.target.checked })} />
                    Starts on delivery
                </label>
                <Help end>for work still to be done: nothing is due, and no interest added, until you mark it delivered. until then either of you can call it off.</Help>
            </div>
            {!depositOk && <FieldError>the deposit has to be less than the price.</FieldError>}
            {priceOk && depositOk && (
                <p className="text-xs text-muted-foreground">
                    {deposit ? `${eb(deposit)} down, then ` : ''}
                    <Eb amount={Number(form.amount) - deposit} /> over {form.termWeeks || '?'} week{form.termWeeks === '1' ? '' : 's'}
                    {form.onDelivery ? ', once delivered' : ''}
                    {interestNow && (
                        <>
                            , with <Eb amount={feeOn(Number(form.amount) - deposit, Number(form.interest))} /> interest owed from the start
                        </>
                    )}
                    .
                </p>
            )}
            <div className="mt-6 flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onDone}>
                    Cancel
                </Button>
                <Button type="submit" disabled={!valid || send.isPending}>
                    Offer
                </Button>
            </div>
        </form>
    );
}
