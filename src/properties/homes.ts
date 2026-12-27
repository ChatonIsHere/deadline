import { randomUUID } from 'node:crypto';
import { type Crew, Prisma, type Property, type Runner } from '@prisma/client';
import { perksFor, perksOf } from '../crews/hq-perks';
import { hqRent } from '../crews/rent';
import type { Db, PrismaService, Tx } from '../prisma/prisma.service';
import { settleRentAccounts } from '../bank/rent-account';
import { choiceOf } from '../runners/living';
import { stringList } from '../prisma/json';
import { asCustom } from '../runners/sharing';
import { bedroomsOf, CUSTOM_LIMITS, CUSTOM_LIVING, type CustomLiving, LIVING, livingFor, nextPeriod, periodAt, inVehicle, ROOM_LIVING, SHARED_LIVING } from '../shared/downtime';
import { baseParking, bedsEntered, hqOwnSpaces, placeOf, roomGives } from '../shared/hq';
import { placeSpaces, savedSpaces, spaceCount, type Spaces, spacesFor } from '../shared/parking';
import { bedroomCount, CLASS_KEYS, DEFAULT_TEMPLATES, needsRoom, type ParkingSpot, type PropertyRoom, type PropertyTemplateView, ROOM_CLASSES, roomForImprovement, roomsFrom, type TemplateParking } from '../shared/properties';
import { NIGHT_CITY_TZ } from '../shared/time';
import { sleepable, vehicleHome } from '../shared/vehicles';
import { vehicleStats } from '../shared/vehicle-models';

// A property someone lives in (or a crew's HQ) is where its numbers are kept. They're written through
// to the runner's living columns or the crew's HQ ones, which rent, DT, sharing and parking all read.
// Set there first (a new runner's form, an admin's edit), the property is made to match. Plain
// functions, importing no services, so runners, crews, sharing and the HQ can all use them.

/** The Night City month, which moving home goes by */
export const cityMonth = (now = Date.now()) => periodAt(now, NIGHT_CITY_TZ);

export const roomsOf = (p: Pick<Property, 'rooms'>) => p.rooms as unknown as PropertyRoom[];
export const parkingOf = (p: Pick<Property, 'parking'>) => p.parking as unknown as TemplateParking[];
export const spotsOf = (p: Pick<Property, 'spots'>) => p.spots as unknown as ParkingSpot[];
export const json = (value: unknown) => value as Prisma.InputJsonValue;
const orNull = (value: unknown) => (value === null ? Prisma.DbNull : json(value));

/** Its own spaces by kind, the street's left out */
export function ownSpaces(parking: readonly TemplateParking[]): Spaces[] {
    const out: Spaces[] = [];
    for (const p of parking) {
        if (p.access === 'street') continue;
        const row = out.find((s) => s.kind === p.kind);
        if (row) row.count += p.count;
        else out.push({ kind: p.kind, count: p.count });
    }
    return out;
}

/** What to save as the place's spaces: nothing when they're just its number of them, for any vehicle */
const setSpaces = (own: Spaces[], living: string, number: number) =>
    (own.length ? own.length === 1 && own[0].kind === 'any' && own[0].count === number : number === 0) ? null : { for: spacesFor(living, number), spaces: own };

/** The living columns a runner's home gives them: a place on the living table while it's just as it came, or a custom one. */
export function runnerColumns(p: Property): { living: string; customLiving: CustomLiving | null; parkingSpaces: { for: string; spaces: Spaces[] } | null } {
    const row = LIVING.find((l) => l.key === p.key);
    const beds = bedroomCount(roomsOf(p));
    const own = ownSpaces(parkingOf(p));
    if (row && row.rent > 0 && !p.owned && p.rent === row.rent && p.dtMonth === row.dtMonth && p.dtGig === row.dtGig && p.humanity === row.humanity && beds === row.occupants) {
        return { living: row.key, customLiving: null, parkingSpaces: setSpaces(own, row.key, row.parking ?? 0) };
    }
    const parking = spaceCount(own);
    const customLiving = { name: p.name, dtMonth: p.dtMonth, dtGig: p.dtGig, rent: p.owned ? 0 : (p.rent ?? 0), humanity: p.humanity, parking, bedrooms: Math.min(CUSTOM_LIMITS.bedrooms, Math.max(1, beds)) };
    return { living: CUSTOM_LIVING, customLiving, parkingSpaces: setSpaces(own, CUSTOM_LIVING, parking) };
}

