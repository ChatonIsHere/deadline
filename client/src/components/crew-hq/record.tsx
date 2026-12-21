import { canManageCrew } from '@shared/permissions';
import { CUSTOM_LIMITS, CUSTOM_LIVING, nextPeriod, periodName } from '@shared/downtime';
import { bedsEntered, HQ_LISTINGS, HQ_PLACES, type HqLocation, MAX_HQ_BEDS, parkingEntered, placeOf, roomPlace } from '@shared/hq';
import { type CrewAccountView, type CrewHqView, type CrewRentShareView, type CrewView, MAX_BANK_AMOUNT, MAX_FUND_DONATION, MAX_GOAL, MAX_RENT_SHARES, MAX_ROOM_NAME, MAX_SPLITS, type RentShareMode, type RunnerCard } from '@shared/schemas';
import { LIVING } from '@shared/downtime';
import { splitGigPay } from '@shared/pay';
import { ArrowDown, ArrowUp, TriangleAlert, X } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Alert, ConfirmButton, ConfirmDialog, Eb, FieldError, Help, Money, Say, Stat } from '@/components/common';
import { Goal, ShareStanding } from '@/components/goal';
import { ACCOUNT_COLOURS, colourFill, Swatch } from '@/components/pay-split';
import { Toggle } from '@/components/notifications';
import { UploadButton } from '@/components/upload-button';
import { MentionBox, MentionText } from '@/components/mentions';
import { Button } from '@/components/ui/button';
import { CrewMoneyChart } from '@/components/money-chart';
import { Card, CardTitle, headingClass, overlineClass } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { SteadyPanels, SteadyTabsContent, Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api, artPreviewUrl, useAction, useBankChoices, useUser } from '@/lib/api';
import { shareDues } from '@/lib/rent-shares';
import { formatDay, useTimeZone } from '@/lib/time';
import { cn } from '@/lib/utils';
import { useUnsavedChanges } from '@/lib/unsaved';

export const eb = (n: number) => `${n.toLocaleString('en-GB')}eb`;

/** The big red warning while this Night City month's rent isn't marked paid. */
export function RentWarning({ crew, hq }: { crew: CrewView; hq: CrewHqView }) {
    const me = useUser();
    const pay = useAction((crewAccountId: string) => api(`/api/crews/${crew.id}/hq/rent`, 'POST', { crewAccountId }), 'rent paid.');
    const mark = useAction(() => api(`/api/crews/${crew.id}/hq/rent`, 'POST', {}), 'rent marked paid.');
    const founder = canManageCrew(me, crew);
    // Accounts the player's founder runners in the crew hold, that cover the rent
    const founders = new Set(crew.members.filter((m) => m.ownerId === me.id && m.status === 'active' && m.rank === crew.ranks[0]).map((m) => m.id));
    const { data: choices } = useBankChoices(founder && !hq.rentPaid);
    const accounts = (choices ?? []).filter((a) => founders.has(a.runnerId) && a.balance >= hq.rent.due);
    const fromAccount = useAction((accountId: string) => api(`/api/crews/${crew.id}/hq/rent`, 'POST', { accountId }), 'rent paid from your account.');
    if (hq.rentPaid) return null;
    // The crew's accounts that cover it, the one rent comes out of first
    const covering = hq.accounts.filter((a) => a.balance >= hq.rent.due).sort((a, b) => Number(b.bills) - Number(a.bills));
    const bills = hq.accounts.find((a) => a.bills) ?? (founder ? hq.accounts[0] : undefined);
    return (
        <Alert
            className="px-5 py-4 [--cut:14px]"
            icon={<TriangleAlert className="size-8 shrink-0" />}
            action={
                founder && (
                    <>
                        {accounts.map((a) => (
                            <ConfirmButton
                                key={a.id}
                                variant="outline"
                                label={`Pay from your ${a.name}`}
                                title={`Pay ${periodName(hq.rentMonth)}'s rent from ${a.name}?`}
                                description={`${eb(hq.rent.due)} comes out of ${crew.members.find((m) => m.id === a.runnerId)?.handle ?? 'your'}'s ${a.name} account, leaving ${eb(a.balance - hq.rent.due)}.`}
                                onConfirm={() => fromAccount.mutate(a.id)}
                                className="text-foreground"
                            />
                        ))}
                        {covering.map((a) => (
                            <ConfirmButton
                                key={a.id}
                                variant="outline"
                                label={`Pay from ${a.name}`}
                                title={`Pay ${periodName(hq.rentMonth)}'s rent from ${a.name}?`}
                                description={`${eb(hq.rent.due)} comes out of the crew's ${a.name}, leaving ${eb(a.balance - hq.rent.due)}.`}
                                onConfirm={() => pay.mutate(a.id)}
                                className="text-foreground"
                            />
                        ))}
                        <ConfirmButton
                            variant="outline"
                            label="Mark paid"
                            title={`Pay ${periodName(hq.rentMonth)}'s rent?`}
                            description={`Marks ${eb(hq.rent.due)} paid for ${periodName(hq.rentMonth)}, paid some other way than the crew's accounts.`}
                            onConfirm={() => mark.mutate()}
                            className="text-foreground"
                        />
                    </>
                )
            }
        >
            <p className="font-display text-xl tracking-wider uppercase">Rent due: <Eb amount={hq.rent.due} /></p>
            <p>
                {periodName(hq.rentMonth)}'s isn't paid.{bills && ` ${bills.name} has ${eb(bills.balance)}.`}
            </p>
        </Alert>
    );
}

/** The HQ's record sheet: picture, name, where, what it is, rent and beds. Founders edit it. */
export function HqRecord({ crew, hq }: { crew: CrewView; hq: CrewHqView }) {
    const me = useUser();
    const [editing, setEditing] = useState(false);
    const place = placeOf(hq);
    const canEdit = canManageCrew(me, crew);

    return (
        <Card className="space-y-4">
            {/* In a window, so the page doesn't change shape around it */}
            <Dialog open={editing} onOpenChange={setEditing}>
                <DialogContent className="max-w-2xl" aria-describedby={undefined}>
                    <DialogTitle>Edit the HQ</DialogTitle>
                    {editing && <EditRecord crew={crew} hq={hq} onDone={() => setEditing(false)} />}
                </DialogContent>
            </Dialog>
            <CardTitle
                help="the crew's headquarters, from No Place Like Home. founders set it up and buy Improvements with HQ IP."
                actions={
                    canEdit && (
                        <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                            Edit
                        </Button>
                    )
                }
            >
                {hq.name || `${crew.name} HQ`}
            </CardTitle>
            {hq.imageId ? (
                <img src={artPreviewUrl(hq.imageId)} alt="" className="cut aspect-video w-full object-cover [--cut:14px]" />
            ) : (
                <div className="cut grid aspect-video w-full place-items-center bg-muted px-4 text-center [--cut:14px]">
                    <Say>no picture yet.</Say>
                </div>
            )}
            {hq.location && <p className="text-sm text-muted-foreground">{hq.location}</p>}
            {hq.description && <MentionText text={hq.description} />}
            <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                <Fact label="Place">{hq.living === CUSTOM_LIVING ? 'Its own' : (place?.label ?? 'Not set')}</Fact>
                <Fact label="Rent">
                    {hq.rent.due !== hq.rent.base ? (
                        <>
                            <Eb amount={hq.rent.due} /> <s className="text-muted-foreground"><Eb amount={hq.rent.base} /></s>
                        </>
                    ) : (
                        <Eb amount={hq.rent.due} />
                    )}
                    {hq.rent.discount > 0 && <span className="block text-xs text-muted-foreground">{hq.rent.discount}% off from the admins</span>}
                    {hq.rentFrom && hq.rentFrom > hq.rentMonth && <span className="block text-xs text-muted-foreground">from {periodName(hq.rentFrom)}</span>}
                </Fact>
                <Fact label="Beds">{hq.beds ?? '—'}</Fact>
                <Fact label="Parking">{hq.parking ?? '—'}</Fact>
            </dl>
            <NextRent crew={crew} hq={hq} />
            <Listing place={place} />
            {!hq.living && <Say>no place picked yet.</Say>}
        </Card>
    );
}

/**
 * Whether the rent account covers the next rent, on the 1st it comes out. Only once this month's
 * is paid (until then RentWarning says it), and only to those who see the rent account. Red in
 * the last three days before it comes out.
 */
function NextRent({ crew, hq }: { crew: CrewView; hq: CrewHqView }) {
    const me = useUser();
    const bills = hq.accounts.find((a) => a.bills) ?? (canManageCrew(me, crew) ? hq.accounts[0] : undefined);
    const due = hq.rent.due;
    if (!hq.rentPaid || due <= 0 || !bills) return null;
    const period = hq.rentFrom && hq.rentFrom > hq.rentMonth ? hq.rentFrom : nextPeriod(hq.rentMonth);
    const [year, month] = period.split('-').map(Number);
    const soon = new Date(year, month - 1, 1, 12).getTime() - Date.now() < 3 * 86_400_000;
    const covered = bills.balance >= due;
    const when = `1 ${periodName(period)}`;
    return (
        <p className={cn('text-sm', !covered && soon ? 'text-destructive' : 'text-muted-foreground')}>
            {covered ? `${bills.name} covers the ${eb(due)} rent that comes out on ${when}.` : `${bills.name} needs ${eb(due - bills.balance)} more before the ${eb(due)} rent comes out on ${when}.`}
        </p>
    );
}

