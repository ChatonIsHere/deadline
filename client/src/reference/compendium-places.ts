import { BOOKS, type BookId, compendiumUrl, type Entry, findEntry, type Kind, type Place, priceLines } from '@shared/compendium';
import { HOUSING } from '@shared/compendium/housing';
import { PLACES } from '@shared/compendium/places';
import type { RefBlock } from './types';

// The Districts and Living pages' tables of places, housing and services, built from the compendium so both agree.
// Rows come in the order the entries are listed; what the compendium doesn't hold (the Core map key's own words,
// the 2045 regions and Threat Ratings) is kept here.

const eb = (n: number) => `${n.toLocaleString('en-GB')}eb`;

function entry<E extends Entry>(kind: Kind, id: string): E {
    const e = findEntry(kind, id);
    if (!e) throw new Error(`No ${kind} entry ${id}`);
    return e as E;
}
const place = (id: string) => entry<Place>('places', id);

/** "[Name](/compendium/kind/id)" */
const link = (e: Entry, label = e.name) => `[${label}](${compendiumUrl(e.kind, e.id)})`;
const pill = (book: BookId) => `{pill|${BOOKS[book].tag}}`;

/** Nicknames shown after the name, as the books print them */
const SHOWN_AKA = new Set([
    'bristol-business-park',
    'continental-brands-vertical-neighborhood',
    'danger-gal-housing-facility',
    'night-city-convention-center',
    'ziggurat-corporate-terrace',
    'cog-treatment-facility',
    'post-exchange',
    'hundred-under-haven-watson-development',
    'trauma-team-corporate-living-center',
    'va-11-hall-a',
    '889-nomad-presents-radio',
    'the-xx',
    'night-city-spaceport',
]);
const akaText = (e: Place) => {
    const aka = SHOWN_AKA.has(e.id) ? e.aka?.[0] : undefined;
    if (!aka) return '';
    return /^[A-Z][A-Za-z0-9]{1,4}$/.test(aka) ? ` (${aka})` : ` ("${aka}")`;
};
/** Playland's ride rating, from its "Ride E" tag */
const ride = (e: Place) => {
    const r = e.tags?.find((t) => t.startsWith('Ride '));
    return r ? ` (${r.slice(5)})` : '';
};

/** The place's name, with its book when that isn't the section's own (or Core) */
function placeName(e: Place, main?: BookId): string {
    const first = e.sources[0].book;
    const book = main && first !== main && first !== 'core' ? ` ${pill(first)}` : '';
    return `${link(e)}${ride(e)}${akaText(e)}${book}`;
}

/** The text, then the other books that have the place, unless the text already names them */
function placeText(e: Place, main?: BookId): string {
    const books = [...new Set(e.sources.slice(1).map((s) => s.book))].filter((b) => b !== 'core' && b !== main && b !== e.sources[0].book);
    const shown = books.filter((b) => !(b === 'hope-reborn-plus' && (books.includes('hope-reborn') || e.sources[0].book === 'hope-reborn')) && !e.text.includes(pill(b)));
    return [e.text, ...shown.map(pill)].join(' ');
}

const isDistrict = (e: Place) => e.category === 'District';
const placesIn = (district: string) => PLACES.filter((e) => e.district === district && !isDistrict(e));

/** "8: Whitewater, Hardened Light · Utility 3" as [Security Code, Utility] */
function codes(e: Place): [string, string] {
    const [sec, util] = (e.security ?? '—').split(' · Utility ');
    return [sec, util ?? '—'];
}

/** A merged district's two eras: the 2070s text, then what it was in 2045 */
function eras(e: Place): { now: string; then?: string } {
    const [now, then] = e.text.split(' **2045**: ');
    return { now, then: then?.replace(/ Its Security Code and Utility are from then\.$/, '') };
}

// ---------------------------------------------------------------------------------------------------------------
// Districts page

/** Night City now: the six districts, their subdistricts and what they're like */
export function nowTable(): RefBlock {
    const ids = ['city-center', 'heywood', 'pacifica', 'santo-domingo', 'watson', 'westbrook'];
    const subs = (d: Place) => PLACES.filter((e) => isDistrict(e) && e.district === d.name).map((e) => e.name).join(', ');
    return {
        table: {
            head: ['District', "Subdistricts", "What it's like"],
            rows: ids.map((id) => place(id)).map((d) => [`[${d.name}](#${d.id})`, subs(d), eras(d).now]),
        },
    };
}