/** The HQ columns a crew's home gives it, the same way. */
export function crewColumns(p: Property) {
    const place = placeOf({ living: p.key });
    const beds = bedroomCount(roomsOf(p));
    const own = ownSpaces(parkingOf(p));
    const count = spaceCount(own);
    const listed = !!place && p.rent === place.rent && (!!place.open || beds === place.beds);
    const hqLiving = listed ? place.key : CUSTOM_LIVING;
    const columns = {
        hqLiving,
        hqRent: listed ? null : (p.rent ?? 0),
        hqBeds: bedsEntered(hqLiving) ? beds : null,
        // A place of its own with none: nobody's said. A listed one's own number stays, and what's there is in hqSpaces
        hqParking: listed ? null : count || null,
        hqOwned: p.owned,
    };
    const number = baseParking({ living: hqLiving, customRent: columns.hqRent, customBeds: columns.hqBeds, customParking: columns.hqParking });
    const as = roomGives(hqLiving, null);
    const same = as && as.dtMonth === p.dtMonth && as.dtGig === p.dtGig && as.humanity === p.humanity;
    const gives = same || (!p.dtMonth && !p.dtGig && !p.humanity) ? null : { label: p.name, dtMonth: p.dtMonth, dtGig: p.dtGig, humanity: p.humanity };
    return { ...columns, hqGives: gives, hqSpaces: number === null && !own.length ? null : setSpaces(own, hqLiving, number ?? 0) };
}

/** A property made from a template: a copy of it, so changing the template never changes it */
export function fromTemplate(t: Omit<PropertyTemplateView, 'id'> & { key: string | null }) {
    const { key, name, description, source, open, rent, price, dtMonth, dtGig, humanity } = t;
    return { key, name, description, source, open, rent, price, dtMonth, dtGig, humanity, rooms: json(roomsFrom(t.rooms, randomUUID)), parking: json(t.parking) };
}

/** A runner's vehicles they could sleep in, oldest first. A Family Vehicle only while it's out with them. */
export async function vehiclesWith(db: Db, runnerId: string) {
    const rows = await db.vehicle.findMany({ where: { runnerId, NOT: { family: true, familyState: { not: 'out' } } }, orderBy: { createdAt: 'asc' } });
    return rows.map((v) => ({ id: v.id, name: v.nickname || v.name, category: v.category || vehicleStats(v.name)?.category || '', upgrades: stringList(v.upgrades) })).filter(sleepable);
}

/**
 * After a runner's vehicles changed: one living in a vehicle that's gone, or isn't fit for it now, is in
 * another of theirs or on the streets (vehicleHome). Where they are instead, or null when nothing changed.
 */
export async function checkVehicleHome(prisma: PrismaService, runnerId: string): Promise<{ living: string; vehicle: string | null } | null> {
    const r = await prisma.runner.findUnique({ where: { id: runnerId }, select: { living: true, homeVehicleId: true } });
    if (!r?.living || !inVehicle(r.living)) return null;
    const { living, vehicle } = vehicleHome(await vehiclesWith(prisma, runnerId), r.living, r.homeVehicleId);
    if (living === r.living && vehicle?.id === r.homeVehicleId) return null;
    const { count } = await prisma.runner.updateMany({ where: { id: runnerId, living: r.living }, data: { living, homeVehicleId: vehicle?.id ?? null } });
    if (!count) return null;
    if (living !== r.living) await afterMove(prisma, [runnerId]);
    return { living, vehicle: vehicle?.name ?? null };
}

/** Whether it's somewhere that's a property: a place with rent on the living table, or a custom one */
export const housed = (living: string | null, custom: CustomLiving | null) => bedroomsOf(living, custom) > 0;

/**
 * Bedrooms go by the names of the rooms let or shared in them: each name without one takes a
 * bedroom nobody's in, which is called that from now (`renamed`: old names to new, kept where they are).
 */
