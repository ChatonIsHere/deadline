import { BILL_STATUSES, type BillRow, type BillStatus, type BillsView } from '@shared/bills';
import { periodName } from '@shared/downtime';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { type ComponentProps, useState } from 'react';
import { Link } from 'react-router';
import { AdminTabs } from '@/components/admin-tabs';
import { Eb, Loading, Say } from '@/components/common';
import { PageFrame } from '@/components/page-nav';
import { Badge } from '@/components/ui/badge';
import { Card, CardTitle } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { api, useUser } from '@/lib/api';

const STATUS: Record<BillStatus, { label: string; variant: ComponentProps<typeof Badge>['variant'] }> = {
    late: { label: 'Late', variant: 'destructive' },
    unpaid: { label: 'Unpaid', variant: 'destructive' },
    short: { label: 'Short', variant: 'default' },
    paying: { label: 'Paying', variant: 'accent' },
    byHand: { label: 'By hand', variant: 'muted' },
    settled: { label: 'Settled', variant: 'muted' },
    covered: { label: 'Covered', variant: 'success' },
    paid: { label: 'Paid', variant: 'success' },
};
const KIND: Record<BillRow['kind'], string> = { living: 'Living costs', rent: 'HQ rent', share: 'Rent share', loan: 'Loan', plan: 'Payment plan' };

const monthName = (period: string) => `${periodName(period)} ${period.slice(0, 4)}`;

/** Every runner's and crew's bills, a month at a time: what's due, what's paid and what's behind. Admins only. */
export function BillsPage() {
    const me = useUser();
    const [month, setMonth] = useState('');
    const [who, setWho] = useState('');
    const [status, setStatus] = useState('');
    // Bank changes only go to the accounts' own players, so this asks again by itself
    const { data } = useQuery({
        queryKey: ['bills', month],
        queryFn: () => api<BillsView>(`/api/bills${month ? `?month=${month}` : ''}`),
        enabled: me.isAdmin,
        staleTime: 0,
        refetchInterval: 60_000,
        placeholderData: keepPreviousData,
    });
    if (!me.isAdmin) return <Say>admins only.</Say>;
    if (!data) return <PageFrame nav={<AdminTabs />}><Loading>pulling records...</Loading></PageFrame>;

    const coming = data.month > data.current;
    const rows = data.rows.filter((r) => (!who || r.who.kind === who) && (!status || r.status === status));
    const statuses = BILL_STATUSES.filter((s) => s === status || data.rows.some((r) => r.status === s));
    // A share is part of its crew's rent, what's by hand isn't known, and a loan isn't next month's bill: none adds up
    const counted = rows.filter((r) => r.paid !== null && (r.kind !== 'share' || who === 'runners') && !(coming && (r.kind === 'loan' || r.kind === 'plan')));
    const sum = (of: (r: BillRow) => number) => counted.reduce((total, r) => total + of(r), 0);
    return (
        <PageFrame nav={<AdminTabs />}>
            <Card className="space-y-4">
                <CardTitle help="everyone's living costs, HQ rent, loans and payment plans. it opens on the next 1st: what each bill would be now, against the money there to pay it. covered if there's enough, short if not, and by hand for a runner with no bank account. anything unpaid from before is there too: late is more than a week, or a loan payment more than a day behind. settled is a month that started while the runner had no account, so they paid it by hand. a crew's rent that was never paid drops off once its month is over.">
                    Bills
                </CardTitle>
                <div className="flex flex-wrap items-center gap-2">
                    <Select aria-label="Month" value={data.month} onChange={setMonth} options={data.months.map((m) => ({ value: m, label: monthName(m), hint: m > data.current ? 'next' : m === data.current ? 'now' : undefined }))} className="w-full sm:w-56" />
                    <Select aria-label="Whose" value={who} onChange={setWho} options={[{ value: '', label: 'Everyone' }, { value: 'runners', label: 'Runners' }, { value: 'crews', label: 'Crews' }]} className="w-36" />
                    <Select aria-label="Status" value={status} onChange={setStatus} options={[{ value: '', label: 'Every status' }, ...statuses.map((s) => ({ value: s, label: STATUS[s].label }))]} className="w-40" />
                </div>
                {!rows.length ? (
                    <Say>{data.rows.length ? 'no bills like that this month.' : 'no bills this month.'}</Say>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="text-left font-display text-xs tracking-wider text-muted-foreground uppercase">
                                <tr>
                                    <th className="py-2 pr-3">Who</th>
                                    <th className="py-2 pr-3">Bill</th>
                                    <th className="py-2 text-right sm:pr-3">{coming ? 'Ready' : 'Paid'}</th>
                                    <th className="hidden py-2 sm:table-cell">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((r) => (
                                    <tr key={r.id} className="border-t border-border align-top">
                                        <td className="py-2 pr-3">
                                            <Link to={`/${r.who.kind}/${r.who.slug}/bank`} className="font-display hover:text-primary">
                                                {r.who.name}
                                            </Link>
                                            <span className="block text-xs text-muted-foreground">{r.who.kind === 'crews' ? 'Crew' : r.player}</span>
                                        </td>
                                        <td className="py-2 pr-3">
                                            {KIND[r.kind]}
                                            {r.from && <span className="block text-xs text-destructive">From {periodName(r.from)}</span>}
                                            {r.detail && <span className="block text-xs text-muted-foreground">{r.detail}</span>}
                                            {/* No room for its own column on a phone */}
                                            <span className="mt-1 block sm:hidden">
                                                <Status row={r} />
                                            </span>
                                        </td>
                                        <td className="py-2 text-right sm:pr-3">
                                            <Amounts row={r} />
                                        </td>
                                        <td className="hidden py-2 sm:table-cell">
                                            <Status row={r} />
                                        </td>
                                    </tr>
                                ))}
                                {counted.length > 1 && (
                                    <tr className="border-t-2 border-border font-display">
                                        <td className="py-2 pr-3" colSpan={2}>
                                            Total
                                        </td>
                                        <td className="py-2 text-right sm:pr-3">
                                            <Eb amount={sum((r) => r.paid!)} /> / <Eb amount={sum((r) => r.due)} />
                                        </td>
                                        <td className="hidden sm:table-cell" />
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </Card>
        </PageFrame>
    );
}

function Status({ row }: { row: BillRow }) {
    return (
        <>
            <Badge variant={STATUS[row.status].variant} className="whitespace-nowrap">{STATUS[row.status].label}</Badge>
            {row.note && <span className="mt-1 block text-xs text-muted-foreground">{row.note}</span>}
        </>
    );
}

/** "500 / 1,200", or only what's due when the board can't tell what's paid */
function Amounts({ row }: { row: BillRow }) {
    if (row.paid === null) return <Eb amount={row.due} className="text-muted-foreground" />;
    return (
        <span className="inline-flex flex-wrap items-baseline justify-end gap-x-1">
            <Eb amount={row.paid} />
            <span className="whitespace-nowrap text-muted-foreground">
                / <Eb amount={row.due} />
            </span>
        </span>
    );
}
