import type { PrefsInput } from '@shared/schemas';
import { Download, LogOut, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { isPickedZone, TimezonePicker, WeekGrid } from '@/components/availability';
import { Avatar, ConfirmButton, Loading, Say } from '@/components/common';
import { PageHeader } from '@/components/page-nav';
import { logout } from '@/components/layout';
import { ChatNotificationsCard } from '@/components/chat-notifications';
import { NotificationsCard, Toggle } from '@/components/notifications';
import { Button } from '@/components/ui/button';
import { BalancedColumns } from '@/components/balanced-columns';
import { Card, CardTitle } from '@/components/ui/card';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { api, useAction, useChatExpressions, useCrewInvites, useDice, useDiceAccount, useMyAvailability, usePrefs, useUser } from '@/lib/api';
import { install, useInstallState } from '@/lib/install';
import { setSound, useSoundSetting } from '@/lib/sound';
import { usePhone } from '@/lib/media';
import { forgetSavedData } from '@/lib/offline';
import { toast } from 'sonner';
import { browserTimeZone } from '@/lib/time';
import { useUnsavedChanges } from '@/lib/unsaved';
import { cn } from '@/lib/utils';
import { RunnerChip } from '@/components/runner';
import { Link } from 'react-router';
import { takeTour } from '@/components/tour/tour';

/**
 * Roll with Quinn: the board rolls for them through Quinn, the Dox Box dice bot, which posts the
 * rolls to the table's Dox Box campaign. Only shown when the board has it set up. Switching on
 * needs a Dox Box account with its terms accepted; this says so, with the way there.
 */
function DiceCard() {
    const { data: dice } = useDice();
    const { data: account } = useDiceAccount(!!dice?.available);
    const toggle = useAction((on: boolean) => api('/api/dice', 'PUT', { on }), 'dice preferences saved.');
    const { data: prefs } = usePrefs();
    const oneTap = useAction((oneTapHustle: boolean) => api('/api/prefs', 'PUT', { oneTapHustle } satisfies PrefsInput), 'dice preferences saved.');
    if (!dice?.available) return null;
    return (
        <Card className="space-y-3">
            <CardTitle help="the rolls the board asks for: a crew Morale Boost, Humanity Loss for chrome going in, activities like therapy and hustles, and dice on the reference pages. Quinn rolls them in your name and posts them to the table's Dox Box campaign, if you're in it. the board tells Dox Box your Discord ID and the roll, nothing else. you can still type in what you rolled yourself.">
                Dice
            </CardTitle>
            <Toggle title="Roll with Quinn" hint="the board rolls through Quinn, the Dox Box dice bot, instead of asking you to roll." on={dice.on} onChange={(on) => toggle.mutate(on)} />
            {/* Needs Quinn to make the roll: shown faded and fixed off until Roll with Quinn is on */}
            {prefs && (
                <div className={cn(!dice.on && 'opacity-40')}>
                    <Toggle
                        title="One-tap hustle"
                        hint={dice.on ? "a Hustle button on your runner's Downtime card: one tap spends the hustle's DT, Quinn rolls it and the pay goes in their main bank account." : 'needs Roll with Quinn on: Quinn makes the roll.'}
                        on={dice.on && prefs.oneTapHustle}
                        onChange={dice.on ? (on) => oneTap.mutate(on) : undefined}
                    />
                </div>
            )}
            {account && !account.accepted && (
                <div className="flex flex-wrap items-center gap-3">
                    <Say className="mr-auto">{account.exists ? 'accept the Dox Box terms first.' : 'you need a Dox Box account first.'}</Say>
                    <Button asChild size="sm">
                        <a href={account.consentUrl} target="_blank" rel="noreferrer">
                            Open Dox Box
                        </a>
                    </Button>
                </div>
            )}
            {dice.on && account?.accepted && account.campaign && !account.member && <Say>your rolls won't show in Discord: you're not in the table's Dox Box campaign yet.</Say>}
        </Card>
    );
}

export function MePage() {
    const gifsReady = !!useChatExpressions().data?.gifs;
    const me = useUser();
    const { data: prefs } = usePrefs();
    const save = useAction((next: PrefsInput) => api('/api/prefs', 'PUT', next), 'preferences saved.');

    const roles = [me.isAdmin && 'Admin', me.isFixer && 'Fixer', me.isEdgerunner && 'Edgerunner'].filter(Boolean).join(', ');

    return (
        // Desktop: two columns, the availability grid on its own on the right
        <div className="mx-auto w-full max-w-2xl space-y-5 lg:max-w-6xl">
            <PageHeader to="/me" picture={<Avatar member={me} className="size-12 [--cut:8px]" />} label={(roles || 'Player').toUpperCase()} name={me.name} />

            {/* Two columns that end level, split when the page loads (BalancedColumns) */}
            <BalancedColumns>
                {me.isOwner && prefs && (
                    <Card className="space-y-3 [--frame:var(--color-accent)]">
                        <CardTitle
                            help="as the bot owner you're always an admin. player view hides that, so the board and the bot treat you like any player with your Discord roles. turn it back off here or from Ctrl+K."
                            actions={
                                <Button size="sm" variant={prefs.playerView ? 'default' : 'outline'} disabled={save.isPending} onClick={() => save.mutate({ playerView: !prefs.playerView })}>
                                    {prefs.playerView ? 'Back to admin' : 'View as a player'}
                                </Button>
                            }
                        >
                            Player view
                        </CardTitle>
                        <p>{prefs.playerView ? 'On. Admin tools are hidden.' : 'Off. You have full admin powers.'}</p>
                    </Card>
                )}

                <CrewInvites />

                {prefs && <TimezoneCard current={prefs.timezone} />}
                <Card className="space-y-3">
                    <CardTitle help="a look around the board, a step at a time: the channels, your runner's pages and what keeps them up to date. it changes nothing.">Walkthrough</CardTitle>
                    <div className="flex justify-end">
                        <Button size="sm" variant="outline" onClick={takeTour}>
                            Take the walkthrough
                        </Button>
                    </div>
                </Card>

                {prefs && (
                    <Card className="space-y-3">
                        <CardTitle>Display</CardTitle>
                        <Toggle
                            title="Infinite scroll"
                            hint="lists of gigs, runners and fixers keep loading as you scroll down, in place of page buttons."
                            on={prefs.infiniteScroll}
                            onChange={(infiniteScroll) => save.mutate({ infiniteScroll })}
                        />
                        <Toggle
                            title="GIF keyboard"
                            hint={gifsReady ? 'a GIF button by the chat message box, searching GIPHY.' : "a GIF button by the chat message box, searching GIPHY. it shows once an admin adds a GIPHY key in Settings."}
                            on={prefs.gifs}
                            onChange={(gifs) => save.mutate({ gifs })}
                        />
                    </Card>
                )}

                <DiceCard />

                <NotificationsCard prefs={prefs} />

                <ChatNotificationsCard />

                <AppCard />

                <AvailabilityCard />

                <Button variant="outline" className="w-full" onClick={logout}>
                    <LogOut className="size-4" /> Log out
                </Button>
            </BalancedColumns>
        </div>
    );
}

/**
 * Deadline as an app: install it where the browser offers to (or how, on iPhone), and how
 * much of the board this device has saved for offline, with a way to clear it.
 */
function AppCard() {
    const state = useInstallState();
    const sound = useSoundSetting();
    const [saved, setSaved] = useState<number | null>(null);
    const measure = () => void navigator.storage?.estimate?.().then((e) => setSaved(e.usage ?? null));
    useEffect(measure, []);
    const mb = saved === null ? null : saved / 1024 / 1024;
    return (
        <Card className="space-y-3">
            <CardTitle
                help="installed, deadline opens in its own window from your home screen or taskbar. installed or not, pages you've opened stay readable offline, and chat messages you send offline go out when you're back. press ? anywhere for the keyboard shortcuts."
                actions={
                    state === 'ready' && (
                        <Button size="sm" onClick={() => void install()}>
                            <Download /> Install Deadline
                        </Button>
                    )
                }
            >
                App
            </CardTitle>
            {state === 'installed' && <p>Running as the installed app.</p>}
            {state === 'ios' && (
                <p>
                    To install: tap <span className="text-primary">Share</span>, then <span className="text-primary">Add to Home Screen</span>. Notifications on iPhone need this too.
                </p>
            )}
            {state === 'unavailable' && <p className="text-muted-foreground">This browser doesn't offer installing. Chrome and Edge do, and Safari on iPhone.</p>}
            <Toggle title="Sound" hint="on this device: key clicks on the boot screen, a blip for new messages, stamps and the odd heart monitor." on={sound === 'on'} onChange={setSound} />
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border pt-3">
                <span className="flex-1 text-xs text-muted-foreground">{mb === null ? 'Saved for offline on this device.' : `Saved for offline on this device: ${mb < 1 ? '<1' : Math.round(mb)} MB.`}</span>
                <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                        await forgetSavedData({ keepQueued: true });
                        measure();
                        toast.success('saved pages cleared from this device.');
                    }}
                >
                    Clear saved pages
                </Button>
            </div>
        </Card>
    );
}

/** Crews asking one of the player's runners to join. Same as the DM's buttons. */
function CrewInvites() {
    const invites = useCrewInvites().data ?? [];
    const accept = useAction(({ crewId, runnerId }: { crewId: string; runnerId: string }) => api(`/api/crews/${crewId}/invites/${runnerId}/accept`, 'POST'), 'welcome to the crew.');
    const decline = useAction(({ crewId, runnerId }: { crewId: string; runnerId: string }) => api(`/api/crews/${crewId}/invites/${runnerId}`, 'DELETE'), 'invite declined.');
    if (!invites.length) return null;

    return (
        <Card className="space-y-3 [--frame:var(--color-accent)]">
            <CardTitle help="a crew wants one of your runners. these come by DM too.">Crew invites</CardTitle>
            <ul className="space-y-3">
                {invites.map((i) => {
                    const ids = { crewId: i.crew.id, runnerId: i.runner.id };
                    return (
                        <li key={`${i.crew.id}-${i.runner.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-2">
                            <span>
                                <Link to={`/crews/${i.crew.slug}`} className="text-accent hover:underline">
                                    {i.crew.name}
                                </Link>{' '}
                                wants <RunnerChip runner={i.runner} />
                            </span>
                            <span className="text-xs text-muted-foreground">from {i.invitedBy.name}</span>
                            <span className="ml-auto flex gap-2">
                                <ConfirmButton size="sm" label="Decline" title={`Decline ${i.crew.name}?`} description={`${i.runner.handle} won't join. The crew can invite them again.`} disabled={decline.isPending} onConfirm={() => decline.mutate(ids)} />
                                <Button size="sm" variant="accent" disabled={accept.isPending} onClick={() => accept.mutate(ids)}>
                                    Join
                                </Button>
                            </span>
                        </li>
                    );
                })}
            </ul>
        </Card>
    );
}

/** Their timezone. Session times and the availability grid use it. */
function TimezoneCard({ current }: { current: string | null }) {
    const [tz, setTz] = useState(current ?? browserTimeZone());
    const save = useAction(() => api('/api/prefs', 'PUT', { timezone: tz }), 'timezone saved.');
    useUnsavedChanges(tz !== (current ?? browserTimeZone()));
    return (
        <Card className="space-y-3">
            <CardTitle help="session times on the board show in this zone, and so does your availability.">Timezone</CardTitle>
            <TimezonePicker id="timezone" value={tz} onChange={setTz} />
            <div className="flex justify-end">
                <Button size="sm" disabled={!isPickedZone(tz) || tz === current || save.isPending} onClick={() => save.mutate()}>
                    Save
                </Button>
            </div>
        </Card>
    );
}

/**
 * The hours they can usually play. Admins see everyone's as a heatmap when picking session
 * times. Phones get a summary and open the grid full screen: dragging across it inline made
 * the page impossible to scroll.
 */
function AvailabilityCard() {
    const phone = usePhone();
    const { data } = useMyAvailability();
    const [hours, setHours] = useState<number[] | null>(null);
    const [open, setOpen] = useState(false);
    useEffect(() => {
        if (data) setHours(data.hours);
    }, [data]);
    const save = useAction((next: number[]) => api('/api/availability/mine', 'PUT', { hours: next }), 'availability saved.');
    const changed = !!data && !!hours && hours.join() !== data.hours.join();
    useUnsavedChanges(changed);
    const title = 'click or drag across the hours you can usually play. admins see everyone\'s when picking a session time.';

    if (!data || !hours) {
        return (
            <Card id="availability">
                <CardTitle help={title}>Availability</CardTitle>
                <Loading>pulling records...</Loading>
            </Card>
        );
    }

    const editor = (
        <>
            <p className="text-xs text-muted-foreground">Your usual week, in {data.timezone ?? `${browserTimeZone()} (your browser's zone, until you save one)`}.</p>
            <WeekGrid hours={hours} onChange={setHours} />
            <div className="flex flex-wrap justify-end gap-2">
                {changed && (
                    <Button size="sm" variant="ghost" onClick={() => setHours(data.hours)}>
                        Undo changes
                    </Button>
                )}
                <Button size="sm" variant="outline" disabled={!hours.length} onClick={() => setHours([])}>
                    Clear
                </Button>
                <Button size="sm" disabled={!changed || save.isPending} onClick={() => save.mutate(hours)}>
                    Save
                </Button>
            </div>
        </>
    );

    if (!phone) {
        return (
            <Card id="availability" className="space-y-3">
                <CardTitle help={title}>Availability</CardTitle>
                {editor}
            </Card>
        );
    }

    return (
        <Card id="availability" className="space-y-3">
            <CardTitle help={title}>Availability</CardTitle>
            <p>{data.hours.length ? `${data.hours.length} hour${data.hours.length === 1 ? '' : 's'} a week marked.` : 'Nothing marked yet.'}</p>
            <Button variant="outline" onClick={() => setOpen(true)}>
                Edit availability
            </Button>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="inset-0 h-dvh max-h-none w-full max-w-none translate-none space-y-3 overflow-y-auto p-4 [--cut:0px]">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <DialogTitle>Availability</DialogTitle>
                            <DialogDescription>Tap or drag across the hours you can usually play.</DialogDescription>
                        </div>
                        <DialogClose asChild>
                            <Button variant="ghost" size="icon" title="Close" aria-label="Close">
                                <X className="size-5" />
                            </Button>
                        </DialogClose>
                    </div>
                    {editor}
                </DialogContent>
            </Dialog>
        </Card>
    );
}
