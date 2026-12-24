import { FREE_START, inVehicle, isRough, signed } from '@shared/downtime';
import { improvementRule } from '@shared/hq';
import { park, SPACE_KINDS, type SpaceKind, type Spaces, spaceCount } from '@shared/parking';
import { bedroomsIn, betterClass, CLASS_KEYS, classCost, fullPrice, MAX_PROPERTIES, needsRoom, PARKING_ACCESS, type PropertiesView, type PropertyAdminInput, propertyAdminInput, type PropertyRoomsInput, propertyRoomsInput, type PropertyRoomView, type PropertyTemplateView, type PropertyView, ROOM_CLASSES, ROOM_PURPOSES, type RoomClass, type RoomPurpose, suitsImprovement, type TemplateParking } from '@shared/properties';
import type { CrewHqView, RunnerCard, RunnerView } from '@shared/schemas';
import { useQuery } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';
import { Link } from 'react-router';
import { Alert, Choice, ConfirmDialog, Eb, FieldError, Help, Loading, Say } from '@/components/common';
import { Cost, Note, Parking, patched, PURPOSES, TakeOut, Tick, Whole, without } from '@/components/property-fields';
import { HomeOffers, LiveRough, MoveOut, OtherHome } from '@/components/runner-home';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, headingClass, overlineClass } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label, Textarea } from '@/components/ui/input';
import { MoreMenu } from '@/components/ui/menu';
import { Select } from '@/components/ui/select';
import { TagInput } from '@/components/ui/tag-input';
import { api, useAction, useBankChoices, useUser } from '@/lib/api';
import { useUnsavedChanges } from '@/lib/unsaved';
import { firstIssue } from '@/lib/utils';

/** Whose places: a runner, or a crew (with its HQ, for its accounts and parking) */
export type Holder = { kind: 'runners'; id: string; name: string; runner: RunnerView } | { kind: 'crews'; id: string; name: string; hq: CrewHqView };

export const useProperties = (kind: Holder['kind'], id: string | undefined, enabled = true) =>
    useQuery({ queryKey: ['properties', kind, id], queryFn: () => api<PropertiesView>(`/api/properties/of/${kind}/${id}`), retry: false, enabled: enabled && !!id });

const eb = (n: number) => `${n.toLocaleString('en-GB')}eb`;
const names = (list: { handle: string }[]) => list.map((r) => r.handle).join(', ');
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const homeWord = (h: Holder) => (h.kind === 'crews' ? 'HQ' : 'home');

/** Parking that's theirs to count on: not the street's */
function spacesOf(parking: readonly TemplateParking[]): Spaces[] {
    const out: Spaces[] = [];
    for (const p of parking) {
        if (p.access === 'street') continue;
        const row = out.find((s) => s.kind === p.kind);
        if (row) row.count += p.count;
        else out.push({ kind: p.kind, count: p.count });
    }
    return out;
}
const sleepsIn = (rooms: { beds: number; count?: number }[]) => rooms.reduce((n, r) => n + (r.beds ? (r.count ?? 1) : 0), 0);

type Window = { what: 'take' } | { what: 'move' | 'rooms' | 'spots' | 'buy' | 'sell' | 'handover' | 'numbers' | 'leave' | 'install'; id: string } | { what: 'class'; id: string; room: string };

/**
 * The places a runner or crew rents and owns: finding and moving to one, who has which room and
 * parking space, buying, selling, leaving. On a runner's Lifestyle page, and a crew's Property tab.
 */
export function PropertyCard({ holder, id }: { holder: Holder; id?: string }) {
    const me = useUser();
    const { data, isError } = useProperties(holder.kind, holder.id);
    const [open, setOpen] = useState<Window | null>(null);
    const close = () => setOpen(null);
    if (isError) return null;
    if (!data) return <Loading>pulling the deeds...</Loading>;
    const full = data.properties.length >= MAX_PROPERTIES;
    const picked = open && 'id' in open ? data.properties.find((p) => p.id === open.id) : undefined;
    const crew = holder.kind === 'crews';
    return (
        <Card id={id} className="scroll-mt-16 space-y-4">
            <CardTitle
                private
                help={
                    crew
                        ? "the places the crew rents and owns. one is the HQ: where its rooms, Improvements and residents are. rent for all of them comes out on the 1st. the HQ can move once a month, and a new place's rent starts on the next 1st. Improvements and furnishings travel, and wait to be put in a room."
                        : `the places ${holder.name} rents and owns. one is their home, and gives their DT and Humanity. they can move once a month: rent for the new place starts on the next 1st, and this month's DT and Humanity change to match it straight away. furnishings travel, and wait to be put in a room. a groundcar, AV or boat of theirs with Housing Capacity can be lived in too, with no rent: it has one bed, a shower, a toilet and a small kitchen.`
                }
                actions={
                    data.canManage && (
                        <>
                            {holder.kind === 'runners' && <LiveRough runner={holder.runner} view={data} />}
                            <Button size="sm" disabled={full} title={full ? `${MAX_PROPERTIES} at most.` : undefined} onClick={() => setOpen({ what: 'take' })}>
                                Find a place
                            </Button>
                        </>
                    )
                }
            >
                Property
            </CardTitle>
            {holder.kind === 'runners' && <HomeOffers runner={holder.runner} />}
            {data.handover && <HandoverAsk ask={data.handover} name={holder.name} />}
            {data.livingIn && (
                <Place
                    p={data.livingIn.property}
                    tag={
                        <Link to={data.livingIn.path} className="text-primary underline underline-offset-2">
                            {data.livingIn.whose}
                        </Link>
                    }
                    action={data.canManage && holder.kind === 'runners' && <MoveOut runner={holder.runner} from={data.livingIn.whose} />}
                />
            )}
            {holder.kind === 'runners' && <OtherHome runner={holder.runner} view={data} />}
            {data.properties.map((p) => (
                <Place key={p.id} p={p} holder={holder} view={data} onOpen={setOpen} admin={me.isAdmin} />
            ))}
            {!data.properties.length && !data.livingIn && !(holder.kind === 'runners' && (isRough(holder.runner.downtime?.living ?? null) || inVehicle(holder.runner.downtime?.living ?? null) || holder.runner.downtime?.crewHomeId)) && <Say>{crew ? 'no HQ yet. find a place for one.' : 'no place of their own.'}</Say>}
            <Dialog open={!!open && open.what !== 'leave' && (open.what === 'take' || !!picked)} onOpenChange={(o) => !o && close()}>
                <DialogContent className="max-w-2xl" aria-describedby={undefined}>
                    {open?.what === 'take' && <TakeForm holder={holder} view={data} onDone={close} />}
                    {picked && open?.what === 'move' && <MoveForm holder={holder} view={data} p={picked} onDone={close} />}
                    {picked && open?.what === 'rooms' && <RoomsForm holder={holder} view={data} p={picked} onDone={close} />}
                    {picked && open?.what === 'install' && <InstallForm holder={holder} view={data} p={picked} onDone={close} />}
                    {picked && open?.what === 'class' && <ClassForm holder={holder} view={data} p={picked} room={picked.rooms.find((r) => r.id === open.room)} onDone={close} />}
                    {picked && open?.what === 'spots' && <SpotsForm view={data} p={picked} onDone={close} />}
                    {picked && open?.what === 'buy' && <BuyForm holder={holder} p={picked} onDone={close} />}
                    {picked && open?.what === 'sell' && <SellForm holder={holder} view={data} p={picked} onDone={close} />}
                    {picked && open?.what === 'handover' && <HandoverForm holder={holder} view={data} p={picked} onDone={close} />}
                    {picked && open?.what === 'numbers' && <NumbersForm p={picked} onDone={close} />}
                </DialogContent>
            </Dialog>
            {picked && <LeaveDialog holder={holder} view={data} p={picked} open={open?.what === 'leave'} onDone={close} />}
        </Card>
    );
}

