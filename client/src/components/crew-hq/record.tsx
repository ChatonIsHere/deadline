import { canManageCrew } from '@shared/permissions';
import { CUSTOM_LIVING, LIVING, periodName } from '@shared/downtime';
import type { CrewHqView, CrewView } from '@shared/schemas';
import { TriangleAlert } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { ConfirmButton, Say } from '@/components/common';
import { UploadButton } from '@/components/upload-button';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { api, artPreviewUrl, useAction, useUser } from '@/lib/api';
import { useTimeZone } from '@/lib/time';

export const eb = (n: number) => `${n.toLocaleString('en-GB')}eb`;

/** The big red warning while this Night City month's rent isn't marked paid. */
export function RentWarning({ crew, hq }: { crew: CrewView; hq: CrewHqView }) {
    const me = useUser();
    const pay = useAction(() => api(`/api/crews/${crew.id}/hq/rent`, 'POST'), 'rent marked paid.');
    if (hq.rentPaid) return null;
    return (
        <div role="alert" className="cut flex flex-wrap items-center gap-x-4 gap-y-2 bg-destructive px-5 py-4 text-destructive-foreground [--cut:14px]">
            <TriangleAlert className="size-8 shrink-0" />
            <div className="min-w-0 flex-1">
                <p className="font-display text-xl tracking-wider uppercase">Rent due: {eb(hq.rent.due)}</p>
                <p className="text-sm">{periodName(hq.rentMonth)}'s rent on the HQ isn't paid. Pay up before the landlord sends someone round.</p>
            </div>
            {canManageCrew(me, crew) && (
                <ConfirmButton
                    variant="outline"
                    label="Mark paid"
                    title={`Pay ${periodName(hq.rentMonth)}'s rent?`}
                    description={`Marks ${eb(hq.rent.due)} paid for ${periodName(hq.rentMonth)}. The board doesn't move the eddies: take them off whoever paid.`}
                    onConfirm={() => pay.mutate()}
                    className="text-foreground"
                />
            )}
        </div>
    );
}

/** The HQ's record sheet: picture, name, where, what it is, rent and beds. Founders edit it. */
export function HqRecord({ crew, hq }: { crew: CrewView; hq: CrewHqView }) {
    const me = useUser();
    const [editing, setEditing] = useState(false);
    const place = LIVING.find((l) => l.key === hq.living);
    const canEdit = canManageCrew(me, crew);

    if (editing) return <EditRecord crew={crew} hq={hq} onDone={() => setEditing(false)} />;
    return (
        <Card className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
                <CardTitle help="the crew's headquarters, from No Place Like Home. founders set it up and buy Improvements with HQ IP.">{hq.name || `${crew.name} HQ`}</CardTitle>
                {canEdit && (
                    <Button variant="outline" size="sm" className="ml-auto" onClick={() => setEditing(true)}>
                        Edit
                    </Button>
                )}
            </div>
            {hq.imageId ? (
                <img src={artPreviewUrl(hq.imageId)} alt="" className="cut aspect-video w-full object-cover [--cut:14px]" />
            ) : (
                <div className="cut grid aspect-video w-full place-items-center bg-muted text-sm text-muted-foreground [--cut:14px]">{canEdit ? 'Edit to add a picture of the HQ.' : 'No picture yet.'}</div>
            )}
            {hq.location && <p className="text-sm text-muted-foreground">{hq.location}</p>}
            {hq.description && <p className="text-sm whitespace-pre-line">{hq.description}</p>}
            <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                <Fact label="Place">{hq.living === CUSTOM_LIVING ? 'Its own' : (place?.label ?? 'Not set')}</Fact>
                <Fact label="Rent">
                    {hq.rent.due !== hq.rent.base ? (
                        <>
                            {eb(hq.rent.due)} <s className="text-muted-foreground">{eb(hq.rent.base)}</s>
                        </>
                    ) : (
                        eb(hq.rent.due)
                    )}
                </Fact>
                <Fact label="Beds">{hq.beds ?? '—'}</Fact>
                <Fact label="Parking">{hq.parking ?? '—'}</Fact>
            </dl>
            {!hq.living && <Say>{canEdit ? 'pick where the HQ is to set its rent and beds.' : "the founders haven't said where the HQ is yet."}</Say>}
        </Card>
    );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div>
            <dt className="text-xs tracking-wider text-muted-foreground uppercase">{label}</dt>
            <dd className="font-display text-primary">{children}</dd>
        </div>
    );
}