/** A 2070s subdistrict's places, as a list */
export function placeList(subdistrict: string, district: string): RefBlock {
    return { list: placesIn(`${subdistrict}, ${district}`).map((e) => `${placeName(e, 'mk')}: ${placeText(e, 'mk')}`) };
}

/** [section anchor, entry, region, Core Threat Rating, what the Mission Kit made of a district both eras share] */
const MAP_2045: [string, string, string, string, string?][] = [
    ['little-europe-2045', 'little-europe', 'Island', 'Corporate/Moderate'],
    ['upper-marina-2045', 'upper-marina', 'Island', 'Corporate/Moderate'],
    ['downtown-2045', 'downtown', 'Island', '—', 'Downtown, in the City Center beside the Corporate Plaza.'],
    ['hot-zone-2045', 'the-hot-zone', 'Island', 'Combat'],
    ['little-china-2045', 'little-china-2045', 'Island', 'Combat'],
    ['university-district-2045', 'university-district', 'Island', 'Corporate/Moderate'],
    ['the-glen-2045', 'the-glen', 'Island', 'Corporate/Moderate', 'still the seat of government, now part of Heywood.'],
    ['old-japantown-2045', 'old-japantown', 'Island', 'Combat'],
    ['south-night-city-2045', 'south-night-city', 'Island', 'Combat'],
    ['port-of-night-city-2045', 'port-of-night-city', 'Island', '—'],
    ['reclamation-zone-2045', 'reclamation-zone', 'Island', '—'],
    ['old-combat-zone-2045', 'old-combat-zone', 'Island', 'Combat'],
    ['norcal-military-base-2045', 'norcal-military-base', 'Northside', 'Corporate/Moderate'],
    ['watson-development-2045', 'watson-development', 'Northside', 'Corporate/Moderate'],
    ['kabuki-2045', 'kabuki', 'Northside', '—', 'the Japanese residents left; a Chinese-diaspora bazaar almost as illicit as Dogtown.'],
    ['new-westbrook-2045', 'new-westbrook', 'Mainland', 'Moderate/Combat'],
    ['charter-hill-2045', 'charter-hill', 'Mainland', '—', 'part of Westbrook, home of the lower-upper class.'],
    ['executive-zone-2045', 'executive-zone', 'Mainland', 'Executive'],
    ['heywood-docks-2045', 'heywood-docks', 'Mainland', '—'],
    ['north-heywood-2045', 'north-heywood', 'Mainland', 'Moderate/Combat'],
    ['heywood-industrial-zone-2045', 'heywood-industrial-zone', 'Mainland', 'Moderate/Combat'],
    ['santo-domingo-2045', 'santo-domingo', 'Mainland', 'Moderate/Combat', 'a factory district (Arroyo, Rancho Coronado); the nomads and refugees are gone.'],
    ['pacifica-playground-2045', 'pacifica-playground', 'Southside', 'Corporate/Moderate'],
    ['rancho-coronado-2045', 'rancho-coronado', 'Southside', 'Moderate/Combat', "a Corp-built suburb for Arroyo's factory workers, slowly crumbling."],
    ['outskirts-2045', 'the-outskirts', 'Outside', 'Outskirts'],
    ['playland', 'playland-by-the-sea', 'Outside', '—'],
];

/** The 2045 map: every district with its region and codes */
export function map2045Table(): RefBlock {
    return {
        table: {
            head: ['District', 'Region', 'Security Code', 'Utility', 'Core Threat Rating', 'What it is'],
            rows: MAP_2045.map(([anchor, id, region, threat, now]) => {
                const e = place(id);
                const { then } = eras(e);
                const what = now ? `${then} {warn|Mission Kit} 2070s: ${now}` : e.text;
                return [`[${e.name}](#${anchor})`, region, ...codes(e), threat, what];
            }),
            num: [3],
        },
    };
}