/** A tenant asked to be the main renter: yes or no */
function HandoverAsk({ ask, name }: { ask: NonNullable<PropertiesView['handover']>; name: string }) {
    const answer = useAction((yes: boolean) => api(`/api/properties/${ask.id}/handover`, 'POST', { yes }), 'answered.');
    return (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 cut-frame p-3 [--cut:6px] [--frame:var(--color-accent)]">
            <div className="min-w-60 flex-1 text-sm">
                <p>
                    {ask.from.handle} wants {name} to take over {ask.name}
                </p>
                <p className="text-xs text-muted-foreground">
                    its rent would be {name}'s to share out, and {ask.from.handle} stays in a room, paying what they do now.
                </p>
            </div>
            <div className="ml-auto flex gap-2">
                <Button variant="outline" size="sm" disabled={answer.isPending} onClick={() => answer.mutate(false)}>
                    Say no
                </Button>
                <Button variant="accent" size="sm" disabled={answer.isPending} onClick={() => answer.mutate(true)}>
                    Take it over
                </Button>
            </div>
        </div>
    );
}

/** One place: what it costs and gives, its rooms and who has them, and its parking */
function Place({ p, tag, action, holder, view, onOpen, admin }: { p: PropertyView; tag?: ReactNode; action?: ReactNode; holder?: Holder; view?: PropertiesView; onOpen?: (w: Window) => void; admin?: boolean }) {
    const manage = !!holder && !!view?.canManage;
    const crew = holder?.kind === 'crews';
    const go = (what: Exclude<Window['what'], 'take' | 'class'>) => () => onOpen?.({ what, id: p.id });
    const unsell = useAction(() => api(`/api/properties/${p.id}/sale`, 'DELETE'), 'off the market.');
    const moved = !!view?.movedThisMonth && !admin;
    return (
        <section className="@container space-y-3 border-t border-border pt-3 first-of-type:border-t-0 first-of-type:pt-0">
            <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
                <div className="min-w-48 flex-1 space-y-1">
                    <h3 className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="font-display text-primary">{p.name}</span>
                        {tag}
                        {holder && p.home && <Badge>{crew ? 'HQ' : 'Home'}</Badge>}
                        {holder && <Badge>{p.owned ? 'Owned' : 'Rented'}</Badge>}
                        {p.selling !== null && <Badge>For sale</Badge>}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                        {p.owned ? 'no rent' : <><Eb amount={p.rent ?? 0} /> a month</>}
                        {!p.owned && p.price !== null && <> · <Eb amount={p.price} /> to buy</>} · {p.installs ? "DT and humanity go by each bedroom's class" : gives(p)}
                        {p.installed > 0 && <> · its bedrooms are worth <Eb amount={p.installed} /></>}
                    </p>
                </div>
                {action && <div className="ml-auto">{action}</div>}
                {manage && (
                    <div className="ml-auto flex flex-wrap justify-end gap-2">
                        <MoreMenu
                            items={[
                                !p.owned && p.price !== null && { key: 'buy', label: 'Buy it', hint: `${eb(p.price)}, and no more rent`, onSelect: go('buy') },
                                !crew && p.home && !p.owned && view!.residents.length > 0 && { key: 'handover', label: p.handoverTo ? 'Take back the handover' : 'Hand it over', hint: p.handoverTo ? `waiting on ${p.handoverTo.handle}` : 'to someone who lives there', onSelect: go('handover') },
                                p.owned && p.selling === null && { key: 'sell', label: 'Sell it', hint: 'an admin says what for', onSelect: go('sell') },
                                p.selling !== null && { key: 'unsell', label: 'Take it off sale', onSelect: () => unsell.mutate() },
                                !!admin && { key: 'numbers', label: 'Change its numbers', hint: 'admins: rent, price, DT, parking', onSelect: go('numbers') },
                                (!p.owned || !!admin) && { key: 'leave', label: p.owned ? 'Take it away' : 'Stop renting', hint: p.owned ? 'admins: nothing is paid for it' : undefined, danger: true, onSelect: go('leave') },
                            ]}
                        />
                        {crew && spaceCount(spacesOf(p.parking)) > 0 && (
                            <Button variant="outline" size="sm" onClick={go('spots')}>
                                Assign parking
                            </Button>
                        )}
                        <Button variant="outline" size="sm" onClick={go('rooms')}>
                            Edit rooms
                        </Button>
                        {p.installs && (
                            <Button variant="outline" size="sm" onClick={go('install')}>
                                Install a bedroom
                            </Button>
                        )}
                        {!p.home && (crew || sleepsIn(p.rooms) > 0) && (
                            <Button variant="outline" size="sm" disabled={moved} title={moved ? 'moved this month already. again from the 1st.' : undefined} onClick={go('move')}>
                                {crew ? 'Make it the HQ' : 'Move in'}
                            </Button>
                        )}
                    </div>
                )}
            </div>
            {p.handoverTo && holder && <p className="text-xs text-accent">waiting on {p.handoverTo.handle} to take it over.</p>}
            {p.description && (
                <p className="text-sm text-muted-foreground">
                    {p.description} {p.source && <span className="text-xs">({p.source})</span>}
                </p>
            )}
            {p.rooms.length ? (
                <ul className="grid gap-x-6 gap-y-2 @[36rem]:grid-cols-2">
                    {p.rooms.map((r) => (
                        <li key={r.id} className="border-t border-border pt-2 text-sm">
                            <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                                <span className="text-primary">{r.name}</span>
                                <span className="text-xs text-muted-foreground">{usesOf(r)}</span>
                            </p>
                            {r.beds > 0 && <p className="text-xs">{r.sleeps.length ? names(r.sleeps) : <span className="text-muted-foreground">nobody's</span>}</p>}
                            {p.installs && r.beds > 0 && (
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="text-xs text-muted-foreground">
                                        {r.class ? ROOM_CLASSES[r.class].label : 'no class set'} · {gives(r.class ? ROOM_CLASSES[r.class] : p)}
                                    </p>
                                    {manage && (admin || r.class !== CLASS_KEYS.at(-1)) && (
                                        <Button variant="outline" size="sm" aria-label={`${admin ? 'Change the class of' : 'Upgrade'} ${r.name}`} onClick={() => onOpen?.({ what: 'class', id: p.id, room: r.id })}>
                                            {admin ? 'Change class' : 'Upgrade'}
                                        </Button>
                                    )}
                                </div>
                            )}
                            {r.for.length > 0 && <p className="text-xs">for {names(r.for)}</p>}
                            {r.improvements.length > 0 && <p className="text-xs text-accent">{r.improvements.join(', ')}</p>}
                            {r.furnishings.length > 0 && <p className="text-xs text-muted-foreground">furnished: {r.furnishings.map((f) => f.name).join(', ')}</p>}
                            {r.note && <p className="text-xs text-muted-foreground">{r.note}</p>}
                        </li>
                    ))}
                </ul>
            ) : (
                <Say>no rooms yet.</Say>
            )}
            <div className="space-y-1 text-sm">
                <p className={overlineClass}>Parking</p>
                {p.parking.length ? p.parking.map((s, i) => <p key={i} className="text-xs text-muted-foreground">{parkingText(s)}</p>) : <p className="text-xs text-muted-foreground">none.</p>}
                {p.spots.map((s, i) => (
                    <p key={i} className="text-xs">
                        {s.runner.handle}: {s.count} × {SPACE_KINDS[s.kind].label.toLowerCase()}
                    </p>
                ))}
            </div>
        </section>
    );
}

/** What living somewhere gives, in a line */
const gives = (x: { dtMonth: number; dtGig: number; humanity: number }) => `${x.dtMonth} DT a month, ${x.dtGig} a gig · humanity ${signed(x.humanity)}`;

/** What a room is for, where its name doesn't say */
const usesOf = (r: { name: string; purposes: RoomPurpose[] }) =>
    r.purposes
        .map((x) => ROOM_PURPOSES[x].toLowerCase())
        .filter((x) => !r.name.toLowerCase().includes(x))
        .join(' / ');

const parkingText = (s: TemplateParking) => `${s.count} × ${SPACE_KINDS[s.kind].label.toLowerCase()}, ${PARKING_ACCESS[s.access].toLowerCase()}${s.note ? `: ${s.note}` : ''}`;

function Actions({ onDone, label, disabled, danger }: { onDone: () => void; label: string; disabled?: boolean; danger?: boolean }) {
    return (
        <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onDone}>
                Cancel
            </Button>
            <Button type="submit" variant={danger ? 'destructive' : 'default'} disabled={disabled}>
                {label}
            </Button>
        </div>
    );
}

/** The accounts a runner or crew can pay from or be paid into */
function useAccounts(holder: Holder) {
    const mine = useBankChoices(holder.kind === 'runners').data ?? [];
    return holder.kind === 'crews' ? holder.hq.accounts.map((a) => ({ id: a.id, name: a.name, balance: a.balance })) : mine.filter((a) => a.runnerId === holder.id);
}

function AccountPick({ holder, value, onChange, label, none }: { holder: Holder; value: string; onChange: (id: string) => void; label: string; none?: string }) {
    const accounts = useAccounts(holder);
    return (
        <div>
            <Label htmlFor="property-account">{label}</Label>
            <Select id="property-account" value={value} onChange={onChange} placeholder="Pick an account..." options={[...(none ? [{ value: '', label: none }] : []), ...accounts.map((a) => ({ value: a.id, label: a.name, hint: eb(a.balance) }))]} />
        </div>
    );
}

/** What can stand in for an account: an admin's word, or a runner who doesn't bank */
function useNoAccount(holder: Holder) {
    const me = useUser();
    const accounts = useAccounts(holder);
    return me.isAdmin ? 'Paid already' : holder.kind === 'runners' && !accounts.length ? 'Paid off the board' : undefined;
}

/** Moving: who comes along (as many as it sleeps), what won't fit in its parking, and whether the old place is kept */
function Moving({ holder, view, to, bring, setBring, keepOld, setKeepOld }: { holder: Holder; view: PropertiesView; to: Pick<PropertyView, 'name' | 'parking'> & { sleeps: number }; bring: string[]; setBring: (ids: string[]) => void; keepOld: boolean; setKeepOld: (on: boolean) => void }) {
    const old = view.properties.find((p) => p.home);
    const space = spaceFor(holder, to.sleeps);
    const own = spacesOf(to.parking);
    // The Garage's own spaces come with the HQ
    const extra = holder.kind === 'crews' && old ? Math.max(0, (holder.hq.parking ?? 0) - spaceCount(spacesOf(old.parking))) : 0;
    const { out } = park(extra ? [...own, { kind: 'any', count: extra }] : own, view.vehicles);
    const homeless = view.vehicles.filter((v) => out.includes(v.id));
    const left = view.residents.filter((r) => !bring.includes(r.id));
    return (
        <div className="space-y-3">
            {view.residents.length > 0 && (
                <fieldset className="space-y-2">
                    <legend className={headingClass}>Who comes along, {plural(space, 'bedroom')} for them</legend>
                    {view.residents.map((r) => (
                        <Tick key={r.id} checked={bring.includes(r.id)} onChange={(on) => setBring(on ? [...bring, r.id] : bring.filter((x) => x !== r.id))}>
                            {r.handle}
                        </Tick>
                    ))}
                    {bring.length > space && <FieldError>{`There's room for ${space}. Pick who comes.`}</FieldError>}
                    {left.length > 0 && <p className="text-xs text-destructive">{names(left)} will be moved out and told.</p>}
                </fieldset>
            )}
            {homeless.length > 0 && (
                <Alert>
                    No parking space there for {homeless.map((v) => v.name).join(', ')}. {holder.kind === 'crews' ? "They're kept, without a space." : "They'll be on the street."}
                </Alert>
            )}
            {old && !(old.owned) && (
                <Tick checked={keepOld} onChange={setKeepOld}>
                    {`Keep renting ${old.name} too`}
                </Tick>
            )}
            {old?.owned && <p className="text-xs text-muted-foreground">{old.name} stays {holder.kind === 'crews' ? "the crew's" : 'theirs'}.</p>}
        </div>
    );
}

/** Bedrooms for others: a runner has one themself */
const spaceFor = (holder: Holder, sleeps: number) => Math.max(0, sleeps - (holder.kind === 'runners' ? 1 : 0));
/** Everyone, if there's room for them all. Otherwise it's for whoever's moving to say. */
const allOf = (holder: Holder, view: PropertiesView, sleeps: number) => (view.residents.length <= spaceFor(holder, sleeps) ? view.residents.map((r) => r.id) : []);

/** Finding a place: rent or buy one of the admins' properties, and move in or keep it as another */
function TakeForm({ holder, view, onDone }: { holder: Holder; view: PropertiesView; onDone: () => void }) {
    const me = useUser();
    const crew = holder.kind === 'crews';
    const old = view.properties.find((p) => p.home);
    const stuck = view.movedThisMonth && !!old && !me.isAdmin;
    const [templateId, setTemplate] = useState('');
    const [buying, setBuying] = useState(false);
    const [accountId, setAccount] = useState('');
    const [home, setHome] = useState(!stuck);
    const [keepOld, setKeepOld] = useState(false);
    const [bring, setBring] = useState<string[]>([]);
    const none = useNoAccount(holder);
    const t = view.places.find((x) => x.id === templateId);
    const sleeps = t ? sleepsIn(t.rooms) : 0;
    const pick = (id: string) => {
        const next = view.places.find((x) => x.id === id)!;
        setTemplate(id);
        setBuying(next.rent === null);
        setBring(allOf(holder, view, sleepsIn(next.rooms)));
    };
    const take = useAction(() => api(`/api/properties/of/${holder.kind}/${holder.id}`, 'POST', { templateId, how: buying ? 'buy' : 'rent', accountId: buying && accountId ? accountId : null, home, keepOld, bring: home ? bring : [] }), buying ? 'bought.' : 'rented.', onDone);
    // Somewhere to live has to come first: a second place is on top of one
    const canKeep = crew || !!old || !!view.livingIn;
    const over = home && bring.length > spaceFor(holder, sleeps);
    return (
        <form
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                take.mutate();
            }}
        >
            <DialogTitle help={`what the admins have listed. ${view.starting ? "their first place's first month of rent is due when they move in, but a cube hotel's is free." : 'renting costs nothing now: rent starts on the next 1st.'} buying comes out of an account now, and has no rent. moving in is once a month.`}>Find a place</DialogTitle>
            <div>
                <Label htmlFor="find-place">Place</Label>
                <Select id="find-place" value={templateId} onChange={pick} placeholder="Pick a place..." options={view.places.map((x) => ({ value: x.id, label: x.name, detail: placeLine(x) }))} />
            </div>
            {t && (
                <>
                    <TemplateDetails t={t} />
                    <div className="grid gap-2 sm:grid-cols-2">
                        {t.rent !== null && <Choice active={!buying} onClick={() => setBuying(false)} title="Rent it" hint={!view.starting ? `${eb(t.rent)} a month, from the next 1st.` : t.key === FREE_START ? `first month free, then ${eb(t.rent)} a month.` : `${eb(t.rent)} a month. the first is due now.`} />}
                        {t.price !== null && <Choice active={buying} onClick={() => setBuying(true)} title="Buy it" hint={`${eb(t.price)} now, and no rent.`} />}
                    </div>
                    {buying && <AccountPick holder={holder} value={accountId} onChange={setAccount} label="Paid from" none={none} />}
                    {canKeep && (
                        <div className="grid gap-2 sm:grid-cols-2">
                            <Choice active={home} onClick={() => !stuck && setHome(true)} title={crew ? 'Make it the HQ' : 'Move in'} hint={stuck ? 'moved this month already. again from the 1st.' : crew ? 'the HQ moves there now.' : "it's their home from now."} />
                            <Choice active={!home} onClick={() => setHome(false)} title="Another place" hint={crew ? 'the HQ stays where it is.' : 'they stay living where they are.'} />
                        </div>
                    )}
                    {home && old && <Moving holder={holder} view={view} to={{ name: t.name, parking: t.parking, sleeps }} bring={bring} setBring={setBring} keepOld={keepOld} setKeepOld={setKeepOld} />}
                    {home && view.livingIn && <p className="text-xs text-muted-foreground">they move out of {view.livingIn.whose}, who's told.</p>}
                </>
            )}
            <Actions onDone={onDone} label={buying ? 'Buy it' : 'Rent it'} disabled={!t || over || (buying && !accountId && !none) || take.isPending} />
        </form>
    );
}

