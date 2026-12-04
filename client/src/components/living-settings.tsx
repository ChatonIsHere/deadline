import { discountText, LIFESTYLES, livingFor, signed } from '@shared/downtime';
import { type LivingInput, livingInput, type RunnerView } from '@shared/schemas';
import { useState } from 'react';
import { LivingCard } from '@/components/living-card';
import { Say } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { api, useAction, useRunnerHq } from '@/lib/api';
import { useUnsavedChanges } from '@/lib/unsaved';
import { firstIssue } from '@/lib/utils';

const eb = (n: number) => `${n.toLocaleString('en-GB')}eb`;

/**
 * Where a runner lives and how, on their downtime page next to what it gives them: what it is
 * now, and Change to pick again. Open from the start while nothing's set. #living, for links.
 */
export function LivingSettings({ runner }: { runner: RunnerView }) {
    const d = runner.downtime;
    const nothing = !d?.living && !d?.lifestyle;
    const [editing, setEditing] = useState(nothing);
    if (!d) return null;
    if (editing || nothing) return <LivingEditor runner={runner} onDone={() => setEditing(false)} canCancel={!nothing} />;

    const place = livingFor(d.living, d.customLiving, d.crewHome);
    const lifestyle = LIFESTYLES.find((l) => l.key === d.lifestyle);
    const off = discountText(d.discount);
    return (
        <Card id="living" className="scroll-mt-16 space-y-3">
            <div className="flex items-start gap-2">
                <CardTitle private className="mr-auto">
                    Living
                </CardTitle>
                <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                    Change
                </Button>
            </div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                <dt className="text-muted-foreground">Lives in</dt>
                <dd>{place?.label ?? 'nowhere set'}</dd>
                <dt className="text-muted-foreground">Lifestyle</dt>
                <dd>{lifestyle?.label ?? 'none set'}</dd>
            </dl>
            <p className="text-xs text-muted-foreground">
                {d.totals.dtMonth} DT a month, {d.totals.dtGig} per gig, {eb(d.totals.due)} due on the 1st{off && ` (${off})`}, Humanity {signed(d.totals.humanity)} a month.
            </p>
        </Card>
    );
}

function LivingEditor({ runner, onDone, canCancel }: { runner: RunnerView; onDone: () => void; canCancel: boolean }) {
    const d = runner.downtime!;
    const [initial] = useState<LivingInput>(() => ({ living: d.living as LivingInput['living'], lifestyle: d.lifestyle as LivingInput['lifestyle'], customLiving: d.customLiving, crewHomeId: d.crewHomeId }));
    const [value, setValue] = useState(initial);
    const [error, setError] = useState('');
    const homes = useRunnerHq(runner.id).data?.homes ?? [];
    const dirty = JSON.stringify(value) !== JSON.stringify(initial);
    useUnsavedChanges(dirty, 'the living changes');
    const save = useAction((input: LivingInput) => api(`/api/runners/${runner.id}/living`, 'PUT', input), 'living saved.', onDone);

    const submit = () => {
        const result = livingInput.safeParse(value);
        if (!result.success) return setError(firstIssue(result.error));
        setError('');
        save.mutate(result.data);
    };

    return (
        <LivingCard id="living" value={value} onChange={(patch) => setValue((v) => ({ ...v, ...(patch as Partial<LivingInput>) }))} homes={homes} discount={d.discount} starting={d.starting}>
            {!canCancel && <Say>pick where they live and how to start getting DT.</Say>}
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="flex justify-end gap-2">
                {canCancel && (
                    <Button variant="outline" onClick={onDone}>
                        Cancel
                    </Button>
                )}
                <Button onClick={submit} disabled={!dirty || save.isPending}>
                    Save
                </Button>
            </div>
        </LivingCard>
    );
}
