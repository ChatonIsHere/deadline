import type { BookId } from './books';
import type { Gear, Source } from './types';

// Services and what they cost, beyond Core's Services and Entertainment table (those are in gear.ts, category
// Service, and so are these): the 3-D TV, getting into and around Night City (fares, cabs, parking; licences and
// plates are with the papers), and what Night City 2045's places charge, as benchmarks. 2045 fares still stand in
// the 2070s: the Mission Kit gives none.

const src = (book: BookId, page?: string): Source => (page ? { book, page } : { book });
const nc = (page: string) => src('nc2045', page);

function svc(id: string, name: string, cost: number | undefined, unit: string | undefined, text: string, sources: Source[]): Gear {
    return {
        kind: 'gear',
        id,
        name,
        category: 'Service',
        ...(cost != null ? { cost } : {}),
        ...(unit ? { unit } : {}),
        text,
        sources,
    };
}

export const SERVICES: Gear[] = [
    svc('3-d-holographic-tv-set', '3-D holographic TV set', undefined, 'up to 10,000eb a set', 'Experimental 3-D holographic television, beside the ordinary high-definition flat screens.', [src('core', '330')]),

    // Getting here, 2045
    svc('nomad-caravan-passage', 'Nomad caravan passage', 100, 'with your own vehicle and supplies; 500eb fed and carried', 'Riding into (or out of) Night City with a Nomad caravan from the Aldecaldo or Jodes camps, several times a week. Cheaper if you work your passage.', [nc('16')]),
    svc('airline-ticket', 'Airline ticket', 500, 'economy; 1,000eb first class', 'From Jackson Plains Regional Airport to LA, Portland, Seattle or Vancouver.', [nc('16')]),
    svc('air-charter', 'Air charter', 5000, 'and up', 'A chartered flight from Jackson Plains Regional Airport, orbital included.', [nc('16')]),
    svc('sky-queen-aerozep', 'Sky Queen aerozep', 100, 'per stop, steerage; 500eb per stop, first class', 'The Milwaukee (to Washington D.C.) and the Omaha (Vancouver to Mexico City), monthly, about 30 days round trip.', [nc('16')]),
    svc('snake-nation-train', 'Snake Nation train', 20, 'per stop, bench; 50eb per stop, sleeper', 'Nomad trains; about four days end to end.', [nc('17')]),
    svc('thelas-ferry', 'Thelas ferry', 20, 'per stop, cot; 50eb per stop, cabin; about 500eb for a berth across the Pacific', 'Sea Nomad ferries from Anchorage to Acapulco, about 10 days.', [nc('17')]),

    // Getting around
    svc('ncart-fare', 'NCART fare', 1, 'a stop', "Night City's subway, maglev and buses (Core: the lev train, 1eb a station). Routes change daily with flooding; some cars seal and fill with sleep gas on a gunshot. {warn|Mission Kit} Night Corp's since 2068, cheap and reliable.", [src('core', '325'), nc('18')]),
    svc('ncart-monthly-pass', 'NCART monthly pass', 20, 'a month', 'Unlimited NCART travel. Free with a Kibble Lifestyle or better.', [nc('18')]),
    svc('red-cab', 'Red Cab', 5, 'per district (min 10eb); by air 20eb per district (min 50eb); airport 50eb', 'Ground cabs and AVs in Security Code 6+ districts only; arrives in 5 minutes.', [nc('19')]),
    svc('combat-cabb', 'Combat Cabb', 20, 'per district; 100eb outside the city', 'Armed and armoured cabs: anywhere in the city, combat zones too, and 10 miles out; arrives in 10 minutes. {warn|Mission Kit} The 2070s Combat Cab.', [nc('19')]),
    svc('aerocab', 'Aerocab', 50, 'per district (min 100eb); airport 100eb', 'AV cabs, landing pads in Security Code 5+ districts; arrives in 5 minutes.', [nc('19')]),
    svc('tyger-cab', 'Tyger Cab', 10, 'per district; Kabuki–New Westbrook shuttle 20eb', "The Tyger Claws' cabs in Kabuki, Watson and Old Japantown; arrives in 10 minutes.", [nc('19')]),
    svc('pedicab', 'Pedicab', 20, 'a trip', 'Within one district; 20 minutes, or flag one down.', [nc('19')]),
    svc('water-taxi', 'Water taxi', 20, 'a trip', 'On Del Coronado Bay, the Morro Canal and San Morro Bay; arrives in 10 minutes.', [nc('19')]),
    svc('gang-checkpoint-toll', 'Gang checkpoint toll', undefined, '10–20eb per wheel', 'What the gangs charge at their checkpoints on district borders, mostly in combat zones. Official checkpoints pass legal traffic in minutes; a few eb speeds it up.', [nc('18')]),
    svc('kerbside-parking', 'Kerbside parking', 5, 'an hour', 'In Security Code 6+ districts. Often free elsewhere, at your own risk.', [nc('18')]),
    svc('parking-lot', 'Parking lot or garage', 10, 'an hour; 50eb a day', 'A space in a lot or garage.', [nc('18')]),
    svc('av-pad', 'AV pad', 20, 'an hour; 100eb a day', 'Somewhere to set an AV down.', [nc('18')]),
    svc('impound-release', 'Impound release', 500, 'plus fines', 'Getting a towed vehicle back from the impound lot behind the Hall of Justice. Not paid in 48 hours, the NCPD strips or sells it.', [nc('18')]),

    // Night City 2045's prices
    svc('automated-motel-room', 'Automated motel room', 10, 'an hour; 100eb a day (overstay and the sedative gas comes on)', 'A room in a staffless motel, booked and paid at the door.', [nc('205')]),
    svc('capsule-bed', 'Capsule bed', 50, 'a night', 'A bed in a capsule hotel (the Gatcha Hotel has 100).', [nc('269')]),
    svc('game-themed-cube-bed', 'Game-themed cube bed', 20, 'a night', 'A cube made up as a corner of a video game.', [nc('205')]),
    svc('roadside-motel-room', 'Roadside motel room', 20, 'a night', 'A clean, locked room off the highway.', [nc('299')]),
    svc('resort-hotel', 'Resort hotel', undefined, '200–500eb a night (Island Dreams 200, Grand 250, Autumn Palace 350, Wharf Hotel 500)', "A night in one of Playland by the Sea's hotels.", [nc('306–309')]),
    svc('armoured-automated-parking', 'Armoured automated parking', 20, 'an hour; 100eb a day; a week unpaid and the vehicle is forfeit', 'A robot garage that stacks vehicles behind armour.', [nc('204')]),
    svc('yacht-berth', 'Yacht berth', 1000, 'a month', 'A berth in a marina.', [nc('279')]),
    svc('entertainment-complex', 'Entertainment complex', 20, 'an hour to get in; arcade and claw games 5eb a go', 'Arcades, karaoke, net cafés, baths, batting cages and more under one roof.', [nc('205')]),
    svc('theme-park', 'Theme park', 100, 'entry (200eb on event days); Ride wristband for the day: A 10 / B 20 / C 50 / D 100 / E 200eb; One ride: A 1 / B 5 / C 10 / D 20 / E 50eb', 'Getting in; each ride takes a wristband of its rating (A to E) or a single-ride ticket.', [nc('302')]),
    svc('private-school', 'Private school', 100, 'a month for residents, K–12 plus daycare', 'Private schooling, at the rate for those who live in the district.', [nc('204')]),
    svc('maid-cafe-afternoon-tea', 'Afternoon tea, maid café', 50, undefined, 'Tea served by maids in costume.', [nc('205')]),
    svc('conveyor-belt-meal', 'Conveyor-belt meal', undefined, '10eb (Kibble) to 200eb (real-fish sushi)', 'Plates going past on a belt; take what you like.', [nc('279')]),
    svc('rental-car-for-a-gig', 'Rental car for a gig', undefined, '50–100eb', 'A used car, no questions asked.', [nc('131')]),
    svc('sweatshop-wage', 'Sweatshop wage', undefined, 'About 0.5eb an hour', 'What a maquiladora pays.', [nc('290')]),
];
