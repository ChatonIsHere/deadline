import { type HeardRoll, MAX_REPUTATION, REPUTATION_REACH, type ReputationView } from '@shared/reputation';
import type { RunnerView } from '@shared/schemas';
import { useQuery } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { FieldError, Stat } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { api, useAction, useQuinnOn, useUser } from '@/lib/api';
import { formatDay, useTimeZone } from '@/lib/time';
import { cn } from '@/lib/utils';

const useReputation = (runnerId: string) => useQuery({ queryKey: ['runners', runnerId, 'reputation'], queryFn: () => api<ReputationView>(`/api/runners/${runnerId}/reputation`), retry: false });
const level = (s: string, min = 0) => s !== '' && Number.isInteger(Number(s)) && Number(s) >= min && Number(s) <= MAX_REPUTATION;
const KIND_LABEL = { set: 'Started', deed: 'Deed', correct: 'Corrected' } as const;
const HOW = [
    { value: 'good', label: 'Something to be proud of' },
    { value: 'uncool', label: 'Uncool: cowardice, betrayal' },
];

/**
 * A runner's Reputation: its Level, who knows them at it, and the deeds behind it. Their player
 * starts it once from their sheet; admins award deeds and correct it. Their player and admins.
 */
export function ReputationCard({ runner }: { runner: RunnerView }) {
    const me = useUser();
    const tz = useTimeZone();
    const quinnOn = useQuinnOn();
    const { data: rep } = useReputation(runner.id);
    const [dialog, setDialog] = useState<'deed' | 'edit' | null>(null);
    const url = `/api/runners/${runner.id}/reputation`;
    const heard = useAction(() => api<HeardRoll>(`${url}/heard`, 'POST'), (r) => (r.known ? `rolled ${r.roll}: they've heard of ${runner.handle}.` : `rolled ${r.roll}: they haven't heard of ${runner.handle}.`));
    if (!rep) return null;
    const tracked = rep.level !== null;

    return (
        <Card className="space-y-4">
            <CardTitle
                private
                help="how well known they are. the GM awards a Level for a deed: it only replaces their Reputation if it's higher, except an uncool deed (cowardice, betrayal), which replaces a good one and counts against them in a facedown. meeting someone new, they roll 1d10: under it, they've heard of them."
                actions={
                    tracked && (
                        <>
                            {quinnOn && !!rep.level && (
                                <Button size="sm" variant="outline" onClick={() => heard.mutate()} disabled={heard.isPending}>
                                    Have they heard of me?
                                </Button>
                            )}
                            {me.isAdmin && (
                                <>
                                    <Button size="sm" variant="outline" onClick={() => setDialog('edit')}>
                                        Edit
                                    </Button>
                                    <Button size="sm" onClick={() => setDialog('deed')}>
                                        Award a deed
                                    </Button>
                                </>
                            )}
                        </>
                    )
                }
            >
                Reputation
            </CardTitle>

            {!tracked ? (
                <SetReputation url={url} start />
            ) : (
                <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
                    <Stat value={rep.level} label="Reputation" />
                    <p className="min-w-0 flex-1 text-sm text-muted-foreground">
                        {REPUTATION_REACH[rep.level!]}
                        {rep.uncool && ' known for something uncool: it counts against them in a facedown.'}
                    </p>
                </div>
            )}

            <Dialog open={dialog !== null} onOpenChange={(open) => !open && setDialog(null)}>
                <DialogContent aria-describedby={undefined}>
                    {dialog === 'deed' && <DeedForm url={url} handle={runner.handle} onDone={() => setDialog(null)} />}
                    {dialog === 'edit' && (
                        <>
                            <DialogTitle help="admins only: sets it straight, whatever it was.">Edit reputation</DialogTitle>
                            <div className="mt-4">
                                <SetReputation url={url} rep={rep} onDone={() => setDialog(null)} />
                            </div>
                        </>
                    )}
                </DialogContent>
            </Dialog>

            {rep.entries.length > 0 && (
                <ul className="space-y-2 border-t border-border pt-3">
                    {rep.entries.map((e) => (
                        <li key={e.id} className="flex items-start gap-3 text-sm">
                            <span className={cn('w-10 shrink-0 text-right font-display', e.uncool ? 'text-destructive' : e.replaced ? 'text-primary' : 'text-muted-foreground')}>{e.level}</span>
                            <span className="min-w-0 flex-1">
                                <span className="break-words">{e.note || KIND_LABEL[e.kind]}</span>
                                <span className="block text-xs text-muted-foreground">
                                    {KIND_LABEL[e.kind]}
                                    {e.uncool && ', uncool'}
                                    {e.kind === 'deed' && !e.replaced && ', no higher'} · {formatDay(e.at, tz)}
                                </span>
                            </span>
                        </li>
                    ))}
                </ul>
            )}
        </Card>
    );
}

