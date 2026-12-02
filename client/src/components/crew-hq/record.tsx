import { canManageCrew } from '@shared/permissions';
import { CUSTOM_LIVING, periodName } from '@shared/downtime';
import { bedsEntered, HQ_LISTINGS, HQ_PLACES, type HqLocation, placeOf } from '@shared/hq';
import { type CrewHqView, type CrewView, MAX_FUND_DONATION } from '@shared/schemas';
import { TriangleAlert } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { ConfirmButton, Say } from '@/components/common';
import { UploadButton } from '@/components/upload-button';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { api, artPreviewUrl, useAction, useBankChoices, useUser } from '@/lib/api';
import { useTimeZone } from '@/lib/time';

export const eb = (n: number) => `${n.toLocaleString('en-GB')}eb`;

/** The big red warning while this Night City month's rent isn't marked paid. */
export function RentWarning({ crew, hq }: { crew: CrewView; hq: CrewHqView }) {
    const me = useUser();
    const pay = useAction((fromFund: boolean) => api(`/api/crews/${crew.id}/hq/rent`, 'POST', { fromFund }), (fromFund) => (fromFund ? 'rent paid from the crew fund.' : 'rent marked paid.'));
    const founder = canManageCrew(me, crew);
    // Accounts the player's founder runners in the crew hold, that cover the rent
    const founders = new Set(crew.members.filter((m) => m.ownerId === me.id && m.status === 'active' && m.rank === crew.ranks[0]).map((m) => m.id));
    const { data: choices } = useBankChoices(founder && !hq.rentPaid);
    const accounts = (choices ?? []).filter((a) => founders.has(a.runnerId) && a.balance >= hq.rent.due);
    const fromAccount = useAction((accountId: string) => api(`/api/crews/${crew.id}/hq/rent`, 'POST', { accountId }), 'rent paid from your account.');
    if (hq.rentPaid) return null;
    const covered = hq.fund.balance >= hq.rent.due;
    return (
        <div role="alert" className="cut flex flex-wrap items-center gap-x-4 gap-y-2 bg-destructive px-5 py-4 text-destructive-foreground [--cut:14px]">
            <TriangleAlert className="size-8 shrink-0" />
            <div className="min-w-0 flex-1">
                <p className="font-display text-xl tracking-wider uppercase">Rent due: {eb(hq.rent.due)}</p>
                <p className="text-sm">
                    {periodName(hq.rentMonth)}'s rent on the HQ isn't paid. Pay up before the landlord sends someone round.{' '}
                    {covered ? `The crew fund covers it (${eb(hq.fund.balance)}).` : `The crew fund has ${eb(hq.fund.balance)}.`}
                </p>
            </div>
            {founder && (
                <div className="flex flex-wrap gap-2">
                    {accounts.map((a) => (
                        <ConfirmButton
                            key={a.id}
                            variant="outline"
                            label={`Pay from ${a.name}`}
                            title={`Pay ${periodName(hq.rentMonth)}'s rent from ${a.name}?`}
                            description={`${eb(hq.rent.due)} comes out of ${crew.members.find((m) => m.id === a.runnerId)?.handle ?? 'your'}'s ${a.name} account, leaving ${eb(a.balance - hq.rent.due)}.`}
                            onConfirm={() => fromAccount.mutate(a.id)}
                            className="text-foreground"
                        />
                    ))}
                    {covered && (
                        <ConfirmButton
                            variant="outline"
                            label="Pay from the crew fund"
                            title={`Pay ${periodName(hq.rentMonth)}'s rent from the crew fund?`}
                            description={`${eb(hq.rent.due)} comes out of the fund, leaving ${eb(hq.fund.balance - hq.rent.due)}.`}
                            onConfirm={() => pay.mutate(true)}
                            className="text-foreground"
                        />
                    )}
                    <ConfirmButton
                        variant="outline"
                        label="Mark paid"
                        title={`Pay ${periodName(hq.rentMonth)}'s rent?`}
                        description={`Marks ${eb(hq.rent.due)} paid for ${periodName(hq.rentMonth)}, paid some other way than the crew fund.`}
                        onConfirm={() => pay.mutate(false)}
                        className="text-foreground"
                    />
                </div>
            )}
        </div>
    );
}

/** The HQ's record sheet: picture, name, where, what it is, rent and beds. Founders edit it. */
export function HqRecord({ crew, hq }: { crew: CrewView; hq: CrewHqView }) {
    const me = useUser();
    const [editing, setEditing] = useState(false);
    const place = placeOf(hq);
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
            <Listing place={place} />
            {!hq.living && <Say>{canEdit ? 'pick where the HQ is to set its rent and beds.' : "the founders haven't said where the HQ is yet."}</Say>}
        </Card>
    );
}