export const placeLine = (t: PropertyTemplateView) => [t.rent !== null && `${eb(t.rent)} a month`, t.price !== null && `${eb(t.price)} to buy`, t.open && !bedroomsIn(t.rooms) ? 'bedrooms to be built' : plural(sleepsIn(t.rooms), 'bedroom'), `parks ${spaceCount(spacesOf(t.parking))}`].filter(Boolean).join(' · ');

export function TemplateDetails({ t }: { t: PropertyTemplateView }) {
    return (
        <div className="cut space-y-2 bg-muted px-4 py-3 text-sm [--cut:8px]">
            {t.description && (
                <p className="text-muted-foreground">
                    {t.description} {t.source && <span className="text-xs">({t.source})</span>}
                </p>
            )}
            <p>
                {t.open && !bedroomsIn(t.rooms) ? 'no bedrooms yet: each is installed at a class, which sets the DT and humanity living in it gives' : gives(t)}
            </p>
            <p className="text-xs">
                <span className={overlineClass}>Rooms</span> {t.rooms.length ? t.rooms.map((r) => `${r.count > 1 ? `${r.count} × ` : ''}${r.name}`).join(', ') : 'none yet'}
                {t.open && '. any can be built'}
            </p>
            <p className="text-xs">
                <span className={overlineClass}>Parking</span> {t.parking.length ? t.parking.map(parkingText).join('; ') : 'none'}
            </p>
        </div>
    );
}

