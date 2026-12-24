import type { NewGigScope, NotifyKind, NotifySettings, Prefs, PrefsInput } from '@shared/schemas';
import { Lock } from 'lucide-react';
import { type ReactNode, useEffect, useId, useState } from 'react';
import { Help, Loading } from '@/components/common';
import { Card, CardTitle, overlineClass } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { api, useAction, useFixers, useUser } from '@/lib/api';
import { cn } from '@/lib/utils';

const SCOPES: { value: NewGigScope; label: string }[] = [
    { value: 'off', label: 'No' },
    { value: 'all', label: 'Every new gig' },
    { value: 'crews', label: 'Gigs with slots for my crews' },
    { value: 'fixers', label: 'Gigs from fixers I pick' },
];

/**
 * Which notifications come by DM. Gig news is always in the gig's thread on Discord; these
 * are copies for the people it's about. Each switch saves straight away.
 */
export function NotificationsCard({ prefs }: { prefs: Prefs | undefined }) {
    const me = useUser();
    // Shown at once, saved behind the scenes
    const [local, setLocal] = useState<Prefs | undefined>(prefs);
    useEffect(() => setLocal(prefs), [prefs]);
    const save = useAction((next: PrefsInput) => api('/api/prefs', 'PUT', next), 'saved.');

    if (!local) {
        return (
            <Card>
                <CardTitle>Notifications</CardTitle>
                <Loading>pulling records...</Loading>
            </Card>
        );
    }

    const setNotify = (patch: Partial<NotifySettings>) => {
        setLocal({ ...local, notify: { ...local.notify, ...patch } });
        save.mutate({ notify: patch });
    };
    const kind = (k: NotifyKind, title: string, hint: string) => <Toggle key={k} title={title} hint={hint} on={local.notify[k]} onChange={(on) => setNotify({ [k]: on })} />;

    return (
        <Card className="space-y-5">
            <CardTitle help="gig news always goes in the gig's thread on Discord. these are copies by DM for the things that are about you.">Discord DMs</CardTitle>

            <Group title="Gigs you're on">
                <Toggle title="Confirm requests" hint="when a session time is set. your slot depends on answering, so these always come." on locked />
                <Toggle
                    title="Session reminders"
                    hint="a DM a few hours before a session you've confirmed, and a ping in the gig's thread 30 minutes before."
                    on={local.reminders}
                    onChange={(reminders) => {
                        setLocal({ ...local, reminders });
                        save.mutate({ reminders });
                    }}
                />
                {kind('gigUpdates', 'Your place on a gig', 'moved up from the reserves, put on or taken off by an admin, dropped for not confirming, the gig pulled or its time cleared.')}
                {kind('payouts', 'Payouts', 'your cut after a gig, with stars to review it and its fixer. you can also review on the gig page.')}
                {kind('downtime', 'Monthly DT and rent', "at noon on the 1st: each character's downtime and what's due. A day before, any DT left that's about to go.")}
            </Group>

            <Group title="New gigs">
                <Select
                    aria-label="New gigs"
                    value={local.notify.newGigs}
                    onChange={(v) => setNotify({ newGigs: v as NewGigScope })}
                    options={SCOPES}
                    className="w-full"
                />
                {local.notify.newGigs === 'fixers' && <FixerPicker picked={local.notify.newGigFixers} onChange={(newGigFixers) => setNotify({ newGigFixers })} />}
            </Group>

            <Group title="Crews">
                {kind('crewInvites', 'Crew invites', "with buttons to join or decline. they're on this page either way.")}
                {kind('crewRent', 'Crew HQ rent', "founders: at noon on the 1st, Night City time, when your crew's HQ rent is due.")}
                {kind('bank', 'Bank', "money landing in your runners' accounts, and invites to share one.")}
                {kind('loans', 'Loans', 'requests to lend from your accounts and the answers to yours, and reminders a week before a payment and on the day. late payments, either side.')}
            </Group>

            {(me.isFixer || me.isAdmin) && (
                <Group title="Gigs you put out">
                    {me.isFixer && !me.isAdmin && kind('fixerApprovals', 'Approved or turned down', 'when an admin decides on a gig you sent in.')}
                    {kind('fixerRatings', 'Reviews', 'runners reviewing your gigs once they finish, with their note.')}
                </Group>
            )}

            <Group title="Compendium">{kind('compendium', 'Entries you made', 'when an admin approves one, turns it down, or takes it out.')}</Group>

            {me.isAdmin && (
                <Group title="Admin">
                    {kind('approvals', 'Waiting for approval', 'when a fixer sends in a gig for sign-off, or a player sends in a compendium entry.')}
                    {kind('unpaidRent', 'Unpaid rent', "at each month start: runners whose living costs didn't come out of their accounts, and crews whose HQ rent didn't.")}
                </Group>
            )}
        </Card>
    );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="space-y-2">
            <h3 className={overlineClass}>{title}</h3>
            <div className="space-y-2">{children}</div>
        </section>
    );
}

