import { CREW_EB, type CrewEb, type CouponState, type CouponView, GRANT_TARGETS, grantInput, grantProblem, type GrantResult, type GrantTarget, givesText, MAX_REWARD_DT, MAX_REWARD_NOTE, SCOPE_TEXT } from '@shared/rewards';
import { useState } from 'react';
import { Link } from 'react-router';
import { AdminTabs } from '@/components/admin-tabs';
import { Alert, ConfirmButton, FieldError, Loading, Say } from '@/components/common';
import { PageFrame } from '@/components/page-nav';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, headingClass } from '@/components/ui/card';
import { Combobox } from '@/components/ui/combobox';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { api, useAction, useCrews, useRunners, useUser } from '@/lib/api';
import { useAllCoupons, useGrants } from '@/lib/rewards';
import { formatSession, useTimeZone } from '@/lib/time';
import { useDraft, useUnsavedChanges } from '@/lib/unsaved';
import { firstIssue } from '@/lib/utils';

const TO_LABEL: Record<GrantTarget, string> = { runner: 'A runner', crew: 'A crew', everyone: 'Everyone' };
const CREW_EB_LABEL: Record<CrewEb, string> = { members: 'Each member', account: "The crew's accounts" };

/** Admins giving IP, eddies, DT and HQ IP by hand, what they've given, and the news's coupons. */
export function RewardsPage() {
    const me = useUser();
    if (!me.isAdmin) return <Say>admins only.</Say>;
    return (
        <PageFrame nav={<AdminTabs />}>
            <div className="grid items-start gap-5 xl:grid-cols-2">
                <GiveCard />
                <GivenCard />
            </div>
            <CouponsCard />
        </PageFrame>
    );
}

interface Draft {
    to: GrantTarget;
    runner: string;
    runnerId: string | null;
    crew: string;
    crewId: string | null;
    crewEb: CrewEb;
    ip: string;
    eb: string;
    dt: string;
    hqIp: string;
    note: string;
}

const EMPTY: Draft = { to: 'runner', runner: '', runnerId: null, crew: '', crewId: null, crewEb: 'members', ip: '', eb: '', dt: '', hqIp: '', note: '' };
const num = (s: string) => (s.trim() ? Number(s) : null);