function MoveForm({ holder, view, p, onDone }: { holder: Holder; view: PropertiesView; p: PropertyView; onDone: () => void }) {
    const sleeps = sleepsIn(p.rooms);
    const [bring, setBring] = useState(() => allOf(holder, view, sleeps));
    const [keepOld, setKeepOld] = useState(false);
    const move = useAction(() => api(`/api/properties/${p.id}/home`, 'POST', { bring, keepOld }), 'moved.', onDone);
    return (
        <form
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                move.mutate();
            }}
        >
            <DialogTitle help="once a month. this month's DT and Humanity change to match the new place straight away.">{holder.kind === 'crews' ? `Make ${p.name} the HQ` : `Move into ${p.name}`}</DialogTitle>
            <Moving holder={holder} view={view} to={{ name: p.name, parking: p.parking, sleeps }} bring={bring} setBring={setBring} keepOld={keepOld} setKeepOld={setKeepOld} />
            <Actions onDone={onDone} label="Move" disabled={bring.length > spaceFor(holder, sleeps) || move.isPending} />
        </form>
    );
}

function LeaveDialog({ holder, view, p, open, onDone }: { holder: Holder; view: PropertiesView; p: PropertyView; open: boolean; onDone: () => void }) {
    const leave = useAction(() => api(`/api/properties/${p.id}`, 'DELETE'), p.owned ? 'taken away.' : 'lease ended.', onDone);
    const out = p.home && view.residents.length ? ` ${names(view.residents)} will be moved out and told.` : '';
    const hint = !holder || holder.kind === 'crews' || !p.home || p.owned || !view.residents.length ? '' : ' To let one of them keep it, hand it over instead.';
    return (
        <ConfirmDialog
            open={open}
            onOpenChange={(o) => !o && onDone()}
            title={p.owned ? `Take ${p.name} away?` : `Stop renting ${p.name}?`}
            description={`${p.home ? `${holder.name} will have no ${homeWord(holder)} until they find another, and can't move into one until next month.` : 'It goes, with no more rent for it.'}${out}${hint}${p.installed ? ` Its installed bedrooms, worth ${eb(p.installed)}, go with the building.` : ''}`}
            onConfirm={() => leave.mutate()}
        />
    );
}

function BuyForm({ holder, p, onDone }: { holder: Holder; p: PropertyView; onDone: () => void }) {
    const [accountId, setAccount] = useState('');
    const none = useNoAccount(holder);
    const buy = useAction(() => api(`/api/properties/${p.id}/buy`, 'POST', { accountId: accountId || null }), 'bought.', onDone);
    return (
        <form
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                buy.mutate();
            }}
        >
            <DialogTitle help="it's paid for now, and has no rent from then on, for anyone who lives there.">Buy {p.name}</DialogTitle>
            <p className="text-sm">
                <Eb amount={p.price ?? 0} /> now, and no more <Eb amount={p.rent ?? 0} /> a month.
            </p>
            <AccountPick holder={holder} value={accountId} onChange={setAccount} label="Paid from" none={none} />
            <Actions onDone={onDone} label="Buy it" disabled={(!accountId && !none) || buy.isPending} />
        </form>
    );
}