/** The player starting it from their sheet (once), or an admin setting it straight */
function SetReputation({ url, start, rep, onDone }: { url: string; start?: boolean; rep?: ReputationView; onDone?: () => void }) {
    const [value, setValue] = useState(rep?.level != null ? String(rep.level) : '');
    const [how, setHow] = useState(rep?.uncool ? 'uncool' : 'good');
    const save = useAction(() => api(url, 'PUT', { level: Number(value), uncool: how === 'uncool' }), start ? 'reputation tracking started.' : 'reputation corrected.', onDone);
    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (level(value)) save.mutate();
    };
    return (
        <form onSubmit={submit} className="space-y-3">
            <div className="flex flex-wrap items-end gap-2">
                <div className="w-28">
                    <Label htmlFor="rep-now" help={start ? 'the Reputation on their sheet, 0 for none. you set this once; after that admins award deeds and correct it.' : undefined}>
                        Reputation
                    </Label>
                    <Input id="rep-now" type="number" inputMode="numeric" min={0} max={MAX_REPUTATION} value={value} onChange={(e) => setValue(e.target.value)} />
                </div>
                {!start && (
                    <div className="min-w-48 flex-1">
                        <Label htmlFor="rep-how">Known for</Label>
                        <Select id="rep-how" value={how} onChange={setHow} options={HOW} />
                    </div>
                )}
                <Button type="submit" className="ml-auto" disabled={!level(value) || save.isPending}>
                    {start ? 'Start tracking' : 'Save changes'}
                </Button>
            </div>
        </form>
    );
}

function DeedForm({ url, handle, onDone }: { url: string; handle: string; onDone: () => void }) {
    const [value, setValue] = useState('');
    const [deed, setDeed] = useState('');
    const [how, setHow] = useState('good');
    const [error, setError] = useState('');
    const save = useAction(() => api(url + '/deeds', 'POST', { level: Number(value), deed: deed.trim(), uncool: how === 'uncool' }), 'deed awarded.', onDone);
    return (
        <form
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                if (!level(value, 1)) return setError('Give a level from 1 to 10.');
                if (!deed.trim()) return setError('Say what they did.');
                setError('');
                save.mutate();
            }}
        >
            <DialogTitle help="a higher level replaces their reputation; a lower one is kept in the history. an uncool deed replaces a good one whatever its level. their player is told.">Award {handle} a deed</DialogTitle>
            <div>
                <Label htmlFor="deed-what">What they did</Label>
                <Input id="deed-what" value={deed} onChange={(e) => setDeed(e.target.value)} maxLength={200} placeholder="e.g. Took down a Maelstrom boss on live screamsheet" />
            </div>
            <div className="grid grid-cols-2 gap-3">
                <div>
                    <Label htmlFor="deed-level" help={value && level(value, 1) ? `${REPUTATION_REACH[Number(value)].toLowerCase()}` : 'who would know: 1 anyone who was there, 4 the whole area, 7 a news story or two, 10 the world.'}>
                        Level
                    </Label>
                    <Input id="deed-level" type="number" inputMode="numeric" min={1} max={MAX_REPUTATION} value={value} onChange={(e) => setValue(e.target.value)} />
                </div>
                <div>
                    <Label htmlFor="deed-how">Known for</Label>
                    <Select id="deed-how" value={how} onChange={setHow} options={HOW} />
                </div>
            </div>
            <FieldError>{error}</FieldError>
            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onDone}>
                    Cancel
                </Button>
                <Button type="submit" disabled={save.isPending}>
                    Award it
                </Button>
            </div>
        </form>
    );
}
