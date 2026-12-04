import { periodName, signed } from '@shared/downtime';
import type { RunnerView } from '@shared/schemas';
import { BellRing, ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router';
import { RunnerAvatar } from '@/components/runner';
import { PrivateMark } from '@/components/ui/card';
import { useRunnerBank, useRunnerLoans, useUser } from '@/lib/api';
import { cn } from '@/lib/utils';

export type RunnerTab = 'profile' | 'downtime' | 'bank' | 'edit';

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
        if ((l.status === 'requested' || l.status === 'countered') && l.turn === l.side) {
            const what = l.side === 'lender' ? (l.status === 'requested' ? `${l.borrower.handle}'s loan request` : `${l.borrower.handle}'s loan`) : 'A counter-offer on your loan request';
            alerts.push({ key: `loan:${l.id}`, tab: 'bank', text: `${what} to answer` });
        } else if (l.status === 'active' && l.overdue) {
            alerts.push({ key: `loan:${l.id}`, tab: 'bank', text: l.side === 'borrower' ? `A loan payment to ${l.account.name} is overdue` : `${l.borrower.handle}'s loan payment is overdue` });
        }
    }
    return alerts;
}

const tabLink = (runner: RunnerView, tab: RunnerTab) => `/runners/${runner.slug}${tab === 'profile' ? '' : `/${tab}`}`;

/**
 * Public profile · Lifestyle · Banking · Edit public profile, the first thing on a runner's pages for their player and
 * admins, pinned to the top as the page scrolls. Downtime and Bank show what's in them, and a blue
 * count of what's waiting on you there. It has to be a child of the page itself, not of a smaller
 * box, or it only stays pinned while that box is on screen.
 */
export function RunnerTabs({ runner, className }: { runner: RunnerView; className?: string }) {
    const me = useUser();
    const alerts = useRunnerAlerts(runner);
    const mine = hasPrivatePages(runner);
    const { data: bank } = useRunnerBank(runner.id, mine);
    if (!mine) return null;
    const canEdit = me.isAdmin || runner.ownerId === me.id;
    const open = bank?.accounts.filter((a) => !a.closed) ?? [];
    const total = open.reduce((sum, a) => sum + a.balance, 0);
    const waiting = (tab: RunnerTab) => alerts.filter((a) => a.tab === tab).length;

    const tabs: { tab: RunnerTab; label: string; extra?: ReactNode }[] = [
        { tab: 'profile', label: 'Public profile' },
        { tab: 'downtime', label: 'Lifestyle', extra: `${runner.downtime!.balance} DT` },
        { tab: 'bank', label: 'Banking', extra: open.length ? `${total.toLocaleString('en-GB')}eb` : undefined },
        ...(canEdit ? [{ tab: 'edit' as const, label: 'Edit public profile' }] : []),
    ];
    return (
        // Bottom line as an inset shadow so the tabs sit on it without hanging over (which made a scrollbar).
        // Out to the page's edges, over a solid background, so what scrolls under it doesn't show through.
        <nav
            aria-label={`${runner.handle}'s pages`}
            className={cn('sticky top-0 z-20 -mx-4 flex gap-1 overflow-x-auto overflow-y-hidden bg-background px-4 shadow-[inset_0_-2px_0_var(--color-border)] [scrollbar-width:none] md:-mx-8 md:px-8', className)}
        >
            {tabs.map((t) => (
                <NavLink
                    key={t.tab}
                    to={tabLink(runner, t.tab)}
                    end
                    className={({ isActive }) =>
                        cn('relative flex shrink-0 items-baseline gap-1.5 border-b-3 px-3 py-2 font-display text-sm tracking-wider uppercase hover:text-foreground', isActive ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')
                    }
                >
                    {t.label}
                    {t.extra && <span className="text-xs tracking-normal normal-case opacity-70">{t.extra}</span>}
                    {/* Blue: something there is waiting on you */}
                    {waiting(t.tab) > 0 && (
                        <span className="cut grid h-4 min-w-4 self-center place-items-center bg-accent px-1 font-display text-[10px] leading-none tracking-normal text-accent-foreground [--cut:3px]" title={`${waiting(t.tab)} waiting on you`}>
                            {waiting(t.tab)}
                            <span className="sr-only"> waiting on you</span>
                        </span>
                    )}
                </NavLink>
            ))}
        </nav>
    );
}

/** On their profile, for their player and admins: what wants doing, each a link to where it's done. Nothing when there's nothing. */
export function NeedsYou({ runner }: { runner: RunnerView }) {
    const alerts = useRunnerAlerts(runner);
    if (!alerts.length) return null;
    return (
        // Blue: waiting on you (as the tabs' counts and blue buttons are)
        <section aria-label="Needs you" className="cut-frame space-y-2 p-4 [--frame:var(--color-accent)]">
            <h2 className="flex items-center gap-2 text-xs text-accent">
                <BellRing className="size-4" aria-hidden /> Needs you
                <PrivateMark />
            </h2>
            <ul className="grid gap-1.5 sm:grid-cols-2">
                {alerts.map((a) => (
                    <li key={a.key}>
                        <Link to={tabLink(runner, a.tab)} className="group flex items-center gap-1 text-sm hover:text-accent">
                            <span className="min-w-0 flex-1">{a.text}</span>
                            <ChevronRight className="size-4 shrink-0 text-muted-foreground group-hover:text-accent" aria-hidden />
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}

/** The top of a runner's Downtime, Bank and Edit pages: the tabs, then who it is (back to their profile), what the page is (a lock when `secret`) and anything on the right. Two children of the page, so the tabs stay pinned. */
export function RunnerSubHeader({ runner, label, secret = true, children }: { runner: RunnerView; label: string; secret?: boolean; children?: ReactNode }) {
    return (
        <>
            <RunnerTabs runner={runner} />
            <div className="flex flex-wrap items-end justify-between gap-4">
                <Link to={`/runners/${runner.slug}`} className="group flex w-fit items-center gap-3">
                    <RunnerAvatar runner={runner} large className="size-12 text-xl [--cut:6px]" />
                    <div>
                        <p className="flex items-center gap-1.5 text-xs tracking-widest text-muted-foreground">
                            // {label}
                            {secret && <PrivateMark className="size-3" />}
                        </p>
                        <h1 className="text-2xl text-primary group-hover:underline">{runner.handle}</h1>
                    </div>
                </Link>
                {children}
            </div>
        </>
    );
}
