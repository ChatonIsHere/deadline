import { canManageCrew } from '@shared/permissions';
import { CUSTOM_LIMITS, CUSTOM_LIVING, periodName } from '@shared/downtime';
import { bedsEntered, HQ_LISTINGS, HQ_PLACES, type HqLocation, placeOf } from '@shared/hq';
import { type CrewAccountView, type CrewHqView, type CrewView, MAX_FUND_DONATION, MAX_GOAL } from '@shared/schemas';
import { TriangleAlert } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Alert, ConfirmButton, Eb, FieldError, Help, Money, Say, Stat } from '@/components/common';
import { Goal } from '@/components/goal';
import { UploadButton } from '@/components/upload-button';
import { Button } from '@/components/ui/button';
import { CrewMoneyChart } from '@/components/money-chart';
import { Card, CardTitle, headingClass, overlineClass } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { SteadyPanels, SteadyTabsContent, Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api, artPreviewUrl, useAction, useBankChoices, useUser } from '@/lib/api';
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
    const bills = hq.accounts.find((a) => a.bills) ?? hq.accounts[0];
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
                <div className="cut grid aspect-video w-full place-items-center bg-muted text-sm text-muted-foreground [--cut:14px]">No picture yet.</div>
            )}
            {hq.location && <p className="text-sm text-muted-foreground">{hq.location}</p>}
            {hq.description && <p className="text-sm whitespace-pre-line">{hq.description}</p>}
            <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                <Fact label="Place">{hq.living === CUSTOM_LIVING ? 'Its own' : (place?.label ?? 'Not set')}</Fact>
                <Fact label="Rent">
                    {hq.rent.due !== hq.rent.base ? (
                        <>
                            <Eb amount={hq.rent.due} /> <s className="text-muted-foreground"><Eb amount={hq.rent.base} /></s>
                        </>
                    ) : (
                        eb(hq.rent.due)
                    )}
                    {hq.rent.discount > 0 && <span className="block text-xs text-muted-foreground">{hq.rent.discount}% off from the admins</span>}
                    {hq.rentFrom && hq.rentFrom > hq.rentMonth && <span className="block text-xs text-muted-foreground">from {periodName(hq.rentFrom)}</span>}
                </Fact>
                <Fact label="Beds">{hq.beds ?? '—'}</Fact>
                <Fact label="Parking">{hq.parking ?? '—'}</Fact>
            </dl>
            <Listing place={place} />
            {!hq.living && <Say>no place picked yet.</Say>}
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
        // A listed property shows its own beds and parking until the founders change them
        customBeds: String(hq.customBeds ?? (bedsEntered(hq.living) ? (placeOf(hq)?.beds ?? '') : '')),
        customParking: String(hq.customParking ?? (bedsEntered(hq.living) ? (placeOf(hq)?.parking ?? '') : '')),
        imageId: hq.imageId,
    });
    // Picking a listed property fills in its beds and parking, to change if they're different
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
                customParking: bedsEntered(form.living) && form.customParking ? Number(form.customParking) : null,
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
                    onChange={pickPlace}
                    placeholder="Pick a place..."
                    options={[
                        ...HQ_PLACES.map((l) => ({
                            value: l.key,
                            label: l.label,
                            hint: `${HQ_LISTINGS.includes(l) ? 'listing · ' : ''}${l.beds ?? 0} beds · ${l.parking ?? 0} parking · ${eb(l.rent)}/mo${l.stars ? ` · ${'★'.repeat(l.stars)}` : ''}`,
                        })),
                        { value: CUSTOM_LIVING, label: 'Its own rent, beds and parking' },
                    ]}
                />
            </div>
            <Listing place={placeOf(form)} />
            {bedsEntered(form.living) && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {form.living === CUSTOM_LIVING && (
                        <div>
                            <Label htmlFor="hq-rent">Rent a month (eb)</Label>
                            <Input id="hq-rent" type="number" min={0} max={CUSTOM_LIMITS.rent} value={form.customRent} onChange={(e) => set({ customRent: e.target.value })} />
                        </div>
                    )}
                    <div>
                        <Label htmlFor="hq-beds" help={form.living === CUSTOM_LIVING ? 'it sets how many Rent Reduction Upgrades it takes.' : "the listing doesn't say, so this starts at a place on the living table with about the same rent. change it if yours has more or fewer. it sets how many Rent Reduction Upgrades it takes."}>
                            Beds
                        </Label>
                        <Input id="hq-beds" type="number" min={0} max={50} value={form.customBeds} onChange={(e) => set({ customBeds: e.target.value })} />
                    </div>
                    <div>
                        <Label htmlFor="hq-parking" help={form.living === CUSTOM_LIVING ? 'how many vehicles the crew can keep there.' : "the listing doesn't say, so this starts at a place on the living table with about the same rent (none for industrial ones). change it if yours has more or fewer: it's how many vehicles the crew can keep there."}>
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

/** Rent paid month by month. */
export function RentCard({ hq }: { hq: CrewHqView }) {
    const tz = useTimeZone();
    return (
        <Card className="space-y-3">
            <CardTitle help="at noon on the 1st (Night City time) the rent comes out of the crew's bills account if there's enough (nothing comes out of the others), and founders get a DM either way. otherwise a founder pays it on the HQ page, from any account.">Rent</CardTitle>
            <Stat value={<Eb amount={hq.rent.due} />} label="a month" />
            {hq.payments.length ? (
                <ul className="space-y-1 text-sm">
                    {hq.payments.map((p) => (
                        <li key={p.period} className="flex gap-3">
                            <span className="w-24 shrink-0 font-display">{periodName(p.period)} {p.period.slice(0, 4)}</span>
                            <span><Eb amount={p.amount} /></span>
                            <span className="ml-auto text-xs text-muted-foreground">{[p.by, formatDay(p.at, tz)].filter(Boolean).join(' · ')}</span>
                        </li>
                    ))}
                </ul>
            ) : (
                <Say>{hq.rentFrom && hq.rentFrom > hq.rentMonth ? `rent starts in ${periodName(hq.rentFrom)}.` : 'no rent paid yet.'}</Say>
            )}
        </Card>
    );
}

/**
 * The crew's accounts down the side of its Banking tab, like a runner's on their bank page: what's
 * in each, with its goal, then founders' Manage accounts.
 */
export function CrewAccounts({ crew, hq }: { crew: CrewView; hq: CrewHqView }) {
    const me = useUser();
    const founder = canManageCrew(me, crew);
    return (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
            {hq.accounts.map((a, n) => (
                // An odd one out at the end fills the row on phones
                <Card key={a.id} className={cn('p-4', n === hq.accounts.length - 1 && hq.accounts.length % 2 === 1 && 'col-span-2 lg:col-span-1')}>
                    <p className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="truncate text-accent">{a.name}</span>
                        <Tags account={a} />
                    </p>
                    <Money roll amount={a.balance} className="text-lg" />
                    {a.goal && <Goal balance={a.balance} goal={a.goal} className="mt-1" />}
                </Card>
            ))}
            {founder && (
                <div className="col-span-2 lg:col-span-1">
                    <ManageCrewAccounts crew={crew} hq={hq} />
                </div>
            )}
        </div>
    );
}

/** The crew's money over time, then what came in and went out of its accounts, newest first, and whether the rent account covers the rent. */
export function CrewHistory({ crew, hq, className }: { crew: CrewView; hq: CrewHqView; className?: string }) {
    const tz = useTimeZone();
    const bills = hq.accounts.find((a) => a.bills) ?? hq.accounts[0];
    const due = hq.rent.due;
    return (
        <div className={cn('space-y-5', className)}>
            <CrewMoneyChart crewId={crew.id} />
            <Card className="space-y-4">
                <CardTitle help="money the crew keeps together. any member puts money in; founders take it out and move it around. money sent to the crew lands in the primary one, and at noon on the 1st the HQ's rent comes out of the rent one if it covers it.">History</CardTitle>
                {due > 0 && bills && (
                    <p className={cn('text-xs uppercase', bills.balance >= due ? 'text-muted-foreground' : 'text-destructive')}>
                        {bills.name} {bills.balance >= due ? `covers the ${eb(due)} rent` : `is ${eb(due - bills.balance)} short of the ${eb(due)} rent`}
                    </p>
                )}
                {hq.fund.entries.length ? (
                    <ul className="space-y-1 text-sm">
                        {hq.fund.entries.map((e) => (
                            <li key={e.id} className="flex items-start gap-3">
                                <span className={e.amount > 0 ? 'w-24 shrink-0 font-display text-success' : 'w-24 shrink-0 font-display text-destructive'}>
                                    {e.amount > 0 ? '+' : '−'}
                                    <Eb amount={Math.abs(e.amount)} />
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

/** PRIMARY (money sent to the crew lands here) and RENT (the HQ's rent comes out of it) */
function Tags({ account: a }: { account: CrewAccountView }) {
    if (!a.primary && !a.bills) return null;
    return (
        <span className="flex shrink-0 gap-1.5 text-2xs tracking-wider uppercase">
            {a.primary && <span className="text-primary">primary</span>}
            {a.bills && <span className="text-success">rent</span>}
        </span>
    );
}

/** What each tab of the crew's money card does, behind its "?" */
const CREW_MONEY_HELP: Record<string, string> = {
    'put in': "from one of your runners' accounts into one of the crew's, for the crew to use.",
    move: "between the crew's accounts. the reference is optional.",
    'take out': "out of a crew account and spent, or paid into a member's primary account. say what for: the crew sees it.",
};

/**
 * Putting money in (any member with a runner in the crew), moving it between the crew's accounts
 * and taking it out (founders), as tabs of one card like the bank page's money card.
 */
export function CrewMoneyCard({ crew, hq }: { crew: CrewView; hq: CrewHqView }) {
    const me = useUser();
    const founder = canManageCrew(me, crew);
    const mine = crew.members.filter((m) => m.ownerId === me.id && m.status === 'active');
    const tabs = [mine.length > 0 && 'put in', founder && hq.accounts.length > 1 && 'move', founder && 'take out'].filter((t): t is string => !!t);
    const [tab, setTab] = useState(tabs[0]);
    if (!tabs.length || !hq.accounts.length) return null;
    const shown = tabs.includes(tab) ? tab : tabs[0];
    return (
        <Card className="p-4">
            <Tabs value={shown} onValueChange={setTab}>
                <div className="mb-4 flex items-center gap-2">
                    <TabsList className="min-w-0 flex-1">
                        {tabs.map((t) => (
                            <TabsTrigger key={t} value={t} className="min-w-0 flex-1 px-0 text-xs tracking-normal">
                                {t}
                            </TabsTrigger>
                        ))}
                    </TabsList>
                    <Help>{CREW_MONEY_HELP[shown]}</Help>
                </div>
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
/** A tab's form: as tall as the tallest tab, the fields spread out to fill it, the button at the bottom */
const tabForm = 'flex h-full flex-col justify-between gap-2';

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
    const short = whole(amount) && !!account && n > account.balance;
    const valid = !!target && whole(amount) && n <= MAX_FUND_DONATION && !short;
    useUnsavedChanges(!!amount);
    const donate = useAction(
        () => api(`/api/crews/${crew.id}/hq/fund`, 'POST', { runnerId: runner!.id, amount: n, accountId: account?.id ?? null, crewAccountId: target!.id }),
        () => `${eb(n)} in ${target?.name}.`,
        () => setAmount(''),
    );
    if (!runner) return null;
    return (
        <form
            className={tabForm}
            onSubmit={(e) => {
                e.preventDefault();
                if (valid) donate.mutate();
            }}
        >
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
            {hq.accounts.length > 1 && target && (
                <div>
                    <Label htmlFor="fund-into">Into</Label>
                    <Select id="fund-into" value={target.id} onChange={setInto} options={hq.accounts.map((a) => ({ value: a.id, label: a.name, hint: eb(a.balance) }))} />
                </div>
            )}
            <Input type="number" inputMode="numeric" min={1} max={MAX_FUND_DONATION} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="eb" aria-label="Put in: amount" />
            {short && (
                <FieldError>
                    {account!.name} only has <Eb amount={account!.balance} />.
                </FieldError>
            )}
            <Button type="submit" className="w-full" disabled={!valid || donate.isPending}>
                Put in
            </Button>
        </form>
    );
}

/** Founders move money between two of the crew's accounts. */
function MoveBetween({ crew, hq }: { crew: CrewView; hq: CrewHqView }) {
    const [fromId, setFromId] = useState('');
    const [toId, setToId] = useState('');
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');
    const from = hq.accounts.find((a) => a.id === fromId) ?? hq.accounts.find((a) => a.balance > 0) ?? hq.accounts[0];
    const targets = hq.accounts.filter((a) => a.id !== from.id);
    const to = targets.find((a) => a.id === toId) ?? targets[0];
    const n = Number(amount);
    const short = whole(amount) && n > from.balance;
    const valid = !!to && whole(amount) && !short;
    useUnsavedChanges(!!amount || !!note.trim());
    const move = useAction(
        () => api(`/api/crews/${crew.id}/hq/accounts/move`, 'POST', { from: from.id, to: to!.id, amount: n, note: note.trim() }),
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
            <div>
                <Label htmlFor="move-to">To</Label>
                <Select id="move-to" value={to?.id ?? ''} onChange={setToId} options={targets.map((a) => ({ value: a.id, label: a.name, hint: eb(a.balance) }))} />
            </div>
            <Input type="number" min={1} max={from.balance} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="eb" aria-label="Move: amount" />
            <Input value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder="Reference" aria-label="Move: reference (optional)" />
            {short && (
                <FieldError>
                    {from.name} only has <Eb amount={from.balance} />.
                </FieldError>
            )}
            <Button type="submit" className="w-full" disabled={!valid || move.isPending}>
                Move
            </Button>
        </form>
    );
}

/** Founders take money out of one of the crew's accounts, saying what for. */
function Withdraw({ crew, hq }: { crew: CrewView; hq: CrewHqView }) {
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');
    const [to, setTo] = useState('');
    const [fromId, setFromId] = useState('');
    const from = hq.accounts.find((a) => a.id === fromId) ?? hq.accounts.find((a) => a.balance > 0) ?? hq.accounts[0];
    const toRunner = crew.members.find((m) => m.id === to);
    const n = Number(amount);
    const short = whole(amount) && n > from.balance;
    const valid = whole(amount) && !short && note.trim() !== '';
    useUnsavedChanges(!!amount || !!note.trim());
    const take = useAction(
        () => api(`/api/crews/${crew.id}/hq/fund/withdraw`, 'POST', { amount: n, note: note.trim(), toRunnerId: to || null, crewAccountId: from.id }),
        () => `${eb(n)} out of ${from.name}.`,
        () => {
            setAmount('');
            setNote('');
        },
    );
    return (
        <form className={tabForm} onSubmit={(e) => e.preventDefault()}>
            {hq.accounts.length > 1 && (
                <div>
                    <Label htmlFor="fund-out-from">From</Label>
                    <Select id="fund-out-from" value={from.id} onChange={setFromId} options={hq.accounts.map((a) => ({ value: a.id, label: a.name, hint: eb(a.balance) }))} />
                </div>
            )}
            <div>
                <Label htmlFor="fund-out-to">Pay to</Label>
                <Select
                    id="fund-out-to"
                    value={to}
                    onChange={setTo}
                    options={[{ value: '', label: 'Nobody (spent)' }, ...crew.members.filter((m) => m.status === 'active').map((m) => ({ value: m.id, label: m.handle }))]}
                />
            </div>
            <Input type="number" inputMode="numeric" min={1} max={from.balance} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="eb" aria-label="Take out: amount" />
            <Input value={note} maxLength={120} onChange={(e) => setNote(e.target.value)} placeholder="What for" aria-label="Take out: what for" />
            {short && (
                <FieldError>
                    {from.name} only has <Eb amount={from.balance} />.
                </FieldError>
            )}
            <ConfirmButton
                variant="default"
                label="Take out"
                className="w-full"
                disabled={!valid || take.isPending}
                title={`Take ${valid ? eb(n) : 'eb'} out of ${from.name}?`}
                description={`For ${note.trim() || '...'}.${toRunner ? ` It goes into ${toRunner.handle}'s primary account, if they bank.` : ''} That leaves ${eb(from.balance - (valid ? n : 0))} in it.`}
                onConfirm={() => take.mutate()}
            />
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
                    <DialogTitle>{crew.name}'s accounts</DialogTitle>
                    <div className="mt-5 space-y-4">
                        {hq.accounts.map((a) => (
                            <ManageCrewAccount key={a.id} crew={crew} account={a} onlyOne={hq.accounts.length === 1} />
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
function ManageCrewAccount({ crew, account: a, onlyOne }: { crew: CrewView; account: CrewAccountView; onlyOne: boolean }) {
    const me = useUser();
    const [editing, setEditing] = useState<'name' | 'goal' | null>(null);
    const [name, setName] = useState(a.name);
    const [goal, setGoal] = useState(a.goal ? String(a.goal) : '');
    const url = `/api/crews/${crew.id}/hq/accounts/${a.id}`;
    const patch = useAction((body: object) => api(url, 'PATCH', body), editing === 'goal' ? (goal ? 'goal set.' : 'goal taken off.') : 'renamed.', () => setEditing(null));
    const close = useAction(() => api(`${url}/close`, 'POST'), `${a.name} closed.`);
    const goalValid = !goal || whole(goal);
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
            {closeWhy && <p className="text-xs text-muted-foreground">can't close: {closeWhy}</p>}
            {editing && (
                <form
                    className="flex gap-2"
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (editing === 'name' ? name.trim() : goalValid) patch.mutate(editing === 'name' ? { name: name.trim() } : { goal: goal ? Number(goal) : null });
                    }}
                >
                    {editing === 'name' ? (
                        <Input className="min-w-0 flex-1" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} aria-label="Account name" autoFocus />
                    ) : (
                        <Input className="min-w-0 flex-1" type="number" min={1} max={MAX_GOAL} value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Saving up to (eb). Empty: no goal" aria-label="Goal (eb)" autoFocus />
                    )}
                    <Button type="submit" disabled={(editing === 'name' ? !name.trim() : !goalValid) || patch.isPending}>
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
