import { KIND_BY_ID, type Vehicle, type VehicleUpgrade } from '@shared/compendium';
import { itemBlock, itemTable } from './from-compendium';
import type { RefBlock, RefContent } from './types';

/** The Moto Rank in an entry's "Moto N" tag */
const moto = (e: { tags?: string[] }) => Number(e.tags?.find((t) => t.startsWith('Moto '))?.slice(5) ?? 99);
/** By Moto Rank, then as listed */
const byMoto = (a: { tags?: string[] }, b: { tags?: string[] }) => moto(a) - moto(b);
/** Nomad upgrades for these vehicles */
const upgrades = (fits: (f: string) => boolean): RefBlock =>
    itemBlock('vehicle-upgrades', { filter: (e: VehicleUpgrade) => e.category === 'Nomad upgrade' && fits(e.fits), columns: ['Fits'], cost: false, sort: byMoto });

/** Core's priced vehicles by Moto Rank. Cabin Cruisers, Yachts and Aerozeps seat people by the room: the data keeps that in the text, so it goes in the Seats cell here */
function coreVehicles(): RefBlock {
    const vehicles = KIND_BY_ID.vehicles.entries as Vehicle[];
    const t = itemTable('vehicles', { filter: (e) => e.sources[0].book === 'core' && e.cost != null, columns: ['SDP', 'Seats', 'Combat speed', 'Top speed'], text: false, sort: byMoto });
    const seats = t.head.indexOf('Seats');
    const rows = t.rows.map((r) => {
        const e = vehicles.find((v) => r[0].includes(`/compendium/vehicles/${v.id})`));
        const perRoom = e && /(\d+) seats per room/.exec(e.text);
        return perRoom && r[seats] === '–' ? r.map((c, i) => (i === seats ? `${perRoom[1]} per room` : c)) : r;
    });
    return { table: { ...t, rows } };
}

