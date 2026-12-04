import { CYBERWARE_MAX_LOSS, MAX_HUMANITY_LOSS } from '@shared/humanity';
import type { HumanityView } from '@shared/schemas';
import { type FormEvent, useState } from 'react';
import { ConfirmButton } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { api, useAction } from '@/lib/api';

/**
 * How many pieces of cyberware a runner has (the character sheet has the list), each 2 off their
 * maximum Humanity. Install takes the Humanity Loss rolled; Remove puts the 2 back.
 */
export function CyberwareSection({ runnerId, h }: { runnerId: string; h: HumanityView }) {
    const [installing, setInstalling] = useState(false);
    const url = `/api/runners/${runnerId}/cyberware`;
    const remove = useAction(() => api(`${url}/remove`, 'POST', {}), `taken out: ${CYBERWARE_MAX_LOSS} back on the maximum.`);
    const n = h.cyberware;

    return (
        <section className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
            <p className="min-w-0 flex-1 text-sm">
                <span className="font-display text-xs tracking-widest text-accent uppercase">Cyberware</span>{' '}
                {n ? `${n} piece${n === 1 ? '' : 's'}, −${n * CYBERWARE_MAX_LOSS} maximum` : 'none counted'}
                {h.base !== null && <span className="text-muted-foreground"> · starting {h.base}</span>}
            </p>
            <Button variant="outline" size="sm" onClick={() => setInstalling(true)}>
                Install
            </Button>
            {n > 0 && (
                <ConfirmButton
                    size="sm"
                    label="Remove"
                    title="Take a piece out?"
                    description={`${CYBERWARE_MAX_LOSS} goes back on the maximum. the Humanity it cost doesn't come back: that's therapy.`}
                    onConfirm={() => remove.mutate()}
                />
            )}
            <Dialog open={installing} onOpenChange={setInstalling}>
                <DialogContent>
                    <DialogTitle>Install cyberware</DialogTitle>
                    <DialogDescription className="text-sm">
                        roll its Humanity Loss and put what you got. it comes off their Humanity, and the piece takes {CYBERWARE_MAX_LOSS} off their maximum while it's in. chrome with no Humanity Loss (medical-grade, a starting Neuroport) doesn't count: don't add it.
                    </DialogDescription>
                    {installing && <InstallForm url={url} onDone={() => setInstalling(false)} />}
                </DialogContent>
            </Dialog>
        </section>
    );
}

function InstallForm({ url, onDone }: { url: string; onDone: () => void }) {
    const [loss, setLoss] = useState('');
    const [note, setNote] = useState('');
    const n = Number(loss);
    const valid = loss !== '' && Number.isInteger(n) && n >= 0 && n <= MAX_HUMANITY_LOSS;
    const save = useAction(() => api(url, 'POST', { humanityLoss: n, note: note.trim() }), 'installed.', onDone);
    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (valid) save.mutate();
    };
    return (
        <form onSubmit={submit} className="mt-4 space-y-3">
            <div className="flex flex-wrap items-end gap-2">
                <div className="w-28">
                    <Label htmlFor="ware-loss">Humanity Loss</Label>
                    <Input id="ware-loss" type="number" inputMode="numeric" min={0} max={MAX_HUMANITY_LOSS} value={loss} onChange={(e) => setLoss(e.target.value)} placeholder="7" autoFocus />
                </div>
                <div className="min-w-48 flex-1">
                    <Label htmlFor="ware-note">What (optional)</Label>
                    <Input id="ware-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Mantis Blades" />
                </div>
            </div>
            <div className="flex justify-end">
                <Button type="submit" disabled={!valid || save.isPending}>
                    Install
                </Button>
            </div>
        </form>
    );
}
