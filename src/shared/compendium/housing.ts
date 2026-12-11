import { LIVING, signed } from '../downtime';
import type { BookId } from './books';
import type { Housing, Source } from './types';

// Places to live. Core's housing (rent is the cost, a month; Execs get some of it with the job), the campaign's
// living table (the downtime each place gives, from downtime.ts), and the Data Pack's safehouses and odd lodgings
// (2045), some of which count as a Core housing type for living in.

const src = (book: BookId, page?: string): Source => (page ? { book, page } : { book });
const core = (page: string) => src('core', page);

function home(id: string, name: string, rent: number | string | undefined, buy: number | undefined, where: string, text: string, sources: Source[]): Housing {
    return {
        kind: 'housing',
        id,
        name,
        category: 'Housing',
        ...(typeof rent === 'number' ? { cost: rent, unit: 'a month' } : rent ? { unit: rent } : {}),
        ...(buy != null ? { buy } : {}),
        where,
        text,
        sources,
    };
}

const CORE: Housing[] = [
    home('the-street', 'The Street', undefined, undefined, 'Anywhere', 'Nothing. `DV15 Endurance` every night or wake fatigued. No security, heat or power; you own what you can carry.', [core('378')]),
    home('your-vehicle', 'Your vehicle', undefined, undefined, 'Combat Zone or Outskirts', "Needs fully enclosed glass. Room for your stuff, electricity, no water unless it's built to be lived in. Sleep fine with a bed, otherwise `DV15 Endurance` or fatigued. Little security without a Security upgrade and bulletproof windows. Security moves you on at gunpoint in Corporate, Executive and Moderate Zones.", [core('378')]),
    home('cube-hotel', 'Cube Hotel', 500, undefined, 'Corporate, Moderate, Combat', 'Windowless cell, strong lock, fold-out bed, desk and TV. Room for what you carry plus a backpack behind the bed. **More than one sleeper: everyone wakes fatigued.** Shared shower and toilet down the hall (gang turf). Car parks on the street.', [core('378'), src('ir2', '33–37')]),
    home('cargo-container', 'Cargo Container', 1000, 15000, 'Suburbs, Reclaimed Perimeter, Combat', 'Storage, bed, desk, electricity, fridge, microwave, sink, strong lock. Shared toilets, showers and laundry. Car on the street; in the Combat Zone it gets broken into now and then.', [core('379'), src('ir2', '33–37')]),
    home('studio-apartment', 'Studio Apartment', 1500, 25000, 'Corporate, Moderate, Combat', 'Your own space: bed, small kitchen, private bathroom, tiny living room. Shared laundry. **1** protected parking space.', [core('379'), src('ir4', '45–53')]),
    home('two-bedroom-apartment', 'Two-Bedroom Apartment', 2500, 35000, 'Corporate, Moderate, Combat', 'Two bedrooms, full kitchen, one bathroom, living room, laundry in unit. **2** protected spaces.', [core('379')]),
    home('corporate-conapt', 'Corporate Conapt', 'Given by a Corp', undefined, 'Corporate', 'Two bedrooms, two bathrooms, dining room, balcony, laundry in unit. Corp surveillance in every room but the bathrooms; tampering is a **50eb** fine if found (the washing machine spoils their audio). **2** protected spaces. An Exec gets one at **Rank 2**.', [core('379'), core('153'), src('ir4', '45–53')]),
    home('upscale-conapt', 'Upscale Conapt', 7500, 85000, 'Corporate, Moderate', 'Two floors: two bedrooms and bathrooms plus a master suite, two living rooms, balcony. **3** protected spaces, one on the roof for an AV.', [core('379')]),
    home('luxury-penthouse', 'Luxury Penthouse', 15000, 150000, 'Corporate (rooftops)', 'Three bedrooms, two bathrooms and a master suite; private roof with pool and helipad; **4** protected spaces by private lift; maid service. An Exec can have one at **Rank 10**.', [core('380'), core('153')]),
    home('beaverville-house', 'Beaverville House', 'Given by a Corp', 200000, 'Executive Zone', "Can't be rented. Three bedrooms plus master, maid service, **4** security badges (bullet train to the Corporate Zone; country club if a member invites you). Lazarus patrols. An Exec gets one at **Rank 7**.", [core('380'), core('153')]),
    home('beaverville-mcmansion', 'Beaverville McMansion', 'Given by a Corp', 500000, 'Executive Zone', 'Three floors, four bedrooms, five bathrooms, four-car garage, helipad, gym, pool, real grass, maid service, **6** badges, preferential treatment at the country club. An Exec gets one at **Rank 10**.', [core('380'), core('153')]),
];