export const nomad: RefContent = {
    eyebrow: 'Cyberpunk RED · Moto',
    blurb: 'Moto and the Family Motorpool: what each Rank unlocks, Nomad Access to named vehicles, how vehicles are swapped and repaired, every vehicle and Nomad upgrade with stats, the driving rolls and chases, the Nomad Hustle, lifepath and Streetrat starting package.',
    sections: [
        {
            id: 'moto',
            title: 'Moto',
            blocks: [
                {
                    cards: [
                        {
                            title: 'Vehicle Familiarity',
                            tone: 'ok',
                            blocks: [
                                {
                                    p: 'Add your **Moto Rank** to every Drive Land Vehicle, Pilot Air Vehicle, Pilot Sea Vehicle, Air Vehicle Tech, Land Vehicle Tech and Sea Vehicle Tech check.',
                                },
                            ],
                        },
                        {
                            title: 'Family Motorpool',
                            tone: 'ok',
                            blocks: [
                                { p: 'Each time your Moto Rank goes up, pick **one**:' },
                                {
                                    list: [
                                        'Add a **stock vehicle** (minimum specs) of your Rank or lower to the vehicles the Family lets you use, *or*',
                                        '**Upgrade** one of your Family Vehicles with one upgrade of your Rank or lower.',
                                    ],
                                },
                            ],
                        },
                        {
                            title: 'Raising your Rank',
                            blocks: [
                                {
                                    p: 'New characters start at Rank 4. Each Rank costs **60 IP × the new Rank**. {good|Table rule} Buy any higher Rank for the cost of that Rank alone (Core: one at a time). Moto at 4 lets you start a second Role and keep this one.',
                                },
                            ],
                        },
                        {
                            title: 'Nomad Access {pill|BC}',
                            tone: 'ok',
                            blocks: [
                                {
                                    p: 'Named vehicles list a **Nomad Access** number. Whenever a new Rank would let you add a stock vehicle to the Motorpool, you can instead take a named vehicle whose Nomad Access is **equal to or lower than your Moto Rank**. It comes with all its listed upgrades, which cost no extra Ranks; later Ranks upgrade it as normal. Example: at Moto 5 take the Grundy (Nomad Access 4, armour and a Combat Plow); at Moto 6 add a Vehicle Heavy Weapon Mount.',
                                },
                                { p: 'Black Chrome introduced it; the Vehiclemas and Everyday Items DLC vehicles list one too. [Named vehicles](/reference/vehicles#black-chrome), [all vehicles](/compendium/vehicles)', muted: true },
                            ],
                        },
                    ],
                },
                { h3: 'Family Vehicles by Rank' },
                {
                    table: {
                        head: ['Moto Rank', 'Land', 'Sea', 'Air'],
                        rows: [
                            ['1–4', 'Compact Groundcar, Roadbike', 'Jetski', 'Gyrocopter'],
                            ['5–6', 'High Performance Groundcar', 'Speedboat', 'Helicopter'],
                            ['7–8', 'Superbike', 'Cabin Cruiser', 'AV-4'],
                            ['9–10', 'Super Groundcar', 'Yacht', 'AV-9, Aerozep'],
                        ],
                        num: [0],
                    },
                },
                {
                    callout: "**A new Nomad starts with four Motorpool picks.** The FAQ rules that a character starting at Rank 4 gets the Role Ability's full benefit, treated as gaining a Rank four separate times: so four choices, each a stock vehicle or an upgrade of the Rank you'd just reached (all Moto 1–4 options).",
                },
                {
                    p: "The FAQ's example is a Medtech's specialty points; it applies to every Role Ability. (The book's multiclassing example: a Solo buys Moto 1 and picks a bike.)",
                    muted: true,
                },
            ],
            source: 'Core Rulebook pp. 161–162 (overview p. 39); IP costs p. 411; multiclassing p. 143; starting Rank Core FAQ v1.3 p. 2; Nomad Access Black Chrome p. 9',
        },
        {
            id: 'missionkit',
            title: '2070s Role Tweak {warn|Mission Kit}',
            blocks: [
                {
                    cards: [
                        {
                            title: 'Reach from Moto 1',
                            tone: 'ok',
                            blocks: [
                                { p: 'From **Moto Rank 1** you can source **any Vehicle or Vehicle Upgrade** piece by piece, even when it\'s otherwise unavailable. That\'s buying, on top of what the Family Motorpool lends you.' },
                            ],
                        },
                    ],
                },
                { p: 'Core: only a Fixer\'s Operator Reach sources items that are otherwise unavailable. In the 2070s anyone can also buy straight from a manufacturer or licensed dealer at **double** the price, unless the item is custom, one of a kind, or the GM says no; nobody will buy it off you at that price. [Mission Kit rules](/reference/general#missionkit)', muted: true },
            ],
            source: 'Edgerunners Mission Kit p. 25 (2070s Role Tweaks), p. 26 (expanded availability)',
        },
        {
            id: 'motorpool',
            title: 'Living with the motorpool',
            blocks: [
                {
                    table: {
                        head: ['Situation', 'What happens'],
                        rows: [
                            ['Taking a vehicle out', 'Only **one** Family Vehicle out at a time.'],
                            ['Swapping', 'Call the Family to swap your current vehicle for another you\'re allowed. If the Family is close by, the new one arrives **the following morning**.'],
                            ['Destroyed', 'The Family fully repairs it in **a week** for **500eb**. Even Family Heads pay, to save face. They might waive it if you\'re broke, but your reputation suffers.'],
                            ['Day-to-day damage', 'Yours to fix (bullet removal and the like). Use your Vehicle Tech skill, Moto added.'],
                            ['Rank 10', 'You\'re promoted to Family leadership: **all** your Family Vehicles can be out at once. New vehicles after that cost market price; new upgrades **1,000eb each**.'],
                            ['Living in it', 'Housing Capacity turns a Groundcar or AV-4 into a Kombi (bed, toilet, shower, small kitchen): the Nomad\'s extra housing option at character creation.'],
                            ['Maintenance {pill|IR5}', 'With the optional maintenance rules, Family vehicles and upgrades from Moto never need maintaining. [Maintenance](/reference/general#maintenance)'],
                            ['Bicycles {pill|IR3}', 'Can\'t be taken or upgraded through Moto. Ridden with Athletics and repaired with Basic Tech, neither of which Moto adds to.'],
                        ],
                    },
                },
                {
                    cards: [
                        {
                            title: 'Buying upgrades instead',
                            blocks: [
                                {
                                    p: 'Nomad upgrades are rarely sold. When they are: **Very Expensive (1,000eb)** for those available at Moto 1, **Luxury (5,000eb)** for the rest.',
                                },
                            ],
                        },
                        {
                            title: 'A Tech can fit them',
                            tone: 'note',
                            blocks: [
                                {
                                    p: 'A Tech with **Upgrade Expertise** can install any upgrade that needs only Moto 1: `TECH + vehicle Tech skill + Upgrade Expertise + 1d10`; vehicle upgrades count as 1,000eb (Very Expensive) for the DV and time. Only one Upgrade Expertise upgrade per item.',
                                },
                            ],
                        },
                    ],
                },
            ],
            source: 'Core Rulebook pp. 162–165; Tech Upgrade Expertise p. 148; housing p. 105; Interface RED vol. 3 p. 77 (Spinning Your Wheels), vol. 5 p. 6 (Breaking Your Stuff)',
        },
        {
            id: 'vehicles',
            title: 'Vehicles',
            blocks: [
                {
                    p: 'SDP is the vehicle\'s HP. Combat speed is its MOVE in combat; top speed is for narrative travel. All are Super Luxury.',
                },
                coreVehicles(),
                {
                    p: "The vehicle table gives no SP (Armored Chassis adds SP13). Glass has no HP and gives no cover until Bulletproof Glass. The Everyday Life chapter (pp. 322–325) has background on each type; a few of its numbers differ from this table, which is the one Vehicle Combat uses.",
                    muted: true,
                },
                {
                    p: "{pill|BC} Black Chrome's 31 named vehicles, with their Nomad Access, are on [Vehicles](/reference/vehicles#black-chrome); the Vehiclemas DLC's are in [the vehicles compendium](/compendium/vehicles).",
                    muted: true,
                },
            ],
            source: 'Core Rulebook pp. 189–191; Black Chrome pp. 57–84',
        },
        {
            id: 'upgrades',
            title: 'Nomad upgrades',
            blocks: [
                { p: 'One of each per vehicle unless it says otherwise. Mounted weapons can\'t be removed (except the Heavy Weapon Mount) and take no attachments; the driver fires them with an Action and can\'t reload them while driving.' },
                { h3: 'Any vehicle' },
                upgrades((f) => f.startsWith('Any vehicle')),
                { h3: 'Not bikes, jetskis or gyrocopters' },
                upgrades((f) => f.startsWith('Not bikes')),
                { h3: 'Land and sea vehicles' },
                upgrades((f) => f.startsWith('Land')),
                { h3: 'Specific vehicles' },
                upgrades((f) => !/^(Any vehicle|Not bikes|Land)/.test(f)),
                { h3: 'Vehicle rooms {pill|Vehiclemas}' },
                itemBlock('vehicle-upgrades', { filter: (e) => e.category === 'Vehicle room', columns: ['Fits'], cost: false }),
                { p: 'What they cost on the open market, and the invented upgrades: [Vehicle upgrades](/reference/vehicles#upgrades), [every vehicle upgrade in the compendium](/compendium/vehicle-upgrades).', muted: true },
                {
                    cards: [
                        {
                            title: 'Mounted weapon stats',
                            tone: 'note',
                            blocks: [
                                {
                                    list: [
                                        '**Machine Gun**: Assault Rifle, Autofire only, `2d6` × margin, max ×4.',
                                        '**Rocket Pod**: Rocket Launcher, `8d6`, explosive, Heavy Weapons.',
                                        '**Flamethrower**: Exotic shotgun on Heavy Weapons, incendiary shells only; burning targets take 4 HP at the end of their turns until they spend an Action to put it out (p. 348).',
                                        '**Melee Weapon**: Very Heavy Melee, `4d6`, ROF 1.',
                                    ],
                                },
                            ],
                        },
                        {
                            title: 'More upgrades {pill|Vehiclemas}',
                            tone: 'note',
                            blocks: [
                                {
                                    p: 'Six more Moto upgrades: **Reinforced Hull/Tires** (Moto 1), **Sealed Environment** (1), **Submersible Upgrade** (5), **Aerozep Selfsealing Gasbag** (7), **Hangar** (7), **Titanic Hull** (7). Effects: [vehicle upgrades](/compendium/vehicle-upgrades).',
                                },
                                {
                                    p: '**Rooms**: when building a vehicle with rooms, any room can be a **Luxury Room** (looks only, fit for a CEO) for double its cost, or a **Complex Room** (a large multi-use room with three times a room\'s seats: bar, cargo bay, bunkhouse…) for triple. **Housing Capacity** taken at **Moto 5+** can turn an existing room Luxury instead of adding one, and at **Moto 7+** Complex.',
                                },
                            ],
                        },
                    ],
                },
            ],
            source: 'Core Rulebook pp. 163–165; weapons pp. 171, 173, 176, 348; 12 Days of Vehiclemas DLC (December 2025) p. 16',
        },
        {
            id: 'driving',
            title: 'Driving in a fight',
            blocks: [
                {
                    steps: [
                        '**Get in**: an Action. Getting out is just movement.',
                        '**Start it**: another Action (plugging in your Interface Plugs can be part of it). You jump to the **top of the Initiative Queue**, the vehicle\'s MOVE becomes yours (your own MOVE penalties don\'t apply), and you can\'t Run.',
                        "**Hands**: with Interface Plugs you drive hands-free. Otherwise one hand stays on the wheel; take it off and you Lose Control at the start of your next Turn.",
                        '**Basic driving**: if `REF + control skill` is over 9, it\'s just your Move Action. If not, each Turn spend your Action on a DV10 `REF + skill + 1d10` or Lose Control.',
                        '**Maneuvers** take your Action *and* Move Action: `REF + skill + Moto + 1d10` vs the DV below. Fail and you Lose Control.',
                    ],
                },
                {
                    table: {
                        head: ['Maneuver', 'DV'],
                        rows: [
                            ['Swerve', '13'],
                            ['Sharp Turn', '13'],
                            ['Emergency Stop', '13'],
                            ['Landing (air)', '13'],
                            ['Bootleg Turn', '17'],
                            ['Do a Jump', '17'],
                            ['Aerobatic Maneuver (air)', '17'],
                        ],
                        num: [1],
                    },
                },
                {
                    cards: [
                        {
                            title: 'Ramming',
                            tone: 'threat',
                            blocks: [
                                {
                                    p: 'Both sides take `6d6` and everyone involved gets the **Whiplash** Critical Injury. If what you hit drops to 0 HP you can keep moving; otherwise you stop. Pedestrians never stop you. Dodging a ram on foot: DV13 `DEX + Evasion + 1d10`. Combat Plow makes your side immune.',
                                },
                            ],
                        },
                        {
                            title: 'Shooting at vehicles',
                            tone: 'threat',
                            blocks: [
                                {
                                    p: 'Vehicles can\'t dodge; you still roll against the range table. **Weak point**: an aimed single shot or melee hit, whole Action, `−8`; damage through SP is doubled. Melee on a stationary vehicle hits automatically; a moving one needs DV13 (with the −8).',
                                },
                            ],
                        },
                        {
                            title: 'Inside the vehicle',
                            tone: 'ok',
                            blocks: [
                                {
                                    p: 'You can still dodge attacks aimed at **you** rather than the vehicle. You can be shot through the glass, which gives no cover unless upgraded.',
                                },
                            ],
                        },
                        {
                            title: 'Losing control, 0 SDP',
                            tone: 'threat',
                            blocks: [
                                {
                                    p: 'Lose Control: the GM decides all your movement that Turn, and anything you hit counts as a ram. At 0 SDP the vehicle is Destroyed: no longer cover, can\'t move until repaired with the right Vehicle Tech skill.',
                                },
                            ],
                        },
                    ],
                },
                {
                    p: 'Moto adds to Drive and Pilot *Skill Checks* (Core p.161). The "over 9" test for basic driving is your REF + control Skill, not a check (p.192), so Moto doesn\'t count toward it. Vehicle SP: stock vehicles have none, so damage goes straight to SDP; with an Armored Chassis (SP13) only damage that gets through comes off (p.191).',
                    muted: true,
                },
                {
                    p: '{pill|IR5} **Powered armour (ACPA)**: piloting one over 4 hours in a day normally costs −1 to all checks until a day\'s rest; Moto (or Interface) 4+ spares you that. Everyone takes −2 after 8 hours.',
                },
                {
                    p: '{pill|Hot Pursuit} **Chases**: optional rules on a grid of range bands, where drivers gain ground with a Positioning Check each Round (a Drive or Pilot check, so Moto adds) and get chase Maneuvers. **NOS** in a chase is a DV13 Maneuver that moves you **+1 square** automatically; the check only keeps control. Full rules: [Chases](/reference/vehicles#chases).',
                },
            ],
            source: 'Core Rulebook pp. 161, 191–192; ACPAs Interface RED vol. 5 p. 134 (Solo of Fortune 2045); Hot Pursuit DLC pp. 3, 5',
        },
        {
            id: 'hustle',
            title: 'Nomad Hustle',
            source: 'Core Rulebook pp. 381, 385',
            blocks: [
                { p: 'With seven free days, roll `1d6` for what you earned that week.' },
                {
                    table: {
                        head: ['d6', 'Work', 'Moto 1–4', 'Moto 5–7', 'Moto 8–10'],
                        rows: [
                            ['1', 'Made a legit shipment.', '100eb', '200eb', '500eb'],
                            ['2', 'Protected a shipment.', '100eb', '200eb', '500eb'],
                            ['3', 'Smuggled some small contraband.', '100eb', '200eb', '500eb'],
                            ['4', 'Smuggled a huge shipment.', '200eb', '300eb', '600eb'],
                            ['5', 'Delivered a client safely to their destination.', '100eb', '200eb', '500eb'],
                            ['6', 'No work this week, legit or otherwise.', '0eb', '100eb', '300eb'],
                        ],
                        num: [2, 3, 4],
                    },
                },
            ],
        },
        {
            id: 'lifepath',
            title: 'Nomad lifepath',
            blocks: [
                { p: 'Roll `1d6` (or `1d10` for a land pack\'s business), or choose. Pick Land, Air or Sea for the pack first.' },
                {
                    table: {
                        head: ['Question', '1', '2', '3', '4', '5', '6'],
                        rows: [
                            ['Pack size', 'One extended tribe or family', 'A couple dozen', 'Forty or fifty', 'A hundred or more', 'A Blood Family (hundreds)', 'An Affiliated Family (several Blood Families)'],
                            ['Air pack does', 'Air piracy', 'Cargo transport', 'Passenger transport', 'Aircraft protection', 'Smuggling', 'Combat support'],
                            ['Sea pack does', 'Piracy', 'Cargo transport', 'Passenger transport', 'Smuggling', 'Combat support', 'Submarine warfare'],
                            ['What you do for the pack', 'Scout (negotiator)', 'Outrider (protection, weapons)', 'Transport pilot/driver', 'Loadmaster (large cargo, trucker)', 'Solo smuggler', 'Procurement (fuel, vehicles…)'],
                            ["Pack's philosophy", 'Good; accepts others', 'Fair, honest family business', 'Rarely slips', 'Bends rules for the Pack', 'Ruthless and self-centred', 'Totally evil highway raiders'],
                            ["Who's gunning for your pack", 'Organized crime', 'Boostergangs', 'Drug runners', 'Dirty politicians', 'Rival packs in the same business', 'Dirty cops'],
                        ],
                    },
                },
                {
                    p: '**Land pack does** (`1d10`): 1 Gogang, 2 Passenger transport, 3 Chautauqua/school, 4 Traveling show/carnival, 5 Migrant farmers, 6 Cargo transport, 7 Shipment protection, 8 Smuggling, 9 Mercenary army, 10 Construction work gang.',
                },
                {
                    p: 'Nomads in the City (2045): they control the highways and sea lanes, run ports and depots and do much of the City\'s construction; several Families keep permanent enclaves in or near Night City (the Aldecaldos, helping rebuild; the Jodes, ex-Midwest farmers; the Blood Nation, travelling entertainment; the Meta, ex-military abandoned after the SouthAm Wars). The book suggests tying your Nomad to the crew personally.',
                    muted: true,
                },
            ],
            source: 'Core Rulebook pp. 68–69',
        },
        {
            id: 'starting',
            title: 'Starting out {pill|Streetrat · Edgerunner}',
            source: 'Core Rulebook pp. 73, 77 (STAT templates), 87 (Skills), 98 (weapons and armour), 117 (cyberware)',
            blocks: [
                {
                    p: '**Streetrat**: roll `1d10` once and copy that whole row, in order. **Edgerunner**: roll `1d10` separately for each STAT and take that STAT from the row rolled.',
                },
                {
                    table: {
                        head: ['1d10', 'INT', 'REF', 'DEX', 'TECH', 'COOL', 'WILL', 'LUCK', 'MOVE', 'BODY', 'EMP'],
                        rows: [
                            ['1', '6', '6', '8', '3', '6', '7', '6', '6', '6', '4'],
                            ['2', '5', '7', '6', '5', '8', '8', '8', '7', '5', '4'],
                            ['3', '5', '8', '6', '3', '8', '7', '6', '5', '6', '5'],
                            ['4', '5', '8', '7', '4', '8', '6', '7', '7', '7', '5'],
                            ['5', '6', '6', '6', '3', '6', '7', '6', '7', '7', '4'],
                            ['6', '7', '6', '8', '4', '6', '7', '6', '5', '6', '5'],
                            ['7', '6', '7', '8', '4', '6', '6', '7', '5', '7', '5'],
                            ['8', '5', '7', '8', '3', '8', '6', '7', '5', '5', '5'],
                            ['9', '6', '7', '6', '4', '8', '6', '6', '6', '6', '6'],
                            ['10', '5', '6', '7', '4', '7', '8', '7', '7', '7', '4'],
                        ],
                        num: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
                    },
                },
                {
                    table: {
                        head: ['Package', 'What you get'],
                        rows: [
                            ['Skills', 'Athletics 2, Brawling 6, Concentration 2, Conversation 2, Education 2, Evasion 6, First Aid 6, Human Perception 2, Language (Streetslang) 2, Local Expert (your home) 2, Perception 4, Persuasion 2, Stealth 6, Animal Handling 6, Drive Land Vehicle 6, Handgun 6, Melee Weapon 6, Tracking 6, Trading 6, Wilderness Survival 6. Plus 4 Levels in your Cultural Origin language.'],
                            ['Weapons and armour', '[Heavy Pistol](/compendium/weapons/heavy-pistol) or [Very Heavy Pistol](/compendium/weapons/very-heavy-pistol); 100 [Basic](/compendium/ammo/basic-ammunition) H Pistol or 100 Basic VH Pistol rounds; [Heavy Melee Weapon](/compendium/weapons/heavy-melee-weapon) or Heavy Pistol; [Light Armorjack](/compendium/armor/light-armorjack) body and head (SP11).'],
                            ['Cyberware', '[Interface Plugs](/compendium/cyberware/interface-plugs) or [Wolvers](/compendium/cyberware/wolvers), [Neural Link](/compendium/cyberware/neural-link). **14 Humanity Loss (−2 EMP)**.'],
                            ['Vehicles', 'Four Motorpool picks from starting at Moto 4 ([above](#moto)), and a vehicle with Housing Capacity as an extra housing option ([motorpool](#motorpool)).'],
                            ['Money', '500eb to spend on other items or keep.'],
                        ],
                    },
                },
                {
                    p: 'Edgerunners take the same 20 Skills but spread **86 points** over them: each between 2 and 6, x2 Skills costing double. Gear and fashion: [Starting outfits](/reference/gear#outfit). {warn|Mission Kit} In the 2070s a Neuroport is also free at character creation: [Cyberware](/reference/cyberware).',
                    muted: true,
                },
            ],
        },
        {
            id: 'pointers',
            title: 'Pointers',
            blocks: [
                {
                    list: [
                        '[Vehicles](/reference/general#vehicles): the general vehicle combat rules.',
                        '[Your turn](/reference/general#turn) and [Actions](/reference/general#actions): starting a vehicle and maneuvers eat Actions; NOS turns an Action into a Move.',
                        '[Autofire](/reference/general#autofire): the Onboard Machine Gun only fires this way.',
                        '[Explosives](/reference/general#explosives): Rocket Pod and a mounted grenade launcher.',
                        '[Wounds](/reference/general#wounds): Whiplash and the other Critical Injuries.',
                        '[Skills](/reference/general#skills): Drive Land Vehicle, Pilot Air Vehicle (×2 cost), Pilot Sea Vehicle and the Vehicle Tech skills, all with Moto added.',
                    ],
                },
            ],
        },
    ],
    sources: [
        'Cyberpunk RED Core Rulebook, pp. 39, 161–165 (Nomad, Moto, Family Motorpool, Nomad upgrades)',
        'Cyberpunk RED Core Rulebook, pp. 68–69 (Nomad lifepath)',
        'Cyberpunk RED Core Rulebook, pp. 73, 77, 87, 98, 117 (Streetrat and Edgerunner templates), p. 385 (Nomad Hustle)',
        'Cyberpunk RED Core Rulebook, pp. 189–192 (Vehicle Combat)',
        'Cyberpunk RED Core Rulebook, pp. 105, 143, 148, 171–176, 348, 411 (housing, multiclassing, Upgrade Expertise, weapons, IP)',
        'Cyberpunk RED Core Rulebook FAQ v1.3, p. 2 (starting at Rank 4)',
        'Interface RED vol. 3 p. 77 (Spinning Your Wheels); vol. 5 p. 6 (Breaking Your Stuff), p. 134 (Solo of Fortune 2045: ACPAs)',
        'Edgerunners Mission Kit pp. 25–26 (2070s Role Tweaks, expanded availability)',
        'Black Chrome p. 9 (Nomad Access), pp. 57–84 (vehicles)',
        'Hot Pursuit DLC (May 2024) pp. 2–5 (chases)',
        '12 Days of Vehiclemas DLC (December 2025) p. 16 (upgrades, vehicle rooms)',
    ],
};