function GiveCard() {
    const [draft, setDraft] = useDraft<Draft>('grant', EMPTY);
    const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
    const [result, setResult] = useState<GrantResult | null>(null);
    const runners = (useRunners().data ?? []).filter((r) => r.ownerId && r.status === 'active');
    const crews = useCrews().data ?? [];

    const crew = crews.find((c) => c.id === draft.crewId);
    const gives = { ip: num(draft.ip), eb: num(draft.eb), dt: num(draft.dt), hqIp: draft.to === 'runner' ? null : num(draft.hqIp) };
    const input = { to: draft.to, runnerId: draft.to === 'runner' ? draft.runnerId : null, crewId: draft.to === 'crew' ? draft.crewId : null, crewEb: draft.crewEb, ...gives, note: draft.note };
    const members = crew ? crew.members.filter((m) => m.ownerId && m.status === 'active').length : 0;
    const who = draft.to === 'runner' ? (runners.find((r) => r.id === draft.runnerId)?.handle ?? 'the runner') : draft.to === 'crew' ? (crew?.name ?? 'the crew') : 'everyone';
    const toRunners = !!(gives.ip || gives.dt || (gives.eb && !(draft.to === 'crew' && draft.crewEb === 'account')));
    const toCrews = !!(gives.hqIp || (draft.to === 'crew' && gives.eb && draft.crewEb === 'account'));
    const parts = draft.to === 'everyone' ? [toRunners && `${runners.length} active runners`, toCrews && `${crews.length} crews`] : draft.to === 'crew' && crew ? [toCrews && crew.name, toRunners && `each of its ${members} active runners`] : [];
    const reach = parts.filter(Boolean).length ? `goes to ${parts.filter(Boolean).join(' and ')}.` : null;

    const give = useAction(
        () => api<GrantResult>('/api/rewards/grants', 'POST', input),
        (r) => `given to ${r.runners} runner${r.runners === 1 ? '' : 's'}${r.crews ? ` and ${r.crews} crew${r.crews === 1 ? '' : 's'}` : ''}.`,
        (r) => {
            setResult(r);
            setDraft(EMPTY);
        },
    );
    useUnsavedChanges(JSON.stringify(draft) !== JSON.stringify(EMPTY));
    const parsed = grantInput.safeParse(input);
    const problem = parsed.success ? grantProblem(parsed.data) : firstIssue(parsed.error);
    // Only once there's something in it: an empty form isn't wrong yet
    const started = JSON.stringify(draft) !== JSON.stringify(EMPTY);

    return (
        <Card className="space-y-4">
            <CardTitle help="IP goes to runners tracking theirs, eddies into the primary account of runners who bank, DT onto this month's. what the board doesn't track, their players are told to add by hand. everyone it reaches hears from DEADLINE, with the note.">Give</CardTitle>
            <div className="grid gap-4 sm:grid-cols-2">
                <div>
                    <Label htmlFor="grant-to">To</Label>
                    <Select id="grant-to" value={draft.to} onChange={(to) => set({ to: to as GrantTarget })} options={GRANT_TARGETS.map((t) => ({ value: t, label: TO_LABEL[t] }))} />
                </div>
                {draft.to === 'runner' && (
                    <div>
                        <Label htmlFor="grant-runner">Runner</Label>
                        <Combobox id="grant-runner" value={draft.runner} onChange={(runner) => set({ runner, runnerId: null })} onPick={(s) => set({ runner: s.value, runnerId: s.key ?? null })} suggestions={runners.map((r) => ({ value: r.handle, hint: `@${r.slug}`, key: r.id }))} placeholder="Type 3 letters" />
                    </div>
                )}
                {draft.to === 'crew' && (
                    <div>
                        <Label htmlFor="grant-crew">Crew</Label>
                        <Combobox id="grant-crew" value={draft.crew} onChange={(c) => set({ crew: c, crewId: null })} onPick={(s) => set({ crew: s.value, crewId: s.key ?? null })} suggestions={crews.map((c) => ({ value: c.name, key: c.id }))} placeholder="Type 3 letters" />
                    </div>
                )}
            </div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] gap-4">
                <div>
                    <Label htmlFor="grant-ip">IP</Label>
                    <Input id="grant-ip" type="number" min={1} value={draft.ip} onChange={(e) => set({ ip: e.target.value })} />
                </div>
                <div>
                    <Label htmlFor="grant-eb">Eddies</Label>
                    <Input id="grant-eb" type="number" min={1} value={draft.eb} onChange={(e) => set({ eb: e.target.value })} />
                </div>
                <div>
                    <Label htmlFor="grant-dt">DT</Label>
                    <Input id="grant-dt" type="number" min={1} max={MAX_REWARD_DT} value={draft.dt} onChange={(e) => set({ dt: e.target.value })} />
                </div>
                {draft.to !== 'runner' && (
                    <div>
                        <Label htmlFor="grant-hq" help={draft.to === 'everyone' ? 'to every crew.' : undefined}>
                            HQ IP
                        </Label>
                        <Input id="grant-hq" type="number" min={1} value={draft.hqIp} onChange={(e) => set({ hqIp: e.target.value })} />
                    </div>
                )}
            </div>
            {draft.to === 'crew' && gives.eb && (
                <div className="sm:w-1/2">
                    <Label htmlFor="grant-crew-eb" help="the crew's accounts: once, divided by its income split.">
                        Eddies go to
                    </Label>
                    <Select id="grant-crew-eb" value={draft.crewEb} onChange={(crewEb) => set({ crewEb: crewEb as CrewEb })} options={CREW_EB.map((c) => ({ value: c, label: CREW_EB_LABEL[c] }))} />
                </div>
            )}
            <div>
                <Label htmlFor="grant-note" help="players see it in their message from DEADLINE, and it goes on each record.">
                    What it's for
                </Label>
                <Input id="grant-note" value={draft.note} onChange={(e) => set({ note: e.target.value })} maxLength={MAX_REWARD_NOTE} placeholder="e.g. Best session write-up" />
            </div>
            {reach && <Say>{reach}</Say>}
            {result && (result.unbanked.length > 0 || result.untracked.length > 0) && (
                <Alert tone="muted">
                    {result.unbanked.length > 0 && <p>Not banked, so their players add it by hand: {result.unbanked.join(', ')}.</p>}
                    {result.untracked.length > 0 && <p>Not tracking IP yet, so their players add it by hand: {result.untracked.join(', ')}.</p>}
                </Alert>
            )}
            <div className="flex flex-wrap items-center justify-end gap-2">
                <FieldError className="mr-auto">{started && problem}</FieldError>
                <ConfirmButton variant="default" label="Give" disabled={!!problem || give.isPending} title={`Give ${givesText(gives)} to ${who}?`} description={`${draft.note.trim()}. It goes straight into their records.`} onConfirm={() => give.mutate()} />
            </div>
        </Card>
    );
}

