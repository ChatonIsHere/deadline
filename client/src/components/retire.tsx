import type { RetireInput, RunnerView } from '@shared/schemas';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Choice, ConfirmButton } from '@/components/common';
import { MarkdownEditor } from '@/components/markdown';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/input';
import { api, useAction } from '@/lib/api';
import { play } from '@/lib/sound';

const MESSAGES: Record<RetireInput['status'], string> = { active: 'back on the board.', retired: 'retired.', dead: 'flatlined.' };

/**
 * Retiring a runner or marking them flatlined, for their player and admins. Retired runners
 * can come back; only admins can bring back the dead. Either way out takes them off live gigs.
 */
export function RetireControls({ runner, isAdmin }: { runner: RunnerView; isAdmin: boolean }) {
    // The moment someone's flatlined, a heart monitor says so
    const [flatlined, setFlatlined] = useState<string | null>(null);
    const save = useAction(
        (body: RetireInput) => api(`/api/runners/${runner.id}/status`, 'POST', body).then(() => body.status),
        (status) => MESSAGES[status],
        (status) => status === 'dead' && runner.status !== 'dead' && setFlatlined(runner.handle),
    );
    const monitor = flatlined && <Flatline handle={flatlined} onDone={() => setFlatlined(null)} />;

    if (runner.status === 'dead') {
        return (
            <>
                <RetireDialog runner={runner} only="dead" label="Edit obituary" onSave={save.mutate} busy={save.isPending} editing />
                {isAdmin && (
                    <ConfirmButton
                        size="action"
                        variant="default"
                        label="Bring back"
                        title={`Bring ${runner.handle} back?`}
                        description="Undoes the flatline and drops the obituary. They can take gigs again."
                        onConfirm={() => save.mutate({ status: 'active' })}
                    />
                )}
                {monitor}
            </>
        );
    }
    if (runner.status === 'retired') {
        return (
            <>
                <ConfirmButton
                    size="action"
                    variant="default"
                    label="Bring back"
                    title={`Bring ${runner.handle} back?`}
                    description="They're back under Active and can take gigs again."
                    onConfirm={() => save.mutate({ status: 'active' })}
                />
                <RetireDialog runner={runner} only="dead" label="Flatline" onSave={save.mutate} busy={save.isPending} />
                {monitor}
            </>
        );
    }
    return (
        <>
            <RetireDialog runner={runner} label="Retire" onSave={save.mutate} busy={save.isPending} />
            {monitor}
        </>
    );
}

/** Heart monitor timings, in ms: the trace takes TRACE to cross, the beats land at these points, and it all goes after HOLD. */
const TRACE = 1400;
// Where the spikes sit along the trace (x 150 and 305 of 600), and where it's flat for good (after 351)
const BEATS = [0.25, 0.51];
const FLAT_AT = 0.6;
const HOLD = 2600;

/**
 * Over the whole screen: a heart monitor's trace crossing it, two beats (beeping, if sound is
 * on), then the long flat tone, and FLATLINED with their name. A tap ends it early. Holding
 * still for people who turn motion off: just the flat line and the words.
 */
function Flatline({ handle, onDone }: { handle: string; onDone: () => void }) {
    // Once, however often the page redraws underneath (it does, as the save lands)
    const done = useRef(onDone);
    done.current = onDone;
    useEffect(() => {
        const onDone = () => done.current();
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const timers = still
            ? [setTimeout(onDone, 1500)]
            : [...BEATS.map((at) => setTimeout(() => play('beep'), at * TRACE)), setTimeout(() => play('flatline'), FLAT_AT * TRACE), setTimeout(onDone, HOLD)];
        return () => timers.forEach(clearTimeout);
    }, []);
    return createPortal(
        <div className="flatline fixed inset-0 z-[60] grid cursor-pointer place-items-center bg-background/90" onClick={onDone} role="status" aria-label={`${handle} flatlined`}>
            <div className="w-[min(40rem,90vw)]">
                <svg viewBox="0 0 600 120" className="flatline-trace w-full overflow-visible" aria-hidden>
                    <path
                        pathLength={1}
                        d="M0 60 H120 L128 52 L136 60 L142 60 L150 10 L160 110 L168 60 L176 60 L186 48 L196 60 H275 L283 52 L291 60 L297 60 L305 10 L315 110 L323 60 L331 60 L341 48 L351 60 H600"
                    />
                </svg>
                <p className="flatline-words mt-6 text-center font-display text-3xl font-bold tracking-[0.3em] text-destructive">FLATLINED</p>
                <p className="flatline-words mt-1 text-center text-sm tracking-widest text-muted-foreground uppercase">{handle}</p>
            </div>
        </div>,
        document.body,
    );
}

/** Picks retired or flatlined (or just flatlined, with `only`), with an obituary for the dead. */
/** `editing`: changing the obituary of someone already flatlined, which loses nothing, so the button isn't red. */
function RetireDialog({ runner, only, label, onSave, busy, editing }: { runner: RunnerView; only?: 'dead'; label: string; onSave: (body: RetireInput) => void; busy: boolean; editing?: boolean }) {
    const [open, setOpen] = useState(false);
    const [status, setStatus] = useState<'retired' | 'dead'>(only ?? 'retired');
    const [obituary, setObituary] = useState(runner.obituary ?? '');

    const submit = () => {
        onSave(status === 'dead' ? { status, obituary: obituary.trim() || null } : { status });
        setOpen(false);
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(o) => {
                setOpen(o);
                if (o) {
                    setStatus(only ?? 'retired');
                    setObituary(runner.obituary ?? '');
                }
            }}
        >
            <DialogTrigger asChild>
                <Button variant={editing ? 'outline' : 'danger'} size="action">
                    {label}
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
                <DialogTitle>{runner.status === 'dead' ? `${runner.handle}'s obituary` : `${status === 'dead' ? 'Flatline' : 'Retire'} ${runner.handle}?`}</DialogTitle>
                <DialogDescription>
                    {runner.status === 'active'
                        ? "They're taken off any live gigs and move to the Retired tab. Finished gigs keep the record."
                        : runner.status === 'retired'
                          ? 'Flatlined is for good. Their obituary shows on their profile.'
                          : 'Shown on their profile.'}
                </DialogDescription>

                {!only && (
                    <div className="mt-4 grid grid-cols-2 gap-2">
                        <Choice active={status === 'retired'} onClick={() => setStatus('retired')} title="Retired" hint="hung up their gear. can come back." />
                        <Choice active={status === 'dead'} onClick={() => setStatus('dead')} title="Flatlined" hint="dead. gone for good." danger />
                    </div>
                )}

                {status === 'dead' && (
                    <div className="mt-4 space-y-1">
                        <Label>Obituary</Label>
                        <MarkdownEditor value={obituary} onChange={setObituary} max={4000} />
                        {runner.status !== 'dead' && (
                            <p className="pt-2 text-xs text-muted-foreground">
                                flatlining reads their will, if they bank: the money in the accounts they hold alone goes out as it says, they come off shared ones, and it's read out on their profile. money that goes out stays out, even if an admin brings them back.
                            </p>
                        )}
                    </div>
                )}

                <div className="mt-6 flex justify-end gap-2">
                    <DialogClose asChild>
                        <Button variant="ghost">Back</Button>
                    </DialogClose>
                    <Button variant={status === 'dead' && runner.status !== 'dead' ? 'destructive' : 'default'} disabled={busy} onClick={submit}>
                        {runner.status === 'dead' ? 'Save' : status === 'dead' ? 'Flatline' : 'Retire'}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