/** One setting: what it is, what it does behind a ?, and a switch. `locked` ones are always on. */
export function Toggle({ title, hint, on, onChange, locked }: { title: string; hint: string; on: boolean; onChange?: (on: boolean) => void; locked?: boolean }) {
    const id = useId();
    return (
        <div className="flex min-h-6 items-center gap-3 pointer-coarse:min-h-8">
            <span className="flex min-w-0 flex-1 items-center gap-2">
                <label htmlFor={locked ? undefined : id} className={cn('min-w-0', !locked && 'cursor-pointer')}>
                    {title}
                </label>
                <Help end label={`About ${title}`}>{hint}</Help>
            </span>
            {locked ? (
                <span className="flex h-6 shrink-0 items-center gap-1 text-xs text-muted-foreground uppercase" title="Always on">
                    <Lock className="size-3.5" /> Always
                </span>
            ) : (
                <button
                    id={id}
                    type="button"
                    role="switch"
                    aria-checked={on}
                    aria-label={title}
                    onClick={() => onChange?.(!on)}
                    // Taller than it looks on a touch screen, for fingers
                    className="group grid h-6 w-11 shrink-0 cursor-pointer place-items-center outline-none pointer-coarse:h-8"
                >
                    {/* Focus drawn inside, so the cut corners don't clip it */}
                    <span className={cn('cut relative h-6 w-11 transition-colors [--cut:5px] group-focus-visible:shadow-[inset_0_0_0_2px_var(--color-accent)]', on ? 'bg-primary' : 'bg-muted')}>
                        <span className={cn('cut absolute top-1 left-1 size-4 transition-transform duration-150 [--cut:3px]', on ? 'translate-x-5 bg-primary-foreground' : 'bg-muted-foreground')} />
                    </span>
                </button>
            )}
        </div>
    );
}

/** Fixers to hear about new gigs from, as chips. */
function FixerPicker({ picked, onChange }: { picked: string[]; onChange: (ids: string[]) => void }) {
    const { data: fixers, isPending } = useFixers();
    if (isPending) return <Loading>pinging contacts...</Loading>;
    if (!fixers?.length) return <p className="text-xs text-muted-foreground">no fixers yet.</p>;
    return (
        <div className="flex flex-wrap gap-1.5">
            {fixers.map((f) => {
                const on = picked.includes(f.id);
                return (
                    <button
                        key={f.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => onChange(on ? picked.filter((id) => id !== f.id) : [...picked, f.id])}
                        className={cn(
                            // The board's toggle chip (the emoji picker's tabs are the same)
                            'cut cursor-pointer px-2 py-1 pointer-coarse:min-h-8 font-display text-xs tracking-wider uppercase outline-none [--cut:5px] focus-visible:shadow-[inset_0_0_0_2px_var(--color-accent)]',
                            on ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground',
                        )}
                    >
                        {f.fixerName}
                    </button>
                );
            })}
        </div>
    );
}