/** The campaign's living table: what each place gives in downtime (see Crew HQ and downtime) */
const LIVING_TABLE: Housing[] = LIVING.map((l) => ({
    kind: 'housing',
    id: `living-${l.key}`,
    name: l.label,
    category: 'Living table',
    ...(l.rent ? { cost: l.rent, unit: 'a month' } : {}),
    ...(l.price ? { buy: l.price } : {}),
    dt: `${l.dtMonth} DT a month, ${l.dtGig} a gig`,
    text: [
        l.occupants === null ? 'Nowhere in particular.' : `Up to ${l.occupants} ${l.occupants === 1 ? 'person' : 'people'}.`,
        `Humanity ${signed(l.humanity)} a month.`,
        l.parking ? `${l.parking} parking ${l.parking === 1 ? 'space' : 'spaces'}.` : '',
        'On the [living table](/reference/crew#downtime).',
    ]
        .filter(Boolean)
        .join(' '),
    sources: [src('house')],
}));

/** Data Pack, "Safehouses and odd lodgings" (2045), in the book's 1d100 order */
const SAFEHOUSES: Housing[] = [
    {
        kind: 'housing',
        id: "garment-sweatshop",
        name: "Garment sweatshop",
        category: 'Safehouse',
        text: "Bribe the manager: hide `1d6` days in the dorm or under the cutting tables. Overpriced food Vendits, sewing machines going day and night.",
        sources: [src('data-pack', '27')],
    },
    {
        kind: 'housing',
        id: "bodega-back-room",
        name: "Bodega back room",
        category: 'Safehouse',
        text: "The owner has to like you. Water and power; food if you pay. 2 Edgerunners at most. Counts as [Cargo Container](/compendium/housing/cargo-container) for living in.",
        sources: [src('data-pack', '27')],
    },
    {
        kind: 'housing',
        id: "ncu-theatre-costume-store",
        name: "NCU theatre costume store",
        category: 'Safehouse',
        text: "A 12 × 8 m cage of costumes under a stage: Vendits, power, backstage showers. Bribe security and the supervisor; tip the student workers 10–20eb (Cheap–Everyday).",
        sources: [src('data-pack', '27')],
    },
    {
        kind: 'housing',
        id: "evergreen-apartments",
        name: "Evergreen Apartments",
        category: 'Safehouse',
        text: "Tenements in an old warehouse store. Bribe the slumlord to evict a family (`1d6` people) and take their cube; the ex-freezer cubes have thick walls. Counts as [Cube Hotel](/compendium/housing/cube-hotel) for living in.",
        sources: [src('data-pack', '27')],
    },
    {
        kind: 'housing',
        id: "princessland",
        name: "Princessland!",
        category: 'Safehouse',
        text: "A Princesses of Justice shelter. No bribes: you earn your place with favours, usually dealing with someone's abusive partner.",
        sources: [src('data-pack', '27')],
    },
    {
        kind: 'housing',
        id: "dead-subway-stations",
        name: "Dead subway stations",
        category: 'Safehouse',
        text: "Bribe maintenance workers to let you in through the tunnels. Bring food; the restrooms work.",
        sources: [src('data-pack', '28')],
    },
    {
        kind: 'housing',
        id: "lermitage",
        name: "L'Ermitage",
        category: 'Safehouse',
        cost: 5000,
        unit: 'deposit per apartment',
        text: "Discreet luxury short lets: **5,000eb (Luxury) deposit per apartment**, rent and damage taken out of it. Sleeps 4 in style; delivery at a mark-up. Counts as [Two-Bedroom Apartment](/compendium/housing/two-bedroom-apartment) for living in.",
        sources: [src('data-pack', '28')],
    },
    {
        kind: 'housing',
        id: "the-garden-of-earthly-delights",
        name: "The Garden of Earthly Delights",
        category: 'Safehouse',
        text: "A bordello: pay the entrance fee; the dearest thing on the menu is a private room with no joytoy. Bathhouse; someone will do food runs.",
        sources: [src('data-pack', '28')],
    },
    {
        kind: 'housing',
        id: "the-street-queens",
        name: "The Street Queens",
        category: 'Safehouse',
        text: "Couch-surf around their network. They'll call in favours (protecting their kids, say).",
        sources: [src('data-pack', '28')],
    },
    {
        kind: 'housing',
        id: "honest-hiros-used-cars",
        name: "Honest Hiro's Used Cars",
        category: 'Safehouse',
        text: "Rent one of `1d6` used Kombis on his lot; water and power hooked up for a fee.",
        sources: [src('data-pack', '28')],
    },
    {
        kind: 'housing',
        id: "lola-lolas-atelier",
        name: "Lola Lola's Atelier",
        category: 'Safehouse',
        text: "An eccentric artist hosts you lavishly (booze, caviar, synthcoke) while painting you, for `2d10` days.",
        sources: [src('data-pack', '28')],
    },
    {
        kind: 'housing',
        id: "dillys",
        name: "Dilly's",
        category: 'Safehouse',
        cost: 10,
        unit: 'an hour; 20eb 2 hours; 100eb 24 hours',
        text: "A love hotel. Book at the lobby Vendit: **10eb (Cheap) an hour, 20eb (Everyday) 2 hours, 100eb (Premium) 24 hours**. Room for two, soundproof; housekeeping only after you leave. Blocks of rooms for groups.",
        sources: [src('data-pack', '29')],
    },
    {
        kind: 'housing',
        id: "greenbox-storage-units",
        name: "Greenbox Storage Units",
        category: 'Safehouse',
        text: "2 × 2 × 2 m climate-controlled units, a monthly fee. Bored, underpaid guards; Vendit and toilet at the guard post. Counts as [Cube Hotel](/compendium/housing/cube-hotel) for living in.",
        sources: [src('data-pack', '29')],
    },
    {
        kind: 'housing',
        id: "herschels-crematorium",
        name: "Herschel's Crematorium",
        category: 'Safehouse',
        text: "Rent space among the dead (it funds charity funerals); vegetarian meals. An unregistered cremation of a fallen comrade costs extra.",
        sources: [src('data-pack', '29')],
    },
    {
        kind: 'housing',
        id: "night-city-animal-shelter",
        name: "Night City Animal Shelter",
        category: 'Safehouse',
        text: "A ripperdoc rents converted pens as recovery rooms when business is slow. Kibble and hose water.",
        sources: [src('data-pack', '29')],
    },
    {
        kind: 'housing',
        id: "the-dirty-hippies",
        name: "The Dirty Hippies",
        category: 'Safehouse',
        text: "Food, lodging and ganja in exchange for firepower and protection.",
        sources: [src('data-pack', '29')],
    },
    {
        kind: 'housing',
        id: "the-flotsam",
        name: "The Flotsam",
        category: 'Safehouse',
        text: "Sea Nomad boats and container-port homes: seaweed, fish, reverse-osmosis water. Counts as [Cargo Container](/compendium/housing/cargo-container) for living in.",
        sources: [src('data-pack', '30')],
    },
    {
        kind: 'housing',
        id: "the-boneyard",
        name: "The Boneyard",
        category: 'Safehouse',
        text: "Sinful Adams' graveyard shantytown: plain healthy food. Stay if you make no trouble, pay a small tribute (liquor, eb) and promise to defend it. Local bar: The Crypt.",
        sources: [src('data-pack', '30')],
    },
    {
        kind: 'housing',
        id: "the-signboards",
        name: "The Signboards",
        category: 'Safehouse',
        text: "Converted spaces between highway billboards: 4 people with minimal gear. No water, plumbing or food.",
        sources: [src('data-pack', '30')],
    },
    {
        kind: 'housing',
        id: "htown",
        name: "HTown",
        category: 'Safehouse',
        text: "Gentrifying tract housing: rent a subdivided house, or an HOA gang may offer you a room. Counts as [Upscale Conapt](/compendium/housing/upscale-conapt) for living in.",
        sources: [src('data-pack', '30')],
    },
];

export const HOUSING: Housing[] = [...CORE, ...LIVING_TABLE, ...SAFEHOUSES];