/** The Core map key, 2045: [entry, Core's name where it differs, where, Core's words] */
const CORE_MAP: [string, string | null, string, string][] = [
    ["totentanz-the-hot-zone", null, "Hot Zone edge", "Booster bar; a bad night is under twenty dead."],
    ["1st-night-city-bank", null, "The Glen", "Public marble lobby; vault on the 2nd floor."],
    ["city-hall-the-glen", null, "The Glen", "Seat of government, full of lobbyists."],
    ["ncpd-precinct-1", "City Police Precinct #1", "The Glen / Combat Zone line", "Front line against Combat Zone boosters."],
    ["club-atlantis", null, "The Glen", "Exec club: moving stairs, mirrors."],
    ["hall-of-justice", null, "The Glen", "Brutalist court and jail."],
    ["merrill-asukaga-and-finch-offices", "Merrill, Asukaga & Finch", "The Glen", "Top floors, referral only."],
    ["raven-microcybernetics", null, "The Glen", "Top 10 floors of its own tower."],
    ["biotechnica-campus", null, "University District", "Greenhouse domes; one public museum dome."],
    ["night-city-university", null, "University District", "Fortified campus; the only non-corp higher education."],
    ["camden-court", null, "Little Europe", "Ritzy flats with huge physical and NET security."],
    ["continental-brands-office", "Continental Brands Offices", "Little Europe", "**Oasis Megamart** on the lower floors, Kibble classes."],
    ["danger-gal-offices", null, "Little Europe", "13-floor Art Deco, hot pink kawaii."],
    ["holy-angels-church", null, "Little Europe", "Father Kevin; sanctuary if you disarm."],
    ["night-city-firestation-2", null, "Little Europe", "Cybered firefighters."],
    ["short-circuit", null, "Little Europe", "Techs' and Netrunners' bar; Zhirafa drones at the door."],
    ["city-medical-center", null, "Upper Marina", "Research hospital; therapy and biosculpting."],
    ["mccartney-field-stadium", null, "Upper Marina", "75,000 seats: Slammers (baseball), Rangers (football), Heat (basketball), Death Dealers (Combat Soccer)."],
    ["reo-meatwagon", "REO Meatwagon Offices", "Upper Marina", "Trauma Team's cut-rate rival."],
    ["the-afterlife-upper-marina", null, "Upper Marina, Hot Zone edge", "Rogue's Solo bar in an old morgue; drinks named after legends."],
    ["ziggurat-headquarters", "Ziggurat Offices", "Upper Marina", "Curved tower over the bay."],
    ["ncpd-precinct-3", "City Police Precinct #3", "Watson Development", "Veteran, Militech-armed."],
    ["petrochem-offices", null, "Watson Development", "Museum and gift shop; across from SovOil."],
    ["sovoil-offices", null, "Watson Development", "Gilded statues; across from Petrochem."],
    ["trauma-team-tower", null, "Watson Development", "Exec-client hospital, AV-4 bay, ATC tower."],
    ["militech-offices", null, "NorCal Military Base", "Meetings between the two checkpoints."],
    ["night-city-spaceport", "Orbital Air Massdriver", "Morro Rock", "Huge construction site."],
    ["playland-by-the-sea", null, "Pacifica Playground", "Corporate amusement park, BD rides."],
    ["crisis-medical-center", null, "Old Japantown", "No questions asked; neutral ground."],
    ["highcourt-plaza-hotel", null, "Old Japantown/Little China", "Classy, well defended, 1920s style."],
    ["the-forlorn-hope-wreckage", "The Forlorn Hope", "Little China", "Exclusive veterans' Solo bar."],
    ["jesse-james-kosher-deli", null, "Old Combat Zone", "Nomad and booster saloon; good corned beef on rye."],
    ["medical-technologies", null, "South Night City", "Body bank: grown limbs, booster chrome."],
    ["savage-docs", null, "South Night City", "Ripperdoc run by 5 apprentices; Yakuza and Tyger Claws protection."],
    ["the-slammer", null, "South Night City docks", "Ganger bar with a cinder-block arena."],
    ["aldecaldo-camp", null, "Heywood (Santo Domingo)", "Nomad trade and transport hub; guides across the Badlands."],
    ["ncpd-precinct-2", "City Police Precinct #2", "Heywood", "Overworked; Zhirafa patrol drones."],
    ["metalstorm", null, "Heywood", "All-metal bar for chromers and full borgs."],
    ["zhirafa-office-park", null, "Heywood Industrial Zone", "Drones and animal mecha patrol."],
    ["network-54-plaza", "Network 54 Offices", "New Westbrook", "Neon 54; studios, stars' housing."],
    ["night-city-firestation-1", null, "New Westbrook", "AVs and trucks."],
    ["rocklin-augmentics-campus", null, "New Westbrook", "Offices, hospital, R&D block."],
    ["worldsat-communications-offices", "WorldSat Offices", "New Westbrook", "Comms tower on a ridge, heavily defended."],
];

