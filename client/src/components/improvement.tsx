import { signed } from '@shared/downtime';
import { MAX_IP, roleCost, skillCost } from '@shared/ip';
import { FIXER_ROLE, type IpKind, type IpView, type RunnerView } from '@shared/schemas';
import { type FormEvent, useState } from 'react';
import { Link } from 'react-router';
import { FieldError, Stat } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { SteadyPanels, SteadyTabsContent, Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api, useAction, useRoles, useUser } from '@/lib/api';
import { formatDay, useTimeZone } from '@/lib/time';
import { cn } from '@/lib/utils';

const KIND_LABEL: Record<IpKind, string> = { set: 'Started', gig: 'Gig', spend: 'Spent', role: 'Role rank', correct: 'Corrected', grant: 'Given' };
const whole = (s: string, min = 0) => s !== '' && Number.isInteger(Number(s)) && Number(s) >= min && Number(s) <= MAX_IP;

/**
 * A runner's Improvement Points: what they have to spend and all they've earned, spending them,
 * and the latest changes. Completed gigs add theirs once it's tracked. Their player and admins.
 */
export function ImprovementCard({ runner }: { runner: RunnerView }) {
    const me = useUser();
    const tz = useTimeZone();
    const ip = runner.ip;
    const [correcting, setCorrecting] = useState(false);
    if (!ip) return null;
    const url = `/api/runners/${runner.id}/ip`;
    const tracked = ip.current !== null && ip.earned !== null;

    return (
        <Card className="space-y-4" data-tour="lifestyle-ip">
            <CardTitle
                private
                actions={
                    tracked &&
                    me.isAdmin && (
                        <Button variant="outline" size="sm" onClick={() => setCorrecting(true)}>
                            Edit
                        </Button>
                    )
                }
                help="completed gigs add their IP here once it's tracked. the board never decides what you raise: spend it here as you do on your sheet.">
                Improvement Points
            </CardTitle>

            {!tracked ? (
                <StartIp url={url} />
            ) : (
                <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
                    <Stat value={ip.current} label="IP to spend" />
                    <p className="text-sm text-muted-foreground">{ip.earned} earned in all</p>
                </div>
            )}
            {/* In a window, so the card doesn't change shape */}
            <Dialog open={correcting} onOpenChange={setCorrecting}>
                <DialogContent aria-describedby={undefined}>
                    <DialogTitle help="admins only: what they have to spend, and all they've earned.">Edit IP</DialogTitle>
                    <div className="mt-4">{correcting && <CorrectIp url={url} ip={ip} onDone={() => setCorrecting(false)} />}</div>
                </DialogContent>
            </Dialog>

            {tracked && runner.status === 'active' && <SpendIp url={url} runner={runner} current={ip.current!} />}

            {ip.entries.length > 0 && (
                <ul className="space-y-2 border-t border-border pt-3">
                    {ip.entries.map((e) => (
                        <li key={e.id} className="flex items-start gap-3 text-sm">
                            <span className={cn('w-10 shrink-0 text-right font-display', e.amount < 0 ? 'text-destructive' : 'text-primary')}>{e.kind === 'set' ? e.amount : signed(e.amount)}</span>
                            <span className="min-w-0 flex-1">
                                {e.gig ? (
                                    <Link to={`/gigs/${e.gig.id}`} className="break-words text-accent hover:underline">
                                        {e.gig.name}
                                    </Link>
                                ) : (
                                    <span className="break-words">{e.note ?? KIND_LABEL[e.kind]}</span>
                                )}
                                <span className="block text-xs text-muted-foreground">
                                    {KIND_LABEL[e.kind]} · {formatDay(e.at, tz)}
                                </span>
                            </span>
                        </li>
                    ))}
                </ul>
            )}
        </Card>
    );
}

/** The player saying what the runner has now, to start tracking. Once: after that, admins correct it. */
function StartIp({ url }: { url: string }) {
    const [current, setCurrent] = useState('');
    const save = useAction(() => api(url, 'PUT', { current: Number(current) }), 'IP tracking started.');
    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (whole(current)) save.mutate();
    };
    return (
        <form onSubmit={submit} className="space-y-2">
            <div className="flex flex-wrap items-end gap-2">
                <div className="w-28">
                    <Label htmlFor="ip-now" help="unspent IP on their sheet. you set this once; after that gigs add to it and you spend it here. an admin can correct it.">
                        IP now
                    </Label>
                    <Input id="ip-now" type="number" inputMode="numeric" min={0} max={MAX_IP} value={current} onChange={(e) => setCurrent(e.target.value)} />
                </div>
                <Button type="submit" className="ml-auto" disabled={!whole(current) || save.isPending}>
                    Start tracking
                </Button>
            </div>
        </form>
    );
}

