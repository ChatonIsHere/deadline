import { canEditGig } from '@shared/permissions';
import { CONDITIONS, type GigView, type IntelView, intelInput, type IntelInput, isLive, MAX_AMOUNT, MAX_TEAMS, operationInput, type OperationInput, TEAM_NAMES, teamInput, type TeamInput } from '@shared/schemas';
import { slotCount } from '@shared/slots';
import { Pencil, Plus, X } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Link } from 'react-router';
import { ChatLink } from '@/components/chat';
import { ConfirmButton, ConfirmDialog, EbMark, FieldError, Icon, Live, Money, Say, StatusBadge } from '@/components/common';
import { DebriefCard } from '@/components/debrief';
import { type ObjectiveRow, ObjectiveRows, type SlotRow, SlotRows, slotRowsOf, toObjectives, toSlots } from '@/components/gig-form';
import { Markdown, MarkdownEditor } from '@/components/markdown';
import { SecondaryObjectives } from '@/components/objectives';
import { PictureField } from '@/components/picture-field';
import { AssignRunner, SessionCard, SignUp } from '@/components/session';
import { SlotList } from '@/components/slot-list';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, overlineClass } from '@/components/ui/card';
import { Combobox } from '@/components/ui/combobox';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { MoreMenu } from '@/components/ui/menu';
import { Select } from '@/components/ui/select';
import { api, imageUrl, useAction, useRoles, useUser } from '@/lib/api';
import { useUnsavedForm } from '@/lib/unsaved';
import { cn, firstIssue } from '@/lib/utils';

/** Marks an Operation: the hazard strip with its name on, under a card's picture and over its page's title. */
export function OperationStrip({ teams, className }: { teams: number; className?: string }) {
    return (
        <div className={cn('hazard flex items-center px-4', className)}>
            <span className="bg-background px-2 py-0.5 font-display text-xs font-bold tracking-widest text-primary uppercase">
                Operation · {teams} team{teams === 1 ? '' : 's'}
            </span>
        </div>
    );
}

