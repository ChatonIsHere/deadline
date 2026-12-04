import { type CyberwareKind, MAX_HUMANITY_LOSS, MAX_LOSS, MAX_PIECE_LOSS } from '@shared/humanity';
import type { CyberwareView, HumanityView } from '@shared/schemas';
import { Pencil, Plus } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { ConfirmButton } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { api, useAction } from '@/lib/api';

const KINDS: { value: CyberwareKind; label: string; hint: string }[] = [
    { value: 'cyberware', label: 'Cyberware', hint: '−2 maximum' },
    { value: 'borgware', label: 'Borgware', hint: '−4 maximum' },
    { value: 'free', label: 'No Humanity Loss', hint: 'medical-grade, starting Neuroport' },
];
const kindLabel = (k: CyberwareKind) => KINDS.find((x) => x.value === k)!.label;

/**
 * The chrome in a runner, and what it takes off their maximum Humanity: their starting Humanity
 * (EMP × 10) less 2 a piece, 4 for borgware, 0 for chrome with no Humanity Loss.
 */
export function CyberwareSection({ runnerId, h }: { runnerId: string; h: HumanityView }) {
    const [adding, setAdding] = useState(false);
    const [editing, setEditing] = useState<CyberwareView | null>(null);
    const url = `/api/runners/${runnerId}/cyberware`;
    const taken = h.cyberware.reduce((sum, c) => sum + c.maxLoss, 0);
    const remove = useAction((id: string) => api(`${url}/${id}`, 'DELETE'), 'taken out. the maximum is back up.');

    return (
        <section className="space-y-2 border-t border-border pt-3">
            <div className="flex items-center gap-2">
                <h3 className="font-display text-xs tracking-widest text-accent uppercase">Cyberware</h3>
                <span className="text-xs text-muted-foreground">
                    {h.base !== null && `starting ${h.base}`}
                    {taken > 0 && `, chrome −${taken}`}
                    {h.base !== null && ` → maximum ${h.max}`}
                </span>
                <Button variant="outline" size="sm" className="ml-auto" disabled={h.base === null} onClick={() => setAdding(true)}>
                    <Plus className="size-4" /> Install
                </Button>
            </div>
            {!h.cyberware.length && <p className="text-sm text-muted-foreground">no chrome listed. install it here as it goes in, or list what they already have.</p>}
            <ul className="space-y-1.5">
                {h.cyberware.map((c) => (
                    <li key={c.id} className="flex items-start gap-3 text-sm">
                        <span className="w-10 shrink-0 text-right font-display text-destructive">{c.maxLoss ? `−${c.maxLoss}` : '0'}</span>
                        <span className="min-w-0 flex-1">
                            <span className="break-words">{c.name}</span>
                            <span className="block text-xs text-muted-foreground">
                                {kindLabel(c.kind)}
                                {c.humanityLoss > 0 && ` · ${c.humanityLoss} Humanity Loss`}
                                {c.note && ` · ${c.note}`}
                            </span>
                        </span>
                        <Button variant="ghost" size="icon" className="size-7" title="Correct" aria-label={`Correct ${c.name}`} onClick={() => setEditing(c)}>
                            <Pencil className="size-3.5" />
                        </Button>
                        <ConfirmButton
                            size="sm"
                            label="Remove"
                            title={`Take out ${c.name}?`}
                            description={`its ${c.maxLoss} goes back on the maximum. the Humanity it cost doesn't come back: that's therapy.`}
                            onConfirm={() => remove.mutate(c.id)}
                        />
                    </li>
                ))}
            </ul>
            <Dialog open={adding} onOpenChange={setAdding}>
                <DialogContent>
                    <DialogTitle>Install cyberware</DialogTitle>
                    <DialogDescription className="text-sm">
                        roll its Humanity Loss (or take the fixed number at character creation) and put what you got. it comes off their Humanity, and the piece takes 2 off their maximum (4 for borgware, 0 for chrome with no Humanity Loss) while it's in.
                    </DialogDescription>
                    {adding && <PieceForm url={url} onDone={() => setAdding(false)} />}
                </DialogContent>
            </Dialog>
            <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
                <DialogContent>
                    <DialogTitle>Correct {editing?.name}</DialogTitle>
                    <DialogDescription className="text-sm">what it is and what it takes off the maximum. the Humanity Loss it cost stays taken: record a change for that.</DialogDescription>
                    {editing && <PieceForm url={url} piece={editing} onDone={() => setEditing(null)} />}
                </DialogContent>
            </Dialog>
        </section>
    );
}