export function nameBedrooms(rooms: PropertyRoom[], names: readonly string[]): PropertyRoom[] {
    const key = (s: string) => s.trim().toLowerCase();
    const out = rooms.map((r) => ({ ...r }));
    const used = new Set<string>();
    const missing = names.filter((n) => {
        const has = out.find((r) => r.beds && !used.has(r.id) && key(r.name) === key(n));
        if (has) used.add(has.id);
        return !has;
    });
    for (const name of missing) {
        // The last one first, so a master suite is whoever's main
        const free = out.filter((r) => r.beds && !used.has(r.id)).at(-1);
        if (!free) break;
        if (!/^bedroom( \d+)?$/i.test(free.name) && !free.note) free.note = free.name;
        free.name = name;
        used.add(free.id);
    }
    return out;
}

const bedroom = (name: string, beds = 1): PropertyRoom => ({ id: randomUUID(), name, purposes: ['bedroom'], beds, note: '', for: [] });
const MOST_BEDROOMS = 90;

/** The rooms with this many beds: bedrooms added, or ones that aren't `kept` taken out, last first */
export function withBeds(rooms: PropertyRoom[], beds: number, kept: readonly string[] = []): PropertyRoom[] {
    const out = rooms.map((r) => ({ ...r }));
    while (bedroomCount(out) > beds) {
        const last = out.findLast((r) => r.beds && !kept.some((n) => n.toLowerCase() === r.name.toLowerCase())) ?? out.findLast((r) => r.beds)!;
        if (last.beds > 1) last.beds--;
        else out.splice(out.indexOf(last), 1);
    }
    for (let n = 1; bedroomCount(out) < beds; n++) {
        const rows = out.filter((r) => r.beds);
        if (rows.length >= MOST_BEDROOMS) rows[n % rows.length].beds++;
        else if (!out.some((r) => r.name.toLowerCase() === `bedroom ${n}`)) out.push(bedroom(`Bedroom ${n}`));
    }
    return out;
}

const plainParking = (spaces: Spaces[] | null, access: TemplateParking['access'] = 'shared'): TemplateParking[] => (spaces ?? []).filter((s) => s.count > 0).map((s) => ({ kind: s.kind, access, count: s.count, note: '' }));
/** A template's parking, for a place taken as it */
const parkingIn = (t: { parking: unknown } | null | undefined): TemplateParking[] => (t ? parkingOf(t as never) : []);
/** The place's own spaces changed, still whose they were, and the street's kept */
const withSpaces = (was: TemplateParking[], spaces: Spaces[] | null) => (JSON.stringify(ownSpaces(was)) === JSON.stringify(spaces ?? []) ? was : [...plainParking(spaces, was.find((p) => p.access !== 'street')?.access), ...was.filter((p) => p.access === 'street')]);

/** Furnishings in a property with nowhere to be: they wait to be put somewhere */
const loosen = (tx: Db, where: Prisma.FurnishingWhereInput) => tx.furnishing.updateMany({ where, data: { propertyId: null, roomId: null } });

/** Out of a place: one that's rented is let go, one that's bought (or `keep`) is still theirs. */
export async function letGo(tx: Db, p: Pick<Property, 'id' | 'owned'>, keep = false) {
    if (p.owned || keep) await tx.property.update({ where: { id: p.id }, data: { home: false, handoverToId: null } });
    else {
        await loosen(tx, { propertyId: p.id });
        await tx.property.delete({ where: { id: p.id } });
    }
}

const sameCustom = (a: CustomLiving | null, b: CustomLiving | null) =>
    !!a && !!b && a.name === b.name && a.dtMonth === b.dtMonth && a.dtGig === b.dtGig && a.rent === b.rent && a.humanity === b.humanity && a.parking === b.parking && (a.bedrooms ?? 1) === (b.bedrooms ?? 1);

/** A runner's own spaces, as their columns have them */
function runnerSpaces(r: Pick<Runner, 'living' | 'customLiving' | 'parkingSpaces'>): Spaces[] {
    const number = r.living === CUSTOM_LIVING ? (asCustom(r.customLiving)?.parking ?? 0) : (LIVING.find((l) => l.key === r.living)?.parking ?? 0);
    return placeSpaces(savedSpaces(r.parkingSpaces, r.living, number), number) ?? [];
}

/**
 * The property a runner lives in, made to match their living columns: made if there's none, changed
 * if theirs was, and left if they live somewhere else now. Null: nowhere that's a property of theirs.
 */