const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(5 - n);

/** A listed property's line, HQ potential and what's there. */
function Listing({ place }: { place: HqLocation | null }) {
    if (!place?.features) return null;
    return (
        <div className="cut space-y-2 bg-muted px-4 py-3 text-sm [--cut:8px]">
            <p className="flex flex-wrap items-baseline gap-x-3">
                <span className={headingClass}>HQ potential</span>
                <span className="text-primary" aria-label={`${place.stars} out of 5`}>
                    {stars(place.stars ?? 0)}
                </span>
                <span className="ml-auto text-xs text-muted-foreground"><Eb amount={place.price} /> to buy</span>
            </p>
            {place.blurb && <p className="text-muted-foreground italic">{place.blurb}</p>}
            <ul className="flex flex-wrap gap-x-4 gap-y-1">
                {place.features.map((f) => (
                    <li key={f}>· {f}</li>
                ))}
            </ul>
        </div>
    );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div>
            <dt className={overlineClass}>{label}</dt>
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
        // A listed property shows its own parking, and an open building no beds, until the founders change them
        customBeds: String(hq.customBeds ?? (bedsEntered(hq.living) ? (placeOf(hq)?.beds ?? '') : '')),
        customParking: String(hq.customParking ?? (parkingEntered(hq.living) ? (placeOf(hq)?.parking ?? '') : '')),
        imageId: hq.imageId,
    });
    // Picking a listed property fills in its parking (and an open building its beds, none), to change if they're different
    const pickPlace = (living: string) => {
        const place = placeOf({ living });
        set(place?.entered ? { living, customBeds: String(place.beds ?? ''), customParking: String(place.parking ?? '') } : { living });
    };
    const set = (patch: Partial<typeof form>) => setForm({ ...form, ...patch });
    const save = useAction(
        () =>
            api(`/api/crews/${crew.id}/hq`, 'PATCH', {
                ...form,
                living: form.living || null,
                customRent: form.living === CUSTOM_LIVING ? Number(form.customRent) || 0 : null,
                customBeds: bedsEntered(form.living) && form.customBeds ? Number(form.customBeds) : null,
                customParking: parkingEntered(form.living) && form.customParking ? Number(form.customParking) : null,
            }),
        'HQ saved.',
        onDone,
    );
    const submit = (e: FormEvent) => {
        e.preventDefault();
        save.mutate();
    };

    return (
        <form onSubmit={submit} className="mt-4 space-y-3">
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
                <MentionBox id="hq-description" rows={4} value={form.description} onChange={(description) => set({ description })} maxLength={2000} />
            </div>
            <div>
                <Label help="sets the HQ's rent, beds and parking: a place on the living table, or a listed property. an open building (the Industrial Unit, Abandoned Motel or Abandoned Factory) starts with no bedrooms, and the crew builds as many as it wants. Rent Reduction makes the rent one category cheaper; the place itself stays the same.">Place</Label>
                <Select
                    aria-label="Place"
                    value={form.living}
                    onChange={pickPlace}
                    placeholder="Pick a place..."
                    options={[
                        ...HQ_PLACES.map((l) => ({
                            value: l.key,
                            label: l.label,
                            hint: `${HQ_LISTINGS.includes(l) ? 'listing · ' : ''}${l.open ? 'beds built' : `${l.beds ?? 0} beds`} · ${l.parking ?? 0} parking · ${eb(l.rent)}/mo${l.stars ? ` · ${'★'.repeat(l.stars)}` : ''}`,
                        })),
                        { value: CUSTOM_LIVING, label: 'Its own rent, beds and parking' },
                    ]}
                />
            </div>
            <Listing place={placeOf(form)} />
            {parkingEntered(form.living) && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {form.living === CUSTOM_LIVING && (
                        <div>
                            <Label htmlFor="hq-rent">Rent a month (eb)</Label>
                            <Input id="hq-rent" type="number" min={0} max={CUSTOM_LIMITS.rent} value={form.customRent} onChange={(e) => set({ customRent: e.target.value })} />
                        </div>
                    )}
                    {bedsEntered(form.living) && (
                        <div>
                            <Label htmlFor="hq-beds" help={form.living === CUSTOM_LIVING ? 'it sets how many Rent Reduction Upgrades it takes.' : "an open building has no bedrooms until they're built or refurbished, and any number can be. put in how many there are now. it sets how many Rent Reduction Upgrades it takes."}>
                                Beds
                            </Label>
                            <Input id="hq-beds" type="number" min={0} max={MAX_HQ_BEDS} value={form.customBeds} onChange={(e) => set({ customBeds: e.target.value })} />
                        </div>
                    )}
                    <div>
                        <Label htmlFor="hq-parking" help={form.living === CUSTOM_LIVING ? 'how many vehicles the crew can keep there. what each space is for is set on the Garage tab, under Spaces; a new number here starts that again.' : "the listing doesn't say, so this starts at a place on the living table with about the same rent (none for industrial ones). change it if yours has more or fewer: it's how many vehicles the crew can keep there. what each space is for is set on the Garage tab, under Spaces; a new number here starts that again."}>
                            Parking
                        </Label>
                        <Input id="hq-parking" type="number" min={0} max={50} value={form.customParking} onChange={(e) => set({ customParking: e.target.value })} />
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
    );
}

