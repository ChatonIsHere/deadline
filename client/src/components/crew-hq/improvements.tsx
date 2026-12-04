import { canKeepInventory, canManageCrew } from '@shared/permissions';
import { canUseImprovement, canUseUpgrade, crewRoles, HQ_COST, IMPROVEMENTS, type ImprovementRule, isFor, maxUpgrades, MORALE_LEVELS, moraleBenefits, PRACTICE_SKILLS, SERVER_ROOM_BUDGET, WEEK_DT, whoFor } from '@shared/hq';
import type { CrewHqView, CrewImprovementView, CrewView } from '@shared/schemas';
import { Check, ImagePlus, Lock, X } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Link } from 'react-router';
import { ConfirmButton, Help, Say } from '@/components/common';
import { UploadButton } from '@/components/upload-button';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { ServerRoomNet } from '@/components/net/net-list';
import { api, artPreviewUrl, useAction, useUser } from '@/lib/api';
import { useMediaQuery } from '@/lib/media';
import { cn } from '@/lib/utils';
import { eb } from './record';

const base = (crew: CrewView) => `/api/crews/${crew.id}/hq`;
const days = (since: number) => Math.floor((Date.now() - since) / 86_400_000);

/**
 * What helps the whole crew first (Morale Boost, Rent Reduction), then what helps everyone in
 * part, most used first, then role-only ones. Dealt left, right, left...
 */
const ORDER: ImprovementRule['key'][] = ['morale-boost', 'rent-reduction', 'garage', 'training-area', 'medbay', 'server-room', 'lockup', 'evidence-wall', 'lounge', 'studio', 'workshop', 'workstation'];
const ORDERED = [...IMPROVEMENTS].sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key));