export function coreMapTable(): RefBlock {
    return {
        table: {
            head: ['#', 'Place', 'Where', 'What it is'],
            rows: CORE_MAP.map(([id, name, where, what], i) => [String(i + 1), link(place(id), name ?? undefined), where, what]),
            num: [0],
        },
    };
}

/** A 2045 district's places, from Night City 2045 and the books that add to it */
export function districtPlaces(district: string, securityHead = 'Security Code'): RefBlock {
    return {
        table: {
            head: ['Place', securityHead, 'What it is'],
            rows: placesIn(district).map((e) => [placeName(e, 'nc2045'), e.security ?? '—', placeText(e, 'nc2045')]),
        },
    };
}

const LANDS = PLACES.filter((e) => e.district === 'Playland by the Sea');

/** Playland's six lands */
export function playlandLands(): RefBlock {
    return { table: { head: ['Land', 'Security Code', 'What it is'], rows: LANDS.map((e) => [link(e), e.security ?? '—', placeText(e, 'nc2045')]) } };
}

/** Playland's attractions, food and hotels, land by land */
export function playlandAttractions(): RefBlock {
    const lands = new Set([...LANDS.map((e) => e.name), 'Segotari Station']);
    return {
        table: {
            head: ['Attraction', 'Land', 'Price and rules'],
            rows: PLACES.filter((e) => e.district && lands.has(e.district)).map((e) => [placeName(e, 'nc2045'), e.district!, placeText(e, 'nc2045')]),
        },
    };
}

/** Places the books don't pin to a district */
export function elsewhereTable(): RefBlock {
    const ids = ['broken-ncart-tunnels', 'home', 'rocklin-augmentics-warehouse'];
    return { table: { head: ['Place', 'What it is'], rows: ids.map(place).map((e) => [placeName(e, 'nc2045'), placeText(e, 'nc2045')]) } };
}

// ---------------------------------------------------------------------------------------------------------------
// Living page

/** Black Chrome's kinds of shop */
export function shopsTable(): RefBlock {
    const ids = ['oasis', 'hundred-under-haven', 'great-river', 'bodegas', 'vendits', 'day-markets', 'pop-ups'];
    return { table: { head: ['Place', 'What it is'], rows: ids.map(place).map((e) => [link(e), e.text]) } };
}

/** Core's housing: rent, price, where and what you get */
export function housingTable(): RefBlock {
    const rows = HOUSING.filter((e) => e.category === 'Housing').map((e) => [link(e), e.cost != null ? eb(e.cost) : (e.unit ?? '—'), e.buy != null ? eb(e.buy) : '—', e.where ?? '—', e.text]);
    return { table: { head: ['Housing', 'Rent / month', 'Buy', 'Where', 'What you get'], rows, num: [1, 2] } };
}

/** The Data Pack's safehouses, with their 1d100 roll and the housing type they count as */
export function safehouseTable(): RefBlock {
    const COUNTS = / Counts as (\[[^\]]+\]\([^)]+\)) for living in\.$/;
    const rows = HOUSING.filter((e) => e.category === 'Safehouse').map((e, i) => {
        const m = e.text.match(COUNTS);
        return [`${i * 5 + 1}–${i * 5 + 5}`, link(e), m ? e.text.slice(0, m.index) : e.text, m ? m[1] : '—'];
    });
    return { table: { head: ['1d100', 'Safehouse', 'The deal', 'Counts as'], rows, num: [0] } };
}

