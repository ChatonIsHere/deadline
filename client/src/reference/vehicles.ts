import { itemBlock, itemTable } from './from-compendium';
import type { RefBlock, RefContent, RefTable } from './types';

/** The Moto Rank (or Nomad Access) in an entry's "Moto N" tag; without one, cheap rides go first and the rest last */
const moto = (e: { tags?: string[]; cost?: number }) => {
    const tag = e.tags?.find((t) => t.startsWith('Moto '));
    return tag ? Number(tag.slice(5)) : e.cost != null && e.cost < 5000 ? 0 : 99;
};
/** By Moto Rank, then price */
const byMoto = (a: { tags?: string[]; cost?: number }, b: { tags?: string[]; cost?: number }) => moto(a) - moto(b) || (a.cost ?? 0) - (b.cost ?? 0);

const VEHICLE_COLUMNS = ['SDP', 'SP', 'Seats', 'Combat speed', 'Top speed'];
/** Corgo 77's vehicles print no SP, and their notes list what's fitted: room for those */
const CORGO_COLUMNS = ['SDP', 'Seats', 'Combat speed', 'Top speed'];

// What every security drone, or every personal drone, shares: the cards and modes table above say it once.
const DRONE_SHARED = [
    ' Uncontrolled, it follows its trigger and chases a target to the edge of the defended area; it needs a Demon holding its Control Node, or a Netrunner running it, to stay operational. Countered with Electronics/Security Tech (5 minutes), anyone can then run it with an Agent (an Action) within 6 m/yds of an access point. Run by a Netrunner or an Agent, it attacks and dodges with **their** skills.',
    " Linked to an Agent; relinking takes 5 uninterrupted minutes with both Agents within 6 m/yds. Countering it takes 5 minutes within 6 m/yds the whole time; then it links to your Agent with an Action. Modes (no Action to switch): **Standby** (on, can't move, attack or dodge) and **Direct Control** (an Action through the Agent, like a Netrunner's Control: your own skills, but it can't dodge ranged attacks).",
];

/** Drones from the compendium, without the shared rules in each Notes cell */
function droneBlock(category: string): RefBlock {
    const t: RefTable = itemTable('drones', { filter: (e) => e.category === category });
    const last = t.head.length - 1;
    return { table: { ...t, rows: t.rows.map((r) => r.map((c, i) => (i === last ? DRONE_SHARED.reduce((s, x) => s.replace(x, ''), c).trim() : c))) } };
}

