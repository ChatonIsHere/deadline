import { useQuery } from '@tanstack/react-query';
import { ACTIVITY_AUDIENCES, type ActivityAudience, type ActivityInput, type DowntimeActivityView } from '@shared/schemas';
import { bandPay, DICE_NOTATION, ROLL_USES, type RollUse } from '@shared/dice';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { useState } from 'react';
import { AdminCutCard } from '@/components/admin-cut';
import { AdminTabs } from '@/components/admin-tabs';
import { PageFrame } from '@/components/page-nav';
import { ConfirmButton, FieldError, Loading, Say } from '@/components/common';
import { MentionBox } from '@/components/mentions';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { api, useAction, useCrews, usePlayers, useRoles, useUser } from '@/lib/api';
import { useUnsavedChanges } from '@/lib/unsaved';
import { cn } from '@/lib/utils';

const AUDIENCE_LABEL: Record<ActivityAudience, string> = { everyone: 'Everyone', crews: 'Players in some crews', players: 'Some players' };
const ROLL_USE_LABEL: Record<RollUse, string> = { none: 'Just shows it', humanity: 'Humanity back', pay: 'Pay from the band' };

const blank = (): ActivityInput => ({ name: '', description: '', dt: 7, note: '', role: null, bands: { low: null, mid: null, high: null }, audience: 'everyone', crewIds: [], playerIds: [], dice: null, rollUse: 'none' });
const inputOf = (a: DowntimeActivityView): ActivityInput => ({ name: a.name, description: a.description, dt: a.dt, note: a.note, role: a.role, bands: a.bands, audience: a.audience, crewIds: a.crewIds, playerIds: a.playerIds, dice: a.dice, rollUse: a.rollUse });

/**
 * Admins' downtime activities: what players pick from on their downtime panel to spend DT with
 * the note filled in. The built-in ones (therapy, a day of rest, each role's hustle) can be
 * changed or deleted like any other. Each is for everyone, the players in some crews, or some players.
 */
export function DowntimeActivitiesPage() {
    const me = useUser();
    const { data } = useQuery({ queryKey: ['activities'], queryFn: () => api<DowntimeActivityView[]>('/api/activities'), enabled: me.isAdmin });
    const [open, setOpen] = useState<string | null>(null);
    const reorder = useAction((ids: string[]) => api('/api/activities/order', 'PUT', { ids }), 'order saved.');
    if (!me.isAdmin) return <Say>admins only.</Say>;

    const move = (i: number, by: number) => {
        const ids = data!.map((a) => a.id);
        [ids[i], ids[i + by]] = [ids[i + by], ids[i]];
        reorder.mutate(ids);
    };

    return (
        <PageFrame nav={<AdminTabs />}>
            {!data ? (
                <Loading>pulling records...</Loading>
            ) : (
                <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                    <Card className="space-y-3">
                        <CardTitle help="what players pick from on their downtime panel, in this order. picking one spends its DT with the note filled in. one set for a role only shows to runners with that role, with what their rank in it gives.">Activities</CardTitle>
                        {!data.length && <Say>none yet.</Say>}
                        <ul className="space-y-2">
                            {data.map((a, i) => (
                                <li key={a.id} className="cut-frame space-y-2 px-3 py-2 [--cut:6px]">
                                    <div className="flex items-center gap-2">
                                        <button type="button" className="min-w-0 flex-1 cursor-pointer text-left" onClick={() => setOpen(open === a.id ? null : a.id)} aria-expanded={open === a.id}>
                                            <span className="block truncate text-sm">
                                                {a.name}
                                                {a.role && <span className="text-muted-foreground"> · {a.role}</span>}
                                            </span>
                                            <span className="block text-xs text-muted-foreground">
                                                {a.dt} DT · {AUDIENCE_LABEL[a.audience].toLowerCase()}
                                                {a.dice && ` · rolls ${a.dice}`}
                                                {a.audience === 'crews' && ` (${a.crewIds.length})`}
                                                {a.audience === 'players' && ` (${a.playerIds.length})`}
                                                {a.builtIn && ' · built in'}
                                            </span>
                                        </button>
                                        <Button variant="ghost" size="icon" disabled={i === 0 || reorder.isPending} title="Move up" aria-label={`Move ${a.name} up`} onClick={() => move(i, -1)}>
                                            <ArrowUp className="size-4" />
                                        </Button>
                                        <Button variant="ghost" size="icon" disabled={i === data.length - 1 || reorder.isPending} title="Move down" aria-label={`Move ${a.name} down`} onClick={() => move(i, 1)}>
                                            <ArrowDown className="size-4" />
                                        </Button>
                                    </div>
                                    {open === a.id && <ActivityForm key={a.id} id={a.id} value={inputOf(a)} onDone={() => setOpen(null)} />}
                                </li>
                            ))}
                        </ul>
                    </Card>
                    <div className="space-y-5">
                        <AdminCutCard />
                        <Card className="space-y-3">
                            <CardTitle>New activity</CardTitle>
                            <ActivityForm value={blank()} />
                        </Card>
                    </div>
                </div>
            )}
        </PageFrame>
    );
}