export async function adoptRunner(tx: Db, runnerId: string): Promise<Property | null> {
    const r = await tx.runner.findUnique({ where: { id: runnerId } });
    if (!r?.ownerId) return null;
    const home = await tx.property.findFirst({ where: { runnerId, home: true } });
    const custom = r.living === CUSTOM_LIVING ? asCustom(r.customLiving) : null;
    const lives = housed(r.living, custom);
    const names = lives ? (await tx.runnerRoom.findMany({ where: { hostId: runnerId }, select: { name: true } })).map((x) => x.name) : [];
    const own = runnerSpaces(r);
    if (home && lives) {
        const now = runnerColumns(home);
        if (now.living === r.living && (r.living !== CUSTOM_LIVING || sameCustom(now.customLiving, custom))) return home;
        // Its own numbers changed: the same place still
        if (now.living === r.living && custom) {
            const rooms = withBeds(roomsOf(home), custom.bedrooms ?? 1, names);
            const { name, dtMonth, dtGig, humanity, rent } = custom;
            return tx.property.update({ where: { id: home.id }, data: { name, dtMonth, dtGig, humanity, ...(!home.owned && { rent }), rooms: json(rooms), parking: json(withSpaces(parkingOf(home), own)) } });
        }
    }
    if (home) await letGo(tx, home);
    if (!lives) return null;
    // Made once, whoever asks first
    await tx.$queryRaw`SELECT id FROM runners WHERE id = ${runnerId}::uuid FOR UPDATE`;
    const already = await tx.property.findFirst({ where: { runnerId, home: true } });
    if (already) return already;
    const table = LIVING.find((l) => l.key === r.living);
    const t = table && DEFAULT_TEMPLATES.get(table.key);
    const beds = bedroomsOf(r.living, custom);
    const numbers = table ? { name: table.label, dtMonth: table.dtMonth, dtGig: table.dtGig, humanity: table.humanity, rent: table.rent, price: table.price } : { name: custom!.name, dtMonth: custom!.dtMonth, dtGig: custom!.dtGig, humanity: custom!.humanity, rent: custom!.rent, price: null };
    const rooms = nameBedrooms(withBeds(t ? roomsFrom(t.rooms, randomUUID) : [bedroom('Bedroom 1')], beds, names), names);
    return tx.property.create({ data: { runnerId, key: table?.key ?? null, ...numbers, description: t?.description ?? '', source: t?.source ?? '', rooms: json(rooms), parking: json(withSpaces(parkingIn(t), own)), home: true } });
}