function SellForm({ holder, view, p, onDone }: { holder: Holder; view: PropertiesView; p: PropertyView; onDone: () => void }) {
    const [accountId, setAccount] = useState('');
    const [note, setNote] = useState('');
    const sell = useAction(() => api(`/api/properties/${p.id}/sale`, 'POST', { accountId: accountId || null, note: note.trim() }), 'up for sale. an admin says what it goes for.', onDone);
    return (
        <form
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                sell.mutate();
            }}
        >
            <DialogTitle help="the admins see its full price and put in what it sells for. it stays theirs until then, and can be taken off sale.">Sell {p.name}</DialogTitle>
            <p className="text-sm">
                {fullPrice(p) === null ? 'no full price set.' : <>its full price is <Eb amount={fullPrice(p)!} />{p.installed > 0 && <>, with <Eb amount={p.installed} /> of it for the bedrooms installed</>}.</>}
            </p>
            {p.home && (
                <Alert>
                    It's {holder.name}'s {homeWord(holder)}. Once it sells they'll have none{view.residents.length ? `, and ${names(view.residents)} will be moved out` : ''}.
                </Alert>
            )}
            <AccountPick holder={holder} value={accountId} onChange={setAccount} label="Money goes to" none="The primary account" />
            <div>
                <Label htmlFor="sell-note">Note</Label>
                <Textarea id="sell-note" rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. A Fixer offered 40,000eb" />
            </div>
            <Actions onDone={onDone} label="Put it up for sale" disabled={sell.isPending} />
        </form>
    );
}

