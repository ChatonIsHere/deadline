import { MAX_SPACES, SPACE_KINDS, type SpaceKind } from '@shared/parking';
import { MAX_PROPERTY_PRICE, PARKING_ACCESS, type ParkingAccess, ROOM_PURPOSES, type TemplateParking } from '@shared/properties';
import { X } from 'lucide-react';
import { useState } from 'react';
import { Say } from '@/components/common';
import { Button } from '@/components/ui/button';
import { CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';

// The boxes for a property's rooms, parking and numbers: on a template, and on a place someone has.

export const PURPOSES = Object.entries(ROOM_PURPOSES).map(([key, label]) => ({ key, label, kind: '' }));
export const optionsOf = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }));
export const SPACES = Object.entries(SPACE_KINDS).map(([value, k]) => ({ value, label: k.label }));

export function Tick({ checked, onChange, children }: { checked: boolean; onChange: (on: boolean) => void; children: string }) {
    return (
        <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
            {children}
        </label>
    );
}

/** An amount of eb, or none: an empty box says what that means */
export function Cost({ id, label, none, value, onChange }: { id: string; label: string; none: string; value: number | null; onChange: (value: number | null) => void }) {
    return (
        <div>
            <Label htmlFor={id}>{label}</Label>
            <Input id={id} type="number" min={0} max={MAX_PROPERTY_PRICE} step={500} after="eb" placeholder={none} value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))} />
        </div>
    );
}

export function Whole({ id, label, min, max, value, onChange }: { id: string; label: string; min: number; max: number; value: number; onChange: (value: number) => void }) {
    // Typed as text, so the box can be empty (or a lone minus) on the way to a number
    const [text, setText] = useState(String(value));
    return (
        <div>
            <Label htmlFor={id}>{label}</Label>
            <Input
                id={id}
                type="number"
                min={min}
                max={max}
                value={text}
                onChange={(e) => {
                    setText(e.target.value);
                    if (e.target.value !== '') onChange(Number(e.target.value));
                }}
                onBlur={() => setText(String(value))}
            />
        </div>
    );
}

export const without = <T,>(list: T[], i: number) => list.filter((_, n) => n !== i);
export const patched = <T,>(list: T[], i: number, patch: Partial<T>) => list.map((x, n) => (n === i ? { ...x, ...patch } : x));

export function Note({ id, value, placeholder, onChange }: { id: string; value: string; placeholder: string; onChange: (note: string) => void }) {
    return (
        <div className="min-w-40 flex-1">
            <Label htmlFor={id}>Note</Label>
            <Input id={id} value={value} maxLength={200} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
        </div>
    );
}

export const TakeOut = ({ label, onClick }: { label: string; onClick: () => void }) => (
    <Button type="button" variant="ghost" size="icon" className="mb-0.5" title="Take it out" aria-label={label} onClick={onClick}>
        <X className="size-4" />
    </Button>
);

/** Its parking: how many spaces, what fits in them and whose they are */
export function Parking({ id, parking, onChange }: { id: string; parking: TemplateParking[]; onChange: (parking: TemplateParking[]) => void }) {
    return (
        <section className="space-y-3">
            <CardTitle
                help="private: the place's own garage or lot. shared building: a garage the neighbours use too. street: nobody's, so it isn't counted."
                actions={
                    <Button type="button" variant="outline" size="sm" disabled={parking.length >= 20} onClick={() => onChange([...parking, { kind: 'any', access: 'private', count: 1, note: '' }])}>
                        Add parking
                    </Button>
                }
            >
                Parking
            </CardTitle>
            {!parking.length && <Say>no parking.</Say>}
            <ul className="space-y-3">
                {parking.map((p, i) => (
                    <li key={`${parking.length}:${i}`} className="grid gap-2 border-t border-border pt-3 md:grid-cols-2">
                        <div>
                            <Label htmlFor={`space-kind-${id}-${i}`}>What fits</Label>
                            <Select id={`space-kind-${id}-${i}`} value={p.kind} onChange={(kind) => onChange(patched(parking, i, { kind: kind as SpaceKind }))} options={SPACES} />
                        </div>
                        <div>
                            <Label htmlFor={`space-access-${id}-${i}`}>Whose it is</Label>
                            <Select id={`space-access-${id}-${i}`} value={p.access} onChange={(access) => onChange(patched(parking, i, { access: access as ParkingAccess }))} options={optionsOf(PARKING_ACCESS)} />
                        </div>
                        <div className="flex flex-wrap items-end gap-2 md:col-span-2">
                            <div className="w-28">
                                <Whole id={`space-count-${id}-${i}`} label="Spaces" min={1} max={MAX_SPACES} value={p.count} onChange={(count) => onChange(patched(parking, i, { count }))} />
                            </div>
                            <Note id={`space-note-${id}-${i}`} value={p.note} placeholder="e.g. roof pad" onChange={(note) => onChange(patched(parking, i, { note }))} />
                            <TakeOut label="Take out the parking" onClick={() => onChange(without(parking, i))} />
                        </div>
                    </li>
                ))}
            </ul>
        </section>
    );
}