/** Every Improvement: what it does, what the crew has, and buying more. */
export function Improvements({ crew, hq }: { crew: CrewView; hq: CrewHqView }) {
    const lost = hq.improvements.some((i) => i.key === 'workstation' && i.lost);
    const wide = useMediaQuery('(min-width: 1024px)');
    // Only what someone in the crew can use, and whatever it already has
    const roles = crewRoles(crew.members);
    const has = (key: string) => hq.improvements.some((i) => i.key === key);
    const shown = ORDERED.filter((rule) => has(rule.key) || canUseImprovement(rule, roles));
    const hidden = ORDERED.filter((rule) => !shown.includes(rule));
    return (
        <div className="space-y-4">
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <span>
                    <span className="font-display text-primary">{crew.hqIp}</span> HQ IP to spend · {HQ_COST} each
                </span>
                <Help>founders buy Improvements and Upgrades. spending HQ IP should be a crew decision.</Help>
            </p>
            {lost && <p className="cut bg-destructive px-4 py-2 text-sm text-destructive-foreground [--cut:8px]">The upgraded Workstation is lost. Nothing else can be bought until it's restored.</p>}
            {/* Two stacks, not a grid: cards differ a lot in height, and rows left gaps. Dealt left and
                right in turn, so what helps the whole crew heads both. */}
            <div className="flex items-start gap-4">
                {(wide ? [0, 1] : [0]).map((col) => (
                    <div key={col} className="min-w-0 flex-1 space-y-4">
                        {shown.filter((_, i) => !wide || i % 2 === col).map((rule) => (
                            <ImprovementCard key={rule.key} crew={crew} hq={hq} rule={rule} roles={roles} have={hq.improvements.find((i) => i.key === rule.key)} blocked={lost && rule.key !== 'workstation'} />
                        ))}
                    </div>
                ))}
            </div>
            {hidden.length > 0 && (
                <p className="flex items-center gap-2 text-xs text-muted-foreground">
                    {hidden.length} more not shown
                    <Help>{`nobody in ${crew.name} could use them: ${hidden.map((r) => `${r.name} (${whoFor(r, false)})`).join(', ')}.`}</Help>
                </p>
            )}
        </div>
    );
}

function ImprovementCard({ crew, hq, rule, roles, have, blocked }: { crew: CrewView; hq: CrewHqView; rule: ImprovementRule; roles: string[]; have?: CrewImprovementView; blocked: boolean }) {
    const me = useUser();
    const founder = canManageCrew(me, crew);
    const max = maxUpgrades(rule.key, { living: hq.living, customRent: hq.customRent, customBeds: hq.customBeds });
    const level = have ? have.upgrades : -1;
    const setPicture = useAction((imageId: string | null) => api(`${base(crew)}/improvements/${rule.key}`, 'PATCH', { imageId }), 'picture saved.');
    // A benefit for a role nobody in the crew has isn't listed
    const benefits = rule.benefits.filter((b) => isFor(b, roles));

    return (
        <Card className={cn('space-y-3', !have && 'opacity-80')}>
            <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                    <h3 className="font-display text-lg text-primary">{rule.name}</h3>
                    <p className="text-xs text-muted-foreground">{rule.blurb}</p>
                </div>
                <Status have={have} max={max} rule={rule} />
            </div>
            {have?.imageId && <img src={artPreviewUrl(have.imageId)} alt="" className="cut aspect-video w-full object-cover [--cut:10px]" />}
            <ul className="space-y-1.5 text-sm">
                {benefits.map((b, i) => (
                    <li key={i} className={cn('flex gap-2', b.level > level && 'text-muted-foreground')}>
                        {b.level <= level ? <Check className="mt-0.5 size-4 shrink-0 text-success" /> : <Lock className="mt-0.5 size-4 shrink-0" />}
                        <span>
                            <span className="text-xs tracking-wider uppercase opacity-70">{b.level ? 'Upgrade' : 'Improvement'}
                            {b.for !== 'all' && ` · ${b.for.join(', ')}`}</span>
                            <br />
                            {b.text}
                        </span>
                    </li>
                ))}
            </ul>
            {!benefits.length && <p className="text-sm text-muted-foreground">Nobody in the crew can use it at the moment: it's for {whoFor(rule, false)}.</p>}
            {rule.key === 'morale-boost' && <MoraleTable crew={crew} have={have} founder={founder} />}
            {have && <Extras crew={crew} hq={hq} have={have} />}
            <div className="flex flex-wrap items-center justify-end gap-2">
                {have && founder && (
                    <>
                        <UploadButton options={{ kind: 'art' }} onUploaded={([id]) => setPicture.mutate(id)} label={have.imageId ? 'Change picture' : 'Add a picture'} variant="ghost" className="mr-auto" />
                        {have.imageId && (
                            <Button variant="ghost" size="icon" title="Remove the picture" onClick={() => setPicture.mutate(null)}>
                                <X className="size-4" />
                            </Button>
                        )}
                    </>
                )}
                {founder && level < max && (level < 0 || canUseUpgrade(rule, roles)) && <BuyButton crew={crew} rule={rule} level={level + 1} blocked={blocked} />}
            </div>
        </Card>
    );
}

function Status({ have, max, rule }: { have?: CrewImprovementView; max: number; rule: ImprovementRule }) {
    if (!have) return <span className="text-xs tracking-wider text-muted-foreground uppercase">Not bought</span>;
    const counted = rule.upgrades > 1 || rule.key === 'rent-reduction';
    const text = !have.upgrades ? 'Bought' : counted ? `Upgraded ${have.upgrades}/${max}` : 'Upgraded';
    return <span className="cut bg-primary px-2 py-0.5 text-xs tracking-wider text-primary-foreground uppercase [--cut:4px]">{text}</span>;
}

/** Buying, with a confirmation that says what it costs and what's left. The Workstation asks who it's for. */
function BuyButton({ crew, rule, level, blocked }: { crew: CrewView; rule: ImprovementRule; level: number; blocked: boolean }) {
    const [open, setOpen] = useState(false);
    const [note, setNote] = useState('');
    const buy = useAction(() => api(`${base(crew)}/improvements/${rule.key}`, 'POST', { level, ...(rule.key === 'workstation' && level === 0 && { note }) }), `${rule.name} ${level ? 'Upgraded' : 'bought'}.`, () => setOpen(false));
    const what = level === 0 ? `Buy the ${rule.name}` : `Upgrade the ${rule.name}${rule.upgrades > 1 || rule.key === 'rent-reduction' ? ` (${level})` : ''}`;
    const short = crew.hqIp < HQ_COST;
    const label = `${level ? 'Upgrade' : 'Buy'} · ${HQ_COST} HQ IP`;
    if (short || blocked) {
        return (
            <Button size="sm" disabled title={blocked ? 'Restore the Workstation first' : `${crew.name} has ${crew.hqIp} HQ IP`}>
                {label}
            </Button>
        );
    }
    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button size="sm">{label}</Button>
            </DialogTrigger>
            <DialogContent>
                <DialogTitle>{what}?</DialogTitle>
                <DialogDescription>
                    {HQ_COST} HQ IP from {crew.name}'s {crew.hqIp}, leaving {crew.hqIp - HQ_COST}. It's posted in the crew chat.
                </DialogDescription>
                {rule.key === 'workstation' && level === 0 && (
                    <div className="mt-4">
                        <Label htmlFor="workstation-note">The Team Member it improves</Label>
                        <Input id="workstation-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="e.g. Hiro, Arasaka analyst" />
                    </div>
                )}
                <div className="mt-6 flex justify-end gap-2">
                    <DialogClose asChild>
                        <Button variant="ghost">Back</Button>
                    </DialogClose>
                    <Button disabled={buy.isPending} onClick={() => buy.mutate()}>
                        Confirm
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}

/** The Morale Boost Upgrade table, with what the crew has (and what later levels replaced). */
function MoraleTable({ crew, have, founder }: { crew: CrewView; have?: CrewImprovementView; founder: boolean }) {
    const upgrades = have?.upgrades ?? 0;
    const active = new Set(have ? moraleBenefits(upgrades).map((m) => m.level) : []);
    const [own, setOwn] = useState(have?.note ?? '');
    const save = useAction(() => api(`${base(crew)}/improvements/morale-boost`, 'PATCH', { note: own }), 'saved.');
    return (
        <div className="space-y-1.5">
            <p className="text-xs tracking-wider text-muted-foreground uppercase">Upgrades</p>
            <ol className="space-y-1 text-sm">
                {MORALE_LEVELS.map((m) => (
                    <li key={m.level} className={cn('flex gap-2', !active.has(m.level) && 'text-muted-foreground', m.level <= upgrades && !active.has(m.level) && 'line-through')}>
                        <span className="w-5 shrink-0 text-right font-display">{m.level}</span>
                        <span>{m.level === 10 && have?.note ? have.note : m.text}</span>
                    </li>
                ))}
            </ol>
            {founder && upgrades >= 10 && (
                <div className="flex gap-2">
                    <Input value={own} onChange={(e) => setOwn(e.target.value)} maxLength={200} placeholder="The crew's own benefit, agreed with the GM" aria-label="Upgrade 10 benefit" />
                    <Button size="sm" disabled={save.isPending || own === have?.note} onClick={() => save.mutate()}>
                        Save
                    </Button>
                </div>
            )}
        </div>
    );
}

/** What each bought Improvement adds to the page. */
function Extras({ crew, hq, have }: { crew: CrewView; hq: CrewHqView; have: CrewImprovementView }) {
    switch (have.key) {
        case 'garage':
            return <GarageExtras crew={crew} have={have} />;
        case 'lockup':
            return (
                <TabNote to={hqUrl(crew, 'lockup')}>
                    Lockup · {hq.prisoners.length}/{have.upgrades ? 3 : 1} cells
                </TabNote>
            );
        case 'rent-reduction':
            return (
                <p className="text-sm">
                    Rent {eb(hq.rent.due)} instead of {eb(hq.rent.base)}. {hq.beds !== null && `${hq.beds} beds.`}
                </p>
            );
        case 'server-room':
            return (
                <div className="cut space-y-1 border border-dashed border-border p-3 text-sm [--cut:8px]">
                    <p className="flex items-center gap-2">
                        <span>
                            <span className="font-display text-primary">{eb(SERVER_ROOM_BUDGET)}</span> for the HQ's NET Architecture
                        </span>
                        <Help>to build it and its security with Home Security 2045 (CP:R p.217). nothing bought can be resold, and leftovers are lost.</Help>
                    </p>
                    <ServerRoomNet crew={crew} budget={SERVER_ROOM_BUDGET} />
                </div>
            );
        case 'studio':
            return have.upgrades ? <TabNote to={hqUrl(crew, 'studio')}>Studio projects</TabNote> : null;
        case 'training-area':
            return <TabNote to={hqUrl(crew, 'training')}>Practice</TabNote>;
        case 'workstation':
            return <Workstation crew={crew} have={have} />;
        default:
            return null;
    }
}

/** To the Improvement's own tab on the crew page */
const TabNote = ({ to, children }: { to: string; children: React.ReactNode }) => (
    <Button asChild variant="outline" size="sm" className="w-fit">
        <Link to={to}>{children}</Link>
    </Button>
);

/**
 * The HQ's own tabs for what an Improvement keeps track of, once the crew has it. `roles`: only
 * players with a runner in the crew who can use it see the tab (and admins).
 */
export const IMPROVEMENT_TABS: { key: 'lockup' | 'training-area' | 'studio'; path: string; label: string; shown: (have: CrewImprovementView) => boolean; roles?: string[] }[] = [
    { key: 'lockup', path: 'lockup', label: 'Lockup', shown: () => true },
    { key: 'training-area', path: 'training', label: 'Training', shown: () => true },
    { key: 'studio', path: 'studio', label: 'Studio', shown: (have) => have.upgrades > 0, roles: ['Rockerboy'] },
];

/** A crew's HQ page, or one of its tabs: "improvements", "lockup"... */
export const hqUrl = (crew: Pick<CrewView, 'slug'>, tab?: string) => `/crews/${crew.slug}/hq${tab ? `/${tab}` : ''}`;

/** One Improvement's tab: what it does and what it keeps track of. */
export function ImprovementTab({ crew, hq, tab }: { crew: CrewView; hq: CrewHqView; tab: (typeof IMPROVEMENT_TABS)[number]['key'] }) {
    const have = hq.improvements.find((i) => i.key === tab);
    const rule = IMPROVEMENTS.find((r) => r.key === tab)!;
    if (!have) return null;
    const help = {
        lockup: 'one cell, three once Upgraded. whoever keeps the hideout locks people up and lets them go. once Upgraded, Lawmen get +2 to Interrogation after a day.',
        'training-area': `a crew member spends a week (${WEEK_DT} DT) to Practice a skill: +1 until the crew next earns IP from a gig. two skills for a Solo once Upgraded.`,
        studio: `Rockerboys run projects: +2 for each week (${WEEK_DT} DT) spent, until it's finished, a 1 is rolled or it's abandoned.`,
    }[tab];
    return (
        <Card className="max-w-3xl space-y-4">
            <CardTitle help={help}>{rule.name}</CardTitle>
            {tab === 'lockup' && <Lockup crew={crew} hq={hq} have={have} />}
            {tab === 'training-area' && <Training crew={crew} hq={hq} have={have} />}
            {tab === 'studio' && <Studio crew={crew} hq={hq} />}
        </Card>
    );
}

/** My active runners in the crew with one of these roles (any role when none given). */
function useMine(crew: CrewView, role?: string) {
    const me = useUser();
    return crew.members.filter((m) => m.ownerId === me.id && m.status === 'active' && (!role || m.role === role || m.extraRoles.includes(role)));
}

function GarageExtras({ crew, have }: { crew: CrewView; have: CrewImprovementView }) {
    const me = useUser();
    const nomads = useMine(crew, 'Nomad');
    const destroy = useAction(() => api(`${base(crew)}/improvements/garage`, 'DELETE'), 'the Garage is gone.');
    const respec = useAction((runnerId: string) => api(`${base(crew)}/respec`, 'POST', { runnerId }), 'a week in the Garage, logged.');
    return (
        <div className="flex flex-wrap gap-2">
            {have.upgrades > 0 &&
                nomads.map((n) => (
                    <ConfirmButton
                        key={n.id}
                        variant="outline"
                        size="sm"
                        label={`Re-spec: ${n.handle}`}
                        title={`Re-spec ${n.handle}'s Moto choices?`}
                        description={`Spends a week (${WEEK_DT} DT) of ${n.handle}'s downtime. Every vehicle needs to be at full HP.`}
                        onConfirm={() => respec.mutate(n.id)}
                    />
                ))}
            {canManageCrew(me, crew) && (
                <ConfirmButton
                    size="sm"
                    label="Destroyed beyond repair"
                    title="The groundcar is destroyed beyond repair?"
                    description="The Garage and its Upgrade go with it, and nothing is refunded. Buy the Garage again for a new car."
                    onConfirm={() => destroy.mutate()}
                    className="ml-auto"
                />
            )}
        </div>
    );
}

function Lockup({ crew, hq, have }: { crew: CrewView; hq: CrewHqView; have: CrewImprovementView }) {
    const me = useUser();
    const keep = canKeepInventory(me, crew);
    const cells = have.upgrades ? 3 : 1;
    const [name, setName] = useState('');
    const [note, setNote] = useState('');
    const jail = useAction(() => api(`${base(crew)}/prisoners`, 'POST', { name, note }), 'locked up.', () => {
        setName('');
        setNote('');
    });
    const release = useAction((id: string) => api(`${base(crew)}/prisoners/${id}`, 'DELETE'), 'released.');
    const lawman = have.upgrades > 0;
    const submit = (e: FormEvent) => {
        e.preventDefault();
        jail.mutate();
    };
    return (
        <div className="space-y-2">
            <p className="text-xs tracking-wider text-muted-foreground uppercase">
                Cells {hq.prisoners.length}/{cells}
            </p>
            {!hq.prisoners.length && <Say>the cells are empty.</Say>}
            {hq.prisoners.map((p) => (
                <div key={p.id} className="flex items-start gap-2 text-sm">
                    <div className="min-w-0 flex-1">
                        <p>{p.name}</p>
                        <p className="text-xs text-muted-foreground">
                            {days(p.since)} day{days(p.since) === 1 ? '' : 's'} held{lawman && days(p.since) >= 1 && ' · Lawmen +2 to Interrogation'}
                            {p.note && ` · ${p.note}`}
                        </p>
                    </div>
                    {keep && (
                        <Button variant="outline" size="sm" onClick={() => release.mutate(p.id)}>
                            Release
                        </Button>
                    )}
                </div>
            ))}
            {keep && hq.prisoners.length < cells && (
                <form onSubmit={submit} className="flex flex-wrap gap-2">
                    <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Who" aria-label="Prisoner" className="min-w-32 flex-1" />
                    <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Note (optional)" aria-label="Note" className="min-w-32 flex-1" />
                    <Button type="submit" size="sm" disabled={!name.trim() || jail.isPending}>
                        Lock up
                    </Button>
                </form>
            )}
        </div>
    );
}

function Training({ crew, hq, have }: { crew: CrewView; hq: CrewHqView; have: CrewImprovementView }) {
    const mine = useMine(crew);
    const [runnerId, setRunnerId] = useState('');
    const [skills, setSkills] = useState(['', '']);
    const runner = mine.find((m) => m.id === runnerId);
    const two = have.upgrades > 0 && !!runner && (runner.role === 'Solo' || runner.extraRoles.includes('Solo'));
    const picked = [...new Set(skills.slice(0, two ? 2 : 1).filter(Boolean))];
    const practice = useAction(() => api(`${base(crew)}/practice`, 'POST', { runnerId, skills: picked }), 'practised.', () => setSkills(['', '']));
    const options = PRACTICE_SKILLS.map((s) => ({ value: s, label: s }));
    return (
        <div className="space-y-2">
            {!hq.practices.length && <Say>nobody has practised since the crew last earned IP.</Say>}
            {hq.practices.length > 0 && (
                <ul className="space-y-1 text-sm">
                    {hq.practices.map((p) => (
                        <li key={p.runner.id}>
                            <span className="font-display">{p.runner.handle}</span>: +1 to {p.skills.join(' and ')}
                        </li>
                    ))}
                </ul>
            )}
            {mine.length > 0 && (
                <div className="flex flex-wrap gap-2">
                    <Select className="min-w-32 flex-1" value={runnerId} onChange={setRunnerId} placeholder="Who" options={mine.map((m) => ({ value: m.id, label: m.handle }))} />
                    <Select className="min-w-32 flex-1" value={skills[0]} onChange={(s) => setSkills([s, skills[1]])} placeholder="Skill" options={options} />
                    {two && <Select className="min-w-32 flex-1" value={skills[1]} onChange={(s) => setSkills([skills[0], s])} placeholder="Second skill" options={options} />}
                    <ConfirmButton
                        variant="default"
                        size="sm"
                        label="Practice"
                        disabled={!runnerId || !picked.length || practice.isPending}
                        title={`Practice ${picked.join(' and ') || '...'}?`}
                        description={`Spends a week (${WEEK_DT} DT) of ${runner?.handle ?? 'their'} downtime for +1 until the crew next earns IP from a gig. Practising again replaces it.`}
                        onConfirm={() => runnerId && picked.length && practice.mutate()}
                    />
                </div>
            )}
        </div>
    );
}

function Studio({ crew, hq }: { crew: CrewView; hq: CrewHqView }) {
    const me = useUser();
    const rockers = useMine(crew, 'Rockerboy');
    const [runnerId, setRunnerId] = useState('');
    const [name, setName] = useState('');
    const start = useAction(() => api(`${base(crew)}/projects`, 'POST', { runnerId: runnerId || rockers[0]?.id, name }), 'project started.', () => setName(''));
    const week = useAction((id: string) => api(`${base(crew)}/projects/${id}/week`, 'POST'), 'another week in the Studio.');
    const end = useAction(({ id, how }: { id: string; how: string }) => api(`${base(crew)}/projects/${id}?how=${how}`, 'DELETE'), 'project closed.');
    const founder = canManageCrew(me, crew);
    return (
        <div className="space-y-2">
            {hq.projects.map((p) => {
                const own = p.runner.ownerId === me.id || me.isAdmin;
                return (
                    <div key={p.id} className="space-y-1 text-sm">
                        <p>
                            <span className="font-display">{p.runner.handle}</span>: "{p.name}" · {p.weeks} week{p.weeks === 1 ? '' : 's'}, <span className="text-primary">+{p.weeks * 2}</span>
                        </p>
                        {(own || founder) && (
                            <div className="flex flex-wrap gap-1">
                                {own && (
                                    <ConfirmButton
                                        variant="outline"
                                        size="sm"
                                        label="Another week"
                                        title="Another week in the Studio?"
                                        description={`Spends ${WEEK_DT} DT of ${p.runner.handle}'s downtime for another +2.`}
                                        onConfirm={() => week.mutate(p.id)}
                                    />
                                )}
                                <Button variant="outline" size="sm" onClick={() => end.mutate({ id: p.id, how: 'done' })}>
                                    Finished
                                </Button>
                                <Button variant="outline" size="sm" onClick={() => end.mutate({ id: p.id, how: 'fumble' })}>
                                    Rolled a 1
                                </Button>
                                <ConfirmButton size="sm" label="Abandon" title={`Abandon "${p.name}"?`} description={`The ${p.weeks} week${p.weeks === 1 ? '' : 's'} on it are lost.`} onConfirm={() => end.mutate({ id: p.id, how: 'abandon' })} />
                            </div>
                        )}
                    </div>
                );
            })}
            {rockers.length > 0 && (
                <div className="flex flex-wrap gap-2">
                    {rockers.length > 1 && <Select className="min-w-32" value={runnerId} onChange={setRunnerId} placeholder="Who" options={rockers.map((m) => ({ value: m.id, label: m.handle }))} />}
                    <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="A new project" aria-label="Project" className="min-w-32 flex-1" />
                    <Button size="sm" disabled={!name.trim() || start.isPending} onClick={() => start.mutate()}>
                        Start
                    </Button>
                </div>
            )}
            {!hq.projects.length && !rockers.length && <Say>no projects on.</Say>}
        </div>
    );
}

function Workstation({ crew, have }: { crew: CrewView; have: CrewImprovementView }) {
    const me = useUser();
    const founder = canManageCrew(me, crew);
    const [note, setNote] = useState(have.note);
    const save = useAction((patch: { note?: string; lost?: boolean }) => api(`${base(crew)}/improvements/workstation`, 'PATCH', patch), 'Workstation saved.');
    return (
        <div className="space-y-2 text-sm">
            {founder ? (
                <div className="flex gap-2">
                    <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="The Improved Team Member" aria-label="Improved Team Member" />
                    <Button size="sm" disabled={note === have.note || save.isPending} onClick={() => save.mutate({ note })}>
                        Save
                    </Button>
                </div>
            ) : (
                have.note && <p>Improved Team Member: {have.note}</p>
            )}
            {have.lost && <p className="font-display text-destructive">Lost. Restore it before buying anything else, or the Team Member leaves.</p>}
            {founder && have.upgrades > 0 && (
                <ConfirmButton
                    size="sm"
                    variant={have.lost ? 'default' : 'destructive'}
                    label={have.lost ? 'Restored' : 'Lost'}
                    title={have.lost ? 'The Workstation is restored?' : 'The Workstation is lost?'}
                    description={have.lost ? 'The crew can buy Improvements again.' : 'Nothing else can be bought until it is restored.'}
                    onConfirm={() => save.mutate({ lost: !have.lost })}
                />
            )}
        </div>
    );
}

/** Shown in place of a picture slot nobody has filled. */
export function PictureSlot({ label }: { label: string }) {
    return (
        <div className="cut grid aspect-video w-full place-items-center bg-muted text-muted-foreground [--cut:10px]">
            <span className="flex items-center gap-2 text-xs">
                <ImagePlus className="size-4" /> {label}
            </span>
        </div>
    );
}
