import { type LivingInput, livingInput, type RunnerView } from '@shared/schemas';
import { useState } from 'react';
import { LivingCard } from '@/components/living-card';
import { Say } from '@/components/common';
import { Button } from '@/components/ui/button';
import { api, useAction, useRunnerHq } from '@/lib/api';
import { useUnsavedChanges } from '@/lib/unsaved';
import { firstIssue } from '@/lib/utils';

/**
 * Where a runner lives and how, on their downtime page next to what it gives them. Always the
 * picker, with Undo and Save in the same place whether anything's changed or not, so nothing
 * moves when someone starts changing it. #living, for links.
 */
export function LivingSettings({ runner }: { runner: RunnerView }) {
    const d = runner.downtime;
    if (!d) return null;
    const saved: LivingInput = { living: d.living as LivingInput['living'], lifestyle: d.lifestyle as LivingInput['lifestyle'], customLiving: d.customLiving, crewHomeId: d.crewHomeId };
    // Starts again from what's saved whenever that changes (a save here, or elsewhere)
    return <LivingEditor key={JSON.stringify(saved)} runner={runner} saved={saved} />;
}

function LivingEditor({ runner, saved }: { runner: RunnerView; saved: LivingInput }) {
    const d = runner.downtime!;
    const [value, setValue] = useState(saved);
    const [error, setError] = useState('');
    const homes = useRunnerHq(runner.id).data?.homes ?? [];
    const dirty = JSON.stringify(value) !== JSON.stringify(saved);
    useUnsavedChanges(dirty, 'the living changes');
    const save = useAction((input: LivingInput) => api(`/api/runners/${runner.id}/living`, 'PUT', input), 'living saved.');

    const submit = () => {
        const result = livingInput.safeParse(value);
        if (!result.success) return setError(firstIssue(result.error));
        setError('');
        save.mutate(result.data);
    };

    return (
        <LivingCard id="living" value={value} onChange={(patch) => setValue((v) => ({ ...v, ...(patch as Partial<LivingInput>) }))} homes={homes} discount={d.discount} morale={d.morale} starting={d.starting}>
            {!saved.living && !saved.lifestyle && <Say>pick where they live and how to start getting DT.</Say>}
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="flex justify-end gap-2">
                <Button
                    variant="outline"
                    disabled={!dirty}
                    onClick={() => {
                        setValue(saved);
                        setError('');
                    }}
                >
                    Undo
                </Button>
                <Button onClick={submit} disabled={!dirty || save.isPending}>
                    Save
                </Button>
            </div>
        </LivingCard>
    );
}
