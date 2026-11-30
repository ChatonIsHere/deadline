import type { RefPage } from './types';

export const vehicles: RefPage = {
    slug: 'vehicles',
    title: 'Vehicles & drones',
    eyebrow: 'Cyberpunk RED · Kit',
    blurb: "Every vehicle you can buy, build or ride, with stats and prices, Black Chrome's models included; upgrades on the open market; bicycles and the Punknaught; repair, maintenance and malfunctions; every drone, who controls it and how; and what it costs to get around Night City.",
    sections: [
        {
            id: 'list',
            title: 'Vehicles',
            blocks: [
                {
                    p: "**SDP** is the vehicle's HP. **Combat MOVE** replaces the driver's MOVE in a fight; **top speed** is for travel. Moto is the Nomad Rank that unlocks it as a Family Vehicle (see [Nomad](/reference/nomad#moto)). Core vehicles have no SP until upgraded.",
                },
                {
                    table: {
                        head: ['Vehicle', 'SDP', 'Seats', 'Combat MOVE', 'Top speed', 'Cost', 'Moto', 'Notes'],
                        rows: [
                            ['Bicycle {pill|IR3}', '15', '1', '8 / 10 / 15', '12 / 20 / 30 mph', '100eb (Premium)', '—', "Speed by the rider's BODY. Ridden with Athletics. See [Bicycles](#bicycles)."],
                            ['Zonda Metrocar {pill|IR4}', '25', '2', '10', '30 mph / 48 kph', '1,000eb (V. Expensive)', '1', "A Compact Groundcar. No Heavy Chassis or Seating Upgrade. Flies with the AV-4 Engine Upgrade but keeps these speeds. A Tech can't upgrade its speed."],
                            ['Roadbike', '35', '2', '20', '100 mph / 161 kph', '20,000eb', '1', 'Common CHOOH2 bike.'],
                            ['Compact Groundcar', '50', '4', '20', '100 mph / 161 kph', '30,000eb', '1', 'Common CHOOH2 car.'],
                            ['Jetski', '35', '2', '20', '60 mph / 97 kph', '20,000eb', '1', 'Personal watercraft.'],
                            ['Gyrocopter', '35', '2', '20', '100 mph / 161 kph', '20,000eb', '1', 'Tiny rotorcraft. Operational radius 50 miles.'],
                            ['High Performance Groundcar', '50', '4', '40', '200 mph / 322 kph', '50,000eb', '5', 'Sportscar.'],
                            ['Speedboat', '50', '4', '20', '60 mph / 97 kph', '30,000eb', '5', ''],
                            ['Helicopter', '60', '4', '40', '200 mph / 322 kph', '40,000eb', '5', 'Tilt-rotor. Operational radius 600 miles.'],
                            ['Superbike', '35', '2', '60', '300 mph / 483 kph', '100,000eb', '7', ''],
                            ['Cabin Cruiser', '60', '2 per room', '10', '15 mph / 24 kph', '30,000eb per room below deck (min. 2)', '7', 'Customised rooms.'],
                            ['AV-4', '100', '6', '40', '200 mph / 322 kph', '50,000eb', '7', 'Multipurpose aerodyne. Operational radius 400 miles.'],
                            ['Super Groundcar', '50', '2', '60', '300 mph / 483 kph', '100,000eb', '9', ''],
                            ['Yacht', '100', '4 per room', '10', '15 mph / 24 kph', '50,000eb per room below or above deck (min. 4)', '9', 'Customised rooms.'],
                            ['AV-9', '60', '2', '60', '300 mph / 483 kph', '100,000eb', '9', 'Super aerodyne. Operational radius 400 miles.'],
                            ['Aerozep', '100', '2 per room', '20', '100 mph / 161 kph', '30,000eb per room below deck (min. 2)', '9', 'Cargo blimp.'],
                            ['Punknaught (basic) {pill|IR4}', '60', '20', '15', '60 mph / 97 kph', 'Built, not bought', '—', 'Salvaged bus on four AV engines; runs for hours, then dies. See [Punknaught](#punknaught).'],
                        ],
                        num: [1, 2, 3],
                    },
                },
                {
                    p: 'Black Chrome adds 31 named models, from a 1,000eb hoverboard to a 143,000eb road train: see [Black Chrome vehicles](#black-chrome).',
                },
                {
                    p: 'All core vehicles are Super Luxury. Operational radii are from the Everyday Life chapter. Fast and Furriest\'s Nomad, at Moto 4, drives a Compact Groundcar with NOS, Bulletproof Glass, Communications Center, Smuggling Upgrade and Heavy Chassis {pill|DLC}.',
                    muted: true,
                },
                { h3: 'Also in the Everyday Life chapter (no price given)' },
                {
                    table: {
                        head: ['Vehicle', 'SDP', 'Crew', 'Speed', 'Notes'],
                        rows: [
                            ['OTEC Hammerhead Minisub', '100', '3–8', 'Surface 15 mph (10 MOVE); submerged 60 mph (20 MOVE)', 'The usual taxi sub. Two Pseudo-AIs help the crew; loud on sonar.'],
                            ['CINO RELaCS Cargo Sub', '300', '6–36', 'Surface 15 mph (10 MOVE); submerged 60 mph (20 MOVE)', 'Over 100 m long, run by a whole Nomad clan. Quad rocket pods, a minisub bay.'],
                            ['K151 AeroZep', '300', '2–36', '100 mph (20 MOVE)', 'Heavy-lift cargo zep, up to ten cargo modules. Kept far from combat.'],
                            ['Delta 4 Spaceplane', '40', '1–2', 'Mach 6', 'Suborbital, twin smart rocket pods. Very rare; through world-class Fixers.'],
                            ['Light Rail Lev Train', '100 per car', '—', '300 mph (60 MOVE)', 'Maglev; see [Getting around](#transit) for fares.'],
                        ],
                        num: [1],
                    },
                },
                {
                    p: "The Everyday Life chapter differs from the Vehicle Combat tables in places: it prices the Helicopter at 50,000eb (40,000eb in Vehicle Combat) and gives its Aerozep, the K151, SDP 300 (the generic Aerozep is 100). Groundcars and bikes there are 100–300 mph \"depending on model\". The Vehicle Combat table is the one to play with.",
                    muted: true,
                },
            ],
            source: 'Core Rulebook pp. 189–191 (vehicle tables), 322–325 (How You Get Around); Interface RED vol. 3 p. 77; vol. 4 pp. 42, 68, 71; Fast and Furriest DLC',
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
                                    p: "When a Nomad adds a stock vehicle to the Family Motorpool by raising **Moto**, they can take any model whose Nomad Access is **equal to or below their new Moto Rank**. It arrives with all its listed upgrades, which cost no extra Moto; later upgrades are added as normal when Moto rises. See [Nomad](/reference/nomad#moto).",
                                },
                            ],
                        },
                    ],
                },
                { h3: 'Air' },
                {
                    table: {
                        head: ['Vehicle', 'Type', 'SDP', 'SP', 'Seats', 'Combat MOVE', 'Top speed', 'Cost', 'Nomad Access', 'Comes with / rules'],
                        rows: [
                            ['SH-45 Patroller {pill|BC}', 'Gyrocopter', '35', '—', '1', '20', '100 mph / 161 kph', '16,000eb', '2', 'Dayton. Enclosed cockpit with Bulletproof Glass. No Seating Upgrade.'],
                            ['SH-45 Patroller Law {pill|BC}', 'Gyrocopter', '35', '—', '1', '20', '100 mph / 161 kph', '21,000eb', '4', 'Police version: Bulletproof Glass ×2, Onboard Machine Gun. No Seating Upgrade.'],
                            ['Tanson Bellhop {pill|BC}', 'Gyrocopter', '35', '—', '1', '20', '100 mph / 161 kph', '16,000eb', '1', 'Action: folds into, or out of, a wheeled carry case. No Seating Upgrade.'],
                            ['Dayton TDT 004 {pill|BC}', 'Helicopter', '80', '—', '8', '40', '200 mph / 322 kph', '43,000eb', '7', 'Troop transport: Heavy Chassis, Seating Upgrade ×2.'],
                            ['Zetatech Destination {pill|BC}', 'AV-4', '100', '—', '4', '40', '200 mph / 322 kph', '40,000eb', '6', 'The common compact AV. Only 4 seats; no Heavy Chassis or Seating Upgrade.'],
                            ['Zetatech AeroVox {pill|BC}', 'AV-4', '120', '—', '6', '40', '200 mph / 322 kph', '51,000eb', '8', 'Heavy Chassis.'],
                            ['Zetatech AeroCop {pill|BC}', 'AV-4', '120', '13', '6', '40', '200 mph / 322 kph', '58,000eb', '10', 'Heavy Chassis, Armored Chassis, Bulletproof Glass ×2, Onboard Machine Gun.'],
                            ['Zetatech Herakles {pill|BC}', 'AV-4', '120', '13', '8', '40', '200 mph / 322 kph', '63,000eb', '10', 'Military: Armored Chassis, Bulletproof Glass, Heavy Chassis, Seating Upgrade, Onboard Machine Gun, Vehicle Heavy Weapon Mount. Not usually sold to civilians.'],
                        ],
                        num: [2, 3, 4, 5, 8],
                    },
                },
                { h3: 'Land' },
                {
                    table: {
                        head: ['Vehicle', 'Type', 'SDP', 'SP', 'Seats', 'Combat MOVE', 'Top speed', 'Cost', 'Nomad Access', 'Comes with / rules'],
                        rows: [
                            ['Tanson JetBoy Hoverboard {pill|BC}', 'Land vehicle (hover)', '10', '—', '1', '15', '30 mph / 48 kph', '1,000eb (V. Expensive)', '—', 'Always ridden hands-free, as if by Interface Plugs. Maneuvers use **Athletics**; basic movement needs no minimum Skill Base. Nomads and Techs can\'t upgrade it.'],
                            ['Zonda Molly 1K {pill|BC}', 'Compact Groundcar', '50', '—', '2', '20', '60 mph / 97 kph', '15,000eb', '1', 'Old off-road workhorse. Can\'t be driven by Interface Plugs. No Heavy Chassis or Seating Upgrade.'],
                            ['AmeriCar EconoCompact {pill|BC}', 'Compact Groundcar', '50', '—', '3', '20', '100 mph / 161 kph', '20,000eb', '1', 'Only 3 seats; no Heavy Chassis or Seating Upgrade.'],
                            ['Makigai Ebi {pill|BC}', 'Compact Groundcar', '35', '—', '4', '20', '100 mph / 161 kph', '23,000eb', '1', 'Plastic city hatchback: 35 SDP. No Heavy Chassis.'],
                            ['The Harvey 100 {pill|BC}', 'Roadbike', '35', '—', '2', '20', '100 mph / 161 kph', '20,000eb', '1', 'AmeriCar. No upgrades.'],
                            ['The Harriet 100 {pill|BC}', 'Roadbike', '35', '—', '2', '20', '100 mph / 161 kph', '21,000eb', '2', 'Smuggling Upgrade.'],
                            ['AmeriCar Family Star Van {pill|BC}', 'Compact Groundcar', '50', '—', '6', '20', '100 mph / 161 kph', '31,000eb', '2', 'Seating Upgrade.'],
                            ["Yang's Wheels Rickshaw {pill|BC}", 'Roadbike', '35', '—', '4', '20', '100 mph / 161 kph', '21,000eb', '2', 'Seating Upgrade, as a carriage. Action: unhitch the carriage and its 2 seats.'],
                            ['The Harvey Merc {pill|BC}', 'Roadbike', '35', '—', '2', '20', '100 mph / 161 kph', '30,000eb', '4', 'Onboard Machine Gun, Onboard Rocket Pod.'],
                            ['Diego Motors Range Trike {pill|BC}', 'Roadbike', '55', '13', '3', '20', '100 mph / 161 kph', '31,000eb', '4', 'Armored Chassis, Heavy Chassis. No Seating Upgrade.'],
                            ['Diego Motors Chupacabra {pill|BC}', 'Compact Groundcar', '70', '—', '6', '20', '100 mph / 161 kph', '37,000eb', '4', 'Off-road muscle car: Heavy Chassis, NOS, Seating Upgrade. Easier to find through a Fixer with Jode contacts.'],
                            ['The Grundy {pill|BC}', 'Compact Groundcar', '70', '13', '4', '20', '100 mph / 161 kph', '41,000eb', '4', 'Scrap-built: Heavy Chassis, Armored Chassis, Combat Plow. No bulletproof glass.'],
                            ['Militech Gorgon Security Van {pill|BC}', 'Compact Groundcar', '50', '13', '6', '20', '100 mph / 161 kph', '37,000eb', '4', 'Armored Chassis, Bulletproof Glass, Seating Upgrade.'],
                            ['The Zacatzontli (the Zac) {pill|BC}', 'Compact Groundcar', '70', '—', '4', '20', '100 mph / 161 kph', '27,000eb', '4', 'Ortiz pickup with a sleeper: Heavy Chassis, Housing Capacity. Comes with a WorldSat Aerial Sphere, a Mr. Biscuit and five AirWell 50s (see [Gear](/reference/gear#gear)).'],
                            ['Zonda Sliver {pill|BC}', 'Roadbike', '35', '—', '2', '20', '100 mph / 161 kph', '27,000eb', '4', 'Communications Center, Bulletproof Glass, Security Upgrade.'],
                            ['Highway Master Artemis {pill|BC}', 'Roadbike', '35', '13', '2', '20', '100 mph / 161 kph', '60,000eb', '5', 'Brennan. Armored Chassis. Action: raise or lower a canopy that encloses you behind 2 Bulletproof Glass upgrades. Action: **supercharge** to Superbike speeds (60 MOVE, 300 mph) for up to 10 minutes; a second supercharge the same day destroys the bike when it ends.'],
                            ['TetraCorp Badger Corporate Bus {pill|BC}', 'Compact Groundcar', '70', '13', '12', '20', '100 mph / 161 kph', '50,000eb', '6', 'Mobile boardroom: Heavy Chassis, Armored Chassis, Bulletproof Glass, Security Upgrade, Seating Upgrade ×4. Comes with a Drink Master 3000 and two KillStrom Banshee Microphones.'],
                            ['Kaukaz Volkhov {pill|BC}', 'Compact Groundcar', '55', '13', '4', '20', '100 mph / 161 kph', '41,000eb', '7', 'Armoured pickup, hauls 8 tons: Heavy Chassis, Armored Chassis, Vehicle Heavy Weapon Mount with a Techtronika Russia BMG-500 (Black Chrome p. 122). Comes with 500 Basic Rifle rounds and a bottle of real vodka.'],
                            ['The Paladin 500 {pill|BC}', 'High Performance Groundcar', '50', '13', '4', '40', '200 mph / 322 kph', '59,000eb', '8', 'Turbo Neon Motors. Armored Chassis, 2 front Onboard Machine Guns, NOS ×2.'],
                            ['Quadra Thunder-X {pill|BC}', 'High Performance Groundcar', '50', '13', '4', '40', '200 mph / 322 kph', '57,000eb', '8', 'Retro muscle car: Armored Chassis, Bulletproof Glass, NOS.'],
                            ['Zonda Parallax Cybercycle {pill|BC}', 'Superbike', '35', '13', '2', '60', '300 mph / 483 kph', '110,000eb', '8', 'Armored Chassis, NOS, Enhanced Interface Plug Integration.'],
                            ['Street King Combat Vehicle {pill|BC}', 'High Performance Groundcar', '70', '13', '6', '40', '200 mph / 322 kph', '63,000eb', '10', 'Turbo Neon Motors. Heavy Chassis, Armored Chassis, Bulletproof Glass ×2, Seating Upgrade, NOS.'],
                            ['TetraCorp America MegaHauler {pill|BC}', 'Compact Groundcar', '200', '13', '4', '20', '100 mph / 161 kph', '143,000eb', '10', 'Road train for 3 cargo containers. 200 SDP includes its Heavy Chassis. Armored Chassis, Bulletproof Glass ×2, Communications Center, Combat Plow, Housing Capacity, Smuggling Upgrade ×3. Cab and containers have the Security Upgrade\'s biometric locks, not its cloak.'],
                        ],
                        num: [2, 3, 4, 5, 8],
                    },
                },
                {
                    p: "Where the book bends Core rules: the Range Trike has a Heavy Chassis and the Harvey Merc a Rocket Pod, though Core keeps Heavy Chassis off bikes and Rocket Pods need one. They come that way from the factory. The Lists give the Volkhov 55 SDP, though a Compact Groundcar with Heavy Chassis is 70 (the Grundy and Zac are 70). The Herakles entry calls itself \"the Destination\" in its rules line, a misprint.",
                    muted: true,
                },
            ],
            source: 'Black Chrome pp. 9 (Nomad Access, keywords), 57–84 (Vehicles), 162–163 (Black Chrome Lists)',
        },
        {
            id: 'driving',
            title: 'Driving and vehicle combat',
            blocks: [
                {
                    p: "The full rules are on [General: Vehicle combat](/reference/general#vehicles) (getting in, starting, Maneuvers, ramming, weak points) and [Nomad: Driving in a fight](/reference/nomad#driving). The short version:",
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
                            blocks: [{ p: "As written they only hit cyberware and **held** electronics: not vehicles or drones. Anything more is the GM's call." }],
                        },
                        {
                            title: 'Rain {pill|IR2}',
                            blocks: [{ p: 'Light rain or sleet: the GM may give −1 to Drive Land Vehicle checks for Maneuvers on wet roads.' }],
                        },
                    ],
                },
                {
                    p: "None of the supplements adds chase rules. Interface RED vol. 5's \"Chasing the Rabbit\" is roller derby.",
                    muted: true,
                },
            ],
            source: 'Core Rulebook pp. 191–192; Core Book FAQ v1.3; Interface RED vol. 2 p. 19 (Night City Weather)',
        },
        {
            id: 'upgrades',
            title: 'Vehicle upgrades on the market',
            blocks: [
                {
                    p: "Bicycles and Punknaughts aside, the only vehicle upgrades in the books are the Nomad's (Black Chrome adds models, not upgrades). Their effects are on [Nomad upgrades](/reference/nomad#upgrades). Anyone can buy one when it turns up, which is rarely: **1,000eb (Very Expensive)** for those Moto Rank 1 unlocks, **5,000eb (Luxury)** for the rest. One of each per vehicle unless it stacks.",
                },
                {
                    table: {
                        head: ['Upgrade', 'Moto', 'Market price', 'Fits', 'A Tech can fit it'],
                        rows: [
                            ['Bulletproof Glass', '1', '1,000eb', 'Any', '{good|yes}'],
                            ['Communications Center', '1', '1,000eb', 'Any', '{good|yes}'],
                            ['NOS', '1', '1,000eb', 'Any (stacks)', '{good|yes}'],
                            ['Onboard Flamethrower', '1', '1,000eb', 'Any (stacks)', '{good|yes}'],
                            ['Onboard Machine Gun', '1', '1,000eb', 'Any (stacks)', '{good|yes}'],
                            ['Seating Upgrade', '1', '1,000eb', 'Any (stacks, except bikes, jetskis, gyrocopters)', '{good|yes}'],
                            ['Smuggling Upgrade', '1', '1,000eb', 'Any (stacks, except bikes, jetskis, gyrocopters)', '{good|yes}'],
                            ['Heavy Chassis', '1', '1,000eb', 'Not bikes, jetskis, gyrocopters', '{good|yes}'],
                            ['Onboard Melee Weapon', '1', '1,000eb', 'Land and sea (stacks)', '{good|yes}'],
                            ['Combat Plow', '1', '1,000eb', 'Land and sea, not bikes or jetskis', '{good|yes}'],
                            ['Deployable Spike Strip', '1', '1,000eb', 'Groundcars', '{good|yes}'],
                            ['Housing Capacity', '1', '1,000eb', 'Groundcars, AV-4, Cabin Cruiser, Yacht, Aerozep', '{good|yes}'],
                            ['Armored Chassis', '5', '5,000eb', 'Any', '{warn|no}'],
                            ['Security Upgrade', '5', '5,000eb', 'Any', '{warn|no}'],
                            ['Onboard Rocket Pod', '5', '5,000eb', 'Not bikes, jetskis, gyrocopters; needs Heavy Chassis', '{warn|no}'],
                            ['Vehicle Heavy Weapon Mount', '5', '5,000eb', 'Not bikes, jetskis, gyrocopters; needs Heavy Chassis', '{warn|no}'],
                            ['Hover Upgrade', '5', '5,000eb', 'Land', '{warn|no}'],
                            ['Enhanced Interface Plug Integration', '5', '5,000eb', 'Bikes', '{warn|no}'],
                            ['AV-4 Engine Upgrade', '7', '5,000eb', 'Land', '{warn|no}'],
                        ],
                        num: [1],
                    },
                },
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
                            title: 'Petrochem Nitro Ultra9 {pill|BC}',
                            blocks: [
                                {
                                    p: "100eb a canister. Action: pour it in the CHOOH2 tank to refill it. For 24 hours, **+5 Combat MOVE** (top speed unchanged), and any ram that would deal the vehicle `6d6` deals `12d6`.",
                                },
                            ],
                        },
                    ],
                },
            ],
            source: 'Core Rulebook pp. 148, 163–165; errata v1.25 (p. 148); Interface RED vol. 3 p. 77, vol. 4 pp. 38, 68; Black Chrome p. 49; Edgerunners Mission Kit rulebook pp. 25–26',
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
                {
                    table: {
                        head: ['Upgrade', 'Cost', 'Effect'],
                        rows: [
                            ['Bottle Dynamo', '20eb', 'An hour\'s ride charges one battery pack (the kind Microwavers use).'],
                            ['Bulletproof Glass', '50eb', 'The trike\'s windows become thin cover, 7 HP. Needs Enclosure.'],
                            ['Cycle Armor', '100eb', 'The bike gets **SP7**. Needs Reinforced Frame.'],
                            ['Electric Pedal Assist', '100eb', 'Top speed goes up a BODY tier (+5 mph / 8 kph if already at the top). **+4** to Endurance against long-ride exhaustion.'],
                            ['Enclosure', '100eb', 'Becomes a trike with weatherproof fibreglass and plastic walls; Cycle Armor covers them too. Not with Folding Frame.'],
                            ['Extended Seat', '20eb', 'Carries a passenger: 2 seats.'],
                            ['Folding Frame', '100eb', 'Folds to the size of a large briefcase. Not with Enclosure, Reinforced Frame or Smuggling Compartment.'],
                            ['Gun Mount', '100eb', 'Handlebar mount for an Assault Rifle, Heavy SMG or Shotgun: fire without a free hand, forward only. No reloading in transit. Attaching or detaching it takes an Action.'],
                            ['Neon Lighting', '20eb', 'Counts as one Light Tattoo (the +2 Wardrobe & Style bonus) while you\'re on or near the bike.'],
                            ['Reinforced Frame', '100eb', '**+5 SDP**; BODY 11+ can ride. Not with Folding Frame.'],
                            ['Security System', '500eb', 'Electrified from your Agent: anyone grabbing it makes DV13 Resist Torture/Drugs or lets go. Nano-VIN: Yang\'s Wheels returns or rebuilds it free if a thief tries to sell it to them.'],
                            ['Smuggling Compartment', '50eb', 'A hidden 2.5 × 15 cm space; DV17 Conceal/Reveal Object to find. Not with Folding Frame.'],
                            ['Stunt Frame', '100eb', '**+2** to Athletics for Maneuvers on the bike.'],
                            ['Trailer', '50eb', '1.5 m × 0.46 m cargo bed. Hook on or off with an Action; unhook before folding.'],
                        ],
                    },
                },
                {
                    p: 'Pedal assist plus an enclosure (300eb all in) makes a tiny one-person car.',
                    muted: true,
                },
                { h3: 'Skates and skateboards' },
                {
                    table: {
                        head: ['Item', 'Cost', 'Effect'],
                        rows: [
                            ['Inline Skates', '50eb (Costly)', '**+4 m** when you Run. Putting them on or off is an Action; options in your legs (meat or cyber) can\'t be used while you wear them.'],
                            ['Skateboard', '50eb (Costly)', '**+4 m** when you Run, on level or downhill ground.'],
                        ],
                    },
                },
                {
                    p: 'On either, the GM may treat tasks involving legs or balance as a Complex Task, −2.',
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
            source: 'Interface RED vol. 3 pp. 75–82 (Spinning Your Wheels)',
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
                        '**Salvage**: for each part, the Salvage Boss rolls `TECH + Basic Tech + 1d10` vs its Salvage DV. A failure still costs the part\'s time.',
                        '**Build time**: add up every part\'s time, failed searches included.',
                        '**Assemble**: the Construction Boss rolls `TECH + Land Vehicle Tech + Field Expertise + 1d10` vs **DV13 + every part\'s modifier**. Fail: it falls apart, every part Destroyed Beyond Repair, all the time wasted.',
                        '**Clock**: it runs for **1 hour per point** you beat the DV by, used or not. Then it starts dying.',
                    ],
                },
                {
                    table: {
                        head: ['Part', 'Time', 'Salvage DV', 'Build DV', 'Effect'],
                        rows: [
                            ['Punknaught Core', '7 days', '15', '+0', 'Required. Bus or flatbed plus four AV engines: SDP 60, 20 seats, 15 MOVE, 60 mph / 97 kph.'],
                            ['Armor', '1 day', '13', '+1', '**SP13**, but full of gaps: a hit on a natural 10 goes straight to SDP. Take it twice to close the gaps.'],
                            ['Buzzsaw Arm', '1 day', '9', '+1', 'Very Heavy Melee Weapon, front, side or back. A passenger extends or retracts it (Action) and attacks with it.'],
                            ['Catapult', '1 day', '13', '+1', 'Hurls cargo up to a person: Heavy Weapons at a 2 m square, Grenade Launcher range table, max 25 m. A launched person lands on the square, then DV15 Athletics or `2d6` to HP (two Cyberlegs: no check).'],
                            ['Cockpit Glass', '3 days', '15', '+1', 'Thick Bulletproof Glass (30 HP) over the cockpit.'],
                            ['Combat Spikes', '3 days', '13', '+1', 'Ram with NOS boost that Turn: **+2d6** (twice: +3d6).'],
                            ['Extra AV-4 Engine', '2 days', '15', '+2', '**+5 MOVE**, +20 mph / 32 kph. One per Extra Chassis.'],
                            ['Extra Chassis', '3 days', '13', '+2', '**+20 SDP**, +10 seats, +1d6 ramming damage. Up to three. Makes it harder to drive (below).'],
                            ['NOS', '1 day', '13', '+2', 'One extra Move Action in one Turn, once per tank. Stacks.'],
                            ['Spike Strip Launcher', '1 day', '9', '+1', 'Passenger\'s Action: Heavy Weapons at a 2 m square, Grenade Launcher table, max 25 m. Tyred vehicles crossing it: DV17 Drive Land Vehicle or `4d6` to a weak point (×2 through SP). 3 strips, no reload.'],
                            ['Turret', '1 day', '13', '+1', 'Any two-handed ranged weapon (bring your own). A passenger fires it with an Action and can reload on the move. Removing it: two Actions over two Turns, or BODY 8+ yanks it with an Action and DV15 Athletics. Up to 3 per chassis (the Core counts).'],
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
                    p: 'Its record sheet lists Drive Land Vehicle to control it and no repair skill. For an NPC Punknaught the book suggests rolling `1d6` hours of running time and Death Saves against TECH 6.',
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
                { h3: 'Every drone' },
                {
                    table: {
                        head: ['Drone', 'MOVE', 'SP', 'HP', 'Equipped with', 'Counter DV', 'Cost'],
                        rows: [
                            ['Air Swarm Drone Cloud', '8', '—', '15', 'Gnat-sized nanowire drones: one entity with a Very Heavy Melee Weapon.', '17', '5,000eb'],
                            ['Ground Drone', '4', '—', '30', 'Rolling ball, tracked, wheeled or snake. Two of: Very Heavy Pistol (8 AP bullets), SMG (30 basic), observation camera.', '21', '10,000eb'],
                            ['Large Air Drone', '6', '—', '20', 'Two of: Dartgun (8 poison darts), Very Heavy Pistol (8 AP bullets), observation camera.', '21', '10,000eb'],
                            ['Mini Air Drone', '6', '—', '15', 'One of: Dartgun (8 poison darts), Very Heavy Pistol (8 AP bullets), observation camera.', '17', '5,000eb'],
                            ['Spider Walking Drone', '4', '—', '40', 'Two of: Grenade Launcher (2 teargas), Very Heavy Melee Weapon, Heavy SMG (40 basic), observation camera.', '21', '10,000eb'],
                            ['GRAF3 {pill|IR1}', '2', '11', '60', 'Giraffe-like construction quadruped, 5-ton crane. Very Heavy Melee Weapon (the neck), observation camera.', '17', '5,000eb (Luxury)'],
                            ['Savannah Eagle {pill|IR1}', '6', '7', '30', 'Flying. Shrieker, SMG (30 basic or rubber), observation camera, cloaking.', '21', '15,000eb (Super Luxury)'],
                            ['Savannah Panther {pill|IR1}', '8', '11', '40', 'Quadruped. Stun Baton, Heavy Melee Weapon, Grenade Launcher (2 teargas or incendiary), observation camera.', '21', '15,000eb (Super Luxury)'],
                            ['Suzumebachi Assassin Drone {pill|IR4}', '6', '7', '10', 'Paperback-sized flying insect. Camera with low light / IR / UV, Dartgun (8 biotoxin darts), Airhypo. Hunts a loaded face until the target reads cold on IR or it runs dry, then flees for pickup.', '17', '5,000eb (Luxury)'],
                            ['Zhirafa AN7-3TR {pill|IR4}', '4', '—', '15', 'Housekeeping cube, 1 m a side. Wet/dry vacuum, manipulator arms (ROF 2, `1d6`), scrubber, sprayer. Comes with its own Architecture.', '9', '5,000eb (Luxury)'],
                            ['My First GRAF3 {pill|IR1}', '1', '—', '5', 'Personal. A 1 m toy GRAF3. Nothing else. 3 hours running, then 1 hour charging.', '9', '500eb (Expensive)'],
                            ['Observer {pill|IR1}', '6', '—', '15', 'Personal. Quadrotor camera drone, records an hour of audio and video (also to your Agent). 48 hours running, 1 hour charging.', '17', '1,000eb (V. Expensive)'],
                            ['Transporter {pill|IR1}', '6', '—', '20', 'Personal. Quadrotor courier: camera, gripping arms carrying up to 13.5 kg. 48 hours running, 1 hour charging.', '21', '5,000eb (Luxury)'],
                            ['KTech Doberman 500 {pill|BC}', '8', '11', '25', 'Personal. Four-legged guard dog: bite (Exotic Very Heavy Melee Weapon), motion detector, olfactory suite. **Combat Number 10.** 48 hours running, then an hour charging in sun or at an outlet. See below.', 'Can\'t be countered', '5,000eb (Luxury)'],
                        ],
                        num: [1, 2, 3, 5],
                    },
                },
                {
                    p: "Core drones aren't priced individually: the core prices a defence added to a Control Node by its counter DV (DV9 500eb, DV13 1,000eb, DV17 5,000eb, DV21 10,000eb). Core drones list no SP. Every counter takes 5 minutes with Electronics/Security Tech.",
                    muted: true,
                },
                { h3: 'Range' },
                {
                    list: [
                        'Security drones: the perimeter of the defended area. The AN7-3TR: the apartment.',
                        'Suzumebachi: the building\'s perimeter on a building\'s Architecture, or **50 m** from a portable Architecture.',
                        'My First GRAF3 and Observer: a **6 m** tether to the linked Agent. Beyond it the drone stops (the Observer lands harmlessly).',
                        'Transporter: anywhere it and its Agent share a CitiNet connection. Lose the connection and it lands to wait.',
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
            source: 'Core Rulebook pp. 199, 212–213, 373; Core Book FAQ v1.3; Interface RED vol. 1 pp. 57–63 (All About Drones); vol. 4 pp. 7–8 (Hornet\'s Pharmacy), 52–53 (Corporate Conapts); Black Chrome pp. 9, 44–46 (KTech Doberman 500)',
        },
        {
            id: 'transit',
            title: 'Getting around',
            blocks: [
                {
                    callout: '**In the 2070s {warn|Mission Kit}**, where the campaign is set: walking is still the commonest way around; **NCART** (Night Corp since 2068, after poison-gas attacks on the subway) is cheap and reliable; **Combat Cab** and **Delamain** (an AI-run cab company) taxis and AVs for those with money. Driving through your Personal Link (Interface Plug) works, but the NCPD frowns on hands-free driving. The Mission Kit gives no fares, times or licence costs, so the Core and Night City 2045 numbers below still apply. More: [Night City now](/reference/living#nightcity2070s).',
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
                            ['NCART subway and bus', '1eb per stop; 20eb monthly pass', '**Free monthly pass with a Kibble Lifestyle or better.** Routes change daily with flooding. 20 / 30 / 40 min per district (Security Code 6+ / 4–5 / 3 or lower). Some cars seal and fill with sleep gas on a gunshot. {warn|Mission Kit} Now owned by Night Corp and reliable; fares as here.'],
                            ['Driving yourself', 'Parking (below)', '15 / 20 / 30 min per district by Security Code. AV or gyro: half (round up). Walking: ×3.'],
                            ['Combat Cab or Delamain {warn|Mission Kit}', 'Not given', 'The 2070s taxis the Mission Kit names; Delamain is run by an AI. Use the 2045 fares here (Combat Cabb for Combat Cab).'],
                            ['Red Cab', '5eb per district (min. 10eb); by AV 20eb per district (min. 50eb); airport 50eb', 'Ground and AV, arrives in 5 min. Security Code 6+ districts only.'],
                            ['Combat Cabb', '20eb per district; 100eb outside the city', 'Armed and armoured. Anywhere, combat zones included, and up to 10 miles out. 10 min.'],
                            ['Aerocab', '50eb per district (min. 100eb); airport 100eb', 'AV only, 5 min. Designated pads in Security Code 5+ districts.'],
                            ['Tyger Cab', '10eb per district; Kabuki–New Westbrook shrine shuttle 20eb', 'Tyger Claws. Kabuki, Watson and Old Japantown only. 10 min.'],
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
                            ['Lot or garage', '10eb per hour, 50eb per day', 'Secure ones charge more.'],
                            ['AV / helicopter / gyro pad', '20eb per hour, 100eb per day', ''],
                            ['Impound', '500eb', 'Pay within 48 hours or the NCPD strips or sells it. (The book labels 500eb "Premium".)'],
                        ],
                    },
                },
                { h3: 'Leaving town, 2045 {pill|NC2045}' },
                {
                    table: {
                        head: ['Way', 'Cost', 'Notes'],
                        rows: [
                            ['Nomad caravan', '100eb with your own vehicle and supplies; 500eb if they provide', 'Leaves the Aldecaldo and Jodes camps several times a week. Discounts for useful skills.'],
                            ['Flight from Jackson Plains', '500eb economy, 1,000eb first class', 'LA, Portland, Seattle, Vancouver daily. Charters, orbital included, from 5,000eb.'],
                            ['Folk Nation aerozep cruise', '100eb per stop steerage, 500eb per stop first', 'Monthly; about 30 days round trip.'],
                            ['Snake Nation rail', '20eb per major stop bench, 50eb sleeper', 'About 4 days end to end.'],
                            ['Thelas ferry', '20eb per major stop cot, 50eb cabin', 'Anchorage to Acapulco, about 10 days.'],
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
                                    p: 'Needs fully enclosed glass. Without a bed, DV15 Endurance or you\'re fatigued (−2 to everything) next day. Power but no water. Security moves you on in Corporate, Executive and Moderate Zones. See [Living](/reference/living).',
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
                        '[General: Vehicle combat](/reference/general#vehicles): the full core driving and ramming rules.',
                        '[Nomad](/reference/nomad): Moto, the Family Motorpool and every Nomad upgrade\'s effect.',
                        '[Tech](/reference/tech): upgrading, fabricating and repairing vehicles.',
                        '[Netrunner](/reference/netrunner#security): Control Nodes, Demons and the turrets beside the drones.',
                        '[Cyberware](/reference/cyberware): Interface Plugs for hands-free driving, and cyberchairs.',
                        '[Wounds](/reference/general#wounds): Whiplash and Death Saves.',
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
        'Night City 2045, pp. 16–19 (travel, getting around Night City)',
        'Black Chrome pp. 9 (Nomad Access), 44–46 (KTech Doberman 500), 49 (Petrochem Nitro Ultra9), 57–84 (Vehicles), 162–163 (Black Chrome Lists)',
        'Edgerunners Mission Kit: rulebook pp. 25–26 (2070s Role Tweaks, Expanded Availability); sourcebook p. 30 (How You Get Around)',
    ],
};
