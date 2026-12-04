import type { RefContent } from './types';

export const nomad: RefContent = {
    eyebrow: 'Cyberpunk RED · Moto',
    blurb: 'Moto and the Family Motorpool: what each Rank unlocks, how vehicles are swapped and repaired, every vehicle and Nomad upgrade with stats, and the driving rolls.',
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
            source: 'Core Rulebook pp. 161–162 (overview p. 39); IP costs p. 411; multiclassing p. 143; starting Rank Core FAQ v1.3 p. 2',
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
                {
                    table: {
                        head: ['Vehicle', 'Moto', 'SDP', 'Seats', 'Combat MOVE', 'Top speed', 'Cost'],
                        rows: [
                            ['Roadbike', '1', '35', '2', '20', '100 mph / 161 kph', '20,000eb'],
                            ['Compact Groundcar', '1', '50', '4', '20', '100 mph / 161 kph', '30,000eb'],
                            ['Jetski', '1', '35', '2', '20', '60 mph / 97 kph', '20,000eb'],
                            ['Gyrocopter', '1', '35', '2', '20', '100 mph / 161 kph', '20,000eb'],
                            ['High Performance Groundcar', '5', '50', '4', '40', '200 mph / 322 kph', '50,000eb'],
                            ['Speedboat', '5', '50', '4', '20', '60 mph / 97 kph', '30,000eb'],
                            ['Helicopter', '5', '60', '4', '40', '200 mph / 322 kph', '40,000eb'],
                            ['Superbike', '7', '35', '2', '60', '300 mph / 483 kph', '100,000eb'],
                            ['Cabin Cruiser', '7', '60', '2 per room', '10', '15 mph / 24 kph', '30,000eb per room below deck (min. 2)'],
                            ['AV-4', '7', '100', '6', '40', '200 mph / 322 kph', '50,000eb'],
                            ['Super Groundcar', '9', '50', '2', '60', '300 mph / 483 kph', '100,000eb'],
                            ['Yacht', '9', '100', '4 per room', '10', '15 mph / 24 kph', '50,000eb per room below or above deck (min. 4)'],
                            ['AV-9', '9', '60', '2', '60', '300 mph / 483 kph', '100,000eb'],
                            ['Aerozep', '9', '100', '2 per room', '20', '100 mph / 161 kph', '30,000eb per room below deck (min. 2)'],
                        ],
                        num: [1, 2, 3, 4],
                    },
                },
                {
                    p: "The vehicle table gives no SP (Armored Chassis adds SP13). Glass has no HP and gives no cover until Bulletproof Glass. The Everyday Life chapter (pp. 322–325) has background on each type; a few of its numbers differ from this table, which is the one Vehicle Combat uses.",
                    muted: true,
                },
            ],
            source: 'Core Rulebook pp. 189–191',
        },
        {
            id: 'upgrades',
            title: 'Nomad upgrades',
            blocks: [
                { p: 'One of each per vehicle unless it says otherwise. Mounted weapons can\'t be removed (except the Heavy Weapon Mount) and take no attachments; the driver fires them with an Action and can\'t reload them while driving.' },
                { h3: 'Any vehicle' },
                {
                    table: {
                        head: ['Upgrade', 'Moto', 'Effect'],
                        rows: [
                            ['Bulletproof Glass', '1', 'All glass becomes cover: Thin Bulletproof Glass (15 HP). Take it again for Thick (30 HP). Each window is damaged separately.'],
                            ['Communications Center', '1', 'Touchscreen console with an Agent, plus 6 Radio Communicators, 6 Scrambler/Descramblers, Radio Scanner/Music Player, Homing Tracer with 6 linked tracers, Audio Recorder.'],
                            ['NOS', '1', 'Use your Action for an extra Move Action while driving. One tank, once per day; each extra copy adds a tank. Refills itself.'],
                            ['Onboard Flamethrower', '1', 'Front, side or rear mount. Stackable.'],
                            ['Onboard Machine Gun', '1', 'Front mount. An Assault Rifle with 30 rounds that can only Autofire. Stackable.'],
                            ['Seating Upgrade', '1', '+2 seats (a sidecar if you like). Any seat can be an ejector seat: 10 m straight up through the roof. Stackable except on bikes, jetskis, gyrocopters.'],
                            ['Smuggling Upgrade', '1', 'Two Hidden Holsters (driver + one passenger) and one large hidden compartment; finding them is DV17 Conceal/Reveal Object. Stackable except on bikes, jetskis, gyrocopters.'],
                            ['Armored Chassis', '5', 'Vehicle gets **SP13**. Glass unaffected.'],
                            ['Security Upgrade', '5', 'DNA locks: open with the biometric key or DV17 Electronics/Security Tech. A wrong key or failed check within 2 m hits like a Stun Baton to the body. Plus a cloak while stationary: DV17 Perception to spot, takes a minute to engage.'],
                        ],
                        num: [1],
                    },
                },
                { h3: 'Not bikes, jetskis or gyrocopters' },
                {
                    table: {
                        head: ['Upgrade', 'Moto', 'Effect'],
                        rows: [
                            ['Heavy Chassis', '1', '**+20 SDP** (not glass). Tows up to 10 tons. Needed for the heavier upgrades.'],
                            ['Onboard Rocket Pod', '5', 'Front mount. A Rocket Launcher with a 3-rocket drum. Stackable. Needs Heavy Chassis.'],
                            ['Vehicle Heavy Weapon Mount', '5', 'A seat becomes a swivel mount for any two-handed ranged weapon. A **passenger** fires it with their Action and can reload on the move; Action to remove or refit. The first one comes with a Family gift: Tsunami Arms Helix, Rhinemetall EMG-86 Railgun or Militech "Cowboy" U-56 Grenade Launcher. Gets a glass bubble if the vehicle has Bulletproof Glass. Several only on Cabin Cruisers, Yachts, Aerozeps and Groundcars with Housing Capacity. Needs Heavy Chassis.'],
                        ],
                        num: [1],
                    },
                },
                { h3: 'Land and sea vehicles' },
                {
                    table: {
                        head: ['Upgrade', 'Moto', 'Fits', 'Effect'],
                        rows: [
                            ['Onboard Melee Weapon', '1', 'Land and sea', 'Front, side or rear mount. A Very Heavy Melee Weapon the driver attacks with using their Action. Stackable.'],
                            ['Combat Plow', '1', 'Land and sea, not bikes or jetskis', 'Ram with the front and your vehicle takes no damage and nobody inside gets Whiplash. If NOS boosted you that Turn, the ram does +2d6.'],
                            ['Hover Upgrade', '5', 'Land', 'Fans let it cross water at Cabin Cruiser speed.'],
                            ['AV-4 Engine Upgrade', '7', 'Land', 'It flies: moves as an AV-4 in the air, piloted with Pilot Air Vehicle.'],
                        ],
                        num: [1],
                    },
                },
                { h3: 'Specific vehicles' },
                {
                    table: {
                        head: ['Upgrade', 'Moto', 'Fits', 'Effect'],
                        rows: [
                            ['Deployable Spike Strip', '1', 'Groundcars', 'Driver deploys with an Action. Closely trailing vehicles with tyres make DV17 Drive Land Vehicle or take 4d6 to a weak point (damage through SP ×2). Refills 10eb; can\'t reload while moving. Extra copies hold more strips.'],
                            ['Housing Capacity', '1', 'Groundcars, AV-4, Cabin Cruiser, Yacht, Aerozep', 'Groundcar or AV-4: bed, toilet, shower, small kitchen (a Kombi). Boats and Aerozep: one more room. Compact and High Performance Groundcars need Heavy Chassis first.'],
                            ['Enhanced Interface Plug Integration', '5', 'Bikes', 'Driving by Interface Plugs with REF 8+: dodge attacks on you, your passenger or the bike with Evasion as on foot. Your dodge counts for your passenger; a successful dodge swerves the bike out of a blast.'],
                        ],
                        num: [1],
                    },
                },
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
                    ],
                },
            ],
            source: 'Core Rulebook pp. 163–165; weapons pp. 171, 173, 176, 348',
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
                    p: 'Moto adds to Drive and Pilot *checks*. The book doesn\'t say whether it also counts toward the "over 9" test for basic driving, which isn\'t a roll, and the FAQ doesn\'t cover it. Vehicle SP is also left as is: stock vehicles list none.',
                    muted: true,
                },
                {
                    p: '{pill|IR5} **Powered armour (ACPA)**: piloting one over 4 hours in a day normally costs −1 to all checks until a day\'s rest; Moto (or Interface) 4+ spares you that. Everyone takes −2 after 8 hours.',
                },
            ],
            source: 'Core Rulebook pp. 161, 191–192; ACPAs Interface RED vol. 5 p. 134 (Solo of Fortune 2045)',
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
            ],
            source: 'Core Rulebook pp. 68–69',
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
        'Cyberpunk RED Core Rulebook, pp. 189–192 (Vehicle Combat)',
        'Cyberpunk RED Core Rulebook, pp. 105, 143, 148, 171–176, 348, 411 (housing, multiclassing, Upgrade Expertise, weapons, IP)',
        'Cyberpunk RED Core Rulebook FAQ v1.3, p. 2 (starting at Rank 4)',
        'Interface RED vol. 3 p. 77 (Spinning Your Wheels); vol. 5 p. 6 (Breaking Your Stuff), p. 134 (Solo of Fortune 2045: ACPAs)',
        'Edgerunners Mission Kit pp. 25–26 (2070s Role Tweaks, expanded availability)',
    ],
};
