import type { HandleToSet } from '@shared/schemas';
import { HANDLE_RULES } from '@shared/slug';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { FieldError } from '@/components/common';
import { typedHandle, useHandleCheck } from '@/components/handle-field';
import { RunnerAvatar } from '@/components/runner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';

/**
 * Runners made before handles were fixed: their player picks or confirms each one's handle, once.
 * It can't be put off: the window stays until every one's locked in.
 */
export function HandlePrompt() {
    const { data: unset } = useQuery({ queryKey: ['runners', 'handles', 'unset'], queryFn: () => api<HandleToSet[]>('/api/runners/handles/unset'), staleTime: 60_000 });
    if (!unset?.length) return null;
    // Not keyed: as locked-in ones drop off the list, the rest keep what was typed and why one failed
    return <HandleWindow runners={unset} />;
}

function HandleWindow({ runners }: { runners: HandleToSet[] }) {
    const queryClient = useQueryClient();
    const [slugs, setSlugs] = useState<Record<string, string>>(() => Object.fromEntries(runners.map((r) => [r.id, r.slug])));
    const [problems, setProblems] = useState<Record<string, string | null | undefined>>({});
    const [failed, setFailed] = useState<Record<string, string>>({});
    const [busy, setBusy] = useState(false);
    const ready = runners.every((r) => problems[r.id] === null && !failed[r.id]);

    const lockIn = async () => {
        setBusy(true);
        let left = 0;
        // One at a time: one that fails says why and stays, the rest go through
        for (const r of runners) {
            try {
                await api(`/api/runners/${r.id}/handle`, 'PUT', { slug: slugs[r.id] });
            } catch (err) {
                left++;
                setFailed((f) => ({ ...f, [r.id]: (err as Error).message }));
            }
        }
        setBusy(false);
        await queryClient.invalidateQueries({ queryKey: ['runners'] });
        if (!left) toast.success(runners.length === 1 ? 'handle locked in.' : 'handles locked in.');
    };

    return (
        <Dialog open onOpenChange={() => {}}>
            <DialogContent className="max-w-xl" onEscapeKeyDown={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
                <DialogTitle
                    help={`a handle is a runner's link and @name (deadline/runners/<handle>): ${HANDLE_RULES}. it's set once and can never change. their alias is the name everyone sees, and that can. change one here and their old link still finds them.`}
                >
                    {runners.length === 1 ? 'Pick your handle' : 'Pick your handles'}
                </DialogTitle>
                <DialogDescription>Once, for good. What's here is their link today.</DialogDescription>
                <ul className="mt-4 space-y-3">
                    {runners.map((r) => (
                        <HandleRow
                            key={r.id}
                            runner={r}
                            value={slugs[r.id]}
                            failed={failed[r.id]}
                            onChange={(slug) => {
                                setSlugs((s) => ({ ...s, [r.id]: slug }));
                                setFailed(({ [r.id]: _, ...rest }) => rest);
                            }}
                            onProblem={(p) => setProblems((now) => (now[r.id] === p ? now : { ...now, [r.id]: p }))}
                        />
                    ))}
                </ul>
                <div className="mt-6 flex justify-end">
                    <Button disabled={!ready || busy} onClick={() => void lockIn()}>
                        Lock in
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}

function HandleRow({ runner, value, failed, onChange, onProblem }: { runner: HandleToSet; value: string; failed?: string; onChange: (slug: string) => void; onProblem: (problem: string | null | undefined) => void }) {
    const problem = useHandleCheck(value, runner.id);
    useEffect(() => onProblem(problem), [problem]);
    return (
        <li className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-start gap-3">
            <RunnerAvatar runner={runner} className="size-10" />
            <div className="min-w-0">
                <label htmlFor={`handle-${runner.id}`} className="block truncate text-sm font-semibold">
                    {runner.handle}
                </label>
                <div className="relative mt-1">
                    <span aria-hidden className="pointer-events-none absolute top-1/2 left-3 z-10 -translate-y-1/2 text-muted-foreground">
                        @
                    </span>
                    <Input id={`handle-${runner.id}`} value={value} onChange={(e) => onChange(typedHandle(e.target.value))} maxLength={40} autoCapitalize="none" autoCorrect="off" spellCheck={false} className="pl-7" aria-invalid={!!(problem || failed)} aria-describedby={problem || failed ? `handle-${runner.id}-error` : undefined} />
                </div>
                <FieldError id={`handle-${runner.id}-error`} className="mt-1">{failed ?? problem}</FieldError>
            </div>
        </li>
    );
}
