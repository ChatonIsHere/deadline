import { CREW_LIVING, ROOM_LIVING, SHARED_LIVING, CUSTOM_LIMITS, CUSTOM_LIVING, type CustomLiving, type Discount, discountText, FREE_START, LIFESTYLES, lessPercent, LIVING, livingFor, type LivingChoice, NO_DISCOUNT, signed, totals } from '@shared/downtime';
import { MORALE_SAVING } from '@shared/hq';
import type { LetRoomView, RunnerHqPerks } from '@shared/schemas';
import { type ReactNode, useState } from 'react';
import { Choice, Eb } from '@/components/common';
import { Card, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';

const eb = (n: number) => `${n.toLocaleString('en-GB')}eb`;
/** A place's or lifestyle's numbers, for its line in the dropdown */
const details = (n: { dtMonth: number; dtGig: number; humanity: number }, cost: string, extra: (string | false)[] = []) =>
    [`${n.dtMonth} DT a month`, `${n.dtGig} a gig`, cost, `humanity ${signed(n.humanity)}`, ...extra].filter(Boolean).join(' · ');

/** Living in a place of their own, not sleeping rough or in someone else's */
const placed = (living: string) => living === CUSTOM_LIVING || LIVING.some((l) => l.key === living && !l.key.startsWith('homeless'));

type Choice = Omit<LivingChoice, 'crewHome'> & { crewHomeId: string | null };

/**
 * Where a character lives and how: on a new runner's form, and on their downtime page (LivingSettings). `children` go at the bottom, say a Save button. What they earn and owe follows from it.
 * `homes` is crew accommodation in their crews' HQs: claiming a bed counts as owning that place.
 * `starting`: nowhere to live yet, so they pick how they start out: a cube hotel with the first
 * month free, or somewhere they pay the first month's rent for when it's saved.
 * `rooms`: HQ rooms they're offered or live in; the one they live in is a choice here (moving in
 * is done by accepting the offer, in `offers` at the top).
 * `shared`: the bedroom they live in at another runner's place, a choice here the same way.
 * `property`: a place of their own is rented or bought on the Property card, so only the one they
 * have is a choice here, with what isn't a place of theirs.
 * `rentPart`: letting rooms in their place, their own part of the rent, while `saved` (where
 * they live now) is picked.
 */
export function LivingCard({
    value,
    onChange,
    homes = [],
    rooms = [],
    shared = null,
    rentPart = null,
    saved,
    offers,
    discount = NO_DISCOUNT,
    morale = false,
    starting = false,
    property = false,
    id,
    children,
}: {
    value: Choice;
    onChange: (patch: Partial<Choice>) => void;
    homes?: RunnerHqPerks['homes'];
    rooms?: RunnerHqPerks['rooms'];
    shared?: LetRoomView | null;
    rentPart?: number | null;
    saved?: Pick<Choice, 'living' | 'customLiving'>;
    offers?: ReactNode;
    discount?: Discount;
    morale?: boolean;
    starting?: boolean;
    property?: boolean;
    id?: string;
    children?: ReactNode;
}) {
    // Picked "somewhere they pay for" but not which place yet
    const [paying, setPaying] = useState(false);
    const custom = value.living === CUSTOM_LIVING ? value.customLiving : null;
    const setCustom = (patch: Partial<CustomLiving>) => custom && onChange({ customLiving: { ...custom, ...patch } });
    const home = value.living === CREW_LIVING ? homes.find((h) => h.id === value.crewHomeId) : undefined;
    const room = rooms.find((r) => r.resident);
    const crewHome = home ? { living: home.living, crew: home.crew } : value.living === ROOM_LIVING && room ? { living: '', gives: room.place, crew: room.crew.name, room: room.room } : null;

    // Custom starts from the place they'd picked, so a flatmate or owner only changes the rent
    const pickLiving = (living: string) => {
        if (living.startsWith(`${CREW_LIVING}:`)) return onChange({ living: CREW_LIVING, crewHomeId: living.slice(CREW_LIVING.length + 1), customLiving: null });
        // Back to the place they have
        if (property && living === CUSTOM_LIVING) return onChange({ living, crewHomeId: null, customLiving: saved?.customLiving ?? null });
        if (living !== CUSTOM_LIVING) return onChange({ living: living || null, customLiving: null, crewHomeId: null });
        const from = livingFor(value.living, value.customLiving, crewHome);
        onChange({ living, crewHomeId: null, customLiving: { name: from?.label ?? 'My place', dtMonth: from?.dtMonth ?? 0, dtGig: from?.dtGig ?? 0, rent: from?.rent ?? 0, humanity: from?.humanity ?? 0, parking: LIVING.find((l) => l.key === (crewHome?.living ?? value.living))?.parking ?? 0 } });
    };
    // A bed that's free, or theirs already
    const claimable = homes.filter((h) => h.taken < h.occupants || h.id === value.crewHomeId);

    const sharedChoice = shared && { host: shared.host.handle, room: shared.name, place: shared.place, part: shared.part };
    // Their part of their own place's rent stands while they stay there
    const home_ = !!saved && saved.living === value.living && JSON.stringify(saved.customLiving) === JSON.stringify(value.customLiving);
    const t = totals({ ...value, crewHome, shared: sharedChoice, rentPart: home_ ? rentPart : null }, discount);
    const off = discountText(discount);
    // A crew's Morale Boost comes off the lifestyle at the month start, as the server works it out
    const moraleSaved = morale ? Math.min(MORALE_SAVING, t.lifestyle) : 0;
    const anything = !!value.living || !!value.lifestyle;
    const start = value.living === FREE_START ? 'free' : value.living || paying ? 'paid' : null;
    const cube = LIVING.find((l) => l.key === FREE_START)!;

    return (
        // Clear of the pinned tabs when a link jumps here
        <Card id={id} className="scroll-mt-16 space-y-4">
            <CardTitle private help="it sets the downtime they get each month and per gig, and what's due on the 1st. a room in a crew's HQ is moved into by accepting the crew's offer: it gives what the HQ's place does, with their part of the HQ rent paid from their rent share.">Living</CardTitle>
            {offers}
            {starting && (
                <div className="space-y-2">
                    <p className="text-sm">Where do they start out?</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                        <Choice
                            active={start === 'free'}
                            onClick={() => {
                                setPaying(false);
                                pickLiving(FREE_START);
                            }}
                            title={cube.label}
                            hint={`first month free, then ${eb(lessPercent(cube.rent, discount.rent))} a month.`}
                        />
                        <Choice
                            active={start === 'paid'}
                            onClick={() => {
                                setPaying(true);
                                if (value.living === FREE_START) pickLiving('');
                            }}
                            title="Somewhere they pay for"
                            hint="pick it below. its first month's rent is due when you save."
                        />
                    </div>
                </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
                <div>
                    <Label htmlFor="living-place">Living situation</Label>
                    <Select
                        id="living-place"
                        value={value.living === CREW_LIVING ? `${CREW_LIVING}:${value.crewHomeId}` : (value.living ?? '')}
                        onChange={pickLiving}
                        options={[
                            { value: '', label: 'Not set' },
                            ...(sharedChoice ? [{ value: SHARED_LIVING, label: `${sharedChoice.host}'s place, ${sharedChoice.room}`, hint: 'shared', detail: details(sharedChoice.place, `${eb(lessPercent(sharedChoice.part, discount.rent))} rent, their share`) }] : []),
                            ...(room
                                ? [{ value: ROOM_LIVING, label: `${room.crew.name} HQ, ${room.room}`, hint: 'room', detail: details(room.place, `${eb(room.due)} a month from their rent share`) }]
                                : []),
                            ...claimable.map((h) => {
                                const place = LIVING.find((l) => l.key === h.living);
                                const beds = `${h.taken + (h.id === value.crewHomeId ? 1 : 0)} of ${h.occupants} beds taken`;
                                return { value: `${CREW_LIVING}:${h.id}`, label: h.label, hint: 'crew', detail: place ? details(place, 'no rent', [beds]) : beds };
                            }),
                            ...LIVING.filter((l) => !property || l.key.startsWith('homeless') || l.key === value.living || l.key === saved?.living).map((l) => ({
                                value: l.key,
                                label: l.label,
                                detail: details(l, l.rent ? `${eb(lessPercent(l.rent, discount.rent))} rent` : 'no rent', [!!l.parking && `${l.parking} parking`]),
                            })),
                            ...(!property
                                ? [{ value: CUSTOM_LIVING, label: 'Custom', detail: 'a shared or owned place: set its numbers' }]
                                : saved?.customLiving
                                  ? [{ value: CUSTOM_LIVING, label: saved.customLiving.name || 'Their own place', hint: 'property', detail: details(saved.customLiving, saved.customLiving.rent ? `${eb(lessPercent(saved.customLiving.rent, discount.rent))} rent` : 'no rent') }]
                                  : []),
                        ]}
                    />
                </div>
                <div>
                    <Label htmlFor="lifestyle">Lifestyle</Label>
                    <Select
                        id="lifestyle"
                        value={value.lifestyle ?? ''}
                        onChange={(lifestyle) => onChange({ lifestyle: lifestyle || null })}
                        options={[{ value: '', label: 'Not set' }, ...LIFESTYLES.map((l) => ({ value: l.key, label: l.label, detail: details(l, `${eb(lessPercent(l.cost, discount.lifestyle))} a month`) }))]}
                    />
                </div>
            </div>

            {custom && !property && (
                <div className="@container">
                    <div className="grid grid-cols-2 gap-3 @[38rem]:grid-cols-5">
                        <div className="col-span-full">
                            <Label htmlFor="custom-name">Name</Label>
                            <Input id="custom-name" value={custom.name} onChange={(e) => setCustom({ name: e.target.value })} maxLength={60} />
                        </div>
                        <Whole id="custom-dt" label="DT / month" value={custom.dtMonth} min={0} max={CUSTOM_LIMITS.dtMonth} onChange={(dtMonth) => setCustom({ dtMonth })} />
                        <Whole id="custom-gig" label="DT / gig" value={custom.dtGig} min={0} max={CUSTOM_LIMITS.dtGig} onChange={(dtGig) => setCustom({ dtGig })} />
                        <Whole id="custom-rent" label="Rent" value={custom.rent} min={0} max={CUSTOM_LIMITS.rent} onChange={(rent) => setCustom({ rent })} />
                        <Whole id="custom-humanity" label="Humanity" value={custom.humanity} min={CUSTOM_LIMITS.minHumanity} max={CUSTOM_LIMITS.maxHumanity} onChange={(humanity) => setCustom({ humanity })} />
                        <Whole id="custom-parking" label="Parking" value={custom.parking} min={0} max={CUSTOM_LIMITS.parking} onChange={(parking) => setCustom({ parking })} />
                        <Whole id="custom-bedrooms" label="Bedrooms" value={custom.bedrooms ?? 1} min={1} max={CUSTOM_LIMITS.bedrooms} onChange={(bedrooms) => setCustom({ bedrooms })} />
                    </div>
                </div>
            )}

            {property && !!saved?.living && !!placed(saved.living) && value.living !== saved.living && <p className="text-xs text-muted-foreground">saving this ends the lease on their place, and anyone they let rooms to is moved out and told. one they own stays theirs.</p>}
            {shared && value.living !== SHARED_LIVING && <p className="text-xs text-muted-foreground">saving this moves them out of {shared.host.handle}'s place, and {shared.host.handle} is told.</p>}
            {room && value.living !== ROOM_LIVING && <p className="text-xs text-muted-foreground">saving this moves them out of their room in the {room.crew.name} HQ, and takes them off its rent.</p>}
            {anything && (
                <p className="text-sm">
                    {t.dtMonth} DT a month, {t.dtGig} per gig, <Eb amount={t.due - moraleSaved} /> due{off && ` (${off})`}, humanity {signed(t.humanity)}
                    {moraleSaved > 0 && <span className="block text-xs text-muted-foreground">crew Morale Boost: <Eb amount={moraleSaved} /> off Lifestyle</span>}
                </p>
            )}
            {starting && start && (
                <p className="text-sm text-muted-foreground">
                    {start === 'free' ? 'First month free. ' : t.rent ? `First month: ${eb(t.rent)} rent, due when you save (out of the account they pay bills from, if they bank). ` : 'No rent for the first month. '}
                    Lifestyle and the monthly DT start next month.
                </p>
            )}
            {children}
        </Card>
    );
}

function Whole({ id, label, value, min, max, onChange }: { id: string; label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
    return (
        <div>
            <Label htmlFor={id}>{label}</Label>
            <Input id={id} type="number" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} />
        </div>
    );
}