function EditRecord({ crew, hq, onDone }: { crew: CrewView; hq: CrewHqView; onDone: () => void }) {
    const [form, setForm] = useState({
        name: hq.name,
        location: hq.location,
        description: hq.description,
        living: hq.living ?? '',
        customRent: String(hq.customRent ?? ''),
        customBeds: String(hq.customBeds ?? ''),
        imageId: hq.imageId,
    });
    const set = (patch: Partial<typeof form>) => setForm({ ...form, ...patch });
    const save = useAction(
        () =>
            api(`/api/crews/${crew.id}/hq`, 'PATCH', {
                ...form,
                living: form.living || null,
                customRent: form.living === CUSTOM_LIVING ? Number(form.customRent) || 0 : null,
                customBeds: form.living === CUSTOM_LIVING && form.customBeds ? Number(form.customBeds) : null,
            }),
        'HQ saved.',
        onDone,
    );
    const submit = (e: FormEvent) => {
        e.preventDefault();
        save.mutate();
    };

    return (
        <Card>
            <CardTitle>Edit the HQ</CardTitle>
            <form onSubmit={submit} className="space-y-3">
                <div>
                    <Label>Picture</Label>
                    {form.imageId && <img src={artPreviewUrl(form.imageId)} alt="" className="cut mb-2 aspect-video w-full object-cover [--cut:14px]" />}
                    <div className="flex gap-2">
                        <UploadButton options={{ kind: 'art' }} onUploaded={([imageId]) => set({ imageId })} />
                        {form.imageId && (
                            <Button type="button" variant="ghost" size="sm" onClick={() => set({ imageId: null })}>
                                Remove
                            </Button>
                        )}
                    </div>
                </div>
                <div>
                    <Label htmlFor="hq-name">Name</Label>
                    <Input id="hq-name" value={form.name} onChange={(e) => set({ name: e.target.value })} maxLength={80} placeholder={`${crew.name} HQ`} />
                </div>
                <div>
                    <Label htmlFor="hq-location">Location</Label>
                    <Input id="hq-location" value={form.location} onChange={(e) => set({ location: e.target.value })} maxLength={120} placeholder="e.g. Santo Domingo, a garage on Woodchipper's block" />
                </div>
                <div>
                    <Label htmlFor="hq-description">Description</Label>
                    <Textarea id="hq-description" rows={4} value={form.description} onChange={(e) => set({ description: e.target.value })} maxLength={2000} />
                </div>
                <div>
                    <Label help="sets the HQ's rent, beds and parking from the living table. Rent Reduction makes the rent one category cheaper; the place itself stays the same.">Place</Label>
                    <Select
                        value={form.living}
                        onChange={(living) => set({ living })}
                        placeholder="Pick a place..."
                        options={[
                            ...LIVING.filter((l) => l.rent > 0).map((l) => ({ value: l.key, label: l.label, hint: `${eb(l.rent)}/mo` })),
                            { value: CUSTOM_LIVING, label: 'Its own rent and beds' },
                        ]}
                    />
                </div>
                {form.living === CUSTOM_LIVING && (
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <Label htmlFor="hq-rent">Rent a month (eb)</Label>
                            <Input id="hq-rent" type="number" min={0} value={form.customRent} onChange={(e) => set({ customRent: e.target.value })} />
                        </div>
                        <div>
                            <Label htmlFor="hq-beds">Beds</Label>
                            <Input id="hq-beds" type="number" min={0} max={50} value={form.customBeds} onChange={(e) => set({ customBeds: e.target.value })} />
                        </div>
                    </div>
                )}
                <div className="flex justify-end gap-2">
                    <Button type="button" variant="ghost" onClick={onDone}>
                        Cancel
                    </Button>
                    <Button type="submit" disabled={save.isPending}>
                        Save
                    </Button>
                </div>
            </form>
        </Card>
    );
}

/** Rent paid month by month. */
export function RentCard({ hq }: { hq: CrewHqView }) {
    const tz = useTimeZone();
    return (
        <Card className="space-y-3">
            <CardTitle help="a founder marks each Night City month's rent paid. founders get a DM at noon on the 1st when it's due.">Rent</CardTitle>
            <p className="flex items-baseline gap-2">
                <span className="font-display text-3xl leading-none text-primary">{eb(hq.rent.due)}</span>
                <span className="text-xs text-muted-foreground uppercase">a month</span>
            </p>
            {hq.payments.length ? (
                <ul className="space-y-1 text-sm">
                    {hq.payments.map((p) => (
                        <li key={p.period} className="flex gap-3">
                            <span className="w-24 shrink-0 font-display">{periodName(p.period)} {p.period.slice(0, 4)}</span>
                            <span>{eb(p.amount)}</span>
                            <span className="ml-auto text-xs text-muted-foreground">{[p.by, new Date(p.at).toLocaleDateString('en-GB', { timeZone: tz })].filter(Boolean).join(' · ')}</span>
                        </li>
                    ))}
                </ul>
            ) : (
                <Say>no rent paid yet.</Say>
            )}
        </Card>
    );
}