/** The same for a crew's HQ. One already there gets its Improvements put in the rooms they'd go in; what doesn't fit waits for one. */
export async function adoptCrew(tx: Db, crewId: string): Promise<Property | null> {
    const c = await tx.crew.findUnique({ where: { id: crewId } });
    if (!c) return null;
    const home = await tx.property.findFirst({ where: { crewId, home: true } });
    const place = { living: c.hqLiving, customRent: c.hqRent, customBeds: c.hqBeds, customParking: c.hqParking };
    const own = c.hqLiving ? (placeSpaces(hqOwnSpaces(place, c.hqSpaces), baseParking(place)) ?? []) : [];
    const names = (await tx.crewRentShare.findMany({ where: { room: { not: null }, account: { crewId, closedAt: null } }, orderBy: { position: 'asc' }, select: { room: true } })).map((s) => s.room!);
    if (home && c.hqLiving) {
        const now = crewColumns(home);
        if (now.hqLiving === c.hqLiving) {
            if (now.hqRent === c.hqRent && (now.hqBeds ?? 0) === (c.hqBeds ?? 0) && JSON.stringify(ownSpaces(parkingOf(home))) === JSON.stringify(own.filter((s) => s.count))) return home;
            const rooms = bedsEntered(c.hqLiving) ? classedAs(withBeds(roomsOf(home), c.hqBeds ?? 0, names), home.open, home) : roomsOf(home);
            return tx.property.update({ where: { id: home.id }, data: { ...(c.hqLiving === CUSTOM_LIVING && { rent: c.hqRent ?? 0 }), rooms: json(rooms), parking: json(withSpaces(parkingOf(home), own)) } });
        }
    }
    if (home) {
        await letGo(tx, home);
        await tx.crewImprovement.updateMany({ where: { crewId }, data: { roomId: null } });
    }
    if (!c.hqLiving) return null;
    // Made once, whoever asks first
    await tx.$queryRaw`SELECT id FROM crews WHERE id = ${crewId}::uuid FOR UPDATE`;
    const already = await tx.property.findFirst({ where: { crewId, home: true } });
    if (already) return already;
    const t = DEFAULT_TEMPLATES.get(c.hqLiving);
    const listed = placeOf({ living: c.hqLiving });
    const base = t ? roomsFrom(t.rooms, randomUUID) : [{ id: randomUUID(), name: 'Main floor', purposes: ['open' as const], beds: 0, note: '', for: [] }];
    // Never fewer beds than rooms shared out already
    const beds = bedsEntered(c.hqLiving) ? (c.hqBeds ?? 0) : bedroomCount(base);
    const gives = roomGives(c.hqLiving, null) ?? { dtMonth: 0, dtGig: 0, humanity: 0 };
    const rooms = classedAs(nameBedrooms(withBeds(base, beds, names), names), t?.open ?? true, gives);
    const made = await tx.property.create({
        data: {
            crewId,
            key: t ? c.hqLiving : null,
            name: listed?.label ?? 'Its own place',
            description: t?.description ?? '',
            source: t?.source ?? '',
            open: t?.open ?? true,
            rent: listed?.rent ?? c.hqRent ?? 0,
            price: listed?.price ?? null,
            dtMonth: gives.dtMonth,
            dtGig: gives.dtGig,
            humanity: gives.humanity,
            rooms: json(rooms),
            parking: json(withSpaces(parkingIn(t), own)),
            home: true,
        },
    });
    const taken: (string | null)[] = [];
    for (const i of await tx.crewImprovement.findMany({ where: { crewId }, orderBy: { createdAt: 'asc' } })) {
        const room = needsRoom(i.key) ? roomForImprovement(rooms, i.key, taken) : null;
        taken.push(room?.id ?? null);
        if (room?.id !== i.roomId) await tx.crewImprovement.update({ where: { crewId_key: { crewId, key: i.key } }, data: { roomId: room?.id ?? null } });
    }
    return made;
}

/** Bedrooms added to a crew's open building by its number of beds alone: the class the building's own numbers are */
function classedAs(rooms: PropertyRoom[], open: boolean, gives: { dtMonth: number; dtGig: number; humanity: number }): PropertyRoom[] {
    const as = open && CLASS_KEYS.find((k) => ROOM_CLASSES[k].dtMonth === gives.dtMonth && ROOM_CLASSES[k].dtGig === gives.dtGig && ROOM_CLASSES[k].humanity === gives.humanity);
    return as ? rooms.map((r) => (r.beds && !r.class ? { ...r, class: as } : r)) : rooms;
}

/** The parking set for a place, after it was changed on the garage's page */
export async function pullParking(tx: Db, owner: { kind: 'runners' | 'crews'; id: string }) {
    const home = owner.kind === 'crews' ? await adoptCrew(tx, owner.id) : await adoptRunner(tx, owner.id);
    if (!home) return;
    let own: Spaces[];
    if (owner.kind === 'crews') {
        const c = await tx.crew.findUniqueOrThrow({ where: { id: owner.id } });
        const place = { living: c.hqLiving, customRent: c.hqRent, customBeds: c.hqBeds, customParking: c.hqParking };
        own = placeSpaces(hqOwnSpaces(place, c.hqSpaces), baseParking(place)) ?? [];
    } else own = runnerSpaces(await tx.runner.findUniqueOrThrow({ where: { id: owner.id } }));
    await tx.property.update({ where: { id: home.id }, data: { parking: json(withSpaces(parkingOf(home), own)) } });
}

/** Rent on the places they have besides the one they live in */
const otherRent = (rows: Property[]) => rows.reduce((n, p) => n + (p.home || p.owned ? 0 : (p.rent ?? 0)), 0);