/** Making one, or changing or deleting one (`id`). */
function ActivityForm({ id, value, onDone }: { id?: string; value: ActivityInput; onDone?: () => void }) {
    const roles = useRoles().data ?? [];
    const crews = useCrews().data ?? [];
    const players = usePlayers(true).data ?? [];
    const [form, setForm] = useState(value);
    const set = (patch: Partial<ActivityInput>) => setForm((f) => ({ ...f, ...patch }));
    const setBand = (band: keyof ActivityInput['bands'], text: string) => set({ bands: { ...form.bands, [band]: text || null } });
    const changed = JSON.stringify(form) !== JSON.stringify(value);
    useUnsavedChanges(changed);
    const save = useAction(
        () => api(id ? `/api/activities/${id}` : '/api/activities', id ? 'PUT' : 'POST', form),
        id ? 'activity saved.' : 'activity added.',
        () => {
            if (!id) setForm(blank());
            onDone?.();
        },
    );
    const remove = useAction(() => api(`/api/activities/${id}`, 'DELETE'), 'activity deleted.');
    const toggle = (list: string[], item: string) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
    const diceOk = !form.dice || DICE_NOTATION.test(form.dice);
    const bands = form.role ? [form.bands.low, form.bands.mid, form.bands.high] : [form.bands.low];
    const payOk = !form.dice || form.rollUse !== 'pay' || bands.some((b) => bandPay(b));
    const valid = form.name.trim() && form.note.trim() && form.dt >= 1 && form.dt <= 999 && diceOk && payOk && (form.audience !== 'crews' || form.crewIds.length) && (form.audience !== 'players' || form.playerIds.length);
    const f = id ?? 'new';

    return (
        <form
            className="space-y-3"
            onSubmit={(e) => {
                e.preventDefault();
                if (valid) save.mutate();
            }}
        >
            <div className="grid grid-cols-[minmax(0,1fr)_7.5rem] gap-2">
                <div>
                    <Label htmlFor={`name-${f}`}>Name</Label>
                    <Input id={`name-${f}`} value={form.name} maxLength={60} onChange={(e) => set({ name: e.target.value })} />
                </div>
                <div>
                    <Label htmlFor={`dt-${f}`}>DT</Label>
                    <Input id={`dt-${f}`} type="number" min={1} max={999} value={form.dt || ''} onChange={(e) => set({ dt: Number(e.target.value) })} />
                </div>
            </div>
            <div>
                <Label htmlFor={`desc-${f}`} help="shown when a player picks it: what it is and anything to roll.">
                    Description
                </Label>
                <MentionBox cards={false} id={`desc-${f}`} value={form.description} maxLength={500} onChange={(description) => set({ description })} />
            </div>
            <div>
                <Label htmlFor={`note-${f}`} help="what the downtime log says. the player can change it before spending.">
                    Note
                </Label>
                <Input id={`note-${f}`} value={form.note} maxLength={200} onChange={(e) => set({ note: e.target.value })} />
            </div>
            <div>
                <Label htmlFor={`role-${f}`} help="only runners with this role see it, with what their rank in it gives.">
                    Role
                </Label>
                <Select id={`role-${f}`} value={form.role ?? ''} onChange={(role) => set({ role: role || null })} options={[{ value: '', label: 'Any runner' }, ...[...new Set([...roles, ...(form.role ? [form.role] : [])])].map((r) => ({ value: r, label: r }))]} />
            </div>
            <div className="space-y-2">
                <Label help={form.role ? 'what it gives by rank in the role. leave empty for nothing shown.' : "what it gives, shown when it's picked. optional."}>{form.role ? 'What it gives by rank' : 'What it gives'}</Label>
                {(form.role ? ([['low', 'Rank 1–4'], ['mid', 'Rank 5–7'], ['high', 'Rank 8–10']] as const) : ([['low', 'Everyone']] as const)).map(([band, label]) => (
                    <div key={band} className="flex items-center gap-2">
                        {form.role && <span className="w-20 shrink-0 text-xs text-muted-foreground">{label}</span>}
                        <Input value={form.bands[band] ?? ''} maxLength={200} onChange={(e) => setBand(band, e.target.value)} aria-label={label} placeholder={form.role ? 'Roll 1d6: 1: 100eb, 2: 200eb...' : ''} />
                    </div>
                ))}
                {form.dice && form.rollUse === 'pay' && <PayRead bands={bands} />}
            </div>
            <div className="grid grid-cols-[6rem_minmax(0,1fr)] gap-2">
                <div>
                    <Label htmlFor={`dice-${f}`} help="for players with Roll with Quinn on: Quinn rolls this from their downtime log after they spend on it, like 1d6 or 2d6. leave empty for no roll.">
                        Dice
                    </Label>
                    <Input id={`dice-${f}`} value={form.dice ?? ''} maxLength={12} placeholder="1d6" aria-invalid={!diceOk} onChange={(e) => set({ dice: e.target.value.trim().toLowerCase() || null })} />
                </div>
                <div>
                    <Label htmlFor={`use-${f}`} help="humanity back: what it rolls is added to their Humanity, up to the maximum. pay from the band: the face rolled picks the pay from the band for their rank (1: 200eb, 2: 0eb...), to put in the bank.">
                        What the roll does
                    </Label>
                    <Select id={`use-${f}`} value={form.dice ? form.rollUse : 'none'} disabled={!form.dice} onChange={(rollUse) => set({ rollUse: rollUse as RollUse })} options={ROLL_USES.map((u) => ({ value: u, label: ROLL_USE_LABEL[u] }))} />
                </div>
            </div>
            <div className="space-y-2">
                <Label htmlFor={`audience-${f}`}>Who sees it</Label>
                <Select id={`audience-${f}`} value={form.audience} onChange={(audience) => set({ audience: audience as ActivityAudience })} options={ACTIVITY_AUDIENCES.map((a) => ({ value: a, label: AUDIENCE_LABEL[a] }))} />
                {form.audience === 'crews' && (
                    <Chips items={crews.map((c) => ({ key: c.id, label: c.name }))} picked={form.crewIds} onToggle={(k) => set({ crewIds: toggle(form.crewIds, k) })} empty="no crews yet." />
                )}
                {form.audience === 'players' && (
                    <Chips items={players.map((p) => ({ key: p.id, label: p.name }))} picked={form.playerIds} onToggle={(k) => set({ playerIds: toggle(form.playerIds, k) })} empty="no players." />
                )}
            </div>
            <div className="flex flex-wrap justify-end gap-2">
                {id && <ConfirmButton size="sm" label="Delete" title={`Delete ${value.name}?`} description="Players won't see it any more. What they spent on it stays in their logs." onConfirm={() => remove.mutate()} />}
                <Button type="submit" size="sm" disabled={!valid || !changed || save.isPending}>
                    {id ? 'Save' : 'Add'}
                </Button>
            </div>
        </form>
    );
}