function HandoverForm({ holder, view, p, onDone }: { holder: Holder; view: PropertiesView; p: PropertyView; onDone: () => void }) {
    const [who, setWho] = useState(p.handoverTo?.id ?? '');
    const ask = useAction((runnerId: string | null) => api(`/api/properties/${p.id}/handover`, 'PUT', { runnerId }), (r) => ((r as PropertiesView).properties?.find((x) => x.id === p.id)?.handoverTo ? 'asked. their player says yes or no.' : 'taken back.'), onDone);
    return (
        <form
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                ask.mutate(p.handoverTo ? null : who);
            }}
        >
            <DialogTitle help={`they become the main renter, and ${holder.name} swaps rooms with them. everyone goes on paying what they do now. then ${holder.name} can move out like any tenant.`}>Hand over {p.name}</DialogTitle>
            {p.handoverTo ? (
                <p className="text-sm">{p.handoverTo.handle} has been asked to take it over.</p>
            ) : (
                <div>
                    <Label htmlFor="handover-to">To</Label>
                    <Select id="handover-to" value={who} onChange={setWho} placeholder="Pick who..." options={view.residents.map((r) => ({ value: r.id, label: r.handle, handle: r.slug }))} />
                </div>
            )}
            <Actions onDone={onDone} label={p.handoverTo ? 'Take it back' : 'Ask them'} disabled={(!who && !p.handoverTo) || ask.isPending} />
        </form>
    );
}

const card = (r: RunnerCard) => ({ key: r.id, label: r.handle, handle: r.slug, kind: 'runner' });

/** Its rooms: names, what each is for, and who has it. Only an open building's (or an admin's) are built and taken out. */
function RoomsForm({ holder, view, p, onDone }: { holder: Holder; view: PropertiesView; p: PropertyView; onDone: () => void }) {
    const me = useUser();
    const build = p.open || me.isAdmin;
    const addsBeds = build && (!p.installs || me.isAdmin);
    const [start] = useState<PropertyRoomsInput>(() => ({ name: p.name, rooms: p.rooms.map((r) => ({ id: r.id, name: r.name, purposes: r.purposes, beds: r.beds, note: r.note, for: r.for.map((x) => x.id) })) }));
    const [form, setForm] = useState(start);
    const [error, setError] = useState('');
    const changed = JSON.stringify(form) !== JSON.stringify(start);
    useUnsavedChanges(changed, 'the rooms');
    const save = useAction((input: PropertyRoomsInput) => api(`/api/properties/${p.id}/rooms`, 'PUT', input), 'rooms saved.', onDone);
    const rooms = form.rooms;
    const set = (next: typeof rooms) => setForm({ ...form, rooms: next });
    return (
        <form
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                const result = propertyRoomsInput.safeParse(form);
                if (!result.success) return setError(firstIssue(result.error));
                setError('');
                save.mutate({ ...form, had: start.rooms.flatMap((r) => r.id ?? []) });
            }}
        >
            <DialogTitle
                help={`a room can be for two things at once, like a medbay that's also the workshop.${holder.kind === 'crews' ? ' an Improvement goes in a room that suits it.' : ''} ${p.installs ? "any room can be built or taken out here, but bedrooms are installed: that's its own button. they stay with the building whoever lives in them, and count towards what it sells for. nothing is refunded for one taken out." : build ? 'any room can be built or taken out here.' : 'its bedrooms are the ones it has.'} a bedroom is given to someone ${holder.kind === 'crews' ? "in the rent split, on the crew's Banking tab" : 'under Rooms'}; any other room can be set aside for people here.`}
            >
                Rooms of {p.name}
            </DialogTitle>
            <div>
                <Label htmlFor="place-name">What they call it</Label>
                <Input id="place-name" value={form.name} maxLength={80} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <ul className="space-y-3">
                {rooms.map((r, i) => {
                    const bed = r.beds > 0;
                    const options = PURPOSES.filter((x) => (x.key === 'bedroom' ? addsBeds || bed : true));
                    const setPurposes = (keys: string[]) => {
                        const purposes = keys as RoomPurpose[];
                        // A bedroom stays one where they aren't built
                        if (!build && bed && !purposes.includes('bedroom')) return;
                        set(patched(rooms, i, { purposes, beds: purposes.includes('bedroom') ? Math.max(1, r.beds) : 0 }));
                    };
                    return (
                        <li key={r.id ?? `new-${rooms.length}-${i}`} className="grid gap-2 border-t border-border pt-3 sm:grid-cols-2">
                            <div>
                                <Label htmlFor={`place-room-${i}`}>Name</Label>
                                <Input id={`place-room-${i}`} value={r.name} maxLength={60} placeholder="e.g. Loft" onChange={(e) => set(patched(rooms, i, { name: e.target.value }))} />
                            </div>
                            <div>
                                <Label htmlFor={`place-for-${i}`}>What it's for</Label>
                                <TagInput id={`place-for-${i}`} options={options} value={r.purposes} onChange={setPurposes} placeholder="e.g. Medbay" />
                            </div>
                            {!bed && view.people.length > 1 && (
                                <div className="sm:col-span-2">
                                    <Label htmlFor={`place-who-${i}`}>Set aside for</Label>
                                    <TagInput id={`place-who-${i}`} options={view.people.map(card)} value={r.for ?? []} onChange={(ids) => set(patched(rooms, i, { for: ids }))} placeholder="Everyone. Type a runner to change it" />
                                </div>
                            )}
                            <div className="flex flex-wrap items-end gap-2 sm:col-span-2">
                                <Note id={`place-note-${i}`} value={r.note ?? ''} placeholder="e.g. infinity pool and BBQ" onChange={(note) => set(patched(rooms, i, { note }))} />
                                {build && <TakeOut label={`Take out ${r.name || 'the room'}`} onClick={() => set(without(rooms, i))} />}
                            </div>
                        </li>
                    );
                })}
            </ul>
            {!rooms.length && <Say>no rooms yet.</Say>}
            {build && (
                <div className="flex flex-wrap justify-end gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => set([...rooms, { name: '', purposes: [], beds: 0, note: '', for: [] }])}>
                        Add a room
                    </Button>
                    {!p.installs && (
                        <Button type="button" variant="outline" size="sm" onClick={() => set([...rooms, { name: freeName(rooms), purposes: ['bedroom'], beds: 1, note: '', for: [] }])}>
                            Add a bedroom
                        </Button>
                    )}
                </div>
            )}
            <FieldError>{error}</FieldError>
            <Actions onDone={onDone} label="Save rooms" disabled={!changed || save.isPending} />
        </form>
    );
}