/** Writes a runner's properties through to their columns. With no home, where they live is left as it is. */
export async function writeRunner(tx: Db, runnerId: string): Promise<Runner> {
    const rows = await tx.property.findMany({ where: { runnerId } });
    const home = rows.find((p) => p.home);
    const c = home && runnerColumns(home);
    return tx.runner.update({
        where: { id: runnerId },
        data: { otherRent: otherRent(rows), ...(c && { living: c.living, customLiving: orNull(c.customLiving), parkingSpaces: orNull(c.parkingSpaces), crewHomeId: null, crewRoomId: null }) },
    });
}

const NO_HQ = { hqLiving: null, hqRent: null, hqBeds: null, hqParking: null, hqOwned: false, hqGives: null, hqSpaces: null };

/** The same for a crew. Its rent is asked for from the month after it first has any. */
export async function writeCrew(tx: Db, crewId: string, now = Date.now()): Promise<Crew> {
    const [before, rows] = await Promise.all([tx.crew.findUniqueOrThrow({ where: { id: crewId }, include: { improvements: { select: { key: true } } } }), tx.property.findMany({ where: { crewId } })]);
    const home = rows.find((p) => p.home);
    const columns = { ...(home ? crewColumns(home) : NO_HQ), hqOtherRent: otherRent(rows) };
    const had = hqRent(before, before.improvements).due > 0;
    const has = hqRent(columns, before.improvements).due > 0;
    return tx.crew.update({
        where: { id: crewId },
        data: {
            ...columns,
            hqGives: orNull(columns.hqGives),
            hqSpaces: orNull(columns.hqSpaces),
            rentFrom: !has ? null : had ? before.rentFrom : nextPeriod(cityMonth(now)),
            ...(has && !before.rentRemindedFor && { rentRemindedFor: cityMonth(now) }),
        },
    });
}

/** Rent the crew still owes for this Night City month, asked for by anything that would change how much it is */
export async function owesRent(db: Db, crewId: string, discount: number, now = Date.now()): Promise<boolean> {
    const crew = await db.crew.findUniqueOrThrow({ where: { id: crewId }, include: { improvements: { select: { key: true } }, rentPayments: { where: { period: cityMonth(now) } } } });
    return hqRent(crew, crew.improvements, discount).due > 0 && !crew.rentPayments.length && (!crew.rentFrom || crew.rentFrom <= cityMonth(now));
}

// The month they're in: living somewhere else changes its DT and Humanity as if they'd been there since the 1st

/** What a month has counted for their home. The carries: what a change couldn't give or take, their DT at nothing or their Humanity at an end */
export interface CountedHome {
    dtMonth: number;
    dtGig: number;
    humanity: number;
    dtCarry?: number;
    humanityCarry?: number;
}
/** On the entry a move makes: how much of it is the month's, which goes if the month's skipped, and how much its gigs' */
export interface MovedHome {
    month: number;
    gigs: number;
}

/** What their home gives, on its own, for `CountedHome` */
export function countedHome(choice: ReturnType<typeof choiceOf>): CountedHome {
    const home = livingFor(choice.living, choice.customLiving, choice.crewHome, choice.shared);
    return { dtMonth: home?.dtMonth ?? 0, dtGig: home?.dtGig ?? 0, humanity: home?.humanity ?? 0 };
}

/** A change to a number kept between two ends. What an earlier change the other way couldn't do comes off it first. */
export function shift(delta: number, carry: number, from: number, min: number, max: number): { change: number; carry: number } {
    if (!delta) return { change: 0, carry };
    let net = delta;
    if (Math.sign(carry) === -Math.sign(delta)) {
        net = delta + carry;
        // All of it went on what was carried
        if (Math.sign(net) !== Math.sign(delta)) return { change: 0, carry: net };
        carry = 0;
    }
    // Already past an end (put there by an admin): it isn't pulled back
    const to = net > 0 ? Math.max(from, Math.min(max, from + net)) : Math.min(from, Math.max(min, from + net));
    return { change: to - from, carry: carry + net - (to - from) };
}

