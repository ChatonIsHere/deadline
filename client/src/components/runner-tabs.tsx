import { periodName, signed } from '@shared/downtime';
import type { RunnerView, WillView } from '@shared/schemas';
import { useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { Alert, Eb } from '@/components/common';
import { Button } from '@/components/ui/button';
import { PageFrame, PageHeader, PageNav } from '@/components/page-nav';
import { RunnerAvatar } from '@/components/runner';
import { PrivateMark } from '@/components/ui/card';
import { api, useRunnerBank, useRunnerLoans, useUser } from '@/lib/api';
import { useCanInvent, useInventions } from '@/lib/inventions';
import { nextOf, useProjects } from '@/lib/projects';
import { nameOf, playersTurn } from '@shared/inventions';
import { projectTitle } from '@shared/projects';
import { cn } from '@/lib/utils';

export type RunnerTab = 'profile' | 'downtime' | 'bedroom' | 'bank' | 'inventory' | 'vehicles' | 'neuroport' | 'files' | 'projects' | 'edit';

export interface RunnerAlert {
    key: string;
    text: string;
    tab: 'downtime' | 'bank';
}

/** Whether the person looking gets a runner's private pages: their player and admins, never for NPC fixers. */
export function hasPrivatePages(runner: RunnerView) {
    return !!runner.downtime && !!runner.ownerId;
}

/**
 * What wants doing for a runner, from the things only their player and admins see: living
 * costs due, account invites, Humanity to apply or roll, and loans waiting on them or overdue.
 */
export function useRunnerAlerts(runner: RunnerView): RunnerAlert[] {
    const mine = hasPrivatePages(runner);
    const { data: bank } = useRunnerBank(runner.id, mine);
    const { data: loans } = useRunnerLoans(mine ? runner.id : undefined);
    if (!mine) return [];
    const alerts: RunnerAlert[] = [];
    const d = runner.downtime!;
    const h = runner.humanity;
    if (d.owed.length) alerts.push({ key: 'owed', tab: 'bank', text: `Living costs due for ${d.owed.map((b) => periodName(b.month)).join(', ')}` });
    const invites = bank?.invites.length ?? 0;
    if (invites) alerts.push({ key: 'invites', tab: 'bank', text: `${invites} shared account${invites === 1 ? '' : 's'} to accept or decline` });
    const tracked = h?.current != null && h.max != null;
    if (tracked && h.pending !== null) alerts.push({ key: 'humanity', tab: 'downtime', text: `This month's Humanity change (${signed(h.pending)}) to apply` });
    if (tracked && h.restore) alerts.push({ key: 'restore', tab: 'downtime', text: `Crew Morale Boost roll (${h.restore.dice}) to record` });
    for (const l of loans?.loans ?? []) {
        if (l.kind === 'plan' && l.turn && l.turn === l.side) {
            alerts.push({ key: `loan:${l.id}`, tab: 'bank', text: l.status === 'offered' ? `A payment plan for "${l.note}" to accept or decline` : `The deposit on ${l.borrower.handle}'s called-off plan to keep or give back` });
        } else if ((l.status === 'requested' || l.status === 'countered') && l.turn === l.side) {
            const what = l.side === 'lender' ? (l.status === 'requested' ? `${l.borrower.handle}'s loan request` : `${l.borrower.handle}'s loan`) : 'A counter-offer on your loan request';
            alerts.push({ key: `loan:${l.id}`, tab: 'bank', text: `${what} to answer` });
        } else if (l.status === 'active' && l.overdue) {
            alerts.push({ key: `loan:${l.id}`, tab: 'bank', text: l.side === 'borrower' ? `A ${l.kind === 'plan' ? 'plan' : 'loan'} payment to ${l.account.name} is overdue` : `${l.borrower.handle}'s ${l.kind === 'plan' ? 'plan' : 'loan'} payment is overdue` });
        }
    }
    return alerts;
}

const tabLink = (runner: RunnerView, tab: RunnerTab) => `/runners/${runner.slug}${tab === 'profile' ? '' : `/${tab}`}`;

/**
 * Public profile · Lifestyle · Home · Banking · Inventory · Vehicles · Neuroport (if they want it) · Files · Projects (for whoever can invent, or has any) · Edit runner, the first thing on a runner's pages for their player and
 * admins, pinned to the top as the page scrolls. Downtime and Bank show what's in them, and a blue
 * count of what's waiting on you there. It has to be a child of the page itself, not of a smaller
 * box, or it only stays pinned while that box is on screen.
 */
export function RunnerTabs({ runner, className }: { runner: RunnerView; className?: string }) {
    const me = useUser();
    const alerts = useRunnerAlerts(runner);
    const mine = hasPrivatePages(runner);
    const { data: bank } = useRunnerBank(runner.id, mine);
    const { data: inventions } = useInventions(mine);
    const { data: projects } = useProjects(mine);
    const { data: can } = useCanInvent(mine ? runner.id : undefined);
    const queryClient = useQueryClient();
    if (!mine) return null;
    // The accounts and loans are already loaded for the tab's total and counts. Pointing at Banking
    // starts on the rest: the page's code and the will (prefetchQuery skips it while it's fresh).
    const prefetchBank = () => {
        void import('@/pages/runner-bank').catch(() => undefined);
        void queryClient.prefetchQuery({ queryKey: ['bank', runner.id, 'will'], queryFn: () => api<WillView>(`/api/bank/runners/${runner.id}/will`) });
    };
    const canEdit = me.isAdmin || runner.ownerId === me.id;
    const open = bank?.accounts.filter((a) => !a.closed) ?? [];
    const total = open.reduce((sum, a) => sum + a.balance, 0);
    // Inventions waiting on whoever's looking: its player's turn, or an admin's
    const yours = runner.ownerId === me.id;
    const theirs = (inventions?.inventions ?? []).filter((i) => i.runner.id === runner.id);
    const inventing = theirs.filter((i) => (yours ? playersTurn(i.status) : me.isAdmin && i.status === 'sent')).map((i) => `${nameOf(i)} waiting on you`);
    // Their projects, and others' they're asked to help pay for: a roll to record, or money still needed
    const working = (projects?.projects ?? []).filter((p) => p.runner.id === runner.id);
    const helping = (projects?.projects ?? []).filter((p) => p.invites.some((i) => i.id === runner.id));
    const due = !yours ? [] : [...working.filter((p) => nextOf(p) === 'roll').map((p) => `${projectTitle(p)}: a roll to record`), ...helping.filter((p) => nextOf(p) === 'money' && !p.payments.some((x) => x.runnerId === runner.id && !x.returned)).map((p) => `${p.runner.handle} asks for help paying for ${p.name}`)];
    // Whoever can invent has the tab, and anyone else once there's something on it. A Tech always can, so theirs doesn't wait for the answer
    const hasProjects = runner.role === 'Tech' || runner.extraRoles.includes('Tech') || !!can?.can.length || !!can?.studios.length || theirs.length > 0 || working.length > 0 || helping.length > 0 || !!projects?.studio.some((s) => s.runnerId === runner.id);
    const waitingOn = (tab: RunnerTab) => (tab === 'projects' ? [...inventing, ...due] : alerts.filter((a) => a.tab === tab).map((a) => a.text));

    const tabs: { tab: RunnerTab; label: string; extra?: ReactNode }[] = [
        { tab: 'profile', label: 'Public profile' },
        { tab: 'downtime', label: 'Lifestyle', extra: `${runner.downtime!.balance} DT` },
        { tab: 'bedroom', label: 'Home' },
        { tab: 'bank', label: 'Banking', extra: open.length ? <Eb amount={total} className="font-normal" /> : undefined },
        { tab: 'inventory', label: 'Inventory' },
        ...(runner.garage ? [{ tab: 'vehicles' as const, label: 'Vehicles', extra: runner.garage.vehicles || undefined }] : []),
        ...(runner.neuroport?.on ? [{ tab: 'neuroport' as const, label: 'Neuroport' }] : []),
        { tab: 'files', label: 'Files' },
        ...(hasProjects ? [{ tab: 'projects' as const, label: 'Projects' }] : []),
        ...(canEdit ? [{ tab: 'edit' as const, label: 'Edit runner' }] : []),
    ];
    return (
        <PageNav
            label={`${runner.handle}'s pages`}
            className={className}
            tour="runner-tabs"
            items={tabs.map((t) => ({ to: tabLink(runner, t.tab), label: t.label, extra: t.extra, waiting: waitingOn(t.tab), prefetch: t.tab === 'bank' ? prefetchBank : undefined }))}
        />
    );
}

/**
 * A runner's page for their player and admins: the tabs pinned to the top, and under them who it
 * is (back to their profile), what the page is (`label`, a lock when `secret`), anything on the
 * right (`aside`) and the page itself. Desktop: the page fills the height so the tabs start at the
 * top, and what's under them sits in the middle of the rest (taller pages start under the tabs),
 * as on other pages with tabs. Without `label`, no header: just the tabs and the page. Not theirs
 * (no tabs), it's the page as it is, centred by the layout like any other.
 */
export function RunnerPage({ runner, label, secret = true, aside, gap = 'gap-5', children }: { runner: RunnerView; label?: string; secret?: boolean; aside?: ReactNode; gap?: 'gap-5' | 'gap-6'; children: ReactNode }) {
    const header = label && (
        <PageHeader to={`/runners/${runner.slug}`} picture={<RunnerAvatar runner={runner} large className="size-12 text-xl" />} label={label} mark={secret && <PrivateMark className="size-3" />} name={runner.handle} handle={runner.slug} aside={aside} />
    );
    const body = (
        <div className={cn('flex flex-col', gap)}>
            {header}
            {children}
        </div>
    );
    if (!hasPrivatePages(runner)) return body;
    return (
        <PageFrame nav={<RunnerTabs runner={runner} />} gap={gap}>
            {header}
            <UnpaidRent runner={runner} />
            {children}
        </PageFrame>
    );
}

/**
 * The big red warning on every one of a runner's private pages while living costs are owed (the
 * table's rule for now: nothing is locked out, and the admins are told at the month start).
 */
function UnpaidRent({ runner }: { runner: RunnerView }) {
    const { pathname } = useLocation();
    const owed = runner.downtime?.owed ?? [];
    if (!owed.length) return null;
    const bank = `/runners/${runner.slug}/bank`;
    const total = owed.reduce((sum, b) => sum + b.amount, 0);
    return (
        <Alert
            className="py-3 text-base"
            action={
                !pathname.endsWith('/bank') && (
                    <Button asChild size="sm" variant="accent">
                        <Link to={bank}>Pay it</Link>
                    </Button>
                )
            }
        >
            <strong>Rent unpaid.</strong> <Eb amount={total} /> of living costs for {owed.map((b) => periodName(b.month)).join(', ')} didn't come out, and the GM has been told. Pay it from Banking.
        </Alert>
    );
}