/** Which class, what it costs from the one it is, and what living in it gives */
function ClassPick({ view, from, beds = 1, value, onChange }: { view: PropertiesView; from?: RoomClass; beds?: number; value: RoomClass | ''; onChange: (c: RoomClass) => void }) {
    const me = useUser();
    const options = CLASS_KEYS.filter((k) => k !== from && (betterClass(from, k) || me.isAdmin));
    return (
        <div>
            <Label htmlFor="bedroom-class">Class</Label>
            <Select id="bedroom-class" value={value} onChange={(c) => onChange(c as RoomClass)} placeholder="Pick a class..." options={options.map((k) => ({ value: k, label: ROOM_CLASSES[k].label, hint: eb(costOf(view, from, k, beds)) }))} />
            {value && <p className="mt-1 text-xs text-muted-foreground">{gives(ROOM_CLASSES[value])}</p>}
        </div>
    );
}
/** Going down costs nothing: only admins can */
const costOf = (view: PropertiesView, from: RoomClass | undefined, to: RoomClass, beds = 1) => (betterClass(from, to) ? classCost(view.installCosts, from, to) * beds : 0);

/** A new bedroom in a crew's open building */
function InstallForm({ holder, view, p, onDone }: { holder: Holder; view: PropertiesView; p: PropertyView; onDone: () => void }) {
    const [name, setName] = useState(() => freeName(p.rooms));
    const [cls, setClass] = useState<RoomClass | ''>('');
    const [accountId, setAccount] = useState('');
    const none = useNoAccount(holder);
    const cost = cls ? costOf(view, undefined, cls) : 0;
    const install = useAction(() => api(`/api/properties/${p.id}/bedrooms`, 'POST', { name, class: cls, cost, accountId: accountId || null }), 'bedroom installed.', onDone);
    return (
        <form
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                install.mutate();
            }}
        >
            <DialogTitle help="one bedroom, for one runner. its class sets the DT and Humanity whoever lives in it gets, and it can be upgraded later for the difference. give it to someone in the rent split, on the crew's Banking tab.">Install a bedroom</DialogTitle>
            <div>
                <Label htmlFor="bedroom-name">Name</Label>
                <Input id="bedroom-name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
            </div>
            <ClassPick view={view} value={cls} onChange={setClass} />
            <AccountPick holder={holder} value={accountId} onChange={setAccount} label="Paid from" none={none} />
            <Actions onDone={onDone} label={cls ? `Install for ${eb(cost)}` : 'Install it'} disabled={!name.trim() || !cls || (!!cost && !accountId && !none) || install.isPending} />
        </form>
    );
}

/** An installed bedroom taken up a class, or put at any by an admin */
function ClassForm({ holder, view, p, room, onDone }: { holder: Holder; view: PropertiesView; p: PropertyView; room?: PropertyRoomView; onDone: () => void }) {
    const [cls, setClass] = useState<RoomClass | ''>('');
    const [accountId, setAccount] = useState('');
    const none = useNoAccount(holder);
    const cost = cls && room ? costOf(view, room.class, cls, room.beds) : 0;
    const save = useAction(() => api(`/api/properties/${p.id}/bedrooms/${room!.id}`, 'PUT', { class: cls, cost, accountId: accountId || null }), 'class changed.', onDone);
    if (!room) return <DialogTitle>That bedroom is gone</DialogTitle>;
    return (
        <form
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                save.mutate();
            }}
        >
            <DialogTitle help="it costs the difference between the two classes. this month's DT and Humanity change to match straight away for whoever lives in it.">Class of {room.name}</DialogTitle>
            <p className="text-sm">{room.class ? `${ROOM_CLASSES[room.class].label} now.` : 'No class set yet, so it costs the full price of one.'}</p>
            <ClassPick view={view} from={room.class} beds={room.beds} value={cls} onChange={setClass} />
            {cost > 0 && <AccountPick holder={holder} value={accountId} onChange={setAccount} label="Paid from" none={none} />}
            <Actions onDone={onDone} label={cost ? `Upgrade for ${eb(cost)}` : 'Change class'} disabled={!cls || (!!cost && !accountId && !none) || save.isPending} />
        </form>
    );
}

/** "Bedroom 3", the first number nobody's used */
function freeName(rooms: { name: string }[]) {
    let n = 1;
    while (rooms.some((r) => r.name.toLowerCase() === `bedroom ${n}`)) n++;
    return `Bedroom ${n}`;
}