const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(5 - n);

/** A listed property's line, HQ potential and what's there. */
function Listing({ place }: { place: HqLocation | null }) {
    if (!place?.features) return null;
    return (
        <div className="cut space-y-2 bg-muted px-4 py-3 text-sm [--cut:8px]">
            <p className="flex flex-wrap items-baseline gap-x-3">
                <span className="font-display text-xs tracking-widest text-accent uppercase">HQ potential</span>
                <span className="text-primary" aria-label={`${place.stars} out of 5`}>
                    {stars(place.stars ?? 0)}
                </span>
                <span className="ml-auto text-xs text-muted-foreground">{eb(place.price)} to buy</span>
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
                customBeds: bedsEntered(form.living) && form.customBeds ? Number(form.customBeds) : null,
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
                    <Label help="sets the HQ's rent, beds and parking: a place on the living table, or a listed property. Rent Reduction makes the rent one category cheaper; the place itself stays the same.">Place</Label>
                    <Select
                        value={form.living}
                        onChange={(living) => set({ living })}
                        placeholder="Pick a place..."
                        options={[
                            ...HQ_PLACES.map((l) => ({
                                value: l.key,
                                label: l.label,
                                hint: `${HQ_LISTINGS.includes(l) ? 'listing · ' : `${l.beds ?? 0} beds · `}${eb(l.rent)}/mo${l.stars ? ` · ${'★'.repeat(l.stars)}` : ''}`,
                            })),
                            { value: CUSTOM_LIVING, label: 'Its own rent and beds' },
                        ]}
                    />
                </div>
                <Listing place={placeOf(form)} />
                {bedsEntered(form.living) && (
                    <div className="grid grid-cols-2 gap-2">
                        {form.living === CUSTOM_LIVING && (
                            <div>
                                <Label htmlFor="hq-rent">Rent a month (eb)</Label>
                                <Input id="hq-rent" type="number" min={0} value={form.customRent} onChange={(e) => set({ customRent: e.target.value })} />
                            </div>
                        )}
                        <div>
                            <Label htmlFor="hq-beds" help={form.living === CUSTOM_LIVING ? undefined : "the listing doesn't say: how many beds the place has. it sets how many Rent Reduction Upgrades it takes."}>
                                Beds
                            </Label>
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
            <CardTitle help="at noon on the 1st (Night City time) the rent comes out of the crew fund if there's enough, and founders get a DM either way. otherwise a founder pays it on the HQ page.">Rent</CardTitle>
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

/** The crew fund: what's in it, members putting money in, and what came in and went out. */
export function FundCard({ crew, hq }: { crew: CrewView; hq: CrewHqView }) {
    const me = useUser();
    const tz = useTimeZone();
    const mine = crew.members.filter((m) => m.ownerId === me.id && m.status === 'active');
    const [runnerId, setRunnerId] = useState(mine[0]?.id ?? '');
    const [amount, setAmount] = useState('');
    const runner = mine.find((m) => m.id === runnerId) ?? mine[0];
    // A runner who banks puts money in from one of their accounts
    const { data: choices } = useBankChoices(mine.length > 0);
    const accounts = (choices ?? []).filter((a) => a.runnerId === runner?.id);
    const [picked, setPicked] = useState('');
    const account = accounts.find((a) => a.id === picked) ?? accounts.find((a) => a.primary) ?? accounts[0];
    const n = Number(amount);
    const valid = amount !== '' && Number.isInteger(n) && n >= 1 && n <= MAX_FUND_DONATION && (!account || n <= account.balance);
    const donate = useAction(() => api(`/api/crews/${crew.id}/hq/fund`, 'POST', { runnerId: runner!.id, amount: n, accountId: account?.id ?? null }), () => `${eb(n)} in the crew fund.`, () => setAmount(''));
    const { balance } = hq.fund;
    const due = hq.rent.due;

    return (
        <Card className="space-y-3">
            <CardTitle help="money the crew keeps together. any member can put some in. at noon on the 1st, the HQ's rent comes out of it if there's enough.">Crew fund</CardTitle>
            <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-display text-3xl leading-none text-primary">{eb(balance)}</span>
                {due > 0 && <span className="text-xs text-muted-foreground uppercase">{balance >= due ? `covers the ${eb(due)} rent` : `${eb(due - balance)} short of the ${eb(due)} rent`}</span>}
            </p>
            {runner && (
                <div className="flex flex-wrap items-end gap-2">
                    {mine.length > 1 && (
                        <div className="min-w-32">
                            <Label htmlFor="fund-runner">As</Label>
                            <Select id="fund-runner" value={runner.id} onChange={setRunnerId} options={mine.map((m) => ({ value: m.id, label: m.handle }))} />
                        </div>
                    )}
                    {account && (
                        <div className="min-w-40">
                            <Label htmlFor="fund-account">From</Label>
                            <Select id="fund-account" value={account.id} onChange={setPicked} options={accounts.map((a) => ({ value: a.id, label: a.name, hint: eb(a.balance) }))} />
                        </div>
                    )}
                    <div className="w-36">
                        <Label htmlFor="fund-amount">Amount (eb)</Label>
                        <Input id="fund-amount" type="number" inputMode="numeric" min={1} max={MAX_FUND_DONATION} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 500" />
                    </div>
                    <ConfirmButton
                        variant="outline"
                        size="sm"
                        label="Put in"
                        disabled={!valid || donate.isPending}
                        title={`Put ${valid ? eb(n) : 'eb'} in the crew fund?`}
                        description={`${valid ? eb(n) : 'It'} from ${runner.handle}${account ? `'s ${account.name} account` : ''} goes into ${crew.name}'s fund, for the crew to use.`}
                        onConfirm={() => donate.mutate()}
                        className="mb-0.5"
                    />
                </div>
            )}
            {canManageCrew(me, crew) && balance > 0 && <Withdraw crew={crew} balance={balance} />}
            {hq.fund.entries.length ? (
                <ul className="space-y-1 text-sm">
                    {hq.fund.entries.map((e) => (
                        <li key={e.id} className="flex gap-3">
                            <span className={e.amount > 0 ? 'w-24 shrink-0 font-display text-success' : 'w-24 shrink-0 font-display text-destructive'}>
                                {e.amount > 0 ? '+' : '−'}
                                {eb(Math.abs(e.amount))}
                            </span>
                            <span className="min-w-0 truncate">{e.note ?? e.by}</span>
                            <span className="ml-auto shrink-0 text-xs text-muted-foreground">{[e.note && e.by, new Date(e.at).toLocaleDateString('en-GB', { timeZone: tz })].filter(Boolean).join(' · ')}</span>
                        </li>
                    ))}
                </ul>
            ) : (
                <Say>nothing in it yet.</Say>
            )}
        </Card>
    );
}

/** Founders take money out of the fund, saying what for. */
function Withdraw({ crew, balance }: { crew: CrewView; balance: number }) {
    const [open, setOpen] = useState(false);
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');
    const [to, setTo] = useState('');
    const toRunner = crew.members.find((m) => m.id === to);
    const n = Number(amount);
    const valid = amount !== '' && Number.isInteger(n) && n >= 1 && n <= balance && note.trim() !== '';
    const take = useAction(() => api(`/api/crews/${crew.id}/hq/fund/withdraw`, 'POST', { amount: n, note: note.trim(), toRunnerId: to || null }), () => `${eb(n)} out of the crew fund.`, () => {
        setAmount('');
        setNote('');
        setOpen(false);
    });
    if (!open)
        return (
            <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
                Take money out
            </Button>
        );
    return (
        <div className="cut-frame flex flex-wrap items-end gap-2 p-3 [--cut:8px]">
            <div className="w-36">
                <Label htmlFor="fund-out">Amount (eb)</Label>
                <Input id="fund-out" type="number" inputMode="numeric" min={1} max={balance} value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
            <div className="min-w-40 flex-1">
                <Label htmlFor="fund-out-note">What for</Label>
                <Input id="fund-out-note" value={note} maxLength={120} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Ammo for the Kabuki job" />
            </div>
            <div className="min-w-40">
                <Label htmlFor="fund-out-to">Pay to</Label>
                <Select
                    id="fund-out-to"
                    value={to}
                    onChange={setTo}
                    options={[{ value: '', label: 'Nobody (spent)' }, ...crew.members.filter((m) => m.status === 'active').map((m) => ({ value: m.id, label: m.handle }))]}
                />
            </div>
            <ConfirmButton
                variant="outline"
                size="sm"
                label="Take out"
                disabled={!valid || take.isPending}
                title={`Take ${valid ? eb(n) : 'eb'} out of the crew fund?`}
                description={`For ${note.trim() || '...'}.${toRunner ? ` It goes into ${toRunner.handle}'s primary account, if they bank.` : ''} That leaves ${eb(balance - (valid ? n : 0))} in it.`}
                onConfirm={() => take.mutate()}
                className="mb-0.5"
            />
            <Button variant="ghost" size="sm" className="mb-0.5" onClick={() => setOpen(false)}>
                Cancel
            </Button>
        </div>
    );
}
