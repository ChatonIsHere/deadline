import { canManageCrew } from '@shared/permissions';
import { CUSTOM_LIVING, periodName } from '@shared/downtime';
import { bedsEntered, HQ_LISTINGS, HQ_PLACES, type HqLocation, placeOf } from '@shared/hq';
import { type CrewAccountView, type CrewHqView, type CrewView, MAX_FUND_DONATION } from '@shared/schemas';
import { TriangleAlert } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { ConfirmButton, Money, Say } from '@/components/common';
import { Goal } from '@/components/goal';
import { UploadButton } from '@/components/upload-button';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { api, artPreviewUrl, useAction, useBankChoices, useUser } from '@/lib/api';
import { useTimeZone } from '@/lib/time';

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
    const bills = hq.accounts.find((a) => a.bills) ?? hq.accounts[0];
    return (
        <div role="alert" className="cut flex flex-wrap items-center gap-x-4 gap-y-2 bg-destructive px-5 py-4 text-destructive-foreground [--cut:14px]">
            <TriangleAlert className="size-8 shrink-0" />
            <div className="min-w-64 flex-1">
                <p className="font-display text-xl tracking-wider uppercase">Rent due: {eb(hq.rent.due)}</p>
                <p className="text-sm">
                    {periodName(hq.rentMonth)}'s rent on the HQ isn't paid. Pay up before the landlord sends someone round.{' '}
                    {bills && `${bills.name}, which pays the rent, has ${eb(bills.balance)}.`}
                </p>
            </div>
            {founder && (
                <div className="flex flex-wrap gap-2">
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

    return (
        <Card className="space-y-4">
            {/* In a window, so the page doesn't change shape around it */}
            <Dialog open={editing} onOpenChange={setEditing}>
                <DialogContent className="max-w-2xl">
                    <DialogTitle>Edit the HQ</DialogTitle>
                    <DialogDescription className="sr-only">its picture, name, where it is and what it is.</DialogDescription>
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
                    {hq.rent.discount > 0 && <span className="block text-xs text-muted-foreground">{hq.rent.discount}% off from the admins</span>}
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
    );
}

/** Rent paid month by month. */
export function RentCard({ hq }: { hq: CrewHqView }) {
    const tz = useTimeZone();
    return (
        <Card className="space-y-3">
            <CardTitle help="at noon on the 1st (Night City time) the rent comes out of the crew's bills account if there's enough (nothing comes out of the others), and founders get a DM either way. otherwise a founder pays it on the HQ page, from any account.">Rent</CardTitle>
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

/** The crew's accounts: what's in each, members putting money in, founders running them, and what came in and went out. */
export function FundCard({ crew, hq }: { crew: CrewView; hq: CrewHqView }) {
    const me = useUser();
    const tz = useTimeZone();
    const founder = canManageCrew(me, crew);
    const bills = hq.accounts.find((a) => a.bills) ?? hq.accounts[0];
    const due = hq.rent.due;

    return (
        <Card className="space-y-4">
            <CardTitle
                help="money the crew keeps together. any member puts money in; founders take it out, move it between accounts and run them. money sent to the crew lands in the primary one. at noon on the 1st, the HQ's rent comes out of the bills one if it covers it."
                actions={
                    founder && (
                        <>
                            {hq.fund.balance > 0 && <Withdraw crew={crew} hq={hq} />}
                            {hq.accounts.length > 1 && hq.fund.balance > 0 && <MoveBetween crew={crew} hq={hq} />}
                            <OpenCrewAccount crew={crew} />
                        </>
                    )
                }
            >
                Crew accounts
            </CardTitle>
            <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-display text-3xl leading-none text-primary">{eb(hq.fund.balance)}</span>
                {hq.accounts.length > 1 && <span className="text-xs text-muted-foreground uppercase">across {hq.accounts.length} accounts</span>}
                {due > 0 && bills && (
                    <span className="text-xs text-muted-foreground uppercase">
                        {bills.name} {bills.balance >= due ? `covers the ${eb(due)} rent` : `is ${eb(due - bills.balance)} short of the ${eb(due)} rent`}
                    </span>
                )}
            </p>
            <ul className="grid gap-3 sm:grid-cols-2">
                {hq.accounts.map((a) => (
                    <CrewAccount key={a.id} crew={crew} account={a} founder={founder} onlyOne={hq.accounts.length === 1} />
                ))}
            </ul>
            <PutIn crew={crew} hq={hq} />
            {hq.fund.entries.length ? (
                <ul className="space-y-1 text-sm">
                    {hq.fund.entries.map((e) => (
                        <li key={e.id} className="flex items-start gap-3">
                            <span className={e.amount > 0 ? 'w-24 shrink-0 font-display text-success' : 'w-24 shrink-0 font-display text-destructive'}>
                                {e.amount > 0 ? '+' : '−'}
                                {eb(Math.abs(e.amount))}
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block break-words">{e.note ?? e.by ?? 'Money in'}</span>
                                <span className="block text-xs text-muted-foreground">
                                    {[hq.accounts.length > 1 && e.account, e.note && e.by, new Date(e.at).toLocaleDateString('en-GB', { timeZone: tz })].filter(Boolean).join(' · ')}
                                </span>
                            </span>
                        </li>
                    ))}
                </ul>
            ) : (
                <Say>nothing in them yet.</Say>
            )}
        </Card>
    );
}

/** One of the crew's accounts. Founders rename it, set its goal, make it the primary or bills one, or close it. */
function CrewAccount({ crew, account: a, founder, onlyOne }: { crew: CrewView; account: CrewAccountView; founder: boolean; onlyOne: boolean }) {
    const me = useUser();
    const [managing, setManaging] = useState(false);
    const [name, setName] = useState(a.name);
    const [goal, setGoal] = useState(a.goal ? String(a.goal) : '');
    const url = `/api/crews/${crew.id}/hq/accounts/${a.id}`;
    const patch = useAction((body: object) => api(url, 'PATCH', body), 'account updated.');
    const close = useAction(() => api(`${url}/close`, 'POST'), `${a.name} closed.`);
    const goalValid = !goal || (Number.isInteger(Number(goal)) && Number(goal) >= 1);
    const closeWhy = onlyOne ? 'the crew keeps one account open.' : a.balance && !me.isAdmin ? 'only an empty account closes: move its money out first.' : null;
    return (
        <li className="cut-frame space-y-1 p-3 [--cut:8px]">
            <p className="flex items-baseline justify-between gap-2 text-xs">
                <span className="truncate text-accent">{a.name}</span>
                <span className="flex shrink-0 gap-1.5 text-[10px] tracking-wider uppercase">
                    {a.primary && <span className="text-primary">primary</span>}
                    {a.bills && <span className="text-success">rent</span>}
                </span>
            </p>
            <Money amount={a.balance} className="block text-xl" />
            {a.goal && <Goal balance={a.balance} goal={a.goal} />}
            {founder &&
                (!managing ? (
                    <button type="button" className="text-xs text-accent hover:underline" onClick={() => setManaging(true)}>
                        manage
                    </button>
                ) : (
                    <div className="space-y-2 pt-2">
                        <form
                            className="flex gap-2"
                            onSubmit={(e) => {
                                e.preventDefault();
                                if (name.trim() && goalValid) patch.mutate({ name: name.trim(), goal: goal ? Number(goal) : null });
                            }}
                        >
                            <Input className="h-8 min-w-0 flex-1" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} aria-label="Account name" />
                            <Input className="h-8 w-32" type="number" min={1} value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Goal (eb)" aria-label="Goal (eb), empty for none" />
                            <Button size="sm" type="submit" disabled={!name.trim() || !goalValid || patch.isPending}>
                                Save
                            </Button>
                        </form>
                        <div className="flex flex-wrap gap-2">
                            {!a.primary && (
                                <Button size="sm" variant="outline" onClick={() => patch.mutate({ primary: true })} disabled={patch.isPending}>
                                    Make primary
                                </Button>
                            )}
                            {!a.bills && (
                                <Button size="sm" variant="outline" onClick={() => patch.mutate({ bills: true })} disabled={patch.isPending}>
                                    Pay rent from it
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
                            <Button size="sm" variant="outline" onClick={() => setManaging(false)}>
                                Done
                            </Button>
                        </div>
                        {closeWhy && <p className="text-xs text-muted-foreground">can't close: {closeWhy}</p>}
                    </div>
                ))}
        </li>
    );
}

/** A member puts money in one of the crew's accounts, as one of their runners in it. */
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
    const target = hq.accounts.find((a) => a.id === into) ?? hq.accounts.find((a) => a.primary) ?? hq.accounts[0];
    const n = Number(amount);
    const valid = !!target && amount !== '' && Number.isInteger(n) && n >= 1 && n <= MAX_FUND_DONATION && (!account || n <= account.balance);
    const donate = useAction(
        () => api(`/api/crews/${crew.id}/hq/fund`, 'POST', { runnerId: runner!.id, amount: n, accountId: account?.id ?? null, crewAccountId: target!.id }),
        () => `${eb(n)} in ${target?.name}.`,
        () => setAmount(''),
    );
    if (!runner) return null;
    return (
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
            {hq.accounts.length > 1 && target && (
                <div className="min-w-40">
                    <Label htmlFor="fund-into">Into</Label>
                    <Select id="fund-into" value={target.id} onChange={setInto} options={hq.accounts.map((a) => ({ value: a.id, label: a.name, hint: eb(a.balance) }))} />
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
                title={`Put ${valid ? eb(n) : 'eb'} in ${target?.name}?`}
                description={`${valid ? eb(n) : 'It'} from ${runner.handle}${account ? `'s ${account.name} account` : ''} goes into ${crew.name}'s ${target?.name}, for the crew to use.`}
                onConfirm={() => donate.mutate()}
                className="mb-0.5"
            />
        </div>
    );
}

/** Founders take money out of one of the crew's accounts, saying what for. */
function Withdraw({ crew, hq }: { crew: CrewView; hq: CrewHqView }) {
    const [open, setOpen] = useState(false);
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');
    const [to, setTo] = useState('');
    const [fromId, setFromId] = useState('');
    const from = hq.accounts.find((a) => a.id === fromId) ?? hq.accounts.find((a) => a.balance > 0) ?? hq.accounts[0];
    const toRunner = crew.members.find((m) => m.id === to);
    const n = Number(amount);
    const valid = amount !== '' && Number.isInteger(n) && n >= 1 && n <= from.balance && note.trim() !== '';
    const take = useAction(
        () => api(`/api/crews/${crew.id}/hq/fund/withdraw`, 'POST', { amount: n, note: note.trim(), toRunnerId: to || null, crewAccountId: from.id }),
        () => `${eb(n)} out of ${from.name}.`,
        () => {
            setAmount('');
            setNote('');
            setOpen(false);
        },
    );
    if (!open)
        return (
            <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
                Take money out
            </Button>
        );
    return (
        <div className="cut-frame flex w-full flex-wrap items-end gap-2 p-3 [--cut:8px]">
            {hq.accounts.length > 1 && (
                <div className="min-w-40">
                    <Label htmlFor="fund-out-from">From</Label>
                    <Select id="fund-out-from" value={from.id} onChange={setFromId} options={hq.accounts.map((a) => ({ value: a.id, label: a.name, hint: eb(a.balance) }))} />
                </div>
            )}
            <div className="w-36">
                <Label htmlFor="fund-out">Amount (eb)</Label>
                <Input id="fund-out" type="number" inputMode="numeric" min={1} max={from.balance} value={amount} onChange={(e) => setAmount(e.target.value)} />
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
                title={`Take ${valid ? eb(n) : 'eb'} out of ${from.name}?`}
                description={`For ${note.trim() || '...'}.${toRunner ? ` It goes into ${toRunner.handle}'s primary account, if they bank.` : ''} That leaves ${eb(from.balance - (valid ? n : 0))} in it.`}
                onConfirm={() => take.mutate()}
                className="mb-0.5"
            />
            <Button variant="outline" size="sm" className="mb-0.5" onClick={() => setOpen(false)}>
                Cancel
            </Button>
        </div>
    );
}

/** Founders move money between two of the crew's accounts. */
function MoveBetween({ crew, hq }: { crew: CrewView; hq: CrewHqView }) {
    const [open, setOpen] = useState(false);
    const [fromId, setFromId] = useState('');
    const [toId, setToId] = useState('');
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');
    const from = hq.accounts.find((a) => a.id === fromId) ?? hq.accounts.find((a) => a.balance > 0) ?? hq.accounts[0];
    const targets = hq.accounts.filter((a) => a.id !== from.id);
    const to = targets.find((a) => a.id === toId) ?? targets[0];
    const n = Number(amount);
    const valid = !!to && Number.isInteger(n) && n >= 1 && n <= from.balance;
    const move = useAction(
        () => api(`/api/crews/${crew.id}/hq/accounts/move`, 'POST', { from: from.id, to: to!.id, amount: n, note: note.trim() }),
        () => `${eb(n)} moved to ${to?.name}.`,
        () => {
            setAmount('');
            setNote('');
            setOpen(false);
        },
    );
    if (!open)
        return (
            <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
                Move between accounts
            </Button>
        );
    return (
        <form
            className="cut-frame flex w-full flex-wrap items-end gap-2 p-3 [--cut:8px]"
            onSubmit={(e) => {
                e.preventDefault();
                if (valid) move.mutate();
            }}
        >
            <div className="min-w-36">
                <Label htmlFor="move-from">From</Label>
                <Select id="move-from" value={from.id} onChange={setFromId} options={hq.accounts.map((a) => ({ value: a.id, label: a.name, hint: eb(a.balance) }))} />
            </div>
            <div className="min-w-36">
                <Label htmlFor="move-to">To</Label>
                <Select id="move-to" value={to?.id ?? ''} onChange={setToId} options={targets.map((a) => ({ value: a.id, label: a.name, hint: eb(a.balance) }))} />
            </div>
            <div className="w-32">
                <Label htmlFor="move-amount">Amount (eb)</Label>
                <Input id="move-amount" type="number" min={1} max={from.balance} value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
            <div className="min-w-36 flex-1">
                <Label htmlFor="move-note">Reference</Label>
                <Input id="move-note" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder="Optional" />
            </div>
            <Button type="submit" size="sm" className="mb-0.5" disabled={!valid || move.isPending}>
                Move
            </Button>
            <Button type="button" variant="outline" size="sm" className="mb-0.5" onClick={() => setOpen(false)}>
                Cancel
            </Button>
        </form>
    );
}

/** Founders open another account for the crew, with what it's saving up to if they like. */
function OpenCrewAccount({ crew }: { crew: CrewView }) {
    const [open, setOpen] = useState(false);
    const [name, setName] = useState('');
    const [goal, setGoal] = useState('');
    const goalValid = !goal || (Number.isInteger(Number(goal)) && Number(goal) >= 1);
    const save = useAction(
        () => api(`/api/crews/${crew.id}/hq/accounts`, 'POST', { name: name.trim(), goal: goal ? Number(goal) : null }),
        () => `${name.trim()} opened.`,
        () => {
            setName('');
            setGoal('');
            setOpen(false);
        },
    );
    if (!open)
        return (
            <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
                Open another account
            </Button>
        );
    return (
        <form
            className="cut-frame flex w-full flex-wrap items-end gap-2 p-3 [--cut:8px]"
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
                <Input id="crew-account-goal" type="number" min={1} value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Optional" />
            </div>
            <Button type="submit" size="sm" className="mb-0.5" disabled={!name.trim() || !goalValid || save.isPending}>
                Open
            </Button>
            <Button type="button" variant="outline" size="sm" className="mb-0.5" onClick={() => setOpen(false)}>
                Cancel
            </Button>
        </form>
    );
}