/** Changes this month's DT and Humanity to what where they live now gives. A month they hadn't started, skipped, or their first isn't touched. */
async function settle(tx: Tx, runnerId: string) {
    await tx.$queryRaw`SELECT id FROM runners WHERE id = ${runnerId}::uuid FOR UPDATE`;
    const r = await tx.runner.findUnique({ where: { id: runnerId } });
    if (!r?.ownerId || !r.downtimeGrantedFor || r.status !== 'active') return;
    const month = r.downtimeGrantedFor;
    const monthly = await tx.downtimeEntry.findFirst({ where: { runnerId, month, kind: 'monthly', first: false } });
    const was = monthly?.home as unknown as CountedHome | null | undefined;
    if (!monthly || !was) return;
    const choice = choiceOf(r, perksFor(await perksOf(tx, [r]), r.id));
    const now = countedHome(choice);
    if (now.dtMonth === was.dtMonth && now.dtGig === was.dtGig && now.humanity === was.humanity) return;
    const [gigs, sum, applied] = await Promise.all([
        tx.downtimeEntry.count({ where: { runnerId, month, kind: 'gig' } }),
        tx.downtimeEntry.aggregate({ where: { runnerId, month }, _sum: { amount: true } }),
        tx.humanityEntry.findFirst({ where: { runnerId, month, kind: 'monthly' }, orderBy: { createdAt: 'asc' } }),
    ]);
    const forGigs = (now.dtGig - was.dtGig) * gigs;
    const dt = shift(now.dtMonth - was.dtMonth + forGigs, was.dtCarry ?? 0, sum._sum.amount ?? 0, 0, Infinity);
    const label = livingFor(choice.living, choice.customLiving, choice.crewHome, choice.shared)?.label;
    const note = label ? `Moved: ${label}` : 'Moved out';
    if (dt.change) {
        const part = dt.change === now.dtMonth - was.dtMonth + forGigs ? forGigs : 0;
        await tx.downtimeEntry.create({ data: { runnerId, month, amount: dt.change, kind: 'admin', note, home: json({ month: dt.change - part, gigs: part } satisfies MovedHome) } });
    }
    const change = now.humanity - was.humanity;
    let humanityCarry = was.humanityCarry ?? 0;
    // Nothing to give on the 1st leaves nothing behind, but it was given
    const given = applied?.amount ?? (monthly.humanity ? null : 0);
    if (change && given !== null && r.humanity !== null && r.humanityMax !== null) {
        // The first move of the month: what the 1st couldn't give or take, at the maximum or nothing
        if (was.humanityCarry === undefined) humanityCarry = (monthly.humanity ?? 0) - given;
        const h = shift(change, humanityCarry, r.humanity, 0, r.humanityMax);
        humanityCarry = h.carry;
        if (h.change) {
            await tx.runner.update({ where: { id: runnerId }, data: { humanity: r.humanity + h.change } });
            await tx.humanityEntry.create({ data: { runnerId, amount: h.change, kind: 'monthly', month, note } });
        }
    }
    await tx.downtimeEntry.update({ where: { id: monthly.id }, data: { humanity: (monthly.humanity ?? 0) + change, home: json({ ...now, dtCarry: dt.carry, ...(given !== null && { humanityCarry }) } satisfies CountedHome) } });
}

/** The properties a runner can keep furnishings in: their own, and the one they live in */
export async function placesOf(db: Db, runner: Pick<Runner, 'id' | 'living' | 'crewRoomId' | 'crewHomeId'>): Promise<Property[]> {
    const [tenancy, room, home] = await Promise.all([
        runner.living === SHARED_LIVING ? db.runnerRoom.findUnique({ where: { tenantId: runner.id }, select: { hostId: true } }) : null,
        runner.living === ROOM_LIVING && runner.crewRoomId ? db.crewRentShare.findUnique({ where: { id: runner.crewRoomId }, select: { account: { select: { crewId: true } } } }) : null,
        runner.living === 'crew' && runner.crewHomeId ? db.crewHome.findUnique({ where: { id: runner.crewHomeId }, select: { crewId: true } }) : null,
    ]);
    const crewId = room?.account.crewId ?? home?.crewId;
    return db.property.findMany({
        where: { OR: [{ runnerId: runner.id }, ...(tenancy ? [{ runnerId: tenancy.hostId, home: true }] : []), ...(crewId ? [{ crewId, home: true }] : [])] },
        orderBy: [{ home: 'desc' }, { createdAt: 'asc' }],
    });
}

