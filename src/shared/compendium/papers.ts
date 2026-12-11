import type { Gear, Source } from './types';

// Papers and licences: SIN, CIN, IDs, licences and plates (the Gear kind, category Papers & licences). Descriptions in our own words.
// Night City 2045's papers (pp. 15–18, 21) are 2045 background the Mission Kit never replaces. The ID Scanner is in
// gear.ts (Comms & electronics).

const nc = (page: string): Source => ({ book: 'nc2045', page });

const paper = (id: string, name: string, text: string, sources: Source[], price: Pick<Gear, 'cost' | 'price' | 'unit'> = {}, aka?: string[]): Gear => ({
    kind: 'gear',
    id,
    name,
    category: 'Papers & licences',
    ...price,
    text,
    sources,
    ...(aka ? { aka } : {}),
});

export const PAPERS: Gear[] = [
    paper(
        'sin',
        'SIN (citizenship)',
        'At City Hall with a pre-4th Corp War SIN card or a notarized letter from a NorCal citizen; biometrics recorded. Needed for a legal job, licences, registering property, guns or vehicles, voting, suing, legal contracts. Babies born where there\'s a registration office get one on the parents\' bill; anyone arraigned without one gets one on theirs.',
        [nc('15')],
        { cost: 100, price: 'Premium' },
        ['SIN', 'State Identification Number', 'SIN card', 'Citizenship'],
    ),
    paper('cin', 'CIN', 'Corporate ID with your employment record and certifications. If the Corp sits on the City Council it works as a SIN in NorCal.', [nc('16')], {}, ['Corporate Identification Number', 'CIN card']),
    paper(
        'nomad-temporary-id',
        'Nomad Temporary ID',
        'AllNations Construction, Aldecaldo Camp: name and fingerprint, wiped after a month. Comes with diplomatic plates; hand both back when you leave. Nomads deal with plate thieves themselves.',
        [nc('16'), nc('18')],
        {},
        ['Temporary ID Card', 'Diplomatic plates'],
    ),
    paper("drivers-licence", "Driver's / small boat licence", 'DMV, with a SIN, age 16+. No test. Other Pacifica Confederation licences count.', [nc('17')], { cost: 100, price: 'Premium' }, ["Driver's licence", 'Small boat licence', "Driver's license"]),
    paper('temporary-licence', 'Temporary licence (foreigner)', 'One month, with a passport: consulate, DMV or some hotel desks.', [nc('17')], { cost: 50, price: 'Costly', unit: 'a month' }),
    paper('pilots-licence', "Pilot's licence (air or large boat)", 'DMV, with a SIN, after a `DV17 Pilot Air Vehicle` or `Pilot Sea Vehicle` practical exam. Other Pacifica Confederation licences count.', [nc('17')], { cost: 500, price: 'Expensive' }, ["Pilot's license"]),
    paper(
        'plates-land',
        'Plates: land vehicle or small boat',
        'Register within 30 days of buying; a SIN or a legal passport needed. Pacifica Confederation plates count. Visitors from outside it buy a one-month tag.',
        [nc('17')],
        { cost: 100, price: 'Premium', unit: 'registration; 50eb (Costly) visitor\'s one-month tag' },
        ['Vehicle registration', 'Licence plates'],
    ),
    paper(
        'plates-air',
        'Plates: air vehicle or large boat',
        'As for land vehicles: register within 30 days. Visitors from outside the Confederation buy a one-month tag.',
        [nc('17')],
        { cost: 500, price: 'Expensive', unit: 'registration; 100eb (Premium) visitor\'s one-month tag' },
    ),
    paper(
        'weapon-licence',
        'Weapon licence (automatic, sniper or heavy)',
        'Needed to own or carry automatic weapons, sniper rifles and heavy weapons in NorCal, each registered. Non-automatic handguns, rifles and shotguns need neither; melee weapons have no laws. Only citizens may carry (visitors with credentials who check in with the NCPD get leeway).',
        [nc('21')],
        { cost: 500, price: 'Expensive', unit: 'a year; 100eb (Premium) registration per weapon' },
        ['Gun licence', 'Weapons licence'],
    ),
    paper('demolitions-licence', 'Demolitions licence', 'Grenades and other explosives are illegal without one.', [nc('21')], { cost: 1000, price: 'Very Expensive', unit: 'a year' }, ['Explosives licence']),
    paper(
        'vendor-licence',
        'City vendor licence',
        'Needed to make or sell legal drugs or BDs, or to sell gambling or sex work; selling without one is 500eb or a year\'s labour. The book gives no fee: the city wants its cut, which freelancers can rarely afford.',
        [nc('21–22')],
        {},
        ['Drug licence', 'BD licence', 'Sin licence'],
    ),
    paper(
        'concealed-carry-permit',
        'Concealed carry permit (US law)',
        'The Core Rulebook\'s US gun law, mostly ignored on the Street: apply, wait 4 days for a background check (refused for a criminal record or mental illness), pay, and the gun gets a serial number laser-etched and filed with its ballistics. A gun with your ID used in a crime is on you unless you reported it lost first.',
        [{ book: 'core', page: '321' }],
        { cost: 25 },
        ['Gun permit'],
    ),
];