/** What it takes to sign up, its conditions and the bonus for every team, with the button to change them. */
export function TermsCard({ gig }: { gig: GigView }) {
    const o = gig.operation!;
    const me = useUser();
    const edit = canEditGig(me, { createdBy: gig.createdBy.id, status: gig.status });
    const [open, setOpen] = useState(false);
    const entry = [o.inviteOnly && 'Invite only', o.needRoles.length > 0 && o.needRoles.join(' or '), o.minIp && `${o.minIp.toLocaleString('en-GB')} IP earned`].filter(Boolean);
    const none = !entry.length && !o.conditions.length && !o.allBonus && !o.hideDebriefs;
    if (none && !edit) return null;
    return (
        <Card className="space-y-3">
            <CardTitle
                help="an operation is one job for several teams. each has its own session, slots, objectives and debrief. IP and downtime come as your team finishes, and money once every team has."
                actions={
                    edit && (
                        <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
                            Edit terms
                        </Button>
                    )
                }
            >
                Terms
            </CardTitle>
            {none && <Say>anyone can sign up, and there are no special conditions.</Say>}
            {entry.length > 0 && (
                <div>
                    <p className={cn('mb-1', overlineClass)}>Requires</p>
                    <p>{entry.join(' · ')}</p>
                </div>
            )}
            {o.conditions.length > 0 && (
                <div>
                    <p className={cn('mb-1', overlineClass)}>Conditions</p>
                    <ul className="flex flex-wrap gap-2">
                        {o.conditions.map((c) => (
                            <li key={c}>
                                <Badge variant="muted">{c}</Badge>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
            {o.allBonus && (
                <p className="flex items-center justify-between gap-3">
                    <span>If every team succeeds</span>
                    <span className="flex items-center gap-1">
                        <span className="font-semibold text-primary">+</span>
                        <Money amount={o.allBonus} />
                        <span className="text-muted-foreground">{gig.splitPay ? 'split' : 'each'}</span>
                    </span>
                </p>
            )}
            {o.hideDebriefs && gig.status !== 'completed' && <Say>{o.debriefsShown ? "every team's debrief is open." : "a team's debrief stays with that team until they've all finished."}</Say>}
            {open && <TermsDialog gig={gig} onClose={() => setOpen(false)} />}
        </Card>
    );
}

function TermsDialog({ gig, onClose }: { gig: GigView; onClose: () => void }) {
    const o = gig.operation!;
    const roles = useRoles().data ?? [];
    const [form, setForm] = useState({ conditions: o.conditions, minIp: o.minIp ? String(o.minIp) : '', needRoles: o.needRoles, inviteOnly: o.inviteOnly, allBonus: o.allBonus ? String(o.allBonus) : '', hideDebriefs: o.hideDebriefs });
    const [typed, setTyped] = useState('');
    const [error, setError] = useState('');
    useUnsavedForm(form);
    const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
    const save = useAction((body: OperationInput) => api(`/api/operations/${gig.id}`, 'PATCH', body), 'terms saved.', onClose, { put: 'gigs' });
    const add = (condition: string) => {
        const c = condition.trim();
        if (c && form.conditions.length < 8 && !form.conditions.includes(c)) set({ conditions: [...form.conditions, c] });
        setTyped('');
    };
    const submit = (e: FormEvent) => {
        e.preventDefault();
        // One typed but not added counts
        const conditions = typed.trim() && !form.conditions.includes(typed.trim()) ? [...form.conditions, typed.trim()] : form.conditions;
        const result = operationInput.safeParse({ ...form, conditions, minIp: Number(form.minIp) || null, allBonus: Number(form.allBonus) || null });
        if (!result.success) return setError(firstIssue(result.error));
        save.mutate(result.data);
    };
    return (
        <Dialog open onOpenChange={(v) => !v && onClose()}>
            <DialogContent aria-describedby={undefined}>
                <DialogTitle>Terms</DialogTitle>
                <form onSubmit={submit} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="condition" help="what makes this one different, shown on the post. pick one or write your own, up to 8.">
                            Conditions
                        </Label>
                        {form.conditions.map((c) => (
                            <div key={c} className="flex items-center gap-2">
                                <span className="min-w-0 flex-1 break-words">{c}</span>
                                <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove ${c}`} onClick={() => set({ conditions: form.conditions.filter((x) => x !== c) })}>
                                    <X />
                                </Button>
                            </div>
                        ))}
                        {form.conditions.length < 8 && (
                            <div className="flex gap-2">
                                <div className="min-w-0 flex-1">
                                    <Combobox id="condition" value={typed} onChange={setTyped} onPick={(p) => add(p.value)} suggestions={CONDITIONS.filter((c) => !form.conditions.includes(c)).map((value) => ({ value }))} maxLength={40} placeholder="e.g. No comms" />
                                </div>
                                <Button type="button" variant="outline" disabled={!typed.trim()} onClick={() => add(typed)}>
                                    Add
                                </Button>
                            </div>
                        )}
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label htmlFor="min-ip" help="all the IP a runner has ever earned. leave it empty for no minimum.">
                                Least IP earned
                            </Label>
                            <Input id="min-ip" type="number" min={0} max={MAX_AMOUNT} value={form.minIp} onChange={(e) => set({ minIp: e.target.value })} />
                        </div>
                        <div>
                            <Label htmlFor="all-bonus" help="on top of the pay when every team pulls off its part. each, or into the pot when the pay is overall.">
                                Bonus if all succeed
                            </Label>
                            <Input id="all-bonus" before={<EbMark className="text-primary" />} type="number" min={0} max={MAX_AMOUNT} value={form.allBonus} onChange={(e) => set({ allBonus: e.target.value })} />
                        </div>
                    </div>
                    <fieldset>
                        <legend className={cn('mb-2', overlineClass)}>Only these roles</legend>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                            {[...new Set([...roles, ...form.needRoles])].map((r) => (
                                <label key={r} className="flex cursor-pointer items-center gap-2">
                                    <input type="checkbox" checked={form.needRoles.includes(r)} onChange={(e) => set({ needRoles: e.target.checked ? [...form.needRoles, r] : form.needRoles.filter((x) => x !== r) })} />
                                    {r}
                                </label>
                            ))}
                        </div>
                    </fieldset>
                    <label className="flex cursor-pointer items-start gap-3">
                        <input type="checkbox" className="mt-1" checked={form.inviteOnly} onChange={(e) => set({ inviteOnly: e.target.checked })} />
                        <span>Invite only: admins put runners on the teams</span>
                    </label>
                    <label className="flex cursor-pointer items-start gap-3">
                        <input type="checkbox" className="mt-1" checked={form.hideDebriefs} onChange={(e) => set({ hideDebriefs: e.target.checked })} />
                        <span>Keep each team's debrief to that team until they've all finished</span>
                    </label>
                    <FieldError>{error}</FieldError>
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={save.isPending}>
                            Save
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

// Teams

/** The teams, a card each, with a button to add one. */
export function Teams({ gig }: { gig: GigView }) {
    const me = useUser();
    const o = gig.operation!;
    const edit = canEditGig(me, { createdBy: gig.createdBy.id, status: gig.status });
    const [adding, setAdding] = useState(false);
    return (
        <section className="space-y-3">
            <div className="flex items-center gap-2">
                <h2 className="text-lg">Teams</h2>
                {edit && o.teams.length < MAX_TEAMS && (
                    <Button size="sm" variant="outline" className="ml-auto" onClick={() => setAdding(true)}>
                        <Plus /> Add team
                    </Button>
                )}
            </div>
            <div className={cn('grid grid-cols-1 items-start gap-5', o.teams.length > 1 && 'lg:grid-cols-2', o.teams.length > 2 && '3xl:grid-cols-3')}>
                {o.teams.map((t) => (
                    <TeamCard key={t.id} gig={gig} team={t} edit={edit} />
                ))}
            </div>
            {adding && <TeamDialog gig={gig} onClose={() => setAdding(false)} />}
        </section>
    );
}

function TeamCard({ gig, team: t, edit }: { gig: GigView; team: GigView; edit: boolean }) {
    const me = useUser();
    const url = `/api/gigs/${t.id}`;
    const kick = useAction((slotId: string) => api(`${url}/slots/${slotId}/runner`, 'DELETE'), 'runner removed.');
    const unreserve = useAction((userId: string) => api(`${url}/reserves/${userId}`, 'DELETE'), 'removed from the reserves.');
    const openCrew = useAction((crewId: string) => api(`${url}/open-slots`, 'POST', { crewId }), 'slots opened to freelancers.');
    const cancel = useAction(() => api(`${url}/status`, 'POST', { status: 'cancelled' }), 'team called off.');
    const remove = useAction(() => api(`/api/operations/teams/${t.id}`, 'DELETE'), 'team removed.', undefined, { put: 'gigs' });
    const pay = useAction(() => api(`/api/operations/teams/${t.id}/pay`, 'POST'), 'paid.', undefined, { put: 'gigs' });
    const [window, setWindow] = useState<'edit' | 'cancel' | 'remove' | null>(null);
    const close = () => setWindow(null);

    const name = t.team!.name;
    const active = isLive(t.status);
    const over = t.status === 'completed' || t.status === 'cancelled';
    const empty = !t.slots.some((s) => s.runner) && !t.reserves.length;
    const debriefed = t.status === 'completed' && !t.team!.sealed;
    return (
        <Card className="space-y-4">
            <div className="space-y-2">
                <CardTitle
                    className="text-lg text-primary"
                    actions={
                        <>
                            <MoreMenu
                                items={[
                                    edit && !over && { key: 'edit', label: 'Edit team', onSelect: () => setWindow('edit') },
                                    me.isAdmin && active && { key: 'cancel', label: 'Call it off', hint: 'the other teams carry on', danger: true, onSelect: () => setWindow('cancel') },
                                    edit && !over && empty && gig.operation!.teams.length > 1 && { key: 'remove', label: 'Remove team', danger: true, onSelect: () => setWindow('remove') },
                                ]}
                            />
                            <ChatLink gigId={t.id} label="Team chat" />
                            {me.isAdmin && t.team!.payHeld && (
                                <ConfirmButton size="sm" variant="outline" label="Pay now" title={`Pay ${name} now?`} description="Their own pay goes out without waiting for the other teams. The Operation's pay still comes at the end." disabled={pay.isPending} onConfirm={() => pay.mutate()} />
                            )}
                            {me.isAdmin && active && (
                                <Button asChild size="sm" variant="outline">
                                    <Link to={`/gigs/${t.ref}/complete`}>Debrief</Link>
                                </Button>
                            )}
                        </>
                    }
                >
                    {name}
                </CardTitle>
                <Live value={[t.status, t.team, slotCount(t.slots)]}>
                    <div className="flex flex-wrap items-center gap-2">
                        {t.status !== gig.status && <StatusBadge status={t.status} />}
                        {t.team!.failed && <Badge variant="destructive">Failed</Badge>}
                        {t.team!.payHeld && <Badge variant="muted">Pay on hold</Badge>}
                        {t.pay > 0 && (
                            <span className="flex items-center gap-1">
                                <span className="text-muted-foreground">Hazard pay</span>
                                <span className="font-semibold text-primary">+</span>
                                <Money amount={t.pay} />
                                {t.splitPay && <span className="text-muted-foreground">split</span>}
                            </span>
                        )}
                    </div>
                </Live>
                {t.brief && <Markdown text={t.brief} />}
            </div>

            {t.objectives.length > 0 && (
                <section className="border-t border-border pt-4">
                    <SecondaryObjectives gig={t} />
                </section>
            )}

            {t.status !== 'cancelled' && (!over || t.sessionAt) && <SessionCard key={`${t.id}-${t.sessionAt ?? 'none'}-${t.sessionEndAt ?? ''}`} gig={t} canSet={me.isAdmin && (active || t.status === 'pending')} />}

            {t.status !== 'cancelled' && (
                <section className="border-t border-border pt-4">
                    <CardTitle className="flex items-center gap-2">
                        <Icon name="crew" /> Runners {slotCount(t.slots)}
                    </CardTitle>
                    <SlotList
                        gig={t}
                        onKick={me.isAdmin && active ? (slotId) => kick.mutate(slotId) : undefined}
                        onUnreserve={me.isAdmin && active ? (userId) => unreserve.mutate(userId) : undefined}
                        onOpenCrew={me.isAdmin && active ? (crewId) => openCrew.mutate(crewId) : undefined}
                    />
                    {me.isAdmin && t.status === 'open' && <AssignRunner gig={t} operation={gig} />}
                    {me.isEdgerunner && active && (
                        <div className="mt-4 border-t border-border pt-3">
                            <SignUp gig={t} userId={me.id} operation={gig} />
                        </div>
                    )}
                </section>
            )}

            {t.team!.sealed && <Say className="border-t border-border pt-4">they're back. their debrief stays with them until every team has finished.</Say>}
            {debriefed && <DebriefCard gig={t} />}

            {window === 'edit' && <TeamDialog gig={gig} team={t} onClose={close} />}
            <ConfirmDialog open={window === 'cancel'} onOpenChange={close} title={`Call off ${name}?`} description="Everyone on it is told. The other teams carry on, and this one doesn't hold up the payout." confirmLabel="Call it off" onConfirm={() => cancel.mutate()} />
            <ConfirmDialog open={window === 'remove'} onOpenChange={close} title={`Remove ${name}?`} description="Its slots, objectives and session go with it." confirmLabel="Remove" onConfirm={() => remove.mutate()} />
        </Card>
    );
}

/** Makes or changes a team: its part of the job, its hazard pay, extra objectives and slots. */
function TeamDialog({ gig, team, onClose }: { gig: GigView; team?: GigView; onClose: () => void }) {
    const taken = gig.operation!.teams.filter((t) => t.id !== team?.id).map((t) => t.team!.name.toLowerCase());
    const [form, setForm] = useState<{ name: string; brief: string; pay: string; objectives: ObjectiveRow[]; slots: SlotRow[] }>(() => ({
        name: team?.team!.name ?? TEAM_NAMES.find((n) => !taken.includes(n.toLowerCase())) ?? '',
        brief: team?.brief ?? '',
        pay: team?.pay ? String(team.pay) : '',
        objectives: team?.objectives.map((o) => ({ text: o.text, bonus: o.bonus ? String(o.bonus) : '', each: o.each, hidden: o.hidden })) ?? [],
        slots: slotRowsOf(team),
    }));
    const [error, setError] = useState('');
    useUnsavedForm(form);
    const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
    const save = useAction(
        (body: TeamInput) => (team ? api(`/api/operations/teams/${team.id}`, 'PATCH', body) : api(`/api/operations/${gig.id}/teams`, 'POST', body)),
        team ? 'team saved.' : 'team added.',
        onClose,
        { put: 'gigs' },
    );
    const submit = (e: FormEvent) => {
        e.preventDefault();
        const result = teamInput.safeParse({ name: form.name, brief: form.brief, pay: Number(form.pay) || 0, objectives: toObjectives(form.objectives), slots: toSlots(form.slots) });
        if (!result.success) return setError(firstIssue(result.error));
        save.mutate(result.data);
    };
    return (
        <Dialog open onOpenChange={(v) => !v && onClose()}>
            <DialogContent aria-describedby={undefined} className="max-w-2xl">
                <DialogTitle>{team ? `Edit ${team.team!.name}` : 'Add team'}</DialogTitle>
                <form onSubmit={submit} className="space-y-5">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label htmlFor="team-name">Name</Label>
                            <Input id="team-name" value={form.name} onChange={(e) => set({ name: e.target.value })} maxLength={30} />
                        </div>
                        <div>
                            <Label htmlFor="team-pay" help={`on top of what the operation pays, for this team only. ${gig.splitPay ? 'a pot split between its runners.' : 'each of its runners gets it.'}`}>
                                Hazard pay (optional)
                            </Label>
                            <Input id="team-pay" before={<EbMark className="text-primary" />} type="number" min={0} max={MAX_AMOUNT} value={form.pay} onChange={(e) => set({ pay: e.target.value })} />
                        </div>
                    </div>
                    <div>
                        <Label>Their part of the job (optional)</Label>
                        <MarkdownEditor label="Their part of the job" value={form.brief} onChange={(brief) => set({ brief })} max={2000} />
                    </div>
                    <div className="space-y-3">
                        <Label help="extras only this team can go for, paid with its hazard pay.">Objectives</Label>
                        <ObjectiveRows rows={form.objectives} onChange={(objectives) => set({ objectives })} />
                    </div>
                    <div className="space-y-3">
                        <Label help="one runner per slot. set a row to 0 for unlimited.">Slots</Label>
                        <SlotRows rows={form.slots} onChange={(slots) => set({ slots })} />
                    </div>
                    <FieldError>{error}</FieldError>
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={save.isPending}>
                            {team ? 'Save' : 'Add team'}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

// Intel

/** What the runners have to go on: notes and pictures, for every team or one of them. */
export function IntelCard({ gig }: { gig: GigView }) {
    const me = useUser();
    const o = gig.operation!;
    const edit = canEditGig(me, { createdBy: gig.createdBy.id, status: gig.status });
    const [open, setOpen] = useState<IntelView | 'new' | null>(null);
    const remove = useAction((id: string) => api(`/api/operations/${gig.id}/intel/${id}`, 'DELETE'), 'intel removed.', undefined, { put: 'gigs' });
    if (!o.intel.length && !edit) return null;
    const team = (id: string | null) => o.teams.find((t) => t.id === id)?.team!.name;
    return (
        <Card className="space-y-4">
            <CardTitle
                help="only runners on the operation see this. intel for one team stays with that team."
                actions={
                    edit && (
                        <Button size="sm" variant="outline" onClick={() => setOpen('new')}>
                            <Plus /> Add intel
                        </Button>
                    )
                }
            >
                Intel
            </CardTitle>
            {!o.intel.length && <Say>nothing to go on yet.</Say>}
            {o.intel.map((i) => (
                <article key={i.id} className="space-y-2 border-t border-border pt-4 first-of-type:border-0 first-of-type:pt-0">
                    <div className="flex items-start gap-2">
                        <h3 className="min-w-0 flex-1 wrap-anywhere">{i.title}</h3>
                        {i.teamId && <Badge variant="muted">{team(i.teamId)} only</Badge>}
                        {edit && (
                            <>
                                <Button size="icon-sm" variant="ghost" aria-label={`Edit ${i.title}`} onClick={() => setOpen(i)}>
                                    <Pencil />
                                </Button>
                                <ConfirmButton size="icon-sm" label={<X />} aria-label={`Remove ${i.title}`} title={`Remove ${i.title}?`} description="The teams won't see it any more." onConfirm={() => remove.mutate(i.id)} />
                            </>
                        )}
                    </div>
                    {i.text && <Markdown text={i.text} />}
                    {i.imageId && (
                        <a href={imageUrl(i.imageId)} target="_blank" rel="noreferrer" aria-label={`Open ${i.title}'s picture`}>
                            <img src={imageUrl(i.imageId)} alt="" loading="lazy" className="max-h-96 w-full object-contain object-left" />
                        </a>
                    )}
                </article>
            ))}
            {open && <IntelDialog gig={gig} intel={open === 'new' ? undefined : open} onClose={() => setOpen(null)} />}
        </Card>
    );
}

function IntelDialog({ gig, intel, onClose }: { gig: GigView; intel?: IntelView; onClose: () => void }) {
    const [form, setForm] = useState<IntelInput>({ title: intel?.title ?? '', text: intel?.text ?? '', imageId: intel?.imageId ?? null, teamId: intel?.teamId ?? null });
    const [error, setError] = useState('');
    useUnsavedForm(form);
    const set = (patch: Partial<IntelInput>) => setForm((f) => ({ ...f, ...patch }));
    const url = `/api/operations/${gig.id}/intel`;
    const save = useAction((body: IntelInput) => (intel ? api(`${url}/${intel.id}`, 'PATCH', body) : api(url, 'POST', body)), intel ? 'intel saved.' : 'intel added.', onClose, { put: 'gigs' });
    const submit = (e: FormEvent) => {
        e.preventDefault();
        const result = intelInput.safeParse(form);
        if (!result.success) return setError(firstIssue(result.error));
        save.mutate(result.data);
    };
    return (
        <Dialog open onOpenChange={(v) => !v && onClose()}>
            <DialogContent aria-describedby={undefined} className="max-w-2xl">
                <DialogTitle>{intel ? 'Edit intel' : 'Add intel'}</DialogTitle>
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label htmlFor="intel-title">Title</Label>
                            <Input id="intel-title" value={form.title} onChange={(e) => set({ title: e.target.value })} maxLength={80} placeholder="e.g. Guard rota" />
                        </div>
                        <div>
                            <Label htmlFor="intel-team">Who sees it</Label>
                            <Select id="intel-team" value={form.teamId ?? ''} onChange={(teamId) => set({ teamId: teamId || null })} options={[{ value: '', label: 'Every team' }, ...gig.operation!.teams.map((t) => ({ value: t.id, label: t.team!.name }))]} />
                        </div>
                    </div>
                    <div>
                        <Label>Notes</Label>
                        <MarkdownEditor label="Notes" value={form.text} onChange={(text) => set({ text })} max={4000} />
                    </div>
                    <PictureField imageId={form.imageId} onChange={(imageId) => set({ imageId })} />
                    <FieldError>{error}</FieldError>
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={save.isPending}>
                            {intel ? 'Save' : 'Add intel'}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
