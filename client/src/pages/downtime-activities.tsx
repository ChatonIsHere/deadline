import { useQuery } from '@tanstack/react-query';
import { ACTIVITY_AUDIENCES, type ActivityAudience, type ActivityInput, type DowntimeActivityView } from '@shared/schemas';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { useState } from 'react';
import { Navigate } from 'react-router';
import { AdminTabs } from '@/components/admin-tabs';
import { ConfirmButton, Loading, Say } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { api, useAction, useCrews, usePlayers, useRoles, useUser } from '@/lib/api';
import { useUnsavedChanges } from '@/lib/unsaved';
import { cn } from '@/lib/utils';

const AUDIENCE_LABEL: Record<ActivityAudience, string> = { everyone: 'Everyone', crews: 'Players in some crews', players: 'Some players' };

const blank = (): ActivityInput => ({ name: '', description: '', dt: 7, note: '', role: null, bands: { low: null, mid: null, high: null }, audience: 'everyone', crewIds: [], playerIds: [] });
const inputOf = (a: DowntimeActivityView): ActivityInput => ({ name: a.name, description: a.description, dt: a.dt, note: a.note, role: a.role, bands: a.bands, audience: a.audience, crewIds: a.crewIds, playerIds: a.playerIds });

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
    if (!me.isAdmin) return <Navigate to="/" replace />;

    const move = (i: number, by: number) => {
        const ids = data!.map((a) => a.id);
        [ids[i], ids[i + by]] = [ids[i + by], ids[i]];
        reorder.mutate(ids);
    };

    return (
        <div>
            <AdminTabs />
            {!data ? (
                <Loading>pulling records...</Loading>
            ) : (
                <div className="grid items-start gap-5 lg:grid-cols-[3fr_2fr]">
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
                    <Card className="space-y-3">
                        <CardTitle>New activity</CardTitle>
                        <ActivityForm value={blank()} />
                    </Card>
                </div>
            )}
        </div>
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
    const valid = form.name.trim() && form.note.trim() && form.dt >= 1 && form.dt <= 999 && (form.audience !== 'crews' || form.crewIds.length) && (form.audience !== 'players' || form.playerIds.length);
    const f = id ?? 'new';

    return (
        <form
            className="space-y-3"
            onSubmit={(e) => {
                e.preventDefault();
                if (valid) save.mutate();
            }}
        >
            <div className="grid grid-cols-[minmax(0,1fr)_5rem] gap-2">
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
                <Textarea id={`desc-${f}`} value={form.description} maxLength={500} onChange={(e) => set({ description: e.target.value })} />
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

/** Crews or players to pick, any number, as toggles. */
function Chips({ items, picked, onToggle, empty }: { items: { key: string; label: string }[]; picked: string[]; onToggle: (key: string) => void; empty: string }) {
    if (!items.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
    return (
        <div className="flex flex-wrap gap-1.5">
            {items.map((i) => (
                <button
                    key={i.key}
                    type="button"
                    aria-pressed={picked.includes(i.key)}
                    onClick={() => onToggle(i.key)}
                    className={cn('cut cursor-pointer px-2 py-1 font-display text-xs tracking-wider uppercase [--cut:5px]', picked.includes(i.key) ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground')}
                >
                    {i.label}
                </button>
            ))}
        </div>
    );
}