/** Admins correcting what they have and what they've earned. */
function CorrectIp({ url, ip, onDone }: { url: string; ip: IpView; onDone: () => void }) {
    const [current, setCurrent] = useState(String(ip.current ?? ''));
    const [earned, setEarned] = useState(String(ip.earned ?? ''));
    const valid = whole(current) && whole(earned) && Number(current) <= Number(earned);
    const save = useAction(() => api(url, 'PUT', { current: Number(current), earned: Number(earned) }), 'IP corrected.', onDone);
    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (valid) save.mutate();
    };
    return (
        <form onSubmit={submit} className="space-y-2">
            <div className="flex flex-wrap items-end gap-2">
                <div className="w-32">
                    <Label htmlFor="ip-current">To spend</Label>
                    <Input id="ip-current" type="number" inputMode="numeric" min={0} max={MAX_IP} value={current} onChange={(e) => setCurrent(e.target.value)} />
                </div>
                <div className="w-32">
                    <Label htmlFor="ip-earned">Earned in all</Label>
                    <Input id="ip-earned" type="number" inputMode="numeric" min={0} max={MAX_IP} value={earned} onChange={(e) => setEarned(e.target.value)} />
                </div>
            </div>
            {whole(current) && whole(earned) && Number(current) > Number(earned) && <FieldError>they can't have more than they've earned.</FieldError>}
            <div className="mt-6 flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onDone}>
                    Cancel
                </Button>
                <Button type="submit" disabled={!valid || save.isPending}>
                    Save
                </Button>
            </div>
        </form>
    );
}

/** Spending: a skill up to a level (cost filled in), a role up to a rank (the rank goes up too), or anything else. */
function SpendIp({ url, runner, current }: { url: string; runner: RunnerView; current: number }) {
    const [tab, setTab] = useState('skill');
    return (
        <Tabs value={tab} onValueChange={setTab} className="space-y-3">
            <TabsList>
                <TabsTrigger value="skill">Skill</TabsTrigger>
                <TabsTrigger value="role">Role rank</TabsTrigger>
                <TabsTrigger value="other">Other</TabsTrigger>
            </TabsList>
            {/* As tall as the tallest, so switching moves nothing */}
            <SteadyPanels>
                <SteadyTabsContent value="skill">
                    <SkillSpend url={url} current={current} />
                </SteadyTabsContent>
                <SteadyTabsContent value="role">
                    <RoleSpend url={url} runner={runner} current={current} />
                </SteadyTabsContent>
                <SteadyTabsContent value="other">
                    <OtherSpend url={url} current={current} />
                </SteadyTabsContent>
            </SteadyPanels>
        </Tabs>
    );
}

function SkillSpend({ url, current }: { url: string; current: number }) {
    const [skill, setSkill] = useState('');
    const [level, setLevel] = useState('');
    const [double, setDouble] = useState(false);
    const cost = whole(level, 1) && Number(level) <= 10 ? skillCost(Number(level), double) : null;
    const spend = useAction(
        () => api(`${url}/spend`, 'POST', { kind: 'spend', amount: cost, note: `${skill.trim()} to ${level}` }),
        () => `${skill.trim()} to ${level}: ${cost} IP spent.`,
        () => {
            setSkill('');
            setLevel('');
            setDouble(false);
        },
    );
    const valid = !!skill.trim() && cost !== null && cost <= current;
    return (
        <form
            className="space-y-2"
            onSubmit={(e) => {
                e.preventDefault();
                if (valid) spend.mutate();
            }}
        >
            <div className="flex flex-wrap items-end gap-2">
                <div className="min-w-32 flex-1">
                    <Label htmlFor="ip-skill">Skill</Label>
                    <Input id="ip-skill" value={skill} maxLength={60} placeholder="Handgun" onChange={(e) => setSkill(e.target.value)} />
                </div>
                <div className="w-24">
                    <Label htmlFor="ip-level" help="the level it goes up to, from whatever it is now. it costs 20 × that level alone, double for a ×2 skill.">
                        To level
                    </Label>
                    <Input id="ip-level" type="number" inputMode="numeric" min={1} max={10} value={level} onChange={(e) => setLevel(e.target.value)} />
                </div>
                <label className="mb-2 flex items-center gap-1.5 text-sm">
                    <input type="checkbox" checked={double} onChange={(e) => setDouble(e.target.checked)} />
                    ×2 skill
                </label>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className={cn('text-sm', cost !== null && cost > current ? 'text-destructive' : 'text-muted-foreground')}>{cost === null ? 'pick the level it goes up to.' : `costs ${cost} IP${cost > current ? `: they have ${current}.` : '.'}`}</p>
                <Button type="submit" size="sm" disabled={!valid || spend.isPending}>
                    Spend {cost ?? ''}
                </Button>
            </div>
        </form>
    );
}