/** What the services cost: Core's table, its bar drinks and bodysculpting, and the 3-D TV */
const SERVICE_ROWS: [Kind, string][] = [
    ['gear', 'movie'],
    ['gear', 'braindance'],
    ['gear', 'interactive-braindance'],
    ['gear', 'video-game'],
    ['gear', 'live-concert-or-sporting-event'],
    ['drugs', 'drink-dive-bar'],
    ['drugs', 'drink-good-bar'],
    ['drugs', 'drink-excellent-bar'],
    ['drugs', 'drink-executive-bar'],
    ['gear', 'restaurant-meal-fast-food'],
    ['gear', 'restaurant-meal-good'],
    ['gear', 'restaurant-meal-excellent'],
    ['gear', 'restaurant-meal-world-class'],
    ['gear', 'taxi'],
    ['gear', 'hotel'],
    ['gear', 'hotel-luxury'],
    ['gear', 'professional-services-good'],
    ['gear', 'professional-services-excellent'],
    ['gear', 'professional-services-world-class'],
    ['cyberware', 'standard-bodysculpting'],
    ['cyberware', 'exotic-bodysculpting'],
    ['gear', 'found-cyberware-installation-mall'],
    ['gear', 'found-cyberware-installation-clinic'],
    ['gear', 'found-cyberware-installation-hospital'],
    ['gear', 'hospital-treatment-dv10'],
    ['gear', 'hospital-treatment-dv13'],
    ['gear', 'hospital-treatment-dv15'],
    ['gear', 'hospital-treatment-dv17'],
    ['gear', 'therapy-standard'],
    ['gear', 'therapy-extreme'],
    ['gear', 'therapy-addiction'],
    ['gear', 'trauma-team-silver'],
    ['gear', 'trauma-team-executive'],
    ['gear', '3-d-holographic-tv-set'],
];

export function servicesTable(): RefBlock {
    const rows = SERVICE_ROWS.map(([kind, id]) => entry(kind, id)).map((e) => [link(e), priceLines(e).join('\n') || '—']);
    return { table: { head: ['Service / entertainment', 'Cost'], rows } };
}

/** [service, where Night City 2045 charges it] */
const NC_PRICES: [string, string][] = [
    ['automated-motel-room', `${link(place('no-tell-motel-kabuki'))}, Kabuki`],
    ['capsule-bed', `Gatcha Hotel (100 capsules), ${link(place('megabuilding-h4'))}, Santo Domingo`],
    ['game-themed-cube-bed', `Elfhold, under ${link(place('segotari-hq-excel-1'), 'EXCEL-1')}, Kabuki`],
    ['roadside-motel-room', `${link(place('sunshine-motel'))}, Outskirts`],
    ['resort-hotel', link(place('playland-by-the-sea'))],
    ['armoured-automated-parking', `${link(place('nakagawa-garage-tower'))}, Kabuki`],
    ['yacht-berth', `${link(place('obsidian-equinox-marina-and-docks'), 'Obsidian Equinox Marina')}, Pacifica`],
    ['entertainment-complex', `${link(place('segotari-hq-excel-1'), 'Segotari Station EXCEL-1')}, Kabuki`],
    ['theme-park', link(place('playland-by-the-sea'))],
    ['private-school', `${link(place('nakagawa-academy'))}, Kabuki`],
    ['maid-cafe-afternoon-tea', `${link(place('rokumei-kan'))}, Kabuki`],
    ['conveyor-belt-meal', `${link(place('mister-rice-guy'))}, Pacifica`],
    ['rental-car-for-a-gig', link(place('honest-hiros-used-cars'))],
    ['sweatshop-wage', `Rancho Coronado ${link(place('the-maquiladoras'), 'maquiladoras')}`],
];

/** What Night City 2045's places charge */
export function ncPricesTable(): RefBlock {
    const rows = NC_PRICES.map(([id, where]) => {
        const e = entry('gear', id);
        return [link(e), priceLines(e).join('\n') || '—', where];
    });
    return { table: { head: ['What', 'Cost', 'Where (2045)'], rows } };
}