export const vehicles: RefContent = {
    eyebrow: 'Cyberpunk RED · Kit',
    blurb: 'Every vehicle you can buy, build or ride, with stats and prices: Core, Black Chrome, Vehiclemas and the rest; upgrades on the open market; bicycles, skates and the Punknaught; optional chase rules; repair, maintenance and malfunctions; every drone, who controls it and how; and what it costs to get around Night City.',
    sections: [
        {
            id: 'list',
            title: 'Vehicles',
            blocks: [
                {
                    p: "**SDP** is the vehicle's HP. **Combat speed** is its MOVE, replacing the driver's in a fight; **top speed** is for travel. The {pill|Moto N} tag is the Nomad Rank that unlocks it as a Family Vehicle (see [Nomad](/reference/nomad#moto)). Core vehicles have no SP, so every point of damage comes off SDP, until an Armored Chassis gives them SP13; then only damage that gets through the SP does (Core pp. 163, 191). Names open the full entry: [every vehicle in the compendium](/compendium/vehicles), [every drone](/compendium/drones), [every vehicle upgrade](/compendium/vehicle-upgrades).",
                },
                itemBlock('vehicles', {
                    filter: (e) => (e.sources[0].book === 'core' && e.cost != null) || ['bicycle', 'zonda-metrocar', 'punknaught', 'dinghy'].includes(e.id),
                    columns: ['SDP', 'Seats', 'Combat speed', 'Top speed'],
                    sort: byMoto,
                }),
                {
                    p: 'Black Chrome adds 31 named models, from a 1,000eb hoverboard to a 143,000eb road train: see [Black Chrome vehicles](#black-chrome). The Vehiclemas DLC and others add more: [Vehiclemas and other models](#vehiclemas).',
                },
                {
                    p: 'All core vehicles are Super Luxury. Cabin Cruisers, Yachts and Aerozeps are priced and seated by the room. Operational radii are from the Everyday Life chapter. Fast and Furriest\'s Nomad, at Moto 4, drives a Compact Groundcar with NOS, Bulletproof Glass, Communications Center, Smuggling Upgrade and Heavy Chassis {pill|DLC}.',
                    muted: true,
                },
                { h3: 'Also in the Everyday Life chapter (no price given)' },
                itemBlock('vehicles', {
                    filter: (e) => e.sources[0].book === 'core' && e.cost == null,
                    columns: ['Medium', 'SDP', 'Seats', 'Combat speed', 'Top speed'],
                    cost: false,
                }),
                {
                    p: "The Everyday Life chapter differs from the Vehicle Combat tables in places: it prices the Helicopter at 50,000eb (40,000eb in Vehicle Combat) and gives its Aerozep, the K151, SDP 300 (the generic Aerozep is 100). Groundcars and bikes there are 100–300 mph \"depending on model\". The Vehicle Combat table is the one to play with.",
                    muted: true,
                },
            ],
            source: 'Core Rulebook pp. 189–191 (vehicle tables), 322–325 (How You Get Around); Interface RED vol. 3 p. 77; vol. 4 pp. 42, 68, 71; Everyday Items DLC p. 4; Fast and Furriest DLC',
        },
        {
            id: 'black-chrome',
            title: 'Black Chrome vehicles {pill|BC}',
            blocks: [
                {
                    cards: [
                        {
                            title: 'How they work',
                            blocks: [
                                {
                                    p: "Each model is a Core type plus the upgrades it comes with, so it plays as the Core vehicle with those [upgrades](/reference/nomad#upgrades). **Armored Chassis** gives SP13; **Bulletproof Glass** makes the glass Thin cover (15 HP), taken twice Thick (30 HP). **Incompatible with an upgrade**: it can't be fitted. **Top speed** is the book's Narrative Speed. Stats below are from the Black Chrome Lists.",
                                },
                            ],
                        },
                        {
                            title: 'Nomad Access',
                            tone: 'ok',
                            blocks: [
                                {
                                    p: "When a Nomad adds a stock vehicle to the Family Motorpool by raising **Moto**, they can take any model whose Nomad Access (its {pill|Moto N} tag) is **equal to or below their new Moto Rank**. It arrives with all its listed upgrades, which cost no extra Moto; later upgrades are added as normal when Moto rises. See [Nomad](/reference/nomad#moto).",
                                },
                            ],
                        },
                    ],
                },
                { h3: 'Air' },
                itemBlock('vehicles', { filter: (e) => e.sources[0].book === 'bc' && e.medium === 'Air', columns: VEHICLE_COLUMNS, sort: byMoto }),
                { h3: 'Land' },
                itemBlock('vehicles', { filter: (e) => e.sources[0].book === 'bc' && e.medium === 'Land', columns: VEHICLE_COLUMNS, sort: byMoto }),
                {
                    p: "Where the book bends Core rules: the Range Trike has a Heavy Chassis and the Harvey Merc a Rocket Pod, though Core keeps Heavy Chassis off bikes and Rocket Pods need one. They come that way from the factory. The Lists give the Volkhov 55 SDP, though a Compact Groundcar with Heavy Chassis is 70 (the Grundy and Zac are 70). The Herakles entry calls itself \"the Destination\" in its rules line, a misprint.",
                    muted: true,
                },
            ],
            source: 'Black Chrome pp. 9 (Nomad Access, keywords), 57–84 (Vehicles), 162–163 (Black Chrome Lists)',
        },
        {
            id: 'vehiclemas',
            title: 'Vehiclemas and other named models {pill|Vehiclemas}',
            blocks: [
                {
                    p: 'More factory models built the Black Chrome way: a Core type plus the upgrades it comes with, and a Nomad Access ({pill|Moto N}). From the 12 Days of Vehiclemas DLC, the Sawtooth DLC and Danger Gal Dossier. The Dayton Sky Queen airliner has no Nomad Access: it can only be bought.',
                },
                { h3: 'Land' },
                itemBlock('vehicles', {
                    filter: (e) => ['vehiclemas', 'sawtooth', 'dgd'].includes(e.sources[0].book) && e.medium === 'Land' && e.cost != null,
                    columns: VEHICLE_COLUMNS,
                    sort: byMoto,
                }),
                { h3: 'Sea' },
                itemBlock('vehicles', { filter: (e) => e.sources[0].book === 'vehiclemas' && e.medium === 'Sea', columns: VEHICLE_COLUMNS, sort: byMoto }),
                { h3: 'Air' },
                itemBlock('vehicles', { filter: (e) => ['vehiclemas', 'dgd'].includes(e.sources[0].book) && e.medium === 'Air', columns: VEHICLE_COLUMNS, sort: byMoto }),
                {
                    p: "Like Black Chrome's, some come with what Core wouldn't allow: the Ullapool Raider's Rocket Pod has no Heavy Chassis under it. Open-cockpit models (Autocopter, Aerojeep) can't take Bulletproof Glass, Sealed Environment or Security Upgrades.",
                    muted: true,
                },
            ],
            source: 'The 12 Days of Vehiclemas DLC pp. 3–15; The Sawtooth DLC p. 1; Danger Gal Dossier pp. 112, 120, 139; Night Market Index pp. 35–37',
        },
        {
            id: 'corgo77',
            title: 'Corgo 77 vehicles {pill|Corgo 77}',
            blocks: [
                { p: "Corgo's 77 Collection's 2070s models, by class. Their keywords, the NewDash and the iconic vehicles' rules: [Corgo's 77: Vehicles](/reference/corgo77#vehicles). Attachments and enhancements for them: [Upgrades](#upgrades).", muted: true },
                { h3: 'Bikes' },
                itemBlock('vehicles', { filter: (e) => e.sources[0].book === 'corgo77' && ['Roadbike', 'Superbike'].includes(e.category ?? ''), columns: CORGO_COLUMNS, sort: byMoto }),
                { h3: 'Compact groundcars' },
                itemBlock('vehicles', { filter: (e) => e.sources[0].book === 'corgo77' && e.category === 'Compact Groundcar', columns: CORGO_COLUMNS, sort: byMoto }),
                { h3: 'High performance groundcars' },
                itemBlock('vehicles', { filter: (e) => e.sources[0].book === 'corgo77' && e.category === 'High Performance Groundcar', columns: CORGO_COLUMNS, sort: byMoto }),
                { h3: 'Super groundcars' },
                itemBlock('vehicles', { filter: (e) => e.sources[0].book === 'corgo77' && e.category === 'Super Groundcar', columns: CORGO_COLUMNS, sort: byMoto }),
                { h3: 'Sea' },
                itemBlock('vehicles', { filter: (e) => e.sources[0].book === 'corgo77' && e.medium === 'Sea', columns: CORGO_COLUMNS, sort: byMoto }),
                { h3: 'Air' },
                itemBlock('vehicles', { filter: (e) => e.sources[0].book === 'corgo77' && e.medium === 'Air', columns: CORGO_COLUMNS, sort: byMoto }),
            ],
            source: "Corgo's 77 Collection V3",
        },
        {
            id: 'npc-vehicles',
            title: 'Other vehicles in the books (no price)',
            blocks: [
                {
                    p: "Stat lines the adventures give for everyday and NPC rides, with no price: police cars, vans, trucks, a scooter, submarines. Most are a Core type with a few upgrades.",
                },
                itemBlock('vehicles', {
                    filter: (e) => e.sources[0].book !== 'core' && e.cost == null && e.id !== 'punknaught',
                    columns: ['Medium', ...VEHICLE_COLUMNS],
                    cost: false,
                }),
            ],
            source: 'Tales of the RED: Hope Reborn pp. 39, 61, 90, 109, 143, 175; Tales of the RED: Street Stories pp. 71, 126; Seeing Double DLC p. 8; Con Jobs DLC pp. 20, 23',
        },
        {
            id: 'driving',
            title: 'Driving and vehicle combat',
            blocks: [
                {
                    p: "The full rules are on [General: Vehicle combat](/reference/combat#vehicles) (getting in, starting, Maneuvers, ramming, weak points) and [Nomad: Driving in a fight](/reference/nomad#driving). The short version:",
                },
                {
                    table: {
                        head: ['Situation', 'Rule'],
                        rows: [
                            ['Get in / start / stop', 'Each an Action. Getting out is just movement. On starting, the driver goes to the top of Initiative and uses the vehicle\'s MOVE.'],
                            ['Basic driving', '`REF + control Skill` over 9: no roll. Otherwise your Action each Turn on DV10 `REF + control Skill + 1d10` or Lose Control.'],
                            ['Maneuver', 'Action **and** Move Action: `REF + control Skill + 1d10` vs DV13 (Swerve, Sharp Turn, Emergency Stop, Landing) or DV17 (Bootleg Turn, Jump, Aerobatics). Fail = Lose Control.'],
                            ['Ramming', '`6d6` to both, Whiplash for everyone involved. Dodge on foot: DV13 `DEX + Evasion + 1d10`.'],
                            ['Weak point', 'Aimed Shot at −8, whole Action: damage through SP ×2.'],
                            ['0 SDP', 'Destroyed: no cover, no movement until repaired.'],
                        ],
                    },
                },
                {
                    cards: [
                        {
                            title: 'Whiplash from a ram {pill|FAQ}',
                            tone: 'threat',
                            blocks: [{ p: 'A Critical Injury from a ram deals its **5 bonus damage** as well as its effect, like any Critical Injury.' }],
                        },
                        {
                            title: 'EMP and Microwavers {pill|FAQ}',
                            blocks: [{ p: "They only hit cyberware and **held** electronics: not vehicles, drones or other non-held devices. The FAQ (v1.3) says that's deliberate, for balance, so a gun doesn't replace a Tech countering security." }],
                        },
                        {
                            title: 'Rain {pill|IR2}',
                            blocks: [{ p: 'Light rain or sleet: the GM may give −1 to Drive Land Vehicle checks for Maneuvers on wet roads.' }],
                        },
                    ],
                },
                {
                    p: "Running someone down, or getting away? The optional chase rules from the Hot Pursuit DLC (reprinted in Hope Reborn) are below: [Vehicle chases](#chases). Interface RED vol. 5's \"Chasing the Rabbit\" is roller derby, not a chase.",
                    muted: true,
                },
            ],
            source: 'Core Rulebook pp. 191–192; Core Book FAQ v1.3; Interface RED vol. 2 p. 19 (Night City Weather)',
        },
        {
            id: 'chases',
            title: 'Vehicle chases {warn|optional} {pill|Hot Pursuit}',
            blocks: [
                {
                    p: "An abstract layer on top of normal vehicle combat, not a replacement: quick chases where skill at the wheel counts as much as top speed. Written for land vehicles; use common sense for air and sea (leaping from one AV to another might work, between fighter jets in a dogfight it's legendary).",
                },
                {
                    p: "{pill|Hope Reborn} Tales of the RED: Hope Reborn reprints these rules as **Vehicle Chases**. They're the same rules; where the two differ, Hope Reborn fixes Hot Pursuit's third range band (misprinted \"3 to 25\" m/yds) and spells two Maneuvers Pull-In Close and Pull-Ahead.",
                    muted: true,
                },
                { h3: 'The Chase Grid' },
                {
                    p: "The GM sets how many squares apart the vehicles start. Each square is one band of the Range Table, and the grid gives the range for anything between vehicles: two squares apart is 7–12 m/yds, so a Very Heavy Pistol shoots at DV15.",
                },
                {
                    table: {
                        head: ['Squares apart', 'Range band'],
                        rows: [
                            ['1', '0–6 m/yds'],
                            ['2', '7–12 m/yds'],
                            ['3', '13–25 m/yds'],
                            ['4', '26–50 m/yds'],
                            ['5', '51–100 m/yds'],
                            ['6', '101–200 m/yds'],
                            ['7', '201–400 m/yds'],
                            ['8', '401–800 m/yds'],
                        ],
                        num: [0],
                    },
                },
                { h3: 'A Chase Round' },
                {
                    steps: [
                        "**Initiative**: everyone rolls, drivers (operators) too. Unlike normal vehicle combat, drivers don't jump to the top.",
                        '**Turns**: everyone gets a Move Action and an Action, as in normal combat (below).',
                        '**Positioning**, at the end of the Round: each driver gains ground, holds, or drops back.',
                        "**The end**: when a vehicle can't (or won't) go on, or the vehicles are **more than 8 squares** apart: the leader has vanished into the city.",
                    ],
                },
                {
                    list: [
                        "**Move Action**: change seats (into a turret, say), climb onto or off the roof, or leap anywhere your MOVE reaches, another vehicle in the chase included. A leap counts the **far end** of the current band, or the **near end** if a driver did Pull In Close this Round. You can hold a Move Action, but only to time it with your driver (to wait for their Maneuver, say).",
                        '**Action**: anything you could do in normal combat, at the range the grid gives. **Melee** against another vehicle, or anyone on it, only when the two are **adjacent** and a driver has done Pull In Close.',
                        "**Passengers** can also give a Complementary Skill Check (Core p. 130): Local Expert shouting directions (the driver's next Positioning Check), Perception watching for obstacles (the driver's next Maneuver), Tactics directing fire (an ally's attack). Creative ideas are welcome: paint on their windshield gives that driver a penalty to control checks; an obstacle thrown into the road (Athletics) forces their driver into an emergency Maneuver on their next Action.",
                    ],
                },
                {
                    cards: [
                        {
                            title: 'Drivers',
                            blocks: [
                                {
                                    list: [
                                        "Your Move Action doesn't move the vehicle: Positioning does, at the end of the Round. Leave the seat with a Move Action and nobody's driving until someone else takes it with theirs.",
                                        'If `REF + control Skill + bonuses` is under 9, you get **no Action** on your Turn: it all goes on driving.',
                                    ],
                                },
                            ],
                        },
                        {
                            title: 'Obstacles',
                            tone: 'threat',
                            blocks: [
                                {
                                    p: 'When the GM puts an obstacle, bad terrain or a sharp turn in the way, **every driver** spends that Round\'s Action on a Maneuver (normal rules, Core p. 192). Fail: drop back 1 square, or spin out (Core p. 192); the GM picks by how badly it failed and how risky the move was.',
                                },
                            ],
                        },
                    ],
                },
                { h3: 'Positioning' },
                {
                    p: "At the end of every Round each driver picks one: **gain a square** with a Positioning Check (the vehicle's control Skill, `REF + Drive Land Vehicle + 1d10` or Pilot) against the DV for its Combat speed, staying put on a failure; **hold** where they are; or **drop back** a square. Only gaining needs a check, and it's neither an Action nor a Move Action. If the leader turns and drives straight at its pursuer, it isn't a chase any more: switch to normal vehicle combat.",
                },
                {
                    table: {
                        head: ['Combat speed (MOVE)', 'Positioning DV'],
                        rows: [
                            ['60', '13'],
                            ['40', '15'],
                            ['20', '17'],
                            ['15', '21'],
                            ['10', '24'],
                            ['8', '29'],
                        ],
                        num: [0, 1],
                    },
                },
                {
                    callout: "Below **half its maximum SDP**, a vehicle rolls as if one speed category lower (15 MOVE rolls as 10). If that would take it below 8 MOVE, it spins out and crashes (Core p. 192).",
                    tone: 'ice',
                },
                { h3: 'Chase Maneuvers' },
                { p: "The driver's Action, `REF + control Skill + 1d10`, on top of Core's Maneuvers (Swerve, Sharp Turn and the rest)." },
                {
                    table: {
                        head: ['Maneuver', 'DV', 'Effect'],
                        rows: [
                            ['NOS', '13', 'Needs [NOS](/compendium/vehicle-upgrades/nos). Fire it: you move **1 square forward** automatically; the check is only to keep control.'],
                            ['PIT Maneuver', '15', "Adjacent to the target only. A tap, no damage, but at the end of the Round its driver makes the Positioning Check one speed category lower; below 8 MOVE it spins out and crashes."],
                            ['Pull Ahead', '17', 'Adjacent to the target only. You move to **1 square ahead of** it. Fail: you spin out or hit an obstacle, oncoming traffic say (Core p. 192).'],
                            ['Pull In Close', '13', "Until the end of the Round you're at the **near edge** of your band (7 m/yds, not 12): easier leaps between vehicles, and melee against the other vehicle becomes possible."],
                            ['Ramming', '17', "Moving into their square isn't a ram in a chase: it takes this check to hit them and keep control. Otherwise Core's ramming rules."],
                        ],
                        num: [1],
                    },
                },
            ],
            source: 'Hot Pursuit DLC (May 2024) pp. 2–5; Tales of the RED: Hope Reborn pp. 180–182 (Vehicle Chases)',
        },
        {
            id: 'upgrades',
            title: 'Vehicle upgrades on the market',
            blocks: [
                {
                    p: "Bicycles and Punknaughts aside, the vehicle upgrades in the books are the Nomad's: Core's, plus six and the vehicle rooms from the Vehiclemas DLC {pill|Vehiclemas} (Black Chrome adds models, not upgrades). How Nomads get them: [Nomad upgrades](/reference/nomad#upgrades). Anyone can buy one when it turns up, which is rarely: **1,000eb (Very Expensive)** for those Nomads unlock at Moto Rank 1, which a Tech can fit, **5,000eb (Luxury)** for the rest. One of each per vehicle unless it {pill|Stacks}.",
                },
                itemBlock('vehicle-upgrades', { filter: (e) => e.category === 'Nomad upgrade' || e.category === 'Vehicle room', columns: ['Fits'], sort: byMoto }),
                {
                    p: 'Cabin Cruisers, Yachts and Aerozeps are bought by the room. While it\'s being built, any room can be made Luxury (double its cost) or Complex (triple, three times the seats); later, Housing Capacity can convert one instead of adding a room.',
                    muted: true,
                },
                { h3: 'Invented upgrades {pill|Invented Tech}' },
                { p: "Ready-designed inventions that improve an upgrade the vehicle already has (Fits). Any Tech who knows the design installs one; the price shown is the market value, not what it costs to have it fitted: see [Tech: Buying invented upgrades](/reference/tech#invented-upgrades)." },
                itemBlock('vehicle-upgrades', { filter: (e) => e.category === 'Invented Tech upgrade', columns: ['Fits'] }),
                { h3: 'Corgo 77 attachments, enhancements and trailers {pill|Corgo 77}' },
                { p: "The homebrew add-on's: attachments need no slot, one enhancement per vehicle or upgrade. Its rules: [Corgo's 77](/reference/corgo77#vehicles).", muted: true },
                itemBlock('vehicle-upgrades', { filter: (e) => ['Vehicle attachment', 'Vehicle enhancement', 'Trailer'].includes(e.category), columns: ['Fits'] }),
                {
                    cards: [
                        {
                            title: 'Having a Tech fit one',
                            tone: 'ok',
                            blocks: [
                                {
                                    p: "Upgrade Expertise fits any Moto 1 upgrade: `TECH + vehicle Tech Skill + Upgrade Expertise + 1d10`, counted as a 1,000eb item for DV, time and materials. Only one Upgrade Expertise upgrade per vehicle. See [Tech: Upgrade](/reference/tech#upgrade).",
                                },
                            ],
                        },
                        {
                            title: 'Nomads source vehicles {warn|Mission Kit}',
                            tone: 'ok',
                            blocks: [
                                {
                                    p: "2070s Role Tweak: from **Moto Rank 1** a Nomad can source any vehicle or vehicle upgrade piece by piece, even when it's otherwise unavailable. Anyone else short of a Fixer can buy one direct from the maker at **double the price** (Expanded Availability).",
                                },
                            ],
                        },
                        {
                            title: 'Won\'t take upgrades',
                            tone: 'threat',
                            blocks: [
                                {
                                    list: [
                                        'Bicycles: their own upgrades only, and not through Moto. See [Bicycles](#bicycles).',
                                        'Punknaughts: no regular vehicle upgrades at all.',
                                        'Zonda Metrocar: no Heavy Chassis or Seating Upgrade, and no Tech upgrade to its speed.',
                                        'Tanson JetBoy: no upgrades from a Nomad or Tech; other Black Chrome models list what they\'re incompatible with. See [Black Chrome vehicles](#black-chrome). {pill|BC}',
                                    ],
                                },
                            ],
                        },
                        {
                            title: '[Petrochem Nitro Ultra9](/compendium/vehicle-upgrades/petrochem-nitro-ultra9) {pill|BC}',
                            blocks: [
                                {
                                    p: "100eb a canister. Action: pour it in the CHOOH2 tank to refill it. For 24 hours, **+5 Combat MOVE** (top speed unchanged), and any ram that would deal the vehicle `6d6` deals `12d6`.",
                                },
                            ],
                        },
                    ],
                },
            ],
            source: 'Core Rulebook pp. 148, 163–165; errata v1.25 (p. 148); Interface RED vol. 3 p. 77, vol. 4 pp. 38, 68; Black Chrome p. 49; The 12 Days of Vehiclemas DLC p. 16; Invented Tech Upgrades DLC p. 8; Night Market Index pp. 37–38; Edgerunners Mission Kit rulebook pp. 25–26',
        },
        {
            id: 'bicycles',
            title: 'Bicycles, skates and skateboards {pill|IR3}',
            blocks: [
                {
                    p: "Yang's Wheels, Night City's bike maker. Bicycles follow the normal vehicle rules except:",
                },
                {
                    list: [
                        '**SDP 15**, one seat, **100eb (Premium)**. Speed depends on the rider\'s BODY (below). BODY 11+ needs a Reinforced Frame.',
                        'Ridden with **Athletics** instead of Drive Land Vehicle; repaired with **Basic Tech**.',
                        "Can't be had or upgraded through Moto. No Interface Plugs: manual only.",
                        "You keep your own Initiative: you don't jump to the top.",
                        'Crash or ram: `3d6` to the bike and what it hits (not 6d6). The rider gets Whiplash, is thrown off and lands Prone. Someone who dodges it can\'t end up on top.',
                        'GM\'s call: shooting or another physical task while riding can be a Complex Task, −2.',
                    ],
                },
                {
                    table: {
                        head: ['Rider BODY', 'Combat MOVE', 'Top speed'],
                        rows: [
                            ['Under 4', '8', '12 mph / 19 kph'],
                            ['4–7', '10', '20 mph / 32 kph'],
                            ['8+', '15', '30 mph / 48 kph'],
                        ],
                        num: [1],
                    },
                },
                {
                    p: '**Long rides**: the GM may call for an Endurance check at the end: 1 hour DV13, 3 hours DV15, 5 hours DV17, 6+ hours DV21. Fail and you\'re fatigued for the rest of the day, as after a bad night\'s sleep (Core p. 130).',
                },
                {
                    p: 'The article doesn\'t say which STAT pairs with Athletics for riding checks; Athletics is normally DEX, the core vehicle rules use REF.',
                    muted: true,
                },
                { h3: 'Bicycle upgrades (one of each)' },
                itemBlock('vehicle-upgrades', { filter: (e) => e.category === 'Bicycle upgrade', columns: [] }),
                {
                    p: 'Pedal assist plus an enclosure (300eb all in) makes a tiny one-person car.',
                    muted: true,
                },
                { h3: 'Skates and skateboards' },
                itemBlock('vehicles', { filter: (e) => ['inline-skates', 'skateboard', 'roller-derby-skates'].includes(e.id), columns: [] }),
                {
                    p: 'On any of them, the GM may treat tasks involving legs or balance as a Complex Task, −2 (never during a roller derby jam).',
                    muted: true,
                },
                { h3: 'Tricks and Maneuvers' },
                {
                    table: {
                        head: ['Trick', 'DV', 'Bicycle', 'Inline skates', 'Skateboard'],
                        rows: [
                            ['Swerve, Sharp Turn, Emergency Stop', '13', 'Yes', '—', '—'],
                            ['Bootleg Turn, Do a Jump', '17', 'Yes', '—', '—'],
                            ['Simple Trick', '13', '180, barspin, bunny hop, drop, wheelie', 'Backwards, fishtail, heel-toe, one foot, wavers', 'Boneless, drop in, manual, ollie, shuvit'],
                            ['Advanced Trick', '15', '360, nothing, tabletop, wallride, walltap', '360 flat spin, forward crossover, jump, two-footed spin, U-turn', 'Disaster, grind, heelflip, kickflip, nollie'],
                            ['Pro Trick', '17', '540, backflip, flair, footjam 360, tailwhip', 'Air transfer, grind, ramp jump, rotating jump, stall', 'Blunt, gazelle flip, hardflip, indy backflip, laser flip'],
                        ],
                        num: [1],
                    },
                },
            ],
            source: 'Interface RED vol. 3 pp. 75–82 (Spinning Your Wheels); vol. 5 p. 21 and Tales of the RED: Hope Reborn p. 186 (Roller Derby Skates)',
        },
        {
            id: 'punknaught',
            title: 'The Dreaded Punknaught {pill|IR4}',
            blocks: [
                {
                    p: 'A gang\'s junk-built battering ram: a wrecked bus or truck on four salvaged AV engines, hovering about 1 m up, loaded with whatever weapons you can scrounge. It runs for a few hours, then dies, often spectacularly.',
                },
                {
                    steps: [
                        '**Crew**: exactly ten, one a Tech as **Construction Boss**, one (anyone) as **Salvage Boss**. Nobody does anything else until it\'s finished or abandoned.',
                        '**Salvage**: for each part, the Salvage Boss rolls `TECH + Basic Tech + 1d10` vs its Salvage DV. A failure still costs the part\'s time. Salvaged parts, the Core included, do nothing until they\'re bolted onto the Punknaught, and can\'t be used for anything else.',
                        '**Build time**: add up every part\'s time, failed searches included.',
                        '**Assemble**: the Construction Boss rolls `TECH + Land Vehicle Tech + Field Expertise + 1d10` vs **DV13 + every part\'s modifier**. Fail: it falls apart, every part Destroyed Beyond Repair, all the time wasted.',
                        '**Clock**: it runs for **1 hour per point** you beat the DV by, used or not. Then it starts dying.',
                    ],
                },
                {
                    table: {
                        head: ['Part', 'Time', 'Salvage DV', 'Build DV', 'Effect'],
                        rows: [
                            ['[Punknaught Core](/compendium/vehicle-upgrades/punknaught-core)', '7 days', '15', '+0', 'Required. Bus or flatbed plus four AV engines: SDP 60, 20 seats, 15 MOVE, 60 mph / 97 kph.'],
                            ['[Armor](/compendium/vehicle-upgrades/armor-punknaught)', '1 day', '13', '+1', '**SP13**, but full of gaps: a hit on a natural 10 goes straight to SDP. Take it twice to close the gaps.'],
                            ['[Buzzsaw Arm](/compendium/vehicle-upgrades/buzzsaw-arm)', '1 day', '9', '+1', 'Very Heavy Melee Weapon, front, side or back. A passenger extends or retracts it (Action) and attacks with it.'],
                            ['[Catapult](/compendium/vehicle-upgrades/catapult)', '1 day', '13', '+1', 'Hurls cargo up to a person: Heavy Weapons at a 2 m square, Grenade Launcher range table, max 25 m. A launched person lands on the square, then DV15 Athletics or `2d6` to HP (two Cyberlegs: no check).'],
                            ['[Cockpit Glass](/compendium/vehicle-upgrades/cockpit-glass)', '3 days', '15', '+1', 'Thick Bulletproof Glass (30 HP) over the cockpit.'],
                            ['[Combat Spikes](/compendium/vehicle-upgrades/combat-spikes)', '3 days', '13', '+1', 'Ram with NOS boost that Turn: **+2d6** (twice: +3d6).'],
                            ['[Extra AV-4 Engine](/compendium/vehicle-upgrades/extra-av-4-engine)', '2 days', '15', '+2', '**+5 MOVE**, +20 mph / 32 kph. One per Extra Chassis.'],
                            ['[Extra Chassis](/compendium/vehicle-upgrades/extra-chassis)', '3 days', '13', '+2', '**+20 SDP**, +10 seats, +1d6 ramming damage. Up to three. Makes it harder to drive (below).'],
                            ['[NOS](/compendium/vehicle-upgrades/nos-punknaught)', '1 day', '13', '+2', 'One extra Move Action in one Turn, once per tank. Stacks.'],
                            ['[Spike Strip Launcher](/compendium/vehicle-upgrades/spike-strip-launcher)', '1 day', '9', '+1', 'Passenger\'s Action: Heavy Weapons at a 2 m square, Grenade Launcher table, max 25 m. Tyred vehicles crossing it: DV17 Drive Land Vehicle or `4d6` to a weak point (×2 through SP). 3 strips, no reload.'],
                            ['[Turret](/compendium/vehicle-upgrades/turret)', '1 day', '13', '+1', 'Any two-handed ranged weapon (bring your own). A passenger fires it with an Action and can reload on the move. Removing it: two Actions over two Turns, or BODY 8+ yanks it with an Action and DV15 Athletics. Up to 3 per chassis (the Core counts).'],
                        ],
                        num: [2, 3],
                    },
                },
                {
                    cards: [
                        {
                            title: 'Driving it',
                            blocks: [
                                {
                                    list: [
                                        'Basic driving with no roll needs Drive Land Vehicle **Base over 10** and **BODY over 5**, each +1 per Extra Chassis.',
                                        'Maneuvers: normal rules, **−1 per Extra Chassis**.',
                                        'Hovers: immune to spike strips and similar road hazards.',
                                        '**Regular vehicle upgrades can never be added**: only Punknaught parts.',
                                    ],
                                },
                            ],
                        },
                        {
                            title: 'Ramming with it',
                            tone: 'ok',
                            blocks: [{ p: 'The nose is always plated: ramming with the front costs it no SDP and nobody inside gets Whiplash.' }],
                        },
                        {
                            title: 'Death of a Punknaught',
                            tone: 'threat',
                            blocks: [
                                {
                                    p: "When the clock runs out or it hits 0 SDP, it makes **Death Saves** like a character's, against the Construction Boss's **TECH**. Field Expertise can't jury-rig it going. On a failed save, roll `1d6` below. Every result leaves it and its parts Destroyed Beyond Repair.",
                                },
                            ],
                        },
                    ],
                },
                {
                    table: {
                        head: ['1d6', 'What happens'],
                        rows: [
                            ['1', 'It just stops.'],
                            ['2', 'It bucks off at full MOVE in a direction the GM picks, then stops. Anything it hits is rammed.'],
                            ['3', 'The fuel catches: everyone in or on it is **On Fire (Strong)**.'],
                            ['4', 'Both 2 and 3, and whatever it rams, plus everything within 20 m, is **On Fire (Mild)**.'],
                            ['5', 'It shakes apart: everyone in or on it takes a Very Heavy Melee Weapon hit, no evading.'],
                            ['6', 'It explodes: everything within 6 m, and everyone in or on it, takes an Armor-Piercing Grenade hit. No dodging, even for those who can dodge bullets.'],
                        ],
                        num: [0],
                    },
                },
                {
                    p: 'The book\'s example: Core, Armor and three Turret searches, one of them failed, take 11 days (7 + 1 + 1 + 1 + 1); assembling the Core, Armor and two Turrets is DV16 (13 + 1 + 2). Its record sheet lists Drive Land Vehicle to control it and no repair skill. The construction rules needn\'t apply to an NPC Punknaught: the book suggests rolling `1d6` hours of running time and Death Saves against TECH 6.',
                    muted: true,
                },
            ],
            source: 'Interface RED vol. 4 pp. 37–44 (The Dreaded Punknaught)',
        },
        {
            id: 'repair',
            title: 'Repair and maintenance',
            blocks: [
                {
                    table: {
                        head: ['Job', 'Roll', 'Notes'],
                        rows: [
                            ['Minor damage', '`TECH + Land/Sea/Air Vehicle Tech + 1d10` vs DV9', '3 hours.'],
                            ['Major damage', 'Same, vs DV13', '1 day.'],
                            ['Destroyed (0 SDP)', 'Same, vs DV17', '1 week. A failed repair: halfway through you find you must start over.'],
                            ['Bicycle', '`TECH + Basic Tech + 1d10`', 'Bicycles use Basic Tech {pill|IR3}.'],
                            ['Fabricate a vehicle', '`TECH + vehicle Tech Skill + Fabrication + 1d10`', 'Super Luxury: materials cost **half the price**. See [Tech: Fabrication](/reference/tech#fabricate).'],
                        ],
                    },
                },
                {
                    list: [
                        "Repairs cost no parts, only time {pill|FAQ}. A Tech's Field Expertise adds to repair checks; see [Tech: Repairing](/reference/tech#repair).",
                        'A Nomad\'s Family repairs a destroyed Family Vehicle in a week for 500eb: see [Nomad: motorpool](/reference/nomad#motorpool).',
                        'Tools: Techscanner (+2 to the vehicle Tech skills, core) and the Master Mechanic\'s Tool Kit (20,000eb, +4 for Maker uses {pill|IR4}). See [Gear](/reference/gear).',
                    ],
                },
                { h3: 'Breaking your stuff {warn|optional} {pill|IR5}' },
                {
                    p: 'A third gear condition beside Destroyed and Destroyed Beyond Repair: **Damaged**. Still works but can **malfunction**. The GM applies it for neglect, a hit of 20+ damage after SP, fire, electrocution, harsh weather and the like. Spotting it: DV13 vehicle Tech check, 1 minute.',
                },
                {
                    table: {
                        head: ['Vehicle or drone worth', 'Maintained free on a Lifestyle of', 'Otherwise, monthly check', 'Time'],
                        rows: [
                            ['Up to 20,000eb', 'Kibble', 'DV13', '30 minutes'],
                            ['20,000eb+', 'Generic Prepak', 'DV15', '1 hour'],
                            ['50,000eb+', 'Good Prepak', 'DV17', '3 hours'],
                            ['100,000eb+', 'Fresh Food', 'DV21', '1 day'],
                        ],
                    },
                },
                {
                    list: [
                        'Skills: Land/Sea/Air Vehicle Tech for vehicles, Electronics/Security Tech for drones. Each upgrade is maintained separately. Anyone can make the check; only the owner\'s Lifestyle counts.',
                        'Fail: halfway through you have to start over. Maintenance clears Damaged and any malfunction. Restoring SDP is repair, not maintenance.',
                        '**Nomads** never maintain Family Vehicles or their upgrades. **Techs** count their Lifestyle one level higher for all their gear.',
                        'A Tech with Field Expertise can jury-rig a malfunction as an Action (check vs the maintenance DV): fixed for 10 minutes per Field Rank.',
                        'Selling: Damaged gear goes for one price category lower, Destroyed for two.',
                    ],
                },
                {
                    table: {
                        head: ['1d6', 'Vehicle malfunction', 'Drone malfunction'],
                        rows: [
                            ['1', 'For a day, starting it needs DV15 vehicle Tech or the Action is wasted.', 'Its next attack targets you or an ally.'],
                            ['2', 'Radio, lights, horn, wipers go off at random for a minute.', 'For an hour it sees everyone as friend, or everyone as foe (GM\'s pick).'],
                            ['3', 'Engine smokes: both speeds halved (round up) for an hour.', 'For an hour it shuts off if more than 2 m from its control signal\'s source.'],
                            ['4', 'For a day the GM can call DV15 vehicle Tech; fail and it stalls (Action to restart).', 'For a day, countering it takes 1 Action, not 5 minutes.'],
                            ['5', 'Stiff controls: −2 to drive or pilot it for an hour.', 'One of its options stops working for a minute.'],
                            ['6', 'Microfractures: every hit on it does ×2 for an hour, as if a weak point.', 'MOVE halved (round up) for an hour.'],
                        ],
                        num: [0],
                    },
                },
            ],
            source: 'Core Rulebook pp. 140, 148–149, 162, 355; Core Book FAQ v1.3; Interface RED vol. 3 p. 77; vol. 4 p. 67; vol. 5 pp. 5–11 (Breaking Your Stuff)',
        },
        {
            id: 'drones',
            title: 'Drones',
            blocks: [
                {
                    cards: [
                        {
                            title: 'Security drones (Active Defenses)',
                            blocks: [
                                {
                                    p: "Small robots that chase a target to the edge of the defended area. Each needs a **NET Architecture** and sits on a **Control Node**; it stays operational only while a **Demon** or a **Netrunner** controls that node. Buying an Architecture: see [Crew](/reference/crew).",
                                },
                            ],
                        },
                        {
                            title: 'Personal drones {pill|IR1}',
                            tone: 'ok',
                            blocks: [
                                {
                                    p: 'No Architecture: each is **linked to an Agent** and run from it. Anyone with an Agent can own and fly one. The book says to treat PC drones exactly like NPC ones.',
                                },
                            ],
                        },
                    ],
                },
                { h3: 'Who controls it, and the rolls' },
                {
                    table: {
                        head: ['Controller', 'How', 'Roll'],
                        rows: [
                            ['Demon', 'Holds the drone\'s Control Node.', 'Attacks and defends with `Combat Number + 1d10`. Acts on the Demon\'s Initiative.'],
                            ['Netrunner', 'Take the node: `Interface + 1d10` vs node DV (breaks stealth). Then 1 NET Action per device operated, from anywhere in the Architecture.', "Attacks and dodges with **the Netrunner's own skills**, as if firing its weapons and moving its body. Netrunner's Initiative."],
                            ['Anyone with an Agent, once countered', "Counter an uncontrolled drone: `TECH + Electronics/Security Tech + 1d10` vs its counter DV, 5 minutes. Then run it with your Agent, an Action each time, within 6 m of one of the Architecture's access points.", 'The core states the own-skills rule only for Netrunners; IR1 applies it to Agent control.'],
                            ['Owner of a personal drone', 'Direct Control: an Action through the linked Agent, like a Netrunner\'s Control. Changing modes is free.', "Your own skills. It **can't dodge ranged attacks**, however high your REF."],
                            ['Nobody', 'It acts on its trigger.', 'It joins Initiative the moment its trigger fires; if it starts the fight, at the top {pill|FAQ}.'],
                        ],
                    },
                },
                {
                    p: 'Example rolls with your own skills: a drone\'s Very Heavy Pistol is `REF + Handgun + 1d10`; its melee weapon `DEX + Melee Weapon + 1d10`; its grenade launcher `REF + Heavy Weapons + 1d10`. Weapons: see [Weapons & armour](/reference/weapons). Taking a Control Node: see [Netrunner](/reference/netrunner#security).',
                    muted: true,
                },
                { h3: 'Security drones (Active Defenses)' },
                {
                    p: "Stats: its Combat Number if it has one, MOVE, SP, HP and the DV to counter it (5 minutes with Electronics/Security Tech), then its weapons and kit. What every security drone shares (its trigger, who controls it, countering) is in the cards and table above, not repeated in each row.",
                    muted: true,
                },
                droneBlock('Active Defense'),
                {
                    p: "Core drones aren't priced individually: the core prices a defence added to a Control Node by its counter DV (DV9 500eb, DV13 1,000eb, DV17 5,000eb, DV21 10,000eb), which is where their prices here come from. Core drones list no SP.",
                    muted: true,
                },
                { h3: 'Personal drones' },
                { p: 'Linking, countering and modes, the same for each, are below the table.', muted: true },
                droneBlock('Personal drone'),
                { h3: 'Corgo 77 emplaced defences {pill|Corgo 77}' },
                { p: "The homebrew add-on's fixed defences (the books' are on [Netrunning](/reference/netrunner#security)). Its drone rules: [Corgo's 77](/reference/corgo77#drones).", muted: true },
                itemBlock('drones', { filter: (e) => e.category === 'Emplaced Defense' && e.sources[0].book === 'corgo77' }),
                { h3: 'Range' },
                {
                    list: [
                        'Security drones: the perimeter of the defended area. The AN7-3TR: the apartment.',
                        'Suzumebachi {pill|IR4}: the building\'s perimeter when it runs from that building\'s NET Architecture, or **50 m/yds** from a portable NET Architecture. Countering it: DV17 Electronics/Security Tech, 5 minutes.',
                        'KTech Doberman 500 {pill|BC}: never more than **50 m/yds** from you.',
                        'My First GRAF3 and Observer: a **6 m** tether to the linked Agent. Beyond it the drone stops (the Observer lands harmlessly).',
                        'Transporter: anywhere it and its Agent share a CitiNet connection. Lose the connection and it lands to wait. The Remote Camera Drone {pill|Street Stories} likewise flies anywhere on its Agent\'s CitiNet.',
                    ],
                },
                { h3: 'Personal drone modes {pill|IR1}' },
                {
                    table: {
                        head: ['Mode', 'What it does'],
                        rows: [
                            ['Standby', "On but idle: can't move, attack or dodge. The Observer still works as a live camera, without recording."],
                            ['Auto', "Observer: orbits within 6 m of its Agent recording, taking simple spoken orders (\"record the person I'm pointing at\") without an Action. Transporter: flies to an address, delivers (or waits for an Agent's confirmation) and returns home. Can't attack or dodge. My First GRAF3 has no Auto mode."],
                            ['Direct Control', "An Action through the linked Agent, like a Netrunner's Control. Your own skills; can't dodge ranged attacks."],
                        ],
                    },
                },
                {
                    cards: [
                        {
                            title: 'Linking and stealing',
                            blocks: [
                                {
                                    list: [
                                        '**Relink** to a new Agent: 5 uninterrupted minutes, both Agents within 6 m of the drone.',
                                        '**Counter** someone else\'s: 5 minutes within 6 m the whole time, vs its counter DV. Then link it to your Agent with an Action.',
                                        'A countered Observer gives up its hour of footage; a countered Transporter drops its package.',
                                    ],
                                },
                            ],
                        },
                        {
                            title: 'KTech Doberman 500 {pill|BC}',
                            tone: 'ok',
                            blocks: [
                                {
                                    list: [
                                        'Linked to an Agent; relinking takes 5 minutes with both Agents within 6 m. **Can\'t be countered** with Electronics/Security Tech. Changing mode takes no Action. Never goes more than **50 m** from you.',
                                        '**Standby**: on, but can\'t move, attack or dodge.',
                                        '**Sentry**: stays within 8 m of you, scanning open ground within 50 m (underwater too, not through cover) with its Combat Number as Perception. Barks and points at movement; attacks a threat to you at once, GM-run, putting your safety first. Called off by Agent or voice, no Action. Can\'t dodge ranged attacks.',
                                        '**Tracking**: give it a scent (an Action, with something the target touched) and it tracks with its Combat Number as Tracking (+4 on a target hit with Marking Scent; see [Gear](/reference/gear#gear)). No attacks; dodges melee only. Waits if it gets 50 m ahead.',
                                    ],
                                },
                            ],
                        },
                        {
                            title: 'Savannah Eagle cloak',
                            blocks: [
                                {
                                    p: 'After a minute standing still it goes optically camouflaged: DV17 Perception to spot with ordinary vision. Useless against low light / IR / UV and radar / sonar.',
                                },
                            ],
                        },
                        {
                            title: "Drones aren't meat {pill|FAQ}",
                            tone: 'note',
                            blocks: [
                                {
                                    p: "Poison, Biotoxin and Sleep ammo effects on a \"meat hit\" don't work on drones. EMP effects don't touch them as written either.",
                                },
                            ],
                        },
                        {
                            title: 'AN7-3TR Architecture {pill|IR4}',
                            blocks: [
                                {
                                    p: 'Two floors in its charging dock: Password DV6, then the Control Node for the drone. An Imp Demon guards it (REZ 15, Interface 3, 2 NET Actions, Combat Number 14).',
                                },
                            ],
                        },
                    ],
                },
            ],
            source: 'Core Rulebook pp. 199, 212–213, 373; Core Book FAQ v1.3; Interface RED vol. 1 pp. 57–63 (All About Drones); vol. 4 pp. 7–8 (Hornet\'s Pharmacy), 52–53 (Corporate Conapts); Black Chrome pp. 9, 44–46 (KTech Doberman 500); Danger Gal Dossier p. 42; Tales of the RED: Street Stories pp. 70, 126; Hope Reborn p. 61; Seeing Double DLC p. 9; Con Jobs DLC p. 22; Night City 2045 p. 253',
        },
        {
            id: 'transit',
            title: 'Getting around',
            blocks: [
                {
                    callout: '**In the 2070s {warn|Mission Kit}**, where the campaign is set: walking is still the commonest way around; **NCART** (Night Corp since 2068, after poison-gas attacks on the subway) is cheap and reliable; **Combat Cab** and **Delamain** (an AI-run cab company) taxis and AVs for those with money. Driving through your Personal Link (Interface Plug) works, but the NCPD frowns on hands-free driving. The Mission Kit gives no fares, times or licence costs, so the Core and Night City 2045 numbers below still apply. More: [Night City now](/reference/night-city#now).',
                },
                {
                    p: 'A car of your own can drive itself: the [Self-Driving Vehicle](/compendium/vehicle-upgrades/self-driving-vehicle) upgrade (Invented Tech Upgrades p. 8) goes into a Communications Center and lets the onboard Agent\'s SAAI drive with an effective Skill Base of **10**. A Tech fits it at Upgrade DV24 for 1,000eb plus the cost of the Communications Center.',
                    muted: true,
                },
                {
                    table: {
                        head: ['Way', 'Cost', 'Notes'],
                        rows: [
                            ['Taxi', '20eb (Everyday)', 'Per ride, from the core services list.'],
                            ['Lev train', '1eb per station passed', 'Cash tickets from machines in stations and convenience stores. One line to the Executive Zone needs a pass.'],
                            ['NCTC buses', '—', 'Most major thoroughfares. NCART rail is mostly flooded (2045). {warn|Mission Kit} NCART now runs cheap and reliable under Night Corp.'],
                            ['To San Francisco / LA by road', '—', 'About 4 / 6 hours (road gangs, bad roads), via State Highway 828 to I-5.'],
                        ],
                    },
                },
                { h3: 'In Night City, 2045 {pill|NC2045}' },
                { p: '2045 background from Night City 2045: still useful where the Mission Kit is silent, which covers every fare, time and fee below. Rows the Mission Kit changes say so.', muted: true },
                {
                    table: {
                        head: ['Way', 'Cost', 'Notes'],
                        rows: [
                            ['NCART subway and bus', '1eb per stop\n20eb monthly pass', '**Free monthly pass with a Kibble Lifestyle or better.** Routes change daily with flooding. 20 / 30 / 40 min per district (Security Code 6+ / 4–5 / 3 or lower). Some cars seal and fill with sleep gas on a gunshot. {warn|Mission Kit} Now owned by Night Corp and reliable; fares as here.'],
                            ['Driving yourself', 'Parking (below)', '15 / 20 / 30 min per district by Security Code. AV or gyro: half (round up). Walking: ×3.'],
                            ['Combat Cab or Delamain {warn|Mission Kit}', 'Not given', 'The 2070s taxis the Mission Kit names; Delamain is run by an AI. Use the 2045 fares here (Combat Cabb for Combat Cab).'],
                            ['Red Cab', '5eb per district (min. 10eb)\nby AV 20eb per district (min. 50eb)\nairport 50eb', 'Ground and AV, arrives in 5 min. Security Code 6+ districts only.'],
                            ['Combat Cabb', '20eb per district\n100eb outside the city', 'Armed and armoured. Anywhere, combat zones included, and up to 10 miles out. 10 min.'],
                            ['Aerocab', '50eb per district (min. 100eb)\nairport 100eb', 'AV only, 5 min. Designated pads in Security Code 5+ districts.'],
                            ['Tyger Cab', '10eb per district\nKabuki–New Westbrook shrine shuttle 20eb', 'Tyger Claws. Kabuki, Watson and Old Japantown only. 10 min.'],
                            ['Pedicab', '20eb per trip', 'Within one district. 20 min, or flag one down.'],
                            ['Water taxi', '20eb per trip', 'Del Coronado Bay, Morro Canal, San Morro Bay. 10 min.'],
                            ['Corporate monorail', 'Not for sale', 'Exec Rank 4+ at certain Corps. 10 min per district.'],
                            ['Gang checkpoint', '10–20eb per wheel', 'Mostly in combat zones. Official checkpoints wave legal vehicles through in minutes; a few eb speeds it up.'],
                        ],
                    },
                },
                { h3: 'Owning a vehicle, 2045 {pill|NC2045}' },
                {
                    table: {
                        head: ['Item', 'Cost', 'Notes'],
                        rows: [
                            ["Driver's or small-boat licence", '100eb', 'Any citizen 16+ with a SIN, no test. Visitors: 50eb for a month. Other Pacifica Confederation licences are valid.'],
                            ["Pilot's licence (aircraft, large boats)", '500eb', 'Pass DV17 `REF + Pilot Air/Sea Vehicle + 1d10` at the DMV.'],
                            ['Registration and plates, land or small boat', '100eb', 'Within 30 days of purchase; SIN or legal passport needed. Out-of-Confederation vehicles: 50eb a month.'],
                            ['Registration, air or large boat', '500eb', 'Out-of-Confederation: 100eb a month.'],
                            ['Curbside parking', 'About 5eb per hour', 'Security Code 6+ districts; often free (and risky) elsewhere.'],
                            ['Lot or garage', '10eb per hour\n50eb per day', 'Secure ones charge more.'],
                            ['AV / helicopter / gyro pad', '20eb per hour\n100eb per day', ''],
                            ['Impound', '500eb', 'Pay within 48 hours or the NCPD strips or sells it. (The book labels 500eb "Premium".)'],
                        ],
                    },
                },
                { h3: 'Leaving town, 2045 {pill|NC2045}' },
                {
                    table: {
                        head: ['Way', 'Cost', 'Notes'],
                        rows: [
                            ['Nomad caravan', '100eb with your own vehicle and supplies\n500eb if they provide', 'Leaves the Aldecaldo and Jodes camps several times a week. Discounts for useful skills.'],
                            ['Flight from Jackson Plains', '500eb economy\n1,000eb first class', 'LA, Portland, Seattle, Vancouver daily. Charters, orbital included, from 5,000eb.'],
                            ['Folk Nation aerozep cruise', '100eb per stop steerage\n500eb per stop first', 'Monthly; about 30 days round trip.'],
                            ['Snake Nation rail', '20eb per major stop bench\n50eb sleeper', 'About 4 days end to end.'],
                            ['Thelas ferry', '20eb per major stop cot\n50eb cabin', 'Anchorage to Acapulco, about 10 days.'],
                            ['Pacific crossing', 'About 500eb per berth', 'Chartered with a sea Nomad captain; discounts if you work.'],
                        ],
                    },
                },
                {
                    cards: [
                        {
                            title: 'Sleeping in your car',
                            blocks: [
                                {
                                    p: 'Needs fully enclosed glass. Without a bed, DV15 Endurance or you\'re fatigued (−2 to everything) next day. Power but no water. Security moves you on in Corporate, Executive and Moderate Zones. Housing Capacity makes it a home: a bed, toilet, shower and small kitchen. See [Living](/reference/living).',
                                },
                            ],
                        },
                        {
                            title: 'Visiting Nomads {pill|NC2045}',
                            tone: 'note',
                            blocks: [
                                {
                                    p: 'A temporary ID card and diplomatic plates from AllNations Construction in the Aldecaldo camp, handed back on leaving. Nomads dump anyone caught with stolen plates 50 miles east with no supplies.',
                                },
                            ],
                        },
                    ],
                },
            ],
            source: 'Core Rulebook pp. 303 (Night City transport), 325 (lev trains), 376 (services), 378 (living in a vehicle); Night City 2045 pp. 16–19; Edgerunners Mission Kit sourcebook p. 30',
        },
        {
            id: 'pointers',
            title: 'Pointers',
            blocks: [
                {
                    list: [
                        '[General: Vehicle combat](/reference/combat#vehicles): the full core driving and ramming rules.',
                        '[Nomad](/reference/nomad): Moto, the Family Motorpool and every Nomad upgrade\'s effect.',
                        '[Tech](/reference/tech): upgrading, fabricating and repairing vehicles.',
                        '[Netrunner](/reference/netrunner#security): Control Nodes, Demons and the turrets beside the drones.',
                        '[Cyberware](/reference/cyberware): Interface Plugs for hands-free driving, and cyberchairs.',
                        '[Wounds](/reference/combat#wounds): Whiplash and Death Saves.',
                        'The compendium: [every vehicle](/compendium/vehicles), [every drone](/compendium/drones) and [every vehicle upgrade](/compendium/vehicle-upgrades), searchable.',
                    ],
                },
            ],
        },
    ],
    sources: [
        'Cyberpunk RED Core Rulebook, pp. 189–192 (Vehicle Combat), 322–325 (How You Get Around)',
        'Cyberpunk RED Core Rulebook, pp. 140, 148–149, 163–165 (repair, Maker, Nomad upgrades), 199, 212–213, 373 (Control, Demons, Active Defenses), 303, 376, 378 (transport, services, living in a vehicle)',
        'Core Book FAQ v1.3; Core Book Errata v1.25',
        'Interface RED vol. 1: All About Drones',
        'Interface RED vol. 2: Night City Weather',
        'Interface RED vol. 3: Spinning Your Wheels',
        "Interface RED vol. 4: Hornet's Pharmacy, The Dreaded Punknaught, Corporate Conapts & Studio Apartments, 12 Days of Gearmas",
        'Interface RED vol. 5: Breaking Your Stuff',
        'Fast and Furriest DLC (pregenerated Nomad)',
        'Hot Pursuit DLC (May 2024), pp. 2–5 (chase rules)',
        'Tales of the RED: Hope Reborn, pp. 39, 61, 90, 109, 143, 175 (vehicles), 180–182 (Vehicle Chases), 186 (Roller Derby Skates)',
        'Tales of the RED: Street Stories, pp. 70–71, 126 (submarines, drones)',
        'The 12 Days of Vehiclemas DLC; The Sawtooth DLC; Everyday Items DLC; Invented Tech Upgrades DLC; Seeing Double DLC; Con Jobs DLC; Night Market Index',
        'Danger Gal Dossier pp. 42, 112, 120, 139',
        'Interface RED vol. 5 p. 21 (Roller Derby Skates)',
        'Night City 2045, pp. 16–19 (travel, getting around Night City), 253 (Racing Drone)',
        'Black Chrome pp. 9 (Nomad Access), 44–46 (KTech Doberman 500), 49 (Petrochem Nitro Ultra9), 57–84 (Vehicles), 162–163 (Black Chrome Lists)',
        'Edgerunners Mission Kit: rulebook pp. 25–26 (2070s Role Tweaks, Expanded Availability); sourcebook p. 30 (How You Get Around)',
    ],
};