/** A piece going in, or a correction to one listed. */
function PieceForm({ url, piece, onDone }: { url: string; piece?: CyberwareView; onDone: () => void }) {
    const [name, setName] = useState(piece?.name ?? '');
    const [kind, setKind] = useState<CyberwareKind>(piece?.kind ?? 'cyberware');
    const [maxLoss, setMaxLoss] = useState(String(piece?.maxLoss ?? MAX_LOSS.cyberware));
    const [loss, setLoss] = useState('');
    const [counted, setCounted] = useState(false);
    const [note, setNote] = useState(piece?.note ?? '');
    const whole = (s: string, max: number) => s !== '' && Number.isInteger(Number(s)) && Number(s) >= 0 && Number(s) <= max;
    const valid = !!name.trim() && whole(maxLoss, MAX_PIECE_LOSS) && (piece || whole(loss, MAX_HUMANITY_LOSS));
    const save = useAction(
        () =>
            piece
                ? api(`${url}/${piece.id}`, 'PATCH', { name: name.trim(), kind, maxLoss: Number(maxLoss), note: note.trim() })
                : api(url, 'POST', { name: name.trim(), kind, maxLoss: Number(maxLoss), humanityLoss: Number(loss), counted, note: note.trim() }),
        piece ? 'corrected.' : counted ? 'listed.' : 'installed.',
        onDone,
    );
    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (valid) save.mutate();
    };
    return (
        <form onSubmit={submit} className="mt-4 space-y-3">
            <div>
                <Label htmlFor="ware-name">What</Label>
                <Input id="ware-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Mantis Blades" autoFocus />
            </div>
            <div className="flex flex-wrap items-end gap-2">
                <div className="min-w-48 flex-1">
                    <Label htmlFor="ware-kind">Kind</Label>
                    <Select
                        id="ware-kind"
                        value={kind}
                        onChange={(k) => {
                            setKind(k as CyberwareKind);
                            setMaxLoss(String(MAX_LOSS[k as CyberwareKind]));
                        }}
                        options={KINDS}
                    />
                </div>
                <div className="w-28">
                    <Label htmlFor="ware-max" help="2 a piece, 4 for borgware, 0 with no Humanity Loss. change it for odd ones: an Omega linear frame is 8.">
                        Off maximum
                    </Label>
                    <Input id="ware-max" type="number" inputMode="numeric" min={0} max={MAX_PIECE_LOSS} value={maxLoss} onChange={(e) => setMaxLoss(e.target.value)} />
                </div>
                {!piece && (
                    <div className="w-28">
                        <Label htmlFor="ware-loss" help="what you rolled for its Humanity Loss, or the fixed number at character creation.">
                            Humanity Loss
                        </Label>
                        <Input id="ware-loss" type="number" inputMode="numeric" min={0} max={MAX_HUMANITY_LOSS} value={loss} onChange={(e) => setLoss(e.target.value)} placeholder="7" />
                    </div>
                )}
            </div>
            {!piece && (
                <label className="flex items-start gap-2 text-sm">
                    <input type="checkbox" checked={counted} onChange={(e) => setCounted(e.target.checked)} className="mt-1 accent-primary" />
                    <span>
                        already in, and its Humanity Loss is already counted in their Humanity
                        <span className="block text-xs text-muted-foreground">for chrome they had before you started tracking it here: only the maximum changes.</span>
                    </span>
                </label>
            )}
            <div>
                <Label htmlFor="ware-note">Note</Label>
                <Input id="ware-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Left arm, from Vik's clinic" />
            </div>
            <div className="flex justify-end">
                <Button type="submit" disabled={!valid || save.isPending}>
                    {piece ? 'Save' : counted ? 'List it' : 'Install'}
                </Button>
            </div>
        </form>
    );
}