/** Rent paid month by month, and for founders who covers what part of it. */
export function RentCard({ crew, hq }: { crew: CrewView; hq: CrewHqView }) {
    const tz = useTimeZone();
    const me = useUser();
    const founder = canManageCrew(me, crew);
    const bills = hq.accounts.find((a) => a.bills);
    const [splitting, setSplitting] = useState(false);
    return (
        <Card className="space-y-3">
            <CardTitle help="at noon on the 1st (Night City time) the rent comes out of the crew's bills account if there's enough (nothing comes out of the others), and founders get a DM either way. otherwise the admins are told too, and a founder pays it on the HQ page, from any account.">Rent</CardTitle>
            <Stat value={<Eb amount={hq.rent.due} />} label="a month" />
            {hq.payments.length ? (
                <ul className="space-y-1 text-sm">
                    {hq.payments.map((p) => (
                        <li key={p.period} className="flex flex-wrap gap-x-3">
                            <span className="w-20 shrink-0 font-display">{periodName(p.period)} {p.period.slice(0, 4)}</span>
                            <span><Eb amount={p.amount} /></span>
                            {/* Under the month in a narrow column */}
                            <span className="ml-auto text-xs text-muted-foreground">{[p.by, formatDay(p.at, tz)].filter(Boolean).join(' · ')}</span>
                        </li>
                    ))}
                </ul>
            ) : (
                <Say>{hq.rentFrom && hq.rentFrom > hq.rentMonth ? `rent starts in ${periodName(hq.rentFrom)}.` : 'no rent paid yet.'}</Say>
            )}
            {founder && (
                <div className="space-y-2 border-t border-border pt-3">
                    <p className={cn(overlineClass, 'flex items-center justify-between gap-2')}>
                        Shares
                        <Help end>
                            {bills && !bills.primary
                                ? `split the rent between members: a percent, a fixed amount, or an even part of what the others leave. what each puts in the rent account counts as theirs, and each month's rent takes their part out of it, so extra carries over and a shortfall shows as owing. each sees their share on their bank page and can point gig pay at it. a share can be a room in the HQ: whoever it's for is offered it, and moving in makes the room where they live (the HQ's place on the living table, no rent of their own). members living elsewhere keep a plain share.`
                                : `to split the rent between members, the rent has to come out of an account of its own: open one in Manage accounts and make it the rent account, not the primary.`}
                        </Help>
                    </p>
                    {!bills || bills.primary ? (
                        <Say>the rent comes out of the primary account, so it can't be split.</Say>
                    ) : (
                        <>
                            {hq.shares.length ? (
                                <ul className="space-y-1.5 text-sm">
                                    {hq.shares.map((s) => (
                                        <li key={s.id}>
                                            <span className="flex items-baseline justify-between gap-2">
                                                <span className="truncate">{s.room ?? s.runner?.handle}</span>
                                                <Eb amount={s.due} />
                                            </span>
                                            {s.room && <span className="block text-xs text-muted-foreground">{roomWho(s)}</span>}
                                            {s.runner && <ShareStanding share={s} className="flex text-xs" />}
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <Say>no one has a share: the rent comes out of {bills.name} as one.</Say>
                            )}
                            {hq.shares[0] && hq.shares[0].owed > 0 && (
                                <p className="flex items-center gap-1.5 text-xs text-destructive">
                                    <span>
                                        <Eb amount={hq.shares[0].owed} /> owed back to {bills.name}
                                    </span>
                                    <Help>{`shares that came up short (and unassigned money below nothing) add up to ${eb(hq.shares[0].owed)}. rent went through on what ${bills.name} held, so other members' credit is covering that until it's paid in: ${bills.name} holds that much less than the credit in it. those owing were told, and so were those whose credit covers it.`}</Help>
                                </p>
                            )}
                            {(hq.shares.length > 0 || hq.unassigned !== 0) && (
                                <p className="flex items-baseline justify-between gap-2 text-xs text-muted-foreground">
                                    <span>Unassigned</span>
                                    <Eb amount={hq.unassigned} />
                                </p>
                            )}
                            <Button variant="outline" size="sm" className="w-full" onClick={() => setSplitting(true)}>
                                Split the rent and rooms
                            </Button>
                            <Dialog open={splitting} onOpenChange={setSplitting}>
                                <DialogContent className="max-w-2xl" aria-describedby={undefined}>
                                    <DialogTitle>Split the rent and rooms</DialogTitle>
                                    {splitting && <RentShares crew={crew} hq={hq} onDone={() => setSplitting(false)} />}
                                </DialogContent>
                            </Dialog>
                        </>
                    )}
                </div>
            )}
        </Card>
    );
}

/** The shares someone pays: plain ones, and rooms with a runner (not empty ones) */
const payers = (hq: CrewHqView) => hq.shares.filter((s): s is CrewRentShareView & { runner: RunnerCard } => !!s.runner);

/** Under a room on the rent card: who lives there, or who it's waiting on */
function roomWho(s: CrewRentShareView) {
    if (s.resident) return `${s.runner?.handle} lives here`;
    if (s.offeredTo) return `offered to ${s.offeredTo.handle}${s.runner ? ', paying it meanwhile' : ''}`;
    return s.runner ? `${s.runner.handle} pays it, not moved in` : 'empty';
}

/** "a, b and c" */
const listed = (parts: string[]) => (parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : (parts[0] ?? ''));

const MODE_OPTIONS: { value: RentShareMode; label: string }[] = [
    { value: 'percent', label: 'Percent' },
    { value: 'fixed', label: 'Fixed' },
    { value: 'rest', label: 'Split the rest' },
];

interface ShareRowState {
    /** A share or room that's there already */
    id?: string;
    /** A room's name; null for a plain share */
    room: string | null;
    /** Who pays a share, or who a room is for ('' : an empty room) */
    runnerId: string;
    mode: RentShareMode;
    value: string;
}

/**
 * Founders setting who covers what part of the rent: a row per share or HQ room, with its part at
 * the rent as it is now worked out as they type, as the server will. A room is offered to whoever
 * it's for until they move in, and can be empty. Taking off a share with money in it, or moving
 * someone out of their room, asks first.
 */
function RentShares({ crew, hq, onDone }: { crew: CrewView; hq: CrewHqView; onDone: () => void }) {
    const members = crew.members.filter((m) => m.status === 'active');
    const start: ShareRowState[] = hq.shares.map((s) => ({ id: s.id, room: s.room, runnerId: s.room && !s.resident ? (s.offeredTo?.id ?? s.runner?.id ?? '') : (s.runner?.id ?? ''), mode: s.mode, value: s.value == null ? '' : String(s.value) }));
    const [rows, setRows] = useState(start);
    const dirty = JSON.stringify(rows) !== JSON.stringify(start);
    useUnsavedChanges(dirty);
    const rent = hq.rent.due;
    // What a room gives: the HQ's place on the living table
    const place = LIVING.find((l) => l.key === roomPlace(hq.living));
    const { dues, over, unassigned } = shareDues(
        rent,
        rows.map((r) => ({ mode: r.mode, value: r.mode === 'rest' || r.value === '' ? null : Number(r.value) })),
    );
    const valueOk = (r: ShareRowState) => r.mode === 'rest' || (r.value !== '' && Number.isInteger(Number(r.value)) && Number(r.value) >= 0 && Number(r.value) <= (r.mode === 'percent' ? 100 : MAX_FUND_DONATION));
    const who = rows.flatMap((r) => (r.runnerId ? [r.runnerId] : []));
    const names = rows.flatMap((r) => (r.room !== null ? [r.room.trim().toLowerCase()] : []));
    const valid =
        !over &&
        rows.every((r) => (r.room === null ? !!r.runnerId : !!r.room.trim()) && valueOk(r)) &&
        new Set(who).size === who.length &&
        new Set(names).size === names.length &&
        (!rows.some((r) => r.room !== null) || !!place);
    const was = (r: ShareRowState) => hq.shares.find((s) => s.id === r.id);
    const balanceOf = (runnerId: string) => payers(hq).find((s) => s.runner.id === runnerId)?.balance ?? 0;
    // Shares taken off with money in them (or owing): that becomes the unassigned money's
    const dropped = payers(hq).filter((s) => s.balance !== 0 && !rows.some((r) => r.runnerId === s.runner.id));
    // Those living in a room that goes, turns into a plain share, or is for someone else now
    const movingOut = hq.shares.filter((s) => s.resident && s.runner && !rows.some((r) => r.id === s.id && r.room !== null && r.runnerId === s.runner!.id)).map((s) => s.runner!.handle);
    const set = (n: number, change: Partial<ShareRowState>) => setRows(rows.map((r, i) => (i === n ? { ...r, ...change } : r)));
    const unused = members.filter((m) => !rows.some((r) => r.runnerId === m.id));
    const roomName = () => {
        for (let n = rows.filter((r) => r.room !== null).length + 1; ; n++) if (!names.includes(`room ${n}`)) return `Room ${n}`;
    };
    const save = useAction(
        () =>
            api(`/api/crews/${crew.id}/hq/rent-shares`, 'PUT', {
                shares: rows.map((r) => ({ id: r.id, room: r.room === null ? null : r.room.trim(), runnerId: r.runnerId || null, mode: r.mode, value: r.mode === 'rest' ? null : Number(r.value) })),
            }),
        rows.length ? 'rent split.' : 'rent shares taken off.',
        onDone,
    );
    /** What happens to a room's runner, under its row */
    const roomState = (r: ShareRowState) => {
        const before = was(r);
        if (!r.runnerId) return 'empty: its part comes out of the unassigned money';
        const handle = members.find((m) => m.id === r.runnerId)?.handle ?? 'them';
        if (before?.resident && before.runner?.id === r.runnerId) return `${handle} lives here`;
        return `offered to ${handle} until they move in${before?.runner?.id === r.runnerId ? ', paying it meanwhile' : ''}`;
    };
    const warnings = [
        ...(dropped.length ? [`${listed(dropped.map((s) => (s.balance > 0 ? `${s.runner.handle}'s ${eb(s.balance)}` : `what ${s.runner.handle} owes (${eb(-s.balance)})`)))} ${dropped.length > 1 ? 'move' : 'moves'} to the unassigned money.`] : []),
        ...(movingOut.length ? [`${listed(movingOut)} ${movingOut.length > 1 ? 'move' : 'moves'} out of the HQ: where they live is unset, and they're told.`] : []),
    ];
    return (
        <form className="mt-5 space-y-4" onSubmit={(e) => e.preventDefault()}>
            <p className="text-sm text-muted-foreground">
                the rent is <Eb amount={rent} /> a month. fixed amounts come first, then percents of the rent, then what's left is split evenly between "split the rest" shares.
                {place ? ` a room gives ${place.label}: ${place.dtMonth} DT a month, ${place.dtGig} a gig, humanity ${place.humanity >= 0 ? '+' : ''}${place.humanity}.` : ''}
            </p>
            {rows.length ? (
                <ul className="space-y-4">
                    {rows.map((r, n) => {
                        const balance = r.runnerId ? balanceOf(r.runnerId) : 0;
                        const room = r.room !== null;
                        return (
                            <li key={n} className="space-y-1">
                                <div className="flex items-center gap-2">
                                    {room ? (
                                        <Input className="min-w-0 flex-1" value={r.room ?? ''} onChange={(e) => set(n, { room: e.target.value })} maxLength={MAX_ROOM_NAME} aria-label="Room name" placeholder="Room name" />
                                    ) : (
                                        <span className={cn(overlineClass, 'flex-1')}>Share</span>
                                    )}
                                    <Button type="button" variant="outline" size="sm" disabled={!room && !place} onClick={() => set(n, room ? { room: null } : { room: roomName() })}>
                                        {room ? 'Make it a share' : 'Make it a room'}
                                    </Button>
                                </div>
                                {/* One row on wider screens; on phones who and the remove on top, how and how much under */}
                                <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_11rem_9rem_auto]">
                                    <Select
                                        className="order-1 col-span-2 sm:col-span-1"
                                        aria-label={room ? 'Who it is for' : 'Member'}
                                        placeholder="Who"
                                        value={r.runnerId}
                                        onChange={(runnerId) => set(n, { runnerId })}
                                        options={[
                                            ...(room ? [{ value: '', label: 'Empty' }] : []),
                                            ...members.filter((m) => m.id === r.runnerId || !rows.some((o) => o.runnerId === m.id)).map((m) => ({ value: m.id, label: m.handle, handle: m.slug })),
                                        ]}
                                    />
                                    <Select className={cn('order-3 sm:order-2', r.mode === 'rest' && 'col-span-2 sm:col-span-1')} aria-label="How" value={r.mode} onChange={(mode) => set(n, { mode: mode as RentShareMode })} options={MODE_OPTIONS} />
                                    {r.mode === 'rest' ? (
                                        <span className="order-4 sm:order-3" />
                                    ) : (
                                        <Input
                                            className="order-4 sm:order-3"
                                            type="number"
                                            inputMode="numeric"
                                            min={0}
                                            max={r.mode === 'percent' ? 100 : MAX_FUND_DONATION}
                                            value={r.value}
                                            onChange={(e) => set(n, { value: e.target.value })}
                                            after={r.mode === 'percent' ? '%' : 'eb'}
                                            aria-label={r.mode === 'percent' ? 'Percent of the rent' : 'Eb a month'}
                                        />
                                    )}
                                    <Button type="button" variant="ghost" size="icon" className="order-2 sm:order-4" aria-label="Remove" onClick={() => setRows(rows.filter((_, i) => i !== n))}>
                                        <X />
                                    </Button>
                                </div>
                                <p className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                                    <span>
                                        {room && !r.runnerId ? 'its part' : 'pays'} <Eb amount={dues[n] ?? 0} /> a month
                                    </span>
                                    {room && <span>{roomState(r)}</span>}
                                    {balance !== 0 && <ShareStanding share={{ balance, due: dues[n] ?? 0 }} />}
                                </p>
                            </li>
                        );
                    })}
                </ul>
            ) : (
                <Say>no shares: the rent comes out of the rent account as one.</Say>
            )}
            {over && <FieldError>The fixed and percent parts come to more than the {eb(rent)} rent.</FieldError>}
            {!place && <p className="text-xs text-muted-foreground">rooms give the HQ's place on the living table: give the HQ one (or a listed property) under its details to make rooms.</p>}
            {!over && rows.length > 0 && unassigned > 0 && (
                <p className="text-xs text-muted-foreground">
                    <Eb amount={unassigned} /> of the rent is no one's part: it comes out of the unassigned money. add a "split the rest" share to cover it.
                </p>
            )}
            <div className="flex flex-wrap justify-end gap-2">
                <Button type="button" variant="outline" disabled={!unused.length || rows.length >= MAX_RENT_SHARES} onClick={() => setRows([...rows, { room: null, runnerId: unused[0]?.id ?? '', mode: 'rest', value: '' }])}>
                    Add a share
                </Button>
                <Button type="button" variant="outline" disabled={!place || rows.length >= MAX_RENT_SHARES} onClick={() => setRows([...rows, { room: roomName(), runnerId: '', mode: 'rest', value: '' }])}>
                    Add a room
                </Button>
                {warnings.length ? (
                    <ConfirmButton variant="default" label="Save" disabled={!valid || !dirty || save.isPending} title="Save the rent split?" description={warnings.join(' ')} onConfirm={() => save.mutate()} />
                ) : (
                    <Button type="button" disabled={!valid || !dirty || save.isPending} onClick={() => save.mutate()}>
                        Save
                    </Button>
                )}
            </div>
        </form>
    );
}

/**
 * The crew's accounts down the side of its Banking tab, like a runner's on their bank page: what's
 * in each, with its goal, then founders' Manage accounts.
 */
export function CrewAccounts({ crew, hq }: { crew: CrewView; hq: CrewHqView }) {
    const me = useUser();
    const founder = canManageCrew(me, crew);
    // Your own runners' shares of the rent, shown on the rent account's card (each runner's bank tab has its own)
    const mine = payers(hq).filter((s) => s.runner.ownerId === me.id);
    return (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
            {!founder && !hq.accounts.length && <Say className="col-span-2 lg:col-span-1">the founders haven't shown you any of the crew's accounts.</Say>}
            {hq.accounts.map((a, n) => (
                // An odd one out at the end fills the row on phones
                <Card key={a.id} className={cn('p-4', n === hq.accounts.length - 1 && hq.accounts.length % 2 === 1 && 'col-span-2 lg:col-span-1')}>
                    {/* The tags go under a name that needs the whole row */}
                    <p className="flex flex-wrap items-baseline justify-between gap-x-2">
                        <span className="flex max-w-full min-w-0 items-center gap-1.5">
                            <Swatch colour={colourOf(hq, a.id)} />
                            <span className="truncate text-xs text-accent">{a.name}</span>
                        </span>
                        <Tags account={a} />
                    </p>
                    <Money roll amount={a.balance} className="text-xl" />
                    {a.goal && <Goal balance={a.balance} goal={a.goal} className="mt-1" />}
                    {a.bills && !a.primary && mine.length > 0 && (
                        <ul className="mt-2 space-y-1 border-t border-border pt-2 text-xs">
                            {mine.map((s) => (
                                <li key={s.runner.id}>
                                    <p className="truncate text-muted-foreground">{mine.length > 1 ? `${s.runner.handle}'s share` : 'Your share'}</p>
                                    <p>
                                        <Eb amount={s.balance} /> of <Eb amount={s.due} />
                                    </p>
                                    {(s.balance < 0 || s.balance > s.due || (s.balance > 0 && s.owed > 0)) && <ShareStanding share={s} barred className="text-xs" />}
                                </li>
                            ))}
                        </ul>
                    )}
                </Card>
            ))}
        </div>
    );
}

/** A crew account's colour on the crew page: its place in the list. */
const colourOf = (hq: CrewHqView, id: string) => Math.max(0, hq.accounts.findIndex((a) => a.id === id)) % ACCOUNT_COLOURS.length;

/**
 * Founders' Manage card beside the money card, like a runner's: the crew's accounts, and the
 * income split (how money coming in to the crew as a whole is divided), with its bar under it.
 */
export function CrewManageCard({ crew, hq }: { crew: CrewView; hq: CrewHqView }) {
    const me = useUser();
    const [open, setOpen] = useState(false);
    if (!canManageCrew(me, crew)) return null;
    return (
        <Card>
            <CardTitle
                help={`${crew.name}'s accounts: open, rename, set goals, show to members, and close them. income split: how money coming in to ${crew.name} as a whole is divided between its accounts (gig pay members split to the crew, contributions, money sent to it, money put in without picking an account, and wills).`}
            >
                Manage
            </CardTitle>
            <div className="flex flex-col gap-2">
                <ManageCrewAccounts crew={crew} hq={hq} />
                <Button variant="outline" size="sm" className="w-full" onClick={() => setOpen(true)}>
                    Income split
                </Button>
                <IncomeBar hq={hq} />
            </div>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-w-2xl" aria-describedby={undefined}>
                    <DialogTitle help={`accounts in "fill first" get money coming in to the crew up to their goals, in order. then the splits take their percent of what's left, none past its goal, and the primary gets the rest. goals only stop this: money moved in by hand can go past them. into the rent account, it counts toward the rent share of whoever's money it is.`}>{crew.name}'s income</DialogTitle>
                    {open && <IncomeSplitForm key={JSON.stringify(hq.income)} crew={crew} hq={hq} onDone={() => setOpen(false)} />}
                </DialogContent>
            </Dialog>
        </Card>
    );
}

/** The income split as a thin bar in the accounts' colours, the primary getting the rest: as a runner's gig pay split shows under its button. */
function IncomeBar({ hq }: { hq: CrewHqView }) {
    const primary = hq.accounts.find((a) => a.primary);
    const parts = hq.income.splits.flatMap((s) => {
        const a = hq.accounts.find((x) => x.id === s.accountId);
        return a && s.percent > 0 ? [{ id: a.id, name: a.name, percent: s.percent }] : [];
    });
    if (!parts.length || !primary) return null;
    const rest = Math.max(0, 100 - parts.reduce((sum, p) => sum + p.percent, 0));
    const all = [...parts, ...(rest ? [{ id: primary.id, name: `${primary.name} (primary)`, percent: rest }] : [])];
    return (
        <div className="flex h-1.5 w-full overflow-hidden bg-muted" role="img" aria-label={all.map((p) => `${p.name} ${p.percent}%`).join(', ')}>
            {all.map((p) => (
                <span key={p.id} style={{ width: `${p.percent}%`, ...colourFill(colourOf(hq, p.id)) }} title={`${p.name}: ${p.percent}%`} />
            ))}
        </div>
    );
}

/** The income split's window: the same shape as a runner's pay split, over the crew's accounts (the primary gets the rest). */
function IncomeSplitForm({ crew, hq, onDone }: { crew: CrewView; hq: CrewHqView; onDone: () => void }) {
    const primary = hq.accounts.find((a) => a.primary);
    const places = hq.accounts.filter((a) => !a.primary);
    const placeOf = (id: string) => places.find((a) => a.id === id);
    const room = (a: CrewAccountView) => (a.goal == null ? null : Math.max(0, a.goal - a.balance));
    const savedFirst = hq.income.priority.filter((id) => placeOf(id));
    const savedRows = hq.income.splits.filter((s) => placeOf(s.accountId)).map((s) => ({ id: s.accountId, percent: String(s.percent) }));
    const [first, setFirst] = useState(savedFirst);
    const [rows, setRows] = useState(savedRows);
    const [example, setExample] = useState('1000');
    const changed = JSON.stringify([first, rows]) !== JSON.stringify([savedFirst, savedRows]);
    useUnsavedChanges(changed);

    const used = new Set([...first, ...rows.map((r) => r.id)]);
    const sum = rows.reduce((total, r) => total + (Number(r.percent) || 0), 0);
    const pct = (s: string) => Number.isInteger(Number(s)) && Number(s) > 0 && Number(s) <= 100;
    const valid = rows.every((r) => r.id && pct(r.percent)) && sum <= 100 && used.size === first.length + rows.length && first.every((id) => placeOf(id)?.goal != null);
    const full = first.length + rows.length >= Math.min(MAX_SPLITS, places.length);
    const save = useAction(
        () => api(`/api/crews/${crew.id}/hq/income`, 'PUT', { priority: first, splits: rows.map((r) => ({ accountId: r.id, percent: Number(r.percent) })) }),
        'income split saved.',
        onDone,
    );
    const set = (i: number, patch: Partial<(typeof rows)[number]>) => setRows((now) => now.map((r, n) => (n === i ? { ...r, ...patch } : r)));
    const move = (i: number, by: number) =>
        setFirst((now) => {
            const next = [...now];
            [next[i], next[i + by]] = [next[i + by], next[i]];
            return next;
        });
    const option = (a: CrewAccountView) => ({ value: a.id, label: a.name, color: ACCOUNT_COLOURS[colourOf(hq, a.id)] });
    // An account is in one list or the other: one filled first is at its goal, so a split couldn't add to it
    const inSplits = new Set(rows.map((r) => r.id));
    const fillable = places.filter((a) => !first.includes(a.id) && a.goal != null && (!full || inSplits.has(a.id)));
    const goalless = places.filter((a) => !used.has(a.id) && a.goal == null);

    if (!primary) return null;
    if (!places.length) return <Say className="mt-4 block">all of it goes into {primary.name}. open another account in Manage accounts to split some off.</Say>;

    const pay = Math.max(0, Math.floor(Number(example) || 0));
    const shares = rows.filter((r) => placeOf(r.id) && pct(r.percent));
    const preview = splitGigPay(
        pay,
        first.map((id) => { const a = placeOf(id); return a ? room(a) : null; }),
        shares.map((r) => ({ percent: Number(r.percent), room: room(placeOf(r.id)!) })),
    );
    const previewParts = [...first.map((id, i) => ({ id, amount: preview.priority[i] })), ...shares.map((r, i) => ({ id: r.id, amount: preview.shares[i] }))].filter((p) => p.amount > 0);

    return (
        <div className="mt-5 space-y-6">
            <section className="space-y-2">
                <h3 className={headingClass}>Fill first</h3>
                {first.length === 0 && <p className="text-sm text-muted-foreground">nothing yet. an account with a goal (the rent account's is the rent) can be filled before the splits.</p>}
                <ol className="space-y-1.5">
                    {first.map((id, i) => {
                        const a = placeOf(id);
                        const r = a ? room(a) : null;
                        return (
                            <li key={id} className="flex items-center gap-2">
                                <span className="w-4 text-right text-xs text-muted-foreground">{i + 1}</span>
                                <Swatch colour={colourOf(hq, id)} />
                                <span className="min-w-0 flex-1 truncate text-sm">{a?.name ?? 'an account that closed'}</span>
                                <span className={cn('shrink-0 text-xs', r === 0 ? 'text-success' : 'text-muted-foreground')}>{a?.goal == null ? 'no goal' : r === 0 ? 'full' : `needs ${eb(r ?? 0)} of ${eb(a.goal)}`}</span>
                                <Button variant="ghost" size="icon" disabled={i === 0} title="Fill sooner" aria-label={`Fill ${a?.name} sooner`} onClick={() => move(i, -1)}>
                                    <ArrowUp className="size-4" />
                                </Button>
                                <Button variant="ghost" size="icon" disabled={i === first.length - 1} title="Fill later" aria-label={`Fill ${a?.name} later`} onClick={() => move(i, 1)}>
                                    <ArrowDown className="size-4" />
                                </Button>
                                <Button variant="ghost" size="icon" title="Take it off" aria-label={`Take ${a?.name} off fill first`} onClick={() => setFirst((now) => now.filter((x) => x !== id))}>
                                    <X className="size-4" />
                                </Button>
                            </li>
                        );
                    })}
                </ol>
                {fillable.length > 0 && (
                    <Select
                        value=""
                        onChange={(id) => {
                            if (!id) return;
                            setRows((now) => now.filter((r) => r.id !== id));
                            setFirst((now) => [...now, id]);
                        }}
                        placeholder="Add an account to fill"
                        aria-label="Add an account to fill first"
                        options={fillable.map((a) => ({ ...option(a), hint: `${room(a) === 0 ? 'full' : `needs ${eb(room(a) ?? 0)}`}${inSplits.has(a.id) ? ' · moves from the splits' : ''}` }))}
                    />
                )}
                {goalless.length > 0 && <p className="text-xs text-muted-foreground">{goalless.map((a) => a.name).join(', ')}: set a goal in Manage accounts to fill {goalless.length === 1 ? 'it' : 'them'} first.</p>}
            </section>

            <section className="space-y-2">
                <h3 className={headingClass}>Then split what's left</h3>
                <ul className="space-y-2">
                    {rows.map((r, i) => (
                        <li key={i} className="flex items-center gap-2">
                            {r.id ? <Swatch colour={colourOf(hq, r.id)} /> : <span className="size-2.5 shrink-0" />}
                            <Select
                                value={r.id}
                                onChange={(id) => {
                                    setFirst((now) => now.filter((x) => x !== id));
                                    set(i, { id });
                                }}
                                options={places.filter((a) => a.id === r.id || !inSplits.has(a.id)).map((a) => (first.includes(a.id) ? { ...option(a), hint: 'moves from fill first' } : option(a)))}
                                placeholder="Pick an account"
                                className="min-w-0 flex-1"
                                aria-label={`Split ${i + 1}: account`}
                            />
                            <Input className="w-32 shrink-0" type="number" min={1} max={100} value={r.percent} onChange={(e) => set(i, { percent: e.target.value })} aria-label={`Split ${i + 1}: percent`} placeholder="%" />
                            <span className="text-sm text-muted-foreground">%</span>
                            <Button variant="ghost" size="icon" title="Remove" aria-label={`Remove split ${i + 1}`} onClick={() => setRows((now) => now.filter((_, n) => n !== i))}>
                                <X className="size-4" />
                            </Button>
                        </li>
                    ))}
                </ul>
                <p className={cn('text-sm', sum > 100 && 'text-destructive')}>{sum > 100 ? `the splits come to ${sum}%: more than all of it.` : `${primary.name} (primary) gets the other ${100 - sum}%.`}</p>
                {!full && (
                    <Button type="button" size="sm" variant="outline" onClick={() => setRows((now) => [...now, { id: '', percent: '' }])}>
                        Add a split
                    </Button>
                )}
            </section>

            <section className="space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                    <Label htmlFor="income-example">with</Label>
                    <Input id="income-example" className="w-36" type="number" min={0} max={MAX_BANK_AMOUNT} value={example} onChange={(e) => setExample(e.target.value)} />
                    <span>eb coming in now:</span>
                </div>
                <ul className="space-y-1 text-sm">
                    {previewParts.map((p) => (
                        <li key={p.id} className="flex items-center gap-2">
                            <Swatch colour={colourOf(hq, p.id)} />
                            <span className="flex-1 truncate">{placeOf(p.id)?.name}</span>
                            <span className="tabular-nums">
                                <Eb amount={p.amount} />
                            </span>
                        </li>
                    ))}
                    <li className="flex items-center gap-2">
                        <Swatch colour={colourOf(hq, primary.id)} />
                        <span className="flex-1 truncate">{primary.name} (primary)</span>
                        <span className="tabular-nums">
                            <Eb amount={preview.primary} />
                        </span>
                    </li>
                </ul>
            </section>

            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onDone}>
                    Cancel
                </Button>
                <Button type="button" disabled={!changed || !valid || save.isPending} onClick={() => save.mutate()}>
                    Save
                </Button>
            </div>
        </div>
    );
}

/** The crew's money over time, then what came in and went out of its accounts, newest first. */
export function CrewHistory({ crew, hq, className }: { crew: CrewView; hq: CrewHqView; className?: string }) {
    const tz = useTimeZone();
    return (
        <div className={cn('space-y-5', className)}>
            <CrewMoneyChart crewId={crew.id} />
            <Card className="space-y-4">
                <CardTitle help="money the crew keeps together. any member puts money in; founders take it out and move it around. money sent to the crew lands in the primary one, and at noon on the 1st the HQ's rent comes out of the rent one if it covers it.">History</CardTitle>
                {hq.fund.entries.length ? (
                    <ul className="space-y-2.5">
                        {hq.fund.entries.map((e) => (
                            <li key={e.id} className="live-in flex items-start gap-3 text-sm">
                                {/* Phones: the amount on the right, so the words get the width */}
                                <span className={cn('order-last shrink-0 text-right font-display sm:order-none sm:w-24', e.amount < 0 ? 'text-destructive' : 'text-primary')}>
                                    <Eb amount={e.amount} signed />
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block break-words">{e.note ?? e.by ?? 'Money in'}</span>
                                    <span className="block text-xs text-muted-foreground">
                                        {[hq.accounts.length > 1 && e.account, e.note && e.by, formatDay(e.at, tz)].filter(Boolean).join(' · ')}
                                    </span>
                                </span>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <Say>nothing in them yet.</Say>
                )}
            </Card>
        </div>
    );
}

/** PRIMARY (money sent to the crew lands here), RENT (the HQ's rent comes out of it) and, for founders, HIDDEN (members don't see it) */
function Tags({ account: a }: { account: CrewAccountView }) {
    if (!a.primary && !a.bills && a.shown) return null;
    return (
        <span className="flex shrink-0 gap-1.5 text-2xs tracking-wider uppercase">
            {a.primary && <span className="text-primary">primary</span>}
            {a.bills && <span className="text-success">rent</span>}
            {!a.shown && <span className="text-muted-foreground">hidden</span>}
        </span>
    );
}

/** What each tab of the crew's money card does, behind its "?" */
const CREW_MONEY_HELP: Record<string, string> = {
    'put in': "from one of your runners' accounts to the crew, for it to use: to the crew as a whole (the founders' income split divides it between its accounts), or into one of its accounts you can see.",
    move: "between the crew's accounts. the reference is optional.",
    'take out': "out of a crew account and spent, or paid into a member's primary account. say what for: the crew sees it. members take out of the accounts the founders let them, up to a limit a week.",
};

/**
 * Putting money in (any member with a runner in the crew), moving it between the crew's accounts
 * and taking it out (founders), as tabs of one card like the bank page's money card.
 */
export function CrewMoneyCard({ crew, hq }: { crew: CrewView; hq: CrewHqView }) {
    const me = useUser();
    const founder = canManageCrew(me, crew);
    const mine = crew.members.filter((m) => m.ownerId === me.id && m.status === 'active');
    // Members take out of the accounts the founders let them, up to a limit a week
    const takeOut = founder || (mine.length > 0 && hq.accounts.some((a) => a.memberLimit != null));
    const tabs = [mine.length > 0 && 'put in', founder && hq.accounts.length > 1 && 'move', takeOut && 'take out'].filter((t): t is string => !!t);
    const [tab, setTab] = useState(tabs[0]);
    if (!tabs.length) return null;
    const shown = tabs.includes(tab) ? tab : tabs[0];
    return (
        <Card>
            <CardTitle help={CREW_MONEY_HELP[shown]}>Money</CardTitle>
            <Tabs value={shown} onValueChange={setTab}>
                <TabsList className="mb-4 gap-2">
                    {tabs.map((t) => (
                        <TabsTrigger key={t} value={t} className="min-w-0 flex-auto px-0 text-xs tracking-tight">
                            {t}
                        </TabsTrigger>
                    ))}
                </TabsList>
                {/* As tall as the tallest, so switching moves nothing under it */}
                <SteadyPanels>
                    {tabs.includes('put in') && (
                        <SteadyTabsContent value="put in">
                            <PutIn crew={crew} hq={hq} />
                        </SteadyTabsContent>
                    )}
                    {tabs.includes('move') && (
                        <SteadyTabsContent value="move">
                            <MoveBetween crew={crew} hq={hq} />
                        </SteadyTabsContent>
                    )}
                    {tabs.includes('take out') && (
                        <SteadyTabsContent value="take out">
                            <Withdraw crew={crew} hq={hq} />
                        </SteadyTabsContent>
                    )}
                </SteadyPanels>
            </Tabs>
        </Card>
    );
}

const whole = (s: string) => s !== '' && Number.isInteger(Number(s)) && Number(s) >= 1;
/** The Put in picker's "The crew": no account, so its income split divides it */
const CREW_WHOLE = 'crew';
/** A tab's form: as tall as the tallest tab, the fields together at the top as on a runner's Transfer card, the button at the bottom */
const tabForm = 'flex h-full flex-col gap-2';
/** Under a tab's fields: its button, at the bottom and set apart from them */
const tabButton = 'mt-auto pt-2';

/** A member puts money in, as one of their runners in it: to the crew as a whole (its income split), or into an account they see. */
function PutIn({ crew, hq }: { crew: CrewView; hq: CrewHqView }) {
    const me = useUser();
    const mine = crew.members.filter((m) => m.ownerId === me.id && m.status === 'active');
    const [runnerId, setRunnerId] = useState(mine[0]?.id ?? '');
    const [amount, setAmount] = useState('');
    const [into, setInto] = useState('');
    const runner = mine.find((m) => m.id === runnerId) ?? mine[0];
    // A runner who banks puts money in from one of their accounts
    const { data: choices } = useBankChoices(mine.length > 0);
    const accounts = (choices ?? []).filter((a) => a.runnerId === runner?.id);
    const [picked, setPicked] = useState('');
    const account = accounts.find((a) => a.id === picked) ?? accounts.find((a) => a.primary) ?? accounts[0];
    // '' is the crew as a whole: its income split divides it
    const target = hq.accounts.find((a) => a.id === into) ?? null;
    const n = Number(amount);
    const short = whole(amount) && !!account && n > account.balance;
    const valid = whole(amount) && n <= MAX_FUND_DONATION && !short;
    useUnsavedChanges(!!amount);
    const donate = useAction(
        () => api(`/api/crews/${crew.id}/hq/fund`, 'POST', { runnerId: runner!.id, amount: n, accountId: account?.id ?? null, crewAccountId: target?.id ?? null }),
        () => (target ? `${eb(n)} in ${target.name}.` : `${eb(n)} to ${crew.name}.`),
        () => setAmount(''),
    );
    // Founders can move it back out themselves; anyone else is asked first
    const founder = canManageCrew(me, crew);
    const [asking, setAsking] = useState(false);
    if (!runner) return null;
    return (
        <form
            className={tabForm}
            onSubmit={(e) => {
                e.preventDefault();
                if (!valid) return;
                if (founder) donate.mutate();
                else setAsking(true);
            }}
        >
            <ConfirmDialog
                open={asking}
                onOpenChange={setAsking}
                variant="default"
                focusConfirm
                title={`Put ${eb(n)} into ${target ? target.name : crew.name}?`}
                description={`${account ? `From ${account.name}` : `As ${runner.handle}`}${target ? '' : `: ${crew.name}'s income split divides it between its accounts`}. Only ${crew.name}'s founders can move it back out.`}
                onConfirm={() => donate.mutate()}
            />
            {mine.length > 1 && (
                <div>
                    <Label htmlFor="fund-runner">As</Label>
                    <Select id="fund-runner" value={runner.id} onChange={setRunnerId} options={mine.map((m) => ({ value: m.id, label: m.handle }))} />
                </div>
            )}
            {account && (
                <div>
                    <Label htmlFor="fund-account">From</Label>
                    <Select id="fund-account" value={account.id} onChange={setPicked} options={accounts.map((a) => ({ value: a.id, label: a.name, hint: eb(a.balance) }))} />
                </div>
            )}
            {hq.accounts.length > 0 && (
                <div>
                    <Label htmlFor="fund-into">Into</Label>
                    <Select
                        id="fund-into"
                        value={target?.id ?? CREW_WHOLE}
                        onChange={(v) => setInto(v === CREW_WHOLE ? '' : v)}
                        options={[{ value: CREW_WHOLE, label: 'The crew', hint: 'income split' }, ...hq.accounts.map((a) => ({ value: a.id, label: a.name, hint: eb(a.balance) }))]}
                    />
                </div>
            )}
            <Input type="number" inputMode="numeric" min={1} max={MAX_FUND_DONATION} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="eb" aria-label="Put in: amount" />
            {short && (
                <FieldError>
                    {account!.name} only has <Eb amount={account!.balance} />.
                </FieldError>
            )}
            <div className={tabButton}>
                <Button type="submit" className="w-full" disabled={!valid || donate.isPending}>
                    Put in
                </Button>
            </div>
        </form>
    );
}

/** Founders move money between two of the crew's accounts: out of the rent account while it has shares, from a chosen share. */
function MoveBetween({ crew, hq }: { crew: CrewView; hq: CrewHqView }) {
    const [fromId, setFromId] = useState('');
    const [toId, setToId] = useState('');
    const [shareId, setShareId] = useState('');
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');
    const from = hq.accounts.find((a) => a.id === fromId) ?? hq.accounts.find((a) => a.balance > 0) ?? hq.accounts[0];
    const targets = hq.accounts.filter((a) => a.id !== from.id);
    const to = targets.find((a) => a.id === toId) ?? targets[0];
    const shares = from.bills && !from.primary ? payers(hq) : [];
    const share = shares.find((s) => s.runner.id === shareId);
    const room = shares.length ? Math.max(0, share ? share.balance : hq.unassigned) : from.balance;
    const n = Number(amount);
    const short = whole(amount) && n > room;
    const valid = !!to && whole(amount) && !short;
    useUnsavedChanges(!!amount || !!note.trim());
    const move = useAction(
        () => api(`/api/crews/${crew.id}/hq/accounts/move`, 'POST', { from: from.id, to: to!.id, amount: n, note: note.trim(), shareRunnerId: shares.length ? shareId || null : null }),
        () => `${eb(n)} moved to ${to?.name}.`,
        () => {
            setAmount('');
            setNote('');
        },
    );
    return (
        <form
            className={tabForm}
            onSubmit={(e) => {
                e.preventDefault();
                if (valid) move.mutate();
            }}
        >
            <div>
                <Label htmlFor="move-from">From</Label>
                <Select id="move-from" value={from.id} onChange={setFromId} options={hq.accounts.map((a) => ({ value: a.id, label: a.name, hint: eb(a.balance) }))} />
            </div>
            {shares.length > 0 && (
                <div>
                    <Label htmlFor="move-share" help="the rent account is split into members' shares. say whose share this comes out of, or take it from the money that's no one's.">
                        Whose share
                    </Label>
                    <Select
                        id="move-share"
                        value={shareId}
                        onChange={setShareId}
                        options={[{ value: '', label: 'Unassigned', hint: eb(hq.unassigned) }, ...shares.map((s) => ({ value: s.runner.id, label: s.runner.handle, hint: s.balance < 0 ? `owes ${eb(-s.balance)}` : eb(s.balance) }))]}
                    />
                </div>
            )}
            <div>
                <Label htmlFor="move-to">To</Label>
                <Select id="move-to" value={to?.id ?? ''} onChange={setToId} options={targets.map((a) => ({ value: a.id, label: a.name, hint: eb(a.balance) }))} />
            </div>
            <Input type="number" min={1} max={room} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="eb" aria-label="Move: amount" />
            <Input value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder="Reference" aria-label="Move: reference (optional)" />
            {short && (
                <FieldError>
                    {share ? `${share.runner.handle}'s share` : shares.length ? 'The unassigned money' : from.name} only has <Eb amount={room} />.
                </FieldError>
            )}
            <div className={tabButton}>
                <Button type="submit" className="w-full" disabled={!valid || move.isPending}>
                    Move
                </Button>
            </div>
        </form>
    );
}

/**
 * Taking money out of one of the crew's accounts, saying what for. Founders take out of any, as
 * much as is in it, from a chosen share on the rent account while it has shares. Members take out
 * of the ones the founders let them, into one of their own runners, up to what's left of the
 * account's weekly limit for them.
 */
function Withdraw({ crew, hq }: { crew: CrewView; hq: CrewHqView }) {
    const me = useUser();
    const founder = canManageCrew(me, crew);
    const accounts = founder ? hq.accounts : hq.accounts.filter((a) => a.memberLimit != null);
    const members = crew.members.filter((m) => m.status === 'active' && (founder || m.ownerId === me.id));
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');
    const [to, setTo] = useState(founder ? '' : (members[0]?.id ?? ''));
    const [fromId, setFromId] = useState('');
    const [shareId, setShareId] = useState('');
    const from = accounts.find((a) => a.id === fromId) ?? accounts.find((a) => a.balance > 0) ?? accounts[0];
    // The rent account with shares: out of someone's share, or the money that's no one's
    const shares = founder && from?.bills && !from.primary ? payers(hq) : [];
    const share = shares.find((s) => s.runner.id === shareId);
    const toRunner = crew.members.find((m) => m.id === to);
    const n = Number(amount);
    const room = !from ? 0 : shares.length ? Math.max(0, share ? share.balance : hq.unassigned) : founder ? from.balance : Math.min(from.balance, from.memberLeft ?? 0);
    const over = whole(amount) && n > room;
    const valid = !!from && whole(amount) && !over && note.trim() !== '' && (founder || !!to);
    useUnsavedChanges(!!amount || !!note.trim());
    const take = useAction(
        () => api(`/api/crews/${crew.id}/hq/fund/withdraw`, 'POST', { amount: n, note: note.trim(), toRunnerId: to || null, crewAccountId: from!.id, shareRunnerId: shares.length ? shareId || null : null }),
        () => `${eb(n)} out of ${from?.name}.`,
        () => {
            setAmount('');
            setNote('');
        },
    );
    if (!from) return null;
    return (
        <form className={tabForm} onSubmit={(e) => e.preventDefault()}>
            {accounts.length > 1 && (
                <div>
                    <Label htmlFor="fund-out-from">From</Label>
                    <Select id="fund-out-from" value={from.id} onChange={setFromId} options={accounts.map((a) => ({ value: a.id, label: a.name, hint: eb(a.balance) }))} />
                </div>
            )}
            {shares.length > 0 && (
                <div>
                    <Label htmlFor="fund-out-share" help="the rent account is split into members' shares. say whose share this comes out of, or take it from the money that's no one's.">
                        Whose share
                    </Label>
                    <Select
                        id="fund-out-share"
                        value={shareId}
                        onChange={setShareId}
                        options={[{ value: '', label: 'Unassigned', hint: eb(hq.unassigned) }, ...shares.map((s) => ({ value: s.runner.id, label: s.runner.handle, hint: s.balance < 0 ? `owes ${eb(-s.balance)}` : eb(s.balance) }))]}
                    />
                </div>
            )}
            <div>
                <Label htmlFor="fund-out-to">Pay to</Label>
                <Select
                    id="fund-out-to"
                    value={to}
                    onChange={setTo}
                    options={[...(founder ? [{ value: '', label: 'Nobody (spent)' }] : []), ...members.map((m) => ({ value: m.id, label: m.handle }))]}
                />
            </div>
            <Input type="number" inputMode="numeric" min={1} max={room} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="eb" aria-label="Take out: amount" />
            <Input value={note} maxLength={120} onChange={(e) => setNote(e.target.value)} placeholder="What for" aria-label="Take out: what for" />
            {!founder && (
                <p className="text-xs text-muted-foreground">
                    {accounts.length === 1 && `${from.name}: `}up to <Eb amount={room} /> left this week
                </p>
            )}
            {over && (
                <FieldError>
                    {founder ? `${share ? `${share.runner.handle}'s share` : shares.length ? 'The unassigned money' : from.name} only has ` : 'You can take out '}
                    <Eb amount={room} />
                    {founder ? '.' : ' more this week.'}
                </FieldError>
            )}
            <div className={tabButton}>
                <ConfirmButton
                    variant="default"
                    label="Take out"
                    className="w-full"
                    disabled={!valid || take.isPending}
                    title={`Take ${valid ? eb(n) : 'eb'} out of ${from.name}?`}
                    description={`For ${note.trim() || '...'}.${share ? ` It comes out of ${share.runner.handle}'s share.` : ''}${toRunner ? ` It goes into ${toRunner.handle}'s primary account, if they bank.` : ''} That leaves ${eb(from.balance - (valid ? n : 0))} in it.`}
                    onConfirm={() => take.mutate()}
                />
            </div>
        </form>
    );
}

/**
 * Founders' window for the crew's accounts: renaming, goals and closing each, opening another,
 * and which one money sent to the crew lands in and which pays the rent.
 */
function ManageCrewAccounts({ crew, hq }: { crew: CrewView; hq: CrewHqView }) {
    const [open, setOpen] = useState(false);
    return (
        <>
            <Button variant="outline" size="sm" className="w-full" onClick={() => setOpen(true)}>
                Manage accounts
            </Button>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-w-2xl" aria-describedby={undefined}>
                    <DialogTitle help={`money sent to ${crew.name} lands in the primary one, and the HQ's rent comes out of the rent one on the 1st. founders see every account; members only the ones shown to them, and take money out only where there's a weekly limit for them.`}>{crew.name}'s accounts</DialogTitle>
                    <div className="mt-5 space-y-4">
                        {hq.accounts.map((a) => (
                            <ManageCrewAccount key={a.id} crew={crew} account={a} onlyOne={hq.accounts.length === 1} shared={a.bills && !a.primary && hq.shares.length > 0} />
                        ))}
                        <OpenCrewAccount crew={crew} />
                        {hq.accounts.length > 1 && <CrewMoneyRoles key={hq.accounts.map((a) => `${a.id}:${a.primary}:${a.bills}`).join()} crew={crew} accounts={hq.accounts} />}
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}

/** One of the crew's accounts in Manage accounts: renaming it, its goal, closing it. */
function ManageCrewAccount({ crew, account: a, onlyOne, shared }: { crew: CrewView; account: CrewAccountView; onlyOne: boolean; shared: boolean }) {
    const me = useUser();
    const [editing, setEditing] = useState<'name' | 'goal' | 'limit' | null>(null);
    const [name, setName] = useState(a.name);
    const [goal, setGoal] = useState(a.goal ? String(a.goal) : '');
    const [limit, setLimit] = useState(a.memberLimit != null ? String(a.memberLimit) : '');
    const url = `/api/crews/${crew.id}/hq/accounts/${a.id}`;
    const saved = editing === 'goal' ? (goal ? 'goal set.' : 'goal taken off.') : editing === 'limit' ? (limit ? `members can take out ${eb(Number(limit))} a week.` : "members can't take money out.") : 'renamed.';
    const patch = useAction((body: object) => api(url, 'PATCH', body), saved, () => setEditing(null));
    const show = useAction(
        async (shown: boolean) => {
            await api(url, 'PATCH', { shown });
            return shown;
        },
        (shown) => (shown ? 'shown to members.' : 'hidden from members.'),
    );
    const pin = useAction(
        async (pinned: boolean) => {
            await api(`${url}/pin`, 'PUT', { pinned });
            return pinned;
        },
        (pinned) => (pinned ? 'on your bank tab.' : 'off your bank tab.'),
    );
    const close = useAction(() => api(`${url}/close`, 'POST'), `${a.name} closed.`);
    const goalValid = !goal || whole(goal);
    const limitValid = !limit || (whole(limit) && Number(limit) <= MAX_FUND_DONATION);
    const valid = editing === 'name' ? !!name.trim() : editing === 'goal' ? goalValid : limitValid;
    const closeWhy = onlyOne ? 'the crew keeps one account open.' : a.balance && !me.isAdmin ? 'only an empty account closes: move its money out first.' : null;
    return (
        <Card className="space-y-3 p-4">
            <div>
                <CardTitle
                    className="flex min-w-0 items-baseline gap-2"
                    actions={
                        <>
                            <Button size="sm" variant="outline" onClick={() => setEditing(editing === 'name' ? null : 'name')}>
                                Rename
                            </Button>
                            {a.goalFrom === 'own' && (
                                <Button size="sm" variant="outline" onClick={() => setEditing(editing === 'goal' ? null : 'goal')}>
                                    {a.goal ? 'Goal' : 'Set a goal'}
                                </Button>
                            )}
                            {a.shown && !shared && (
                                <Button size="sm" variant="outline" onClick={() => setEditing(editing === 'limit' ? null : 'limit')}>
                                    Limit
                                </Button>
                            )}
                            <ConfirmButton
                                size="sm"
                                label="Close"
                                title={`Close ${a.name}?`}
                                description={a.balance ? `What's in it (${eb(a.balance)}) is written off. Its history stays.` : 'It takes no more money. Its history stays.'}
                                onConfirm={() => close.mutate()}
                                disabled={!!closeWhy}
                            />
                        </>
                    }
                >
                    <span className="truncate">{a.name}</span>
                    <Tags account={a} />
                </CardTitle>
                <Money amount={a.balance} className="text-lg" />
                {a.goal ? <Goal balance={a.balance} goal={a.goal} className="mt-1 w-40" /> : null}
                {a.goalFrom === 'rent' && <p className="mt-1 text-xs text-muted-foreground">its goal follows the HQ's rent: <Eb amount={a.goal ?? 0} /> a month</p>}
            </div>
            <Toggle
                title="Shown to members"
                hint="Members see it in the crew's HQ and on their bank page, and can put money in. Hidden, only founders see it here, and on their own bank tab only if they keep it there."
                on={a.shown}
                onChange={(on) => !show.isPending && show.mutate(on)}
            />
            {!a.shown && (
                <Toggle
                    title="On my bank tab"
                    hint="it shows on your own runners' bank tabs and in their Transfer, just for you. accounts shown to members are always there."
                    on={a.pinned}
                    onChange={(on) => !pin.isPending && pin.mutate(on)}
                />
            )}
            {a.shown && (
                <p className="text-xs text-muted-foreground">
                    {shared ? (
                        "members only pay into their rent shares here: founders take money out"
                    ) : a.memberLimit != null ? (
                        <>
                            members can take out up to <Eb amount={a.memberLimit} /> a week each
                        </>
                    ) : (
                        "members can't take money out of it"
                    )}
                </p>
            )}
            {closeWhy && <p className="text-xs text-muted-foreground">can't close: {closeWhy}</p>}
            {editing && (
                <form
                    className="flex flex-wrap gap-2"
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (!valid) return;
                        patch.mutate(editing === 'name' ? { name: name.trim() } : editing === 'goal' ? { goal: goal ? Number(goal) : null } : { memberLimit: limit ? Number(limit) : null });
                    }}
                >
                    {editing === 'limit' && (
                        <div className="w-full">
                            <Label htmlFor={`limit-${a.id}`} help="what each member may take out of it in any 7 days, into one of their runners. founders have no limit. empty: members can't take money out.">
                                Members can take out (eb a week)
                            </Label>
                        </div>
                    )}
                    {editing === 'name' ? (
                        <Input className="min-w-0 flex-1" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} aria-label="Account name" autoFocus />
                    ) : editing === 'goal' ? (
                        <Input className="min-w-0 flex-1" type="number" min={1} max={MAX_GOAL} value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Saving up to (eb). Empty: no goal" aria-label="Goal (eb)" autoFocus />
                    ) : (
                        <Input
                            id={`limit-${a.id}`}
                            className="min-w-0 flex-1"
                            type="number"
                            min={1}
                            max={MAX_FUND_DONATION}
                            value={limit}
                            onChange={(e) => setLimit(e.target.value)}
                            after="eb"
                            placeholder="Empty: none"
                            autoFocus
                        />
                    )}
                    <Button type="submit" disabled={!valid || patch.isPending}>
                        Save
                    </Button>
                </form>
            )}
        </Card>
    );
}

/** Which of the crew's accounts money sent to the crew lands in, and which pays the HQ's rent: picked together at the bottom of Manage accounts. */
function CrewMoneyRoles({ crew, accounts }: { crew: CrewView; accounts: CrewAccountView[] }) {
    const was = { primary: accounts.find((a) => a.primary)?.id ?? '', bills: accounts.find((a) => a.bills)?.id ?? '' };
    const [primary, setPrimary] = useState(was.primary);
    const [bills, setBills] = useState(was.bills);
    const dirty = primary !== was.primary || bills !== was.bills;
    useUnsavedChanges(dirty);
    const save = useAction(async () => {
        const url = `/api/crews/${crew.id}/hq/accounts`;
        if (primary !== was.primary) await api(`${url}/${primary}`, 'PATCH', { primary: true });
        if (bills && bills !== was.bills) await api(`${url}/${bills}`, 'PATCH', { bills: true });
    }, 'money settings saved.');
    const options = accounts.map((a) => ({ value: a.id, label: a.name }));
    return (
        <Card className="space-y-3 p-4">
            <CardTitle help="money sent to the crew lands in the primary. at noon on the 1st the HQ's rent comes out of the rent account, if it covers it.">Where money goes</CardTitle>
            <div className="grid gap-3 sm:grid-cols-2">
                <div>
                    <Label htmlFor="crew-roles-primary">Primary: money sent to the crew</Label>
                    <Select id="crew-roles-primary" value={primary} onChange={setPrimary} options={options} />
                </div>
                <div>
                    <Label htmlFor="crew-roles-bills">Rent: the HQ's rent</Label>
                    <Select id="crew-roles-bills" value={bills} onChange={setBills} options={options} placeholder="Pick one" />
                </div>
            </div>
            <div className="flex justify-end">
                <Button onClick={() => save.mutate()} disabled={!dirty || !primary || save.isPending}>
                    Save
                </Button>
            </div>
        </Card>
    );
}

/** Founders open another account for the crew, with what it's saving up to if they like. */
function OpenCrewAccount({ crew }: { crew: CrewView }) {
    const [name, setName] = useState('');
    const [goal, setGoal] = useState('');
    const goalValid = !goal || whole(goal);
    const save = useAction(
        () => api(`/api/crews/${crew.id}/hq/accounts`, 'POST', { name: name.trim(), goal: goal ? Number(goal) : null }),
        () => `${name.trim()} opened.`,
        () => {
            setName('');
            setGoal('');
        },
    );
    return (
        <Card className="space-y-3 p-4">
            <CardTitle>Open another account</CardTitle>
            <form
                className="flex flex-wrap items-end gap-2"
                onSubmit={(e) => {
                    e.preventDefault();
                    if (name.trim() && goalValid) save.mutate();
                }}
            >
                <div className="min-w-40 flex-1">
                    <Label htmlFor="crew-account-name">Name</Label>
                    <Input id="crew-account-name" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="e.g. War chest" />
                </div>
                <div className="w-36">
                    <Label htmlFor="crew-account-goal">Goal (eb)</Label>
                    <Input id="crew-account-goal" type="number" min={1} max={MAX_GOAL} value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Optional" />
                </div>
                <Button type="submit" disabled={!name.trim() || !goalValid || save.isPending}>
                    Open
                </Button>
            </form>
        </Card>
    );
}