/** What pay the bands give by face, as Quinn's roll will read it. */
function PayRead({ bands }: { bands: (string | null)[] }) {
    const read = bands.map(bandPay);
    if (!read.some(Boolean)) return <FieldError>no pay in the bands: write it like 1: 200eb, 2: 0eb.</FieldError>;
    return (
        <p className="text-xs text-muted-foreground">
            reads{' '}
            {read.map((pay, i) => (pay ? `${Object.keys(pay).length} faces` : 'nothing')).join(' · ')}
        </p>
    );
}

/** Crews or players to pick, any number, as toggles. */
function Chips({ items, picked, onToggle, empty }: { items: { key: string; label: string }[]; picked: string[]; onToggle: (key: string) => void; empty: string }) {
    if (!items.length) return <Say>{empty}</Say>;
    return (
        <div className="flex flex-wrap gap-1.5">
            {items.map((i) => (
                <button
                    key={i.key}
                    type="button"
                    aria-pressed={picked.includes(i.key)}
                    onClick={() => onToggle(i.key)}
                    className={cn('cut cursor-pointer px-2 py-1 pointer-coarse:min-h-8 font-display text-xs tracking-wider uppercase [--cut:5px]', picked.includes(i.key) ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground hover:text-foreground')}
                >
                    {i.label}
                </button>
            ))}
        </div>
    );
}
