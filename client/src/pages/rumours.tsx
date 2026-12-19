import { RUMOUR_LEVEL, RUMOUR_LEVELS, type RumourLevel, type RumourView } from '@shared/rumours';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { AdminTabs } from '@/components/admin-tabs';
import { ConfirmButton, FieldError, Loading, Say } from '@/components/common';
import { PageFrame } from '@/components/page-nav';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, headingClass } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { TagInput } from '@/components/ui/tag-input';
import { api, useAction, useRunners, useUser } from '@/lib/api';
import { isMediaRunner } from '@/components/rumours';

/** Kept under runners, so the live word on Media runners' checks refreshes it too */
const KEY = ['runners', 'rumours-admin'];
const EMPTY_TEXTS: Record<RumourLevel, string> = { vague: '', typical: '', substantial: '', detailed: '' };

/** Admins keeping the rumours Media runners hear on their twice-weekly checks */
export function RumoursPage() {
    const me = useUser();
    const { data } = useQuery({ queryKey: KEY, queryFn: () => api<RumourView[]>('/api/rumours'), enabled: me.isAdmin });
    const [editing, setEditing] = useState<RumourView | 'new' | null>(null);
    const ask = useAction(() => api<{ asked: number }>('/api/rumours/ask', 'POST'), (r) => (r.asked ? `${r.asked} Media runner${r.asked === 1 ? '' : 's'} asked to roll.` : 'nobody had anything new to hear.'));
    const remove = useAction((id: string) => api(`/api/rumours/${id}`, 'DELETE'), 'rumour deleted.');
    if (!me.isAdmin) return <Say>admins only.</Say>;
    return (
        <PageFrame nav={<AdminTabs />}>
            <Card className="max-w-4xl space-y-4">
                <CardTitle
                    help="what Media runners can hear. every monday and thursday evening each one with something new to hear is asked to roll credibility + 1d10, and hears the rumour with the highest DV they beat, as much of it as they beat. write a rumour at the levels it has: vague (DV 7), typical (9), substantial (11), detailed (13)."
                    actions={
                        <>
                            <Button size="sm" variant="outline" onClick={() => ask.mutate()} disabled={ask.isPending}>
                                Ask for a check now
                            </Button>
                            <Button size="sm" onClick={() => setEditing('new')}>
                                Add a rumour
                            </Button>
                        </>
                    }
                >
                    Rumours
                </CardTitle>
                {!data ? (
                    <Loading>listening...</Loading>
                ) : !data.length ? (
                    <Say>no rumours yet.</Say>
                ) : (
                    <ul className="space-y-4">
                        {data.map((r) => (
                            <li key={r.id} className="space-y-2 border-t border-border pt-4 first:border-t-0 first:pt-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <p className="min-w-0 flex-1 font-display font-semibold tracking-wider uppercase">{r.title}</p>
                                    {!r.active && <Badge variant="muted">Off</Badge>}
                                    <Button size="sm" variant="outline" onClick={() => setEditing(r)}>
                                        Change
                                    </Button>
                                    <ConfirmButton size="sm" label="Delete" title={`Delete ${r.title}?`} description="it goes from the runners who heard it, too." onConfirm={() => remove.mutate(r.id)} disabled={remove.isPending} />
                                </div>
                                <p className="text-sm text-muted-foreground">
                                    {RUMOUR_LEVELS.filter((l) => r.texts[l]).map((l) => RUMOUR_LEVEL[l].label).join(', ')} · {r.runnerIds.length ? `${r.runnerIds.length} runner${r.runnerIds.length === 1 ? '' : 's'}` : 'every Media'}
                                </p>
                                {r.heard.length > 0 && (
                                    <p className="text-sm">
                                        <span className={headingClass}>Heard </span>
                                        {r.heard.map((h) => `${h.handle} (${RUMOUR_LEVEL[h.level].label.toLowerCase()})`).join(', ')}
                                    </p>
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </Card>
            <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
                <DialogContent className="max-w-2xl" aria-describedby={undefined}>
                    {editing && <RumourForm rumour={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />}
                </DialogContent>
            </Dialog>
        </PageFrame>
    );
}

function RumourForm({ rumour, onDone }: { rumour: RumourView | null; onDone: () => void }) {
    const media = (useRunners().data ?? []).filter((r) => r.ownerId && r.status === 'active' && isMediaRunner(r));
    const [title, setTitle] = useState(rumour?.title ?? '');
    const [texts, setTexts] = useState<Record<RumourLevel, string>>({ ...EMPTY_TEXTS, ...rumour?.texts });
    const [who, setWho] = useState<string[]>(rumour?.runnerIds ?? []);
    const [active, setActive] = useState(rumour?.active ?? true);
    const [error, setError] = useState('');
    const body = () => ({ title: title.trim(), texts, runnerIds: who, active });
    const save = useAction(() => (rumour ? api(`/api/rumours/${rumour.id}`, 'PUT', body()) : api('/api/rumours', 'POST', body())), rumour ? 'rumour changed.' : 'rumour added.', onDone);
    return (
        <form
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                if (!title.trim()) return setError('Give it a title.');
                if (!RUMOUR_LEVELS.some((l) => texts[l].trim())) return setError('Write it at one level of detail at least.');
                setError('');
                save.mutate();
            }}
        >
            <DialogTitle help="each level is what they hear on top of the ones under it. leave out the levels it doesn't have.">{rumour ? `Change ${rumour.title}` : 'Add a rumour'}</DialogTitle>
            <div>
                <Label htmlFor="rumour-title" help="for the admins: runners only see what they hear.">
                    Title
                </Label>
                <Input id="rumour-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="e.g. Tyger Claws at the docks" />
            </div>
            {RUMOUR_LEVELS.map((l) => (
                <div key={l}>
                    <Label htmlFor={`rumour-${l}`} help={RUMOUR_LEVEL[l].gives}>
                        {RUMOUR_LEVEL[l].label} (DV {RUMOUR_LEVEL[l].dv})
                    </Label>
                    <Textarea id={`rumour-${l}`} value={texts[l]} onChange={(e) => setTexts({ ...texts, [l]: e.target.value })} maxLength={1000} />
                </div>
            ))}
            <div className="grid gap-3 sm:grid-cols-2">
                <div>
                    <Label htmlFor="rumour-who" help="leave it empty for every Media runner.">
                        Who can hear it
                    </Label>
                    <TagInput id="rumour-who" options={media.map((r) => ({ key: r.id, label: r.handle, kind: 'runner', handle: r.slug }))} value={who} onChange={setWho} placeholder="Every Media" />
                </div>
                <div>
                    <Label htmlFor="rumour-active">Going round</Label>
                    <Select id="rumour-active" value={active ? 'on' : 'off'} onChange={(v) => setActive(v === 'on')} options={[{ value: 'on', label: 'Yes' }, { value: 'off', label: 'Not now' }]} />
                </div>
            </div>
            <FieldError>{error}</FieldError>
            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onDone}>
                    Cancel
                </Button>
                <Button type="submit" disabled={save.isPending}>
                    {rumour ? 'Save changes' : 'Add it'}
                </Button>
            </div>
        </form>
    );
}