/** Makes the property they live in, theirs or whoever's it is, when there's none yet for where they live */
export async function adoptPlaces(prisma: PrismaService, runner: Pick<Runner, 'id' | 'living' | 'crewRoomId' | 'crewHomeId'>): Promise<void> {
    const { living, crewRoomId, crewHomeId } = runner;
    if (living === SHARED_LIVING) {
        const room = await prisma.runnerRoom.findUnique({ where: { tenantId: runner.id }, select: { hostId: true } });
        if (room) await prisma.$transaction((tx) => adoptRunner(tx, room.hostId));
        return;
    }
    const share = living === ROOM_LIVING && crewRoomId ? await prisma.crewRentShare.findUnique({ where: { id: crewRoomId }, select: { account: { select: { crewId: true } } } }) : null;
    const home = living === 'crew' && crewHomeId ? await prisma.crewHome.findUnique({ where: { id: crewHomeId }, select: { crewId: true } }) : null;
    const crewId = share?.account.crewId ?? home?.crewId;
    await prisma.$transaction((tx) => (crewId ? adoptCrew(tx, crewId) : adoptRunner(tx, runner.id)));
}

export interface UsableRoom {
    property: Property;
    room: PropertyRoom;
    /** In the place they live in, not just one they have */
    home: boolean;
}

/** Rooms a runner can furnish and keep things in: every one of their own places but a tenant's bedroom, and where they live at someone else's, the shared ones and their bedroom */
export async function usableRooms(db: Db, runner: Pick<Runner, 'id' | 'living' | 'crewRoomId' | 'crewHomeId'>): Promise<{ places: (Property & { livesIn: boolean })[]; rooms: UsableRoom[] }> {
    const [found, lets, tenancy, share] = await Promise.all([
        placesOf(db, runner),
        db.runnerRoom.findMany({ where: { hostId: runner.id, tenantId: { not: null } }, select: { name: true } }),
        db.runnerRoom.findUnique({ where: { tenantId: runner.id }, select: { name: true } }),
        runner.crewRoomId ? db.crewRentShare.findUnique({ where: { id: runner.crewRoomId }, select: { room: true } }) : null,
    ]);
    const same = (a: string, b?: string | null) => a.toLowerCase() === b?.toLowerCase();
    const elsewhere = found.some((p) => p.runnerId !== runner.id);
    const places = found.map((p) => ({ ...p, livesIn: p.runnerId === runner.id ? p.home && !elsewhere : true })).sort((a, b) => Number(b.livesIn) - Number(a.livesIn));
    const rooms = places.flatMap((p) => {
        const own = p.runnerId === runner.id;
        const bedroom = own ? null : p.crewId ? share?.room : tenancy?.name;
        return roomsOf(p)
            .filter((r) => (r.beds ? (own ? !p.home || !lets.some((l) => same(l.name, r.name)) : same(r.name, bedroom)) : !r.for.length || own || r.for.includes(runner.id)))
            .map((room) => ({ property: p, room, home: p.livesIn }));
    });
    return { places, rooms };
}

/**
 * After anyone's home changed, or what it gives did: this month's DT and Humanity, and furnishings
 * they left somewhere that isn't theirs to furnish any more, which come with them. What they had
 * in the rent account of a place they've left comes back to them.
 */
export async function afterMove(prisma: PrismaService, runnerIds: readonly (string | null | undefined)[]) {
    for (const id of new Set(runnerIds.filter((x): x is string => !!x))) {
        await prisma.$transaction(async (tx) => {
            await settle(tx, id);
            const r = await tx.runner.findUnique({ where: { id } });
            if (!r) return;
            const places = (await placesOf(tx, r)).map((p) => p.id);
            await loosen(tx, { runnerId: id, propertyId: { not: null, notIn: places } });
            await settleRentAccounts(tx, id);
        });
    }
}

/** Everyone living in a crew's HQ, in a room of it or accommodation installed there */
export const hqResidents = async (db: Db, crewId: string) =>
    (await db.runner.findMany({ where: { living: ROOM_LIVING, crewRoom: { account: { crewId } } }, select: { id: true } })).map((r) => r.id);
/** A host's tenants */
export const tenantsOf = async (db: Db, hostId: string) => (await db.runnerRoom.findMany({ where: { hostId, tenantId: { not: null } }, select: { tenantId: true } })).map((r) => r.tenantId!);