/** A crew's parking set aside for its runners */
function SpotsForm({ view, p, onDone }: { view: PropertiesView; p: PropertyView; onDone: () => void }) {
    const own = spacesOf(p.parking);
    const [spots, setSpots] = useState(() => p.spots.map((s) => ({ runnerId: s.runner.id, kind: s.kind, count: s.count })));
    const save = useAction(() => api(`/api/properties/${p.id}/parking`, 'PUT', { spots }), 'parking saved.', onDone);
    const over = own.find((o) => spots.filter((s) => s.kind === o.kind).reduce((n, s) => n + s.count, 0) > o.count);
    return (
        <form
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                save.mutate();
            }}
        >
            <DialogTitle help="a runner's vehicles go in their own spaces first, and nobody else's do. the rest are for whoever gets there. the Garage's extra spaces can't be set aside.">Parking at {p.name}</DialogTitle>
            <p className="text-sm">{own.map((s) => `${s.count} × ${SPACE_KINDS[s.kind].label.toLowerCase()}`).join(', ')}</p>
            {!spots.length && <Say>nobody has their own space.</Say>}
            <ul className="space-y-3">
                {spots.map((s, i) => (
                    <li key={`${spots.length}:${i}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2 border-t border-border pt-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_7rem_auto]">
                        <div className="col-span-2 sm:col-span-1">
                            <Label htmlFor={`spot-who-${i}`}>Runner</Label>
                            <Select id={`spot-who-${i}`} value={s.runnerId} onChange={(runnerId) => setSpots(patched(spots, i, { runnerId }))} placeholder="Pick who..." options={view.people.map((r) => ({ value: r.id, label: r.handle, handle: r.slug }))} />
                        </div>
                        <div className="col-span-2 sm:col-span-1">
                            <Label htmlFor={`spot-kind-${i}`}>Space</Label>
                            <Select id={`spot-kind-${i}`} value={s.kind} onChange={(kind) => setSpots(patched(spots, i, { kind: kind as SpaceKind }))} options={own.map((o) => ({ value: o.kind, label: SPACE_KINDS[o.kind].label }))} />
                        </div>
                        <Whole id={`spot-count-${i}`} label="How many" min={1} max={50} value={s.count} onChange={(count) => setSpots(patched(spots, i, { count }))} />
                        <TakeOut label="Take the space back" onClick={() => setSpots(without(spots, i))} />
                    </li>
                ))}
            </ul>
            <div className="flex justify-end">
                <Button type="button" variant="outline" size="sm" onClick={() => setSpots([...spots, { runnerId: '', kind: own[0].kind, count: 1 }])}>
                    Set one aside
                </Button>
            </div>
            {over && <FieldError>{`There ${over.count === 1 ? 'is' : 'are'} only ${over.count} of ${SPACE_KINDS[over.kind].label}.`}</FieldError>}
            <Actions onDone={onDone} label="Save parking" disabled={!!over || spots.some((s) => !s.runnerId || s.count < 1) || save.isPending} />
        </form>
    );
}

/** Admins: this place's own numbers, whatever its template says */
function NumbersForm({ p, onDone }: { p: PropertyView; onDone: () => void }) {
    const [form, setForm] = useState<PropertyAdminInput>({ rent: p.rent, price: p.price, owned: p.owned, dtMonth: p.dtMonth, dtGig: p.dtGig, humanity: p.humanity, parking: p.parking });
    const [error, setError] = useState('');
    const set = (patch: Partial<PropertyAdminInput>) => setForm((f) => ({ ...f, ...patch }));
    const save = useAction((input: PropertyAdminInput) => api(`/api/properties/${p.id}`, 'PUT', input), 'numbers saved.', onDone);
    return (
        <form
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                const result = propertyAdminInput.safeParse(form);
                if (!result.success) return setError(firstIssue(result.error));
                setError('');
                save.mutate(result.data);
            }}
        >
            <DialogTitle help="admins only, and only this place: its template stays as it is. this month's DT and Humanity change to match, for everyone living there.">Numbers of {p.name}</DialogTitle>
            <div className="grid gap-3 sm:grid-cols-2">
                <Cost id="own-rent" label="Rent a month" none="None" value={form.rent} onChange={(rent) => set({ rent })} />
                <Cost id="own-price" label="Price to buy" none="Can't be bought" value={form.price} onChange={(price) => set({ price })} />
            </div>
            <Tick checked={form.owned} onChange={(owned) => set({ owned })}>
                Bought outright, so no rent
            </Tick>
            <div className="grid gap-3 sm:grid-cols-3">
                <Whole id="own-dt-month" label="DT a month" min={0} max={28} value={form.dtMonth} onChange={(dtMonth) => set({ dtMonth })} />
                <Whole id="own-dt-gig" label="DT a gig" min={0} max={11} value={form.dtGig} onChange={(dtGig) => set({ dtGig })} />
                <Whole id="own-humanity" label="Humanity a month" min={-1} max={7} value={form.humanity} onChange={(humanity) => set({ humanity })} />
            </div>
            <Parking id="own" parking={form.parking} onChange={(parking) => set({ parking })} />
            <FieldError>{error}</FieldError>
            <Actions onDone={onDone} label="Save numbers" disabled={save.isPending} />
        </form>
    );
}

/** The HQ's rooms an Improvement could go in, and the HQ itself */
export function useImprovementRooms(crewId: string, key: string) {
    const { data } = useProperties('crews', crewId, needsRoom(key));
    const home = data?.properties.find((p) => p.home);
    return { loaded: !needsRoom(key) || !!data, home, rooms: (home?.rooms ?? []).filter((r) => suitsImprovement(r, key)) };
}

/** Which room of the HQ an Improvement is in: for founders to pick, for the rest to read. One without a room still works. */
export function ImprovementRoom({ crewId, have, founder }: { crewId: string; have: { key: string; roomId: string | null }; founder: boolean }) {
    const { home, rooms } = useImprovementRooms(crewId, have.key);
    const place = useAction((roomId: string | null) => api(`/api/properties/${home!.id}/improvements/${have.key}`, 'PUT', { roomId }), 'room set.');
    if (!needsRoom(have.key) || !home) return null;
    const at = rooms.find((r) => r.id === have.roomId);
    if (!founder) return <p className="text-sm">{at ? `In ${at.name}.` : <span className="text-muted-foreground">Bought, not in a room yet.</span>}</p>;
    return (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className={overlineClass}>Room</span>
            <Select
                aria-label={`Room for the ${improvementRule(have.key)?.name ?? 'Improvement'}`}
                className="min-w-48 flex-1"
                value={at?.id ?? ''}
                onChange={(id) => place.mutate(id || null)}
                disabled={place.isPending}
                options={[{ value: '', label: 'Bought, not in a room' }, ...rooms.map((r) => ({ value: r.id, label: r.name, hint: r.improvements.join(', ') || undefined }))]}
            />
            {!rooms.length && <Help end>none of the HQ's rooms suit it. say what one is for with Edit rooms, on the Property tab. it works meanwhile.</Help>}
        </div>
    );
}

/** On a crew's Property tab: Improvements bought with no room yet */
export function WaitingImprovements({ crewId, hq, founder }: { crewId: string; hq: CrewHqView; founder: boolean }) {
    const waiting = hq.improvements.filter((i) => needsRoom(i.key) && !i.roomId);
    const { data } = useProperties('crews', crewId);
    if (!waiting.length || !data?.properties.some((p) => p.home)) return null;
    return (
        <Card className="space-y-3">
            <CardTitle help="bought already, and working. each goes in a room that's for it: a Medbay in a medbay or an open floor, say. a room can be for two things.">Waiting for a room</CardTitle>
            {waiting.map((i) => (
                <div key={i.key} className="space-y-1 border-t border-border pt-2">
                    <p className="text-sm text-primary">{improvementRule(i.key)?.name}</p>
                    <ImprovementRoom crewId={crewId} have={i} founder={founder} />
                </div>
            ))}
        </Card>
    );
}