function GivenCard() {
    const { data } = useGrants(true);
    const tz = useTimeZone();
    return (
        <Card className="space-y-3">
            <CardTitle>Given</CardTitle>
            {!data ? (
                <Loading>pulling records...</Loading>
            ) : data.length ? (
                <ul className="divide-y divide-border">
                    {data.map((g) => (
                        <li key={g.id} className="space-y-1 py-2 first:pt-0">
                            <p className="flex flex-wrap items-baseline gap-x-2">
                                <span className="text-primary">{g.label}</span>
                                <span className="tabular-nums">{givesText(g)}</span>
                                {g.crewEb === 'account' && <span className="text-xs text-muted-foreground">(eddies to the crew)</span>}
                            </p>
                            <p className="text-sm">{g.note}</p>
                            <p className="text-xs text-muted-foreground">
                                {g.by}, {formatSession(g.at, tz)}. {g.runners} runner{g.runners === 1 ? '' : 's'}
                                {g.crews ? `, ${g.crews} crew${g.crews === 1 ? '' : 's'}` : ''}.
                            </p>
                        </li>
                    ))}
                </ul>
            ) : (
                <Say>nothing given yet.</Say>
            )}
        </Card>
    );
}

const STATE: Record<CouponState, { label: string; variant: 'success' | 'muted' | 'destructive' | 'accent' }> = {
    open: { label: 'Open', variant: 'success' },
    draft: { label: 'Draft', variant: 'muted' },
    off: { label: 'Off', variant: 'destructive' },
    ended: { label: 'Ended', variant: 'muted' },
    full: { label: 'All claimed', variant: 'accent' },
};

function CouponsCard() {
    const { data } = useAllCoupons(true);
    return (
        <Card className="space-y-4">
            <CardTitle help="coupons are written with their story: open one to change them. claims made stay made.">Coupons</CardTitle>
            {!data ? (
                <Loading>pulling records...</Loading>
            ) : data.length ? (
                data.map(({ article, coupons }) => (
                    <section key={article.id} className="space-y-2">
                        <h3 className={headingClass}>
                            <Link to={`/news/${article.ref}`} className="hover:underline">
                                {article.headline}
                            </Link>
                        </h3>
                        <ul className="divide-y divide-border">
                            {coupons.map((c) => (
                                <CouponRow key={c.id} coupon={c} />
                            ))}
                        </ul>
                    </section>
                ))
            ) : (
                <Say>no coupons yet. add them to a story in its editor.</Say>
            )}
        </Card>
    );
}

function CouponRow({ coupon: c }: { coupon: CouponView }) {
    const tz = useTimeZone();
    const [shown, setShown] = useState(false);
    const toggle = useAction(() => api(`/api/rewards/coupons/${c.id}/open`, 'POST', { open: !c.open }), c.open ? 'coupon turned off.' : 'coupon turned on.');
    const state = STATE[c.state];
    return (
        <li className="space-y-2 py-3 first:pt-0">
            <div className="flex flex-wrap items-center gap-2">
                <span className="text-primary">{c.title}</span>
                <span className="tabular-nums">{givesText(c)}</span>
                <Badge variant={state.variant}>{state.label}</Badge>
                <span className="ml-auto flex gap-2">
                    {c.claims > 0 && (
                        <Button type="button" variant="ghost" size="sm" aria-expanded={shown} onClick={() => setShown(!shown)}>
                            {shown ? 'Hide claims' : 'Claims'}
                        </Button>
                    )}
                    <Button type="button" variant="outline" size="sm" disabled={toggle.isPending} onClick={() => toggle.mutate()}>
                        {c.open ? 'Turn off' : 'Turn on'}
                    </Button>
                </span>
            </div>
            <p className="text-xs text-muted-foreground">
                {SCOPE_TEXT[c.scope]}. {c.maxClaims === null ? `${c.claims} claimed` : `${c.claims} of ${c.maxClaims} claimed`}
                {c.endsAt !== null && `, ${c.state === 'ended' ? 'ended' : 'ends'} ${formatSession(c.endsAt, tz)}`}.
            </p>
            {shown && (
                <ul className="space-y-1 text-sm">
                    {c.claimants?.map((k, i) => (
                        <li key={i}>
                            {k.label} <span className="text-xs text-muted-foreground">{formatSession(k.at, tz)}</span>
                        </li>
                    ))}
                </ul>
            )}
        </li>
    );
}