function RoleSpend({ url, runner, current }: { url: string; runner: RunnerView; current: number }) {
    const held = [runner.role, ...runner.extraRoles];
    // A role they don't have can be bought outright too (not Fixer: that comes with a fixer profile, on their edit page)
    const boardRoles = useRoles().data ?? [];
    const others = held.length < 10 ? boardRoles.filter((r) => !held.includes(r) && r !== FIXER_ROLE) : [];
    const [role, setRole] = useState(held[0]);
    // No rank yet, or a new role: any rank, bought outright. The cost is the rank's alone either way.
    const rank = runner.ranks[role] ?? 0;
    const isNew = !held.includes(role);
    // Any rank above, for that rank's cost alone (house rule); the next one to start with, or none picked with no rank
    const [picked, setPicked] = useState<number | null>(null);
    const to = rank >= 10 ? null : rank ? Math.max(picked ?? rank + 1, rank + 1) : picked;
    const cost = to ? roleCost(to) : null;
    const spend = useAction(() => api(`${url}/spend`, 'POST', { kind: 'role', role, rank: to }), () => `${role} ${to}: ${cost} IP spent.`, () => setPicked(null));
    return (
        <div className="space-y-2">
            <Select
                value={role}
                onChange={(r) => {
                    setRole(r);
                    setPicked(null);
                }}
                options={[...held.map((r) => ({ value: r, label: r, hint: runner.ranks[r] ? `rank ${runner.ranks[r]}` : 'no rank' })), ...others.map((r) => ({ value: r, label: r, hint: 'new role' }))]}
                aria-label="Role"
            />
            {rank >= 10 ? (
                <p className="text-sm text-muted-foreground">
                    {role} 10: as high as it goes.
                </p>
            ) : (
                <div className="space-y-2">
                    <div className="w-40">
                        <Label htmlFor="ip-rank" help={rank ? 'any rank above this one, for 60 × that rank alone. the rank goes up with it.' : isNew ? `a new role for ${runner.handle}, at any rank, for 60 × that rank.` : 'no rank set yet: buy the rank they have, for 60 × that rank.'}>
                            {rank ? `${role} ${rank} to` : `${role} rank`}
                        </Label>
                        <Select
                            id="ip-rank"
                            value={to ? String(to) : ''}
                            onChange={(v) => setPicked(Number(v))}
                            placeholder="Rank..."
                            options={Array.from({ length: 10 - rank }, (_, i) => rank + 1 + i).map((r) => ({ value: String(r), label: `Rank ${r}`, hint: `${roleCost(r)} IP` }))}
                        />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className={cn('text-sm', cost && cost > current ? 'text-destructive' : 'text-muted-foreground')}>
                            {cost === null ? 'pick the rank.' : `costs ${cost} IP${cost > current ? `: they have ${current}.` : '.'}`}
                        </p>
                        <Button size="sm" disabled={!cost || cost > current || spend.isPending} onClick={() => spend.mutate()}>
                            Spend{cost ? ` ${cost}` : ''}
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}

function OtherSpend({ url, current }: { url: string; current: number }) {
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');
    const spend = useAction(
        () => api(`${url}/spend`, 'POST', { kind: 'spend', amount: Number(amount), note: note.trim() }),
        () => `${amount} IP spent.`,
        () => {
            setAmount('');
            setNote('');
        },
    );
    const valid = whole(amount, 1) && Number(amount) <= current && !!note.trim();
    return (
        <form
            className="space-y-2"
            onSubmit={(e) => {
                e.preventDefault();
                if (valid) spend.mutate();
            }}
        >
            <div className="flex flex-wrap items-end gap-2">
                <div className="w-32 shrink-0">
                    <Label htmlFor="ip-other-amount">IP</Label>
                    <Input id="ip-other-amount" type="number" inputMode="numeric" min={1} max={current} value={amount} onChange={(e) => setAmount(e.target.value)} />
                </div>
                <div className="min-w-32 flex-1">
                    <Label htmlFor="ip-other-note">What on</Label>
                    <Input id="ip-other-note" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} />
                </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
                <FieldError>{whole(amount, 1) && Number(amount) > current ? `they have ${current} IP.` : null}</FieldError>
                <Button type="submit" size="sm" className="ml-auto" disabled={!valid || spend.isPending}>
                    Spend
                </Button>
            </div>
        </form>
    );
}
