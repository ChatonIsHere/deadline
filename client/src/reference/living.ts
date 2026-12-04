import type { RefContent } from './types';

// Lifestyle: rent, food, fun, money, Improvement Points and the city itself.
// The campaign is set in the 2070s: Mission Kit lore is how Night City is now; Night City 2045 is background where it's silent.
// Core Rulebook first; Interface RED, the FAQ, Night City 2045, Black Chrome and Mission Kit rows are tagged.
export const living: RefContent = {
    eyebrow: "Cyberpunk RED · Lifestyle",
    blurb: "Rent and Lifestyle (and what it covers), monthly Humanity, housing, food, fun, getting the word, the street economy and where to shop, the Hustle, Improvement Points, and Night City in the 2070s, where the campaign is set, with Night City 2045 as background for districts, transit, licences, the law and the weather.",
    sections: [
        {
            id: "month",
            title: "The first of the month",
            blocks: [
                {
                    cards: [
                        {
                            title: "Rent and Lifestyle",
                            blocks: [
                                { p: "Both are paid at the start of every month. If you can only pay one, pay the Lifestyle: **better evicted than starved**." },
                            ],
                        },
                        {
                            title: "Skipping the Lifestyle",
                            tone: "threat",
                            blocks: [
                                { p: "You get one week to pay. After that, roll a **Death Save** at the start of every day you still haven't." },
                            ],
                        },
                        {
                            title: "Living beyond it",
                            blocks: [
                                { p: "Anything above what your Lifestyle covers, the GM charges separately. On Kibble that's nearly everything: drinks, club fees, taxis, any meal not out of a bag. {pill|FAQ}" },
                            ],
                        },
                        {
                            title: "What's included",
                            tone: "ok",
                            blocks: [
                                { p: "Your Lifestyle pays for your **Agency** (your Agent's connection). Night City 2045 adds: CitiNet access comes with the Lifestyle; electricity, water, sewer and rubbish with your Housing (for good, if you bought it). {pill|NC2045}" },
                            ],
                        },
                    ],
                },
                { h3: "Starting out" },
                {
                    table: {
                        head: ["Who", "Where and how"],
                        rows: [
                            ["Everyone else", "A rented **Cargo Container** (Overpacked Suburbs or a Combat Zone) on **Kibble**. First month free; **1,100eb** due on the 1st of the next, or you're evicted on the 2nd."],
                            ["Exec", "A **Corporate Conapt**, rent free, on **Good Prepak** (paid this month, then 600eb a month). [Exec](/reference/exec)"],
                            ["Nomad", "An extra housing option from Moto: a vehicle with Housing Capacity. [Nomad](/reference/nomad)"],
                        ],
                    },
                },
                { p: "A Netrunner's or Tech's Workspace isn't Housing. Sleeping in one that isn't part of your Housing counts as sleeping in a vehicle.", muted: true },
                { p: "The campaign's own living table, downtime and crew HQ: [Crew HQ & downtime](/reference/crew).", muted: true },
                { h3: "Humanity at the start of the month {warn|Mission Kit}" },
                { p: "After you pay your Lifestyle, roll Humanity Loss and Humanity Gain for every long-term effect you qualify for, at the same time. Therapy's Maximum Humanity limits still apply. Incidents (torture, a first kill, saving a life, a night out…) are in [Humanity](/reference/general#humanity)." },
                {
                    table: {
                        head: ["Roll", "Humanity Loss: you…", "Humanity Gain: you…"],
                        rows: [
                            ["1d6", "Chose a **Kibble** Lifestyle this month · lived below Good Prepak/Fresh Food last month, mostly in a major city (information overload) · slept mostly in a **Cube Hotel** last month · worked directly or indirectly for a Corp last month", "Have a true friend and spent real time with them last month · saw your family (found or otherwise) last month · took a week off just relaxing (no downtime activities, not healing HP or Critical Injuries) · spent most of last month outside major cities without environmental or lifestyle hardship"],
                            ["2d6", "Lost a loved one last month and haven't held a ceremony · were Mortally Wounded once, or Seriously Wounded three or more times, last month · were imprisoned more than a week · starved", "Lived a **Fresh Food** Lifestyle last month · slept mostly in a **Corporate Conapt or better** last month"],
                            ["3d6", "Were trapped more than a week in a war zone (worse than a Combat Zone) or a long-term disaster area", "Qualified for four or more other Gain effects at once while qualifying for fewer than three Loss effects: the good life"],
                        ],
                        num: [0],
                    },
                },
                { p: "The Mission Kit's update to Core Mental Trauma. Core alone has no monthly Humanity effects. The book prints \"Non-Fresh Food/Good Prepak\": read as any Lifestyle below those two.", muted: true },
            ],
            source: "Core Rulebook pp. 59, 105, 319–321, 377; FAQ v1.3 p. 6; Night City 2045 p. 24; Edgerunners Mission Kit pp. 28–29 (Humanity Loss and Gain)",
        },
        {
            id: "lifestyle",
            title: "Lifestyle and food",
            blocks: [
                {
                    table: {
                        head: ["Lifestyle", "Per month", "You eat", "Going out"],
                        rows: [
                            ["Kibble", "100eb", "Food you wouldn't give a dog you liked.", "A movie or braindance once a month."],
                            ["Generic Prepak", "300eb", "Much better than Kibble, by comparison.", "Every weekend: a good bar and party, or a sit-down meal at a good restaurant."],
                            ["Good Prepak", "600eb", "Restaurant quality; artificial but tastes almost real.", "Excellent bars and restaurants. A live concert or sporting event once a month."],
                            ["Fresh Food", "1,500eb", "Real food.", "An executive bar. Once a month a world-class restaurant, and a nearby hotel room if you're tired and far from home."],
                        ],
                        num: [1],
                    },
                },
                { h3: "What the payment covers {pill|BC}" },
                {
                    table: {
                        head: ["Lifestyle", "Meals a day", "Agent, calls and messages", "Entertainment", "Getting around"],
                        rows: [
                            ["Kibble {pill|BC}", "2 Kibble", "Agent account: Data Pool, calls, texts", "Once a month: a 20eb (Everyday) outing", "Bus and subway pass. Once a month, a taxi to or from a Moderate, Corporate or Executive Threat Level area."],
                            ["Generic Prepak {pill|BC}", "1 Kibble, 2 Generic Prepak", "As Kibble, plus a text to another city once a week", "Once a week: 20eb", "Pass. Once a week, a taxi (to or from Moderate, Corporate or Executive)."],
                            ["Good Prepak {pill|BC}", "1 Generic Prepak, 2 Good Prepak", "Text another city once a day; a 10-minute voice call to another city once a week", "Once a day: 20eb. Once a month: 100eb (Premium)", "Pass. Once a day, a taxi (to or from Moderate, Corporate or Executive). Once a month, rent a Compact Groundcar for 24 hours."],
                            ["Fresh Food {pill|BC}", "1 Good Prepak, 2 Fresh Food", "Text another city whenever you like; a 10-minute voice call to another city once a day; a 10-minute video call once a week", "Once a day: 50eb (Costly). Once a week: 100eb. Once a month: 500eb (Expensive)", "Pass. Once a day, a taxi anywhere in the city. Once a week, rent a Compact Groundcar for 24 hours."],
                        ],
                    },
                },
                { p: "One payment covers all of it; anything beyond comes out of your pocket. The perks add up to more than the price on purpose: bulk buying, service contracts and class discounts. They assume you play nice: wreck the rented Compact Groundcar and they won't rent you one next month. This is Black Chrome's breakdown of the Core Lifestyles above; where Core's \"going out\" is vaguer (a good bar every weekend), use these allowances.", muted: true },
                {
                    cards: [
                        {
                            title: "Kibble",
                            blocks: [{ p: "Kelp, plankton and soy. Covers most nutritional needs; tastes like its name. Over half the city eats it at least once a day. Corps hand it to labourers and dock the pay. By the 2070s only the truly desperate eat it, and choosing a Kibble Lifestyle costs `1d6` Humanity a month. {warn|Mission Kit}" }],
                        },
                        {
                            title: "Scop {warn|Mission Kit}",
                            blocks: [{ p: "The 2070s diet: worm protein farmed in Biotechnica Flats, ground to paste and moulded, flavoured and dyed to look like meat, with algae-and-soy veg and vat cheese. Cloned fruit and lab-grown meat exist; real food is a luxury for the rich." }],
                        },
                        {
                            title: "Prepak",
                            blocks: [{ p: "Microwave or self-heating soy-and-grain meals with bits of real meat or veg. Good Prepak is restaurant fare in a bag. Common in Exec homes; in Edgerunner turf you eat it at a restaurant." }],
                        },
                        {
                            title: "Fresh food",
                            blocks: [{ p: "Rooftop gardens, city farms and Nomad-guarded herds. Still a luxury, and still worth killing over near a Continental Brands Oasis." }],
                        },
                        {
                            title: "Vendits",
                            blocks: [{ p: "Vending machines for nearly everything, 10eb to 100eb; fresh meals and live creatures cost most. Cred-card only, no cash. A Vendit counts as **Thick Steel** cover and has an Automated Turret with a Flamethrower." }],
                        },
                    ],
                },
                { h3: "Food off the shelf" },
                {
                    table: {
                        head: ["Item", "Cost"],
                        rows: [
                            ["Kibble Pack (one meal)", "10eb (Cheap)"],
                            ["MRE (self-heating meal)", "10eb (Cheap)"],
                            ["Canned, packaged or frozen goods", "10eb (Cheap)"],
                            ["Bags of grain", "20eb (Everyday)"],
                            ["Bags of Prepak", "20eb (Everyday)"],
                            ["Root vegetables", "20eb (Everyday)"],
                            ["Fresh fruit or vegetables", "50eb (Costly)"],
                            ["Live chicken or fish", "50eb (Costly)"],
                            ["Live pig", "100eb (Premium)"],
                            ["Exotic fruit or vegetables", "100eb (Premium)"],
                            ["Poor quality alcohol", "10eb (Cheap)"],
                            ["Alcohol", "20eb (Everyday)"],
                            ["Excellent quality alcohol", "100eb (Premium)"],
                            ["Koff Pops, pack of 10 (Oasis only; included in Kibble) {pill|IR2}", "10eb (Cheap)"],
                        ],
                    },
                },
                { p: "Restaurant meals and bar drinks are under [Fun and services](#services).", muted: true },
            ],
            source: "Core Rulebook pp. 328–329, 331, 338–339, 351, 377; Black Chrome p. 130 (Lifestyles in Detail); Edgerunners Mission Kit p. 29 and Edgerunner's Handbook pp. 29–30; Night City 2045 p. 14; Interface RED vol. 2 p. 37",
        },
        {
            id: "housing",
            title: "Housing",
            blocks: [
                {
                    table: {
                        head: ["Housing", "Rent / month", "Buy", "Where", "What you get"],
                        rows: [
                            ["The Street", "—", "—", "Anywhere", "Nothing. `DV15 Endurance` every night or wake fatigued. No security, heat or power; you own what you can carry."],
                            ["Your vehicle", "—", "—", "Combat Zone or Outskirts", "Needs fully enclosed glass. Room for your stuff, electricity, no water unless it's built to be lived in. Sleep fine with a bed, otherwise `DV15 Endurance` or fatigued. Little security without a Security upgrade and bulletproof windows. Security moves you on at gunpoint in Corporate, Executive and Moderate Zones."],
                            ["Cube Hotel", "500eb", "—", "Corporate, Moderate, Combat", "Windowless cell, strong lock, fold-out bed, desk and TV. Room for what you carry plus a backpack behind the bed. **More than one sleeper: everyone wakes fatigued.** Shared shower and toilet down the hall (gang turf). Car parks on the street."],
                            ["Cargo Container", "1,000eb", "15,000eb", "Suburbs, Reclaimed Perimeter, Combat", "Storage, bed, desk, electricity, fridge, microwave, sink, strong lock. Shared toilets, showers and laundry. Car on the street; in the Combat Zone it gets broken into now and then."],
                            ["Studio Apartment", "1,500eb", "25,000eb", "Corporate, Moderate, Combat", "Your own space: bed, small kitchen, private bathroom, tiny living room. Shared laundry. **1** protected parking space."],
                            ["Two-Bedroom Apartment", "2,500eb", "35,000eb", "Corporate, Moderate, Combat", "Two bedrooms, full kitchen, one bathroom, living room, laundry in unit. **2** protected spaces."],
                            ["Corporate Conapt", "Given by a Corp", "—", "Corporate", "Two bedrooms, two bathrooms, dining room, balcony, laundry in unit. Corp surveillance in every room but the bathrooms; tampering is a **50eb** fine if found (the washing machine spoils their audio). **2** protected spaces."],
                            ["Upscale Conapt", "7,500eb", "85,000eb", "Corporate, Moderate", "Two floors: two bedrooms and bathrooms plus a master suite, two living rooms, balcony. **3** protected spaces, one on the roof for an AV."],
                            ["Luxury Penthouse", "15,000eb", "150,000eb", "Corporate (rooftops)", "Three bedrooms, two bathrooms and a master suite; private roof with pool and helipad; **4** protected spaces by private lift; maid service."],
                            ["Beaverville House", "Given by a Corp", "200,000eb", "Executive Zone", "Can't be rented. Three bedrooms plus master, maid service, **4** security badges (bullet train to the Corporate Zone; country club if a member invites you). Lazarus patrols."],
                            ["Beaverville McMansion", "Given by a Corp", "500,000eb", "Executive Zone", "Three floors, four bedrooms, five bathrooms, four-car garage, helipad, gym, pool, maid service, **6** badges, preferential treatment at the country club."],
                        ],
                        num: [1, 2],
                    },
                },
                { p: "Zones are Threat Ratings: see [Districts](#districts) for which district is which.", muted: true },
                {
                    callout: "**In the 2070s {warn|Mission Kit}**: the poor live on the lower floors of megabuildings (shared bathroom, a lock on the door) or in trailer camps outside the city; middle floors have apartments with their own bathrooms, some with only wall-mounted vending machines for a kitchen. Corps subsidise flats for middle managers and small homes in Rancho Coronado for factory staff. The rich live on skyscraper top floors or in houses in Charter Hill and North Oak. The Mission Kit gives no rents, so the prices above stand. Sleeping mostly in a Cube Hotel costs `1d6` Humanity a month; a Corporate Conapt or better gains `2d6` ([start of the month](#month)).",
                },
                { h3: "Sleep" },
                {
                    cards: [
                        {
                            title: "No sleep",
                            tone: "threat",
                            blocks: [{ p: "Under 6 hours' sleep: **−2 to everything** for each day since your last full 6 hours." }],
                        },
                        {
                            title: "Fatigued",
                            tone: "threat",
                            blocks: [{ p: "Sleeping uncomfortably leaves you fatigued the next day: another **−2 to everything**." }],
                        },
                        {
                            title: "Uncomfortable means",
                            blocks: [
                                {
                                    list: [
                                        "**Crammed**: more sleepers than 1 + the number of bedrooms (people in Cryo and corpses don't count). In a Cube Hotel, more than one.",
                                        "**The street**: unless you make `DV15 Endurance`.",
                                        "**The wilderness**: unless someone makes `DV15 Wilderness Survival` for you (anyone can roll it).",
                                    ],
                                },
                            ],
                        },
                    ],
                },
                { h3: "Furnishing it" },
                {
                    table: {
                        head: ["Furniture set", "Cost", "For", "What it is"],
                        rows: [
                            ["Second-hand Special {pill|IR2}", "50eb (Costly)", "Cargo Container", "Cot, card table, crates for a dresser, a stained armchair."],
                            ["Cargo Container Chic {pill|IR2}", "100eb (Premium)", "Cargo Container", "Single bed, plastic dresser, desk and shelves, armchair. Most containers come with this; the landlord won't replace it."],
                            ["A Touch of Luxury {pill|IR2}", "500eb (Expensive)", "Cargo Container", "Nearly real furniture and some art. The local gangs notice."],
                            ["Creative Couture {pill|IR4}", "100eb per room", "Studio or Conapt", "Surplus beds, tag-sale desk, Kibble-crate shelves."],
                            ["Apartment Affability {pill|IR4}", "500eb per room", "Studio or Conapt", "Flat-pack, but every room has what it needs. Most Studios and Corporate Conapts come with this; the landlord charges if you sell it."],
                            ["Desirous Decoration {pill|IR4}", "1,000eb per room", "Studio or Conapt", "Real sofa, headboard, kitchen that doesn't spark, local original art."],
                        ],
                    },
                },
                {
                    table: {
                        head: ["Home extra", "Cost", "What it does"],
                        rows: [
                            ["Wall Art {pill|IR2}", "20eb (Everyday)", "A framed print."],
                            ["Koff Popper {pill|IR2}", "50eb (Costly)", "Thermos that brews a Koff Pop into 8 oz of something like coffee."],
                            ["Fire Safe {pill|IR2}", "100eb (Premium)", "1 ft lockbox, fireproof, Thick Steel (50 HP). Lock: `DV15 Pick Lock`. Has a carry handle."],
                            ["Hidden Compartment {pill|IR2}", "100eb (Premium)", "6×12×3 inch space in a piece of furniture. Finding it: `DV15 Conceal/Reveal Object`."],
                            ["Smart Vanity {pill|IR2}", "500eb (Expensive)", "Grooming station with a mirror that shows filters and styles live."],
                            ["Real Instant Coffee {pill|IR4}", "100eb (Premium)", "A brick of real coffee: 24 cups."],
                            ["PressureTech Shower Head {pill|IR4}", "500eb (Expensive)", "On high, 1 damage per 20 minutes to anyone unarmoured; no damage through armour, Skinweave or Subdermal Armor."],
                            ["Virtual Barbeque {pill|IR4}", "500eb (Expensive)", "A multiplayer game. Doesn't teach grilling; makes Exec friends."],
                            ["SmartOven {pill|IR4}", "1,000eb (Very Expensive)", "Cooks Kibble into something vaguely better. Refills are covered by any Lifestyle; doesn't improve it."],
                            ["Soundproofing {pill|IR4}", "1,000eb per room", "Listening through the wall is impossible without Amplified Hearing or similar. Tip the installer 20eb."],
                            ["Zhirafa AN7-3TR {pill|IR4}", "5,000eb (Luxury)", "Robot housekeeper drone (4 MOVE, 15 HP, manipulator arms ROF2 1d6) with its own 2-floor NET Architecture."],
                        ],
                    },
                },
                { h3: "Where exactly? Roll 1d10 or pick" },
                {
                    table: {
                        head: ["1d10", "Cube Hotel {pill|IR2}", "Cargo Container {pill|IR2}", "Studio Apartment {pill|IR4}", "Corporate Conapt {pill|IR4}"],
                        rows: [
                            ["1", "Orbital Air Housing Block #3 (Morro Rock)", "University Cargo Bay (South Night City)", "Converted Motel Studios (North Heywood)", "Biotechnica Habitation Sphere Alpha (University District)"],
                            ["2", "Scenic Cubes (Pacifica Playground)", "Dock Cargo Community (South Night City)", "Coronado Heights (Rancho Coronado)", "Continental Brands 'Flavors of the World' (Little Europe)"],
                            ["3", "University Cubes (University District)", "South Cargo Village (South Night City)", "Dock 14 Studios (Port of Night City)", "Danger Gal 'The Danger Zone' (Little Europe)"],
                            ["4", "Cube-A-Rama (Little Europe)", "Eagle Rock Stadium (Rancho Coronado / Heywood)", "Glenlife Perfected (The Glen)", "Militech Operatives Housing (NorCal Military Base)"],
                            ["5", "Cubeland by the Sea (Pacifica Playground)", "The Precipice (Old Japantown)", "Heywood Suites (Santo Domingo)", "Network 54 Westbrook Private Acres (New Westbrook)"],
                            ["6", "A Dilapidated Cube Hotel (edge of the Hot Zone)", "North Cargo Village (New Westbrook)", "Marina FloatHomes (Upper Marina)", "Petrochem & SovOil Joint Housing (Watson)"],
                            ["7", "Watson Central Cubelife (Watson)", "NC Ionic Semiconductor Building (Old Combat Zone)", "Parkside Living (University District)", "Rocklin Augmentics Innovation Hub (New Westbrook)"],
                            ["8", "Seafoam (The Glen)", "Old Ironworks Building (Heywood Industrial Zone)", "Playhouse (Pacifica Playground)", "Trauma Team Corporate Living Center (Watson)"],
                            ["9", "McCartney Cubes (Upper Marina)", "Bridgetown (Little China)", "Silverhand Studios (South Night City)", "Ziggurat 'The Hanging Garden' (Upper Marina)"],
                            ["10", "Unnamed Cube Hotel (Old Japantown)", "East Cargo Village (Heywood, by the Aldecaldo camp)", "South Night City Reclaimed Studio (Port of Night City)", "Zhirafa Office Park MicroVillage (Heywood Industrial Zone)"],
                        ],
                        num: [0],
                    },
                },
                { p: "Flavour, no rules: Cubeland by the Sea and Playhouse get half-price weekday entry to Playland by the Sea; the Unnamed Cube Hotel evicts with ceiling water jets. Interface RED vol. 4 places Dock 14 in South Night City in its text and in the Port in its table.", muted: true },
            ],
            source: "Core Rulebook pp. 59, 377–380; Interface RED vol. 2 \"Cargo Containers & Cube Hotels\" pp. 33–37; vol. 4 \"Corporate Conapts & Studio Apartments\" pp. 45–53; Edgerunners Mission Kit pp. 28–29, Edgerunner's Handbook p. 29",
        },
        {
            id: "services",
            title: "Fun and services",
            blocks: [
                {
                    table: {
                        head: ["Service / entertainment", "Cost"],
                        rows: [
                            ["Movie", "20eb (Everyday)"],
                            ["Braindance", "20eb (Everyday)"],
                            ["Interactive Braindance", "50eb (Costly)"],
                            ["Video Game", "50eb (Costly)"],
                            ["Live Concert / Sporting Event", "100eb (Premium)"],
                            ["Drink, Dive Bar", "10eb (Cheap)"],
                            ["Drink, Good Bar", "10eb (Cheap)"],
                            ["Drink, Excellent Bar", "20eb (Everyday)"],
                            ["Drink, Executive Bar", "50eb (Costly)"],
                            ["Restaurant Meal, Fast Food", "10eb (Cheap)"],
                            ["Restaurant Meal, Good", "20eb (Everyday)"],
                            ["Restaurant Meal, Excellent", "50eb (Costly)"],
                            ["Restaurant Meal, World Class", "500eb (Expensive)"],
                            ["Taxi", "20eb (Everyday)"],
                            ["Hotel, per night", "100eb (Premium)"],
                            ["Hotel, Luxury, per night", "500eb (Expensive)"],
                            ["Professional Services, Good, per hour", "100eb (Premium)"],
                            ["Professional Services, Excellent, per hour", "500eb (Expensive)"],
                            ["Professional Services, World Class, per job", "5,000eb (Luxury)"],
                            ["Bodysculpting (Standard)", "500eb (Expensive)"],
                            ["Bodysculpting (Exotic)", "1,000eb (Very Expensive)"],
                            ["Found Cyberware Installation (Mall)", "100eb (Premium)"],
                            ["Found Cyberware Installation (Clinic)", "500eb (Expensive)"],
                            ["Found Cyberware Installation (Hospital)", "1,000eb (Very Expensive)"],
                            ["Hospital Treatment (DV10)", "50eb (Costly)"],
                            ["Hospital Treatment (DV13)", "100eb (Premium)"],
                            ["Hospital Treatment (DV15)", "500eb (Expensive)"],
                            ["Hospital Treatment (DV17+)", "1,000eb (Very Expensive)"],
                            ["Therapy (Standard Humanity Loss)", "500eb (Expensive)"],
                            ["Therapy (Extreme Humanity Loss)", "1,000eb (Very Expensive)"],
                            ["Therapy (Addiction)", "1,000eb (Very Expensive)"],
                            ["Trauma Team (Silver), per month", "500eb (Expensive)"],
                            ["Trauma Team (Executive), per month", "1,000eb (Very Expensive)"],
                            ["3-D holographic TV set", "up to 10,000eb"],
                        ],
                    },
                },
                {
                    cards: [
                        {
                            title: "Braindance",
                            blocks: [{ p: "Chips of recorded experience: sight, sound, emotion and touch, edited for comfort. A Braindance Viewer is 1,000eb. Psychological addiction and the cost of good chips keep it from taking over." }],
                        },
                        {
                            title: "Broadcast",
                            blocks: [{ p: "TV is the bottom rung now: a few city-wide cable channels, SatFeeds and pirate stations. In Night City every channel belongs to Net54 or WNS/DMS. {pill|NC2045}" }],
                        },
                        {
                            title: "PopMedia",
                            blocks: [{ p: "Most programming: independent shows on the Data Pool from New Mediacorps, Rockers, Idols, Independents and Medias. Ziggurat's Garden is the all-you-can-eat platform; setting up your own Garden Patch is free." }],
                        },
                        {
                            title: "Body Lotto",
                            blocks: [{ p: "Nightly lottery: six numbers taken from where corpses turn up in six random districts. Winners claim at Merrill, Asukaga & Finch downtown by 10 a.m. next morning; unclaimed, the next night's pot goes up 1,000eb." }],
                        },
                    ],
                },
            ],
            source: "Core Rulebook pp. 329–331, 351, 376; Night City 2045 p. 25",
        },
        {
            id: "stickball",
            title: "Stickball {pill|IR4}",
            blocks: [
                { p: "Street sport some gangs use instead of a firefight: two teams of three with Tech-upgraded lacrosse sticks and less-than-lethal weapons, fighting over three electrified balls. Glow-painted circles: one goal per team, one neutral, a ball in each. **Win by holding all three balls in your circle.** Played as combat, starting with Initiative." },
                {
                    cards: [
                        {
                            title: "The only rules",
                            blocks: [
                                {
                                    list: [
                                        "No motorised vehicles. Skates, skateboards and less-than-lethal cyberware (Skate Feet) are fine.",
                                        "Three a side; no replacing anyone knocked out.",
                                        "Nobody off the field interferes, except to carry the injured off. Play doesn't stop.",
                                        "Only Stickball Sanctioned Rubber Ammunition.",
                                        "Nothing that can cause a Critical Injury or drop someone below 1 HP.",
                                    ],
                                },
                            ],
                        },
                        {
                            title: "Game Actions",
                            blocks: [
                                {
                                    list: [
                                        "**Pick Up** (half a ROF2 Attack): lock a ball within 2 m/yds into your Stick or a free hand.",
                                        "**Guarding** (half a ROF2 Attack, Stick in hand): contested `Athletics` against someone within 2 m/yds. Win and you shadow them (up to double your MOVE) till your next Turn, matching any Trick's DV to keep up. Guarded players take −2 to pass, steal or be passed to.",
                                        "**Passing/Shooting** (half a ROF2 Attack): `Athletics` against a DV by distance (16 / 15 / 15 / 17 / 20 / 22 / 25 from 0–6 to 201–400 m/yds); by hand 24 m/yds at most. Miss and the GM drops it in that range band.",
                                        "**Stealing** (an Action, Stick in hand): ROF1 Attack with any weapon vs the target's `Athletics`, within 2 m/yds. Win: take one of their balls. Or Grab it barehanded.",
                                    ],
                                },
                            ],
                        },
                        {
                            title: "Bare hands",
                            tone: "threat",
                            blocks: [{ p: "Touching a ball without a Stick: **3d6 straight to HP** (stops at Unconscious, 1 HP), again at the start of each Turn you hold it." }],
                        },
                        {
                            title: "Challenges",
                            blocks: [{ p: "Either side of a **Facedown** can call a match (the loser instead of Backing Down's −2). Violence before the match is cowardly. Losing, refusing or not showing: **−1 Reputation** each. The winner can escalate with a condition (no armour, home turf, 100eb, shaved heads…): −2 Reputation for losing that one. [Facedown](/reference/general#social)" }],
                        },
                    ],
                },
                { p: "Gear: Stickball Stick 100eb (Light Melee, can't conceal, no Criticals, can't drop anyone below 1 HP; +1d6 damage per ball it carries, max 3d6). Sanctioned Rubber Ammunition 10eb for 10.", muted: true },
            ],
            source: "Interface RED vol. 4 \"Stickball\" pp. 31–34",
        },
        {
            id: "comms",
            title: "Staying in touch and getting the word",
            blocks: [
                {
                    cards: [
                        {
                            title: "Agent (100eb)",
                            blocks: [{ p: "Your phone, secretary, memory and shopper: calls, messages, screamsheets, Data Pool searches and maps, appliance and clothing orders. Linked to a Biomonitor it calls Trauma Team when you're hurt. Agency is included in every Lifestyle." }],
                        },
                        {
                            title: "Burners",
                            blocks: [{ p: "Old flip phones are cheap and easy to dump if you're worried about traces. A Disposable Cell Phone is 50eb." }],
                        },
                        {
                            title: "Data Term",
                            blocks: [{ p: "Armoured street-corner terminal: maps, news, phone numbers, events, shopping, and a jack into the Data Pool. About **10eb a minute**. Run by Ziggurat or a local screamsheet's subsidiary." }],
                        },
                        {
                            title: "Screamsheets",
                            blocks: [{ p: "Printed on the spot by a newsbox, or sent to your Agent. Core: **0.1eb a page**; updated 6 a.m., noon, 5 p.m. and 10 p.m. Night City 2045 has a Data Term print one at **1eb a page**. The big two: Night City Today News (breaking news) and The Augmented Optic (bloggy)." }],
                        },
                        {
                            title: "The Data Pool",
                            blocks: [{ p: "Each city's LAN, mostly built by Ziggurat; you need an account. Strictly, the CitiNet is the wires and the Data Pool what's on it. Night City's is the fastest in North America, and drops out often. {warn|Mission Kit} By the 2070s Netwatch runs the CitiNets and throttles them: the open Data Pool is gone, netsites are dry text and images. Calls and email inside Night City are free on your plan; outside costs a small fortune ([Night City now](#nightcity2070s))." }],
                        },
                        {
                            title: "911",
                            blocks: [{ p: "An automated SAAI takes your SIN, location and emergency, then passes it on. Medical calls go to REO Meatwagon (Trauma Team clients call their own). Roughly 70% accurate, not Ziggurat's claimed 97%. {pill|NC2045} {warn|Mission Kit} Now: the privatised NCPD charges **5eb a minute** for a 911 call ([Night City now](#nightcity2070s))." }],
                        },
                    ],
                },
                { h3: "Night City radio {pill|NC2045}" },
                { p: "The 2045 dial. The Mission Kit says at least 14 stations broadcast in the 2070s and names only Morro Rock Radio, still on 107.3. {warn|Mission Kit}", muted: true },
                {
                    table: {
                        head: ["FM", "Station", "Plays"],
                        rows: [
                            ["87.9", "Net54", "Corporate synth-pop, Net54 news"],
                            ["88.9", "Nomad Presents Radio", "News, culture, information"],
                            ["91.9", "Royal Blue Media", "Classic jazz"],
                            ["92.9", "Night FM", "Electronica and dance"],
                            ["94.4", "NCU Radio", "Local bands, experimental"],
                            ["96.1", "Fever Dream", "Reckoner sermons, melodic techno"],
                            ["98.6", "Shiv FM", "Pop-techno, live DJ parties"],
                            ["100.3", "G3 Gun-Gal", "Anime soundtracks and talk"],
                            ["100.8", "WNS", "Corporate pop, WNS news"],
                            ["101.1", "Killzone", "Hard rock, rare singles, imports"],
                            ["101.9", "The Dirge", "Hip hop, Zoner speeches"],
                            ["104.3", "Sangre y arena", "Spanish-language; Rancho Coronado tips"],
                            ["106.2", "KCP2", "Chromatic rock"],
                            ["107.3", "Morro Rock Radio", "Classic American rock, Neo-African pop"],
                            ["108.0", "Counting Station", "Voices counting. Nobody can find it."],
                        ],
                        num: [0],
                    },
                },
                { p: "Plus microstations a few blocks wide and pirate stations, some of which hijack big broadcasters until the mercs arrive.", muted: true },
            ],
            source: "Core Rulebook pp. 319–321, 326–327, 351; Night City 2045 pp. 23, 25–26",
        },
        {
            id: "fashion",
            title: "Fashion",
            blocks: [
                { p: "Each style prices its pieces separately: bottoms, top, jacket, footwear, jewellery, mirrorshades, glasses, contacts, hat. Full price list on [Gear](/reference/gear)." },
                {
                    table: {
                        head: ["Style", "Says", "A piece costs"],
                        rows: [
                            ["Bag Lady Chic", "Homeless, ragged, vagrant", "10–20eb"],
                            ["Gang Colors", "Dangerous, violent, rebellious", "10–50eb"],
                            ["Generic Chic", "Standard, colourful, modular", "10–50eb"],
                            ["Bohemian", "Folksy, retro, free-spirited", "10–100eb"],
                            ["Leisurewear", "Comfort, agility, athleticism", "20–100eb"],
                            ["Nomad Leathers", "Western, rugged, tribal", "20–100eb"],
                            ["Asia Pop", "Bright, costume-like, youthful", "20–100eb"],
                            ["Urban Flash", "Flashy, technological, streetwear", "20–100eb"],
                            ["Businesswear", "Leadership, presence, authority", "50–500eb; jewellery 5,000eb"],
                            ["High Fashion", "Exclusive, designer, couture", "500–5,000eb; jewellery 50,000eb"],
                        ],
                    },
                },
                { p: "Complete Package characters get an extra 800eb for Fashion and Fashionware at creation; what's unspent is lost.", muted: true },
            ],
            source: "Core Rulebook pp. 105, 328, 356",
        },
        {
            id: "economy",
            title: "The street economy",
            blocks: [
                { p: "The **eurobuck** (eb) is the EU's currency and the standard everything else is pegged to; cred chips and digital accounts are counted in it too. It isn't post-holocaust, it's scarcity: millions of tons of good stuff sit in lost cargo containers, and you need a Fixer to find it." },
                {
                    table: {
                        head: ["Price category", "Market price"],
                        rows: [
                            ["Cheap", "10eb"],
                            ["Everyday", "20eb"],
                            ["Costly", "50eb"],
                            ["Premium", "100eb"],
                            ["Expensive", "500eb"],
                            ["Very Expensive", "1,000eb"],
                            ["Luxury", "5,000eb"],
                            ["Super Luxury", "10,000eb and up"],
                        ],
                        num: [1],
                    },
                },
                {
                    cards: [
                        {
                            title: "Buying",
                            blocks: [{ p: "Without a Fixer or a Night Market you can buy off the shelf up to **Premium (100eb)**. Beyond that, find a Fixer (`Streetwise`, DV15 for a 500eb item up to DV24 for 10,000eb+ {pill|BC}) or pay the manufacturer **double** {warn|Mission Kit}. Only a Fixer gets things cheaper. Who can source what: [Fixer](/reference/fixer#sourcing)." }],
                        },
                        {
                            title: "Commission a Tech {pill|BC}",
                            blocks: [{ p: "Skip the Fixer and have a Tech build it with Maker. You supply the materials, it takes time and can fail, and you'll likely owe a favour; but the relationship is yours, not the Fixer's. [Tech](/reference/tech)" }],
                        },
                        {
                            title: "Selling {pill|FAQ}",
                            blocks: [{ p: "Working gear sells for its listed price. Selling straight to a Fixer: `COOL + Trading + Operator + 1d10` each side; you win, you get full price; they win, 10–20% less (by their Rank). Or sell on consignment and pay their time (a Rank 4 Fixer is Professional Services, Good: 100eb an hour)." }],
                        },
                        {
                            title: "Barter {pill|FAQ}",
                            tone: "ok",
                            blocks: [{ p: "Trade loot for gear at a Night Market stall at full value, and nobody takes a cut: two 500eb Shotguns for a 1,000eb Excellent Cyberdeck." }],
                        },
                        {
                            title: "Night Markets",
                            blocks: [{ p: "Pop-up markets on trailers and containers wherever a shipment lands; finding one takes connections or a Fixer. Each sells two kinds of goods out of six (food and drugs, electronics, weapons and armour, cyberware, fashion, survival gear). Cyberware bought there gets a free install from the seller's ripperdoc. [Night Markets](/reference/fixer#nightmarket)" }],
                        },
                        {
                            title: "Shops",
                            blocks: [{ p: "Day to day: Vendits, all-night bodegas, Oasis (Continental Brands) and Hundred Under Haven (Petrochem). Rich? You'll be invited to a Midnight Market. {pill|NC2045} {warn|Mission Kit} Now also chain stores (All Foods, Kiroshi outlets), dataterm orders with delivery, and the black markets of Kabuki and Dogtown." }],
                        },
                        {
                            title: "Banks {pill|NC2045}",
                            blocks: [{ p: "Legal and posh: 1st Night City or EuroBank. Legal: small banks that lend under 50,000eb. Not legal: payday lenders and loan sharks." }],
                        },
                    ],
                },
            ],
            source: "Core Rulebook pp. 333–338, 381, 385; FAQ v1.3 pp. 6–7; Night City 2045 pp. 23–25; Black Chrome pp. 125–129; Edgerunners Mission Kit p. 26",
        },
        {
            id: "shopping",
            title: "Where to shop {pill|BC}",
            blocks: [
                { p: "Under 100eb (Premium) you don't need a Fixer: there are shops, even in the Time of the Red. Supply chains can't carry big chains, but these get by." },
                {
                    table: {
                        head: ["Place", "What it is"],
                        rows: [
                            ["Oasis", "Continental Brands' convenience supermarkets, aiming to be the only source of food and daily essentials. Only Continental Brands and allied Corp products (Militech Urban Avenger ammo, SovOil toothbrushes), but one Oasis covers almost any daily need."],
                            ["Hundred Under Haven", "The \"Euro Shop\": a small Petrochem chain across the Pacifica Confederation and Texas Free State. Ever-changing cheap plastic stock, everything under 100eb."],
                            ["Great River", "Ziggurat's pilot program: order and pay over the CitiNet, a Transporter drone delivers within the hour. Only reaches parts of the rebuilding urban centres."],
                            ["Bodegas", "Locally owned corner markets smaller than a Corp's living room, with a random, changing mix of food and goods, often Nomad-imported brands. The alternative to Oasis."],
                            ["Vendits", "Flamethrower-protected vending machines. Plazas of them make mini-malls in nicer areas; one or two run by local powers in rough ones. Venditmobiles tour the neighbourhoods playing chiptune."],
                            ["Day Markets", "The flip side of Night Markets: stable community bazaars of stalls and blankets selling what Oasis doesn't bother with, from second-hand music chips to recycled-plastic blankets."],
                            ["Pop-ups", "Corps, factories or Fixers rent empty shopfronts to dump surplus for a few days, then vanish. Militech Urban Avenger ammo stores in Watson, Everest VentureWare survival huts in Santo Domingo, Nu-Tek's Ghostglobe Halloween in Little Europe."],
                        ],
                    },
                },
                { p: "Above 100eb you need a Fixer, a Tech, a Night Market or the manufacturer's double price: see [the street economy](#economy). The ready-made Night Markets are on [Fixer](/reference/fixer#markets).", muted: true },
            ],
            source: "Black Chrome p. 156 (Other Places to Get Stuff)",
        },
        {
            id: "hustle",
            title: "Making a living",
            blocks: [
                { p: "Edgerunners make money three ways: **Jobs**, **the Hustle**, and **buying and selling**. Jobs are the real money." },
                {
                    table: {
                        head: ["Job", "Resistance", "Pay per person"],
                        rows: [
                            ["Easy", "Armed resistance not expected. But you never know. (Protect a VIP from a possible threat.)", "500eb"],
                            ["Typical", "Expected, but you can prepare for it. (Guards change every four hours; steal the diamond.)", "1,000eb"],
                            ["Dangerous", "Overwhelming. Without heavy preparation, you die. (Blow up a military armoury and get out.)", "2,000eb"],
                        ],
                        num: [2],
                    },
                },
                { p: "Best-case guideline, after fencing the take and splitting it. Roughly, the pay matches the danger you signed up for.", muted: true },
                { h3: "The Hustle" },
                { p: "With a **full seven days free**, roll `1d6` on your Role's table. Pay by Role Ability Rank 1–4:" },
                {
                    table: {
                        head: ["Role", "1", "2", "3", "4", "5", "6"],
                        rows: [
                            ["Rockerboy", "200", "0", "300", "300", "300", "200"],
                            ["Solo", "100", "200", "200", "100", "0", "100"],
                            ["Netrunner", "100", "200", "0", "200", "200", "200"],
                            ["Tech", "0", "100", "200", "100", "100", "100"],
                            ["Medtech", "100", "200", "100", "0", "200", "100"],
                            ["Media", "300", "200", "200", "200", "0", "300"],
                            ["Lawman", "100", "200", "0", "100", "200", "200"],
                            ["Exec", "300", "0", "200", "300", "300", "200"],
                            ["Fixer", "200", "200", "200", "0", "200", "300"],
                            ["Nomad", "100", "100", "100", "200", "100", "0"],
                        ],
                        num: [1, 2, 3, 4, 5, 6],
                    },
                },
                {
                    table: {
                        head: ["Rank 1–4", "Rank 5–7", "Rank 8–10"],
                        rows: [
                            ["0eb", "100eb", "300eb"],
                            ["100eb", "200eb", "500eb"],
                            ["200eb", "300eb", "600eb"],
                            ["300eb", "500eb", "800eb"],
                        ],
                        num: [0, 1, 2],
                    },
                },
                { p: "What happened that week is on the role pages: [Rockerboy](/reference/rockerboy#gigs), [Tech](/reference/tech#hustle), [Medtech](/reference/medtech#money), [Media](/reference/media#hustle), [Exec](/reference/exec#hustle), [Fixer](/reference/fixer#hustle).", muted: true },
            ],
            source: "Core Rulebook pp. 381–385",
        },
        {
            id: "ip",
            title: "Getting better: Improvement Points",
            blocks: [
                { h3: "Spending I.P." },
                { p: "{good|Table rule} Buy a Skill or Rank straight up to any Level: you pay **that Level's cost alone**, whatever it is now. Rank 10 costs 600 from Rank 4 or Rank 9." },
                { p: "Core rule, for comparison: pay for the **next** Level or Rank. You can't skip any, and you should spend some time at the new one before the next." },
                {
                    table: {
                        head: ["Raising to", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"],
                        rows: [
                            ["Skill", "20", "40", "60", "80", "100", "120", "140", "160", "180", "200"],
                            ["Skill (×2)", "40", "80", "120", "160", "200", "240", "280", "320", "360", "400"],
                            ["Role Ability", "60", "120", "180", "240", "300", "360", "420", "480", "540", "600"],
                        ],
                        num: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
                    },
                },
                {
                    cards: [
                        {
                            title: "New Skills",
                            blocks: [{ p: "Start one at Level 1: 20 I.P. (40 for a ×2 Skill). Same table." }],
                        },
                        {
                            title: "STATs",
                            tone: "note",
                            blocks: [{ p: "The Core Rulebook has no I.P. cost for STATs, and no Interface RED article adds one." }],
                        },
                        {
                            title: "A second Role",
                            blocks: [{ p: "Once your Role Ability is Rank 4+, buy Rank 1 of another Role's Ability (60 I.P.). You keep and can still raise the old one, but the Street sees you as the new Role. No third Role until the new one reaches Rank 4." }],
                        },
                    ],
                },
                { h3: "Earning I.P." },
                { p: "After every session the GM awards it. **Mission finished** (won or lost): everyone gets the **Group** amount. **Not finished**: by your **primary or secondary playstyle**. Either way, a standout moment in another playstyle can earn more." },
                {
                    table: {
                        head: ["I.P.", "Group", "You, in your playstyle"],
                        rows: [
                            ["10", "Didn't succeed, but tried valiantly.", "Did it often, even if not to great effect."],
                            ["20", "Barely accomplished the mission.", "Often and effectively."],
                            ["30", "Most goals, everyone taking part.", "Frequent and effective."],
                            ["40", "Most goals well, with strong cooperation.", "Something out of the ordinary."],
                            ["50", "Most goals extremely well, a few stellar moments.", "Very effective or clever: beat several foes in unusual ways, or uncovered an important person, place, clue or thing."],
                            ["60", "Strong success: all goals, several stellar moments.", "Critical to your own Character this session (beat a major foe or nemesis single-handed; changed your outcome)."],
                            ["70", "Resounding success: all goals and several side goals; strong teamwork.", "Critical to the whole party this session."],
                            ["80", "Legendary: all goals and all side goals; exceptional teamwork.", "Something really incredible (hole-in-one shot, saved the party, a heroic speech)."],
                        ],
                        num: [0],
                    },
                },
                {
                    table: {
                        head: ["Playstyle", "Likes"],
                        rows: [
                            ["Warrior", "Tests of skill against enemies; the best fighter and the best weapons."],
                            ["Socializer", "The group and the game: jokes, stories, quote lists, supporting the party in and out of play."],
                            ["Explorer", "New places and people, alliances, lore, non-combat puzzles and mysteries."],
                            ["Roleplayer", "Playing the Character true: backgrounds, pictures, diaries, accents, acted-out scenes."],
                        ],
                    },
                },
                { p: "After character creation, pick the 5 things you care about most from the Core Rulebook's quiz (p. 409): the playstyle with the most is your primary, the next your secondary.", muted: true },
            ],
            source: "Core Rulebook pp. 143, 408–411",
        },
        {
            id: "nightcity2070s",
            title: "Night City in the 2070s {warn|Mission Kit}",
            blocks: [
                { callout: "**The campaign is set in the 2070s.** This is Night City as it is now. The Night City 2045 sections below are background: use them where the Mission Kit is silent (prices, papers, licences, travel times, the courts), and this section wherever they disagree." },
                { p: "After the Unification War NUSA troops reached the outskirts in 2070; councilman Lucius Rhyne called in Arasaka, whose supercarrier in Coronado Bay sent them home. Under the **Arvin Accord** Night City is an **international free city**, part of neither North California nor the NUSA. **Mayor Lucius Rhyne** runs it, Arasaka dominates its politics and is its largest employer, and the megacorps bought their seats on the City Council. The Mission Kit sets lore, not prices: the costs elsewhere on this page still apply unless noted." },
                {
                    table: {
                        head: ["District", "Subdistrict", "What it's like", "Worth knowing"],
                        rows: [
                            ["City Center", "Corporate Plaza", "Megacorp regional HQs (Arasaka, Biotechnica, Kang Tao, Militech, Petrochem). Few places are more secure: NCPD and Corp guards everywhere.", "The View: luxury mall. Arasaka Memorial under Arasaka Tower."],
                            ["City Center", "Downtown", "Two worlds: gleaming avenues, dark alleys where rich and poor mix.", "Electric Orgasm: unlisted bar where edgerunners plan gigs. 7th Hell club. Jinguji clothing. N54 and Night Corp HQs."],
                            ["Heywood", "The Glen", "Seat of city government; tidy round Reconciliation Park, shabby at the edges. NCPD protects the government first.", "City Hall. El Coyote Cojo (Valentinos bar). Embers (exec club). Time Machine music store."],
                            ["Heywood", "Vista del Rey", "Heywood's poorest, Valentinos turf, gangs nibbling at the edges.", "Delamain HQ (the AI-run cab company). Mercado Sonora market by Megabuilding H5."],
                            ["Heywood", "Wellsprings", "Safe middle-class housing by the City Center; old and shabby further out.", "Bulwark shopping centre. The defunct water treatment plant is a quiet meeting spot."],
                            ["Pacifica", "Coastview and West Wind", "**Combat zone.** The half-built resort the city abandoned; the Council cut water, power and CitiNet. The Voodoo Boys run it as a de facto government.", "Batty's Hotel: Voodoo Boys base with a local market. Grand Imperial Mall (unfinished). Pacifica Serenity Bible Church (Haitian community)."],
                            ["Pacifica", "Dogtown", "**Combat zone** held by Colonel Kurt Hansen's BARGHEST militia. The black-market heart of the West Coast: anything, if you'll pay.", "EBM Petrochem Stadium: the black market, powered by a crashed aerozep's fission engine. Black Sapphire tower and its elite club. Heavy Hearts."],
                            ["Santo Domingo", "Arroyo", "Automated factories under constant retooling; tight Corp security.", "Dewdrop Inn: low-rent motel to lie low, unless 6th Street is after you. Night City Prison. Red Dirt bar."],
                            ["Santo Domingo", "Rancho Coronado", "Corp-built suburb for Arroyo's workers, slowly crumbling.", "A real public high school. Psychiatric Health centre (cyberpsychosis). Tripple Xtreme gym and fight pit (Animals)."],
                            ["Watson", "Arasaka Waterfront", "Arasaka's main western port, locked down. Not Arasaka, not getting in.", "Konpeki Plaza: the city's most exclusive hotel."],
                            ["Watson", "Kabuki", "Chinese-diaspora bazaar almost as illicit as Dogtown: buy anything but safety.", "Kabuki Roundabout stalls (brands cheap). Ho-Oh (Tyger Claws casino). Lizzie's Bar (Mox BD club). No-Tell Motel (automated)."],
                            ["Watson", "Little China", "The first megabuildings; condos beside brothels and gambling dens.", "**The Afterlife**: Rogue's edgerunner bar, prove yourself to get in. Night City Medical Center (Trauma Team). Urmland Street: clothes, flashy cyberware. Tom's Diner. Riot."],
                            ["Watson", "Northside Industrial", "Dead Co-Prosperity Sphere factories, now gang hideouts and warehouses.", "Maelstrom's All Foods factory. Totentanz (any gang welcome under Maelstrom's rules)."],
                            ["Westbrook", "Charter Hill", "Clean, safe and lower-upper class: proof you've climbed out.", "Kiroshi campus. Dynalar HQ. Red Queen's Race (invite-only BD club)."],
                            ["Westbrook", "Japantown", "Entertainment hub; the Tyger Claws take a cut of every eddie.", "Cherry Blossom market (goods found nowhere else). Jig-Jig Street. Clouds. Dark Matter."],
                            ["Westbrook", "North Oak", "Estates of the super-rich, private security that shoots first. No invite, no entry.", "Columbarium. Chram Denya Jinja shrine. North Oak Casino and Country Club (AV only)."],
                        ],
                    },
                },
                {
                    cards: [
                        {
                            title: "Getting stuff",
                            blocks: [{ p: "With the eddies, just buy it: chain stores (All Foods, a Kiroshi outlet), or remote order from a dataterm if you'll pay delivery. Scarce or illegal? A Fixer, or the black markets of **Kabuki** or **Dogtown**. Beyond your reach, the manufacturer sells at double ([Fixer](/reference/fixer#sourcing))." }],
                        },
                        {
                            title: "Getting around",
                            blocks: [{ p: "Walking is still the commonest way. **NCART** is cheap and reliable; Night Corp bought it in 2068 after poison-gas attacks on the subway. Driving through your Personal Link is possible but the NCPD frowns on it. Taxis: **Combat Cab** or **Delamain** (run by an AI). AVs are for the rich. The Mission Kit gives no fares or times: use the 2045 ones in [Night City 2045](#nightcity)." }],
                        },
                        {
                            title: "Staying in touch",
                            blocks: [{ p: "Your Neuroport has a holophone: calls with a reconstructed face in your HUD, and texts. Handheld holophones serve as second lines or burners. Calls and email **inside Night City are free** on your plan; outside goes by satellite and costs a small fortune (Netwatch probably reads your mail). Public dataterms charge by the minute. Letters need a private courier: a few eddies for a street kid, a few hundred for an armed, reputable one." }],
                        },
                        {
                            title: "News and fun",
                            blocks: [{ p: "N54 and WNS own broadcast and cable and sell packaged news to almost everyone else. Netwatch throttles the CitiNets, so netsites are dry text. At least 14 radio stations (Morro Rock Radio, 107.3), pirate stations, clubs, casinos and BDs (90% porn). XBDs are illegal black-market braindances with limiters off." }],
                        },
                        {
                            title: "The NCPD",
                            tone: "threat",
                            blocks: [{ p: "Privatised under a non-cop CEO: half the force fired, patrols cut, tickets over solving crimes. **911 costs 5eb a minute**, and investigations run on \"donations\". Still armed like a small army, and **MaxTac** (anti-cyberpsycho) now answers calls well outside its brief." }],
                        },
                        {
                            title: "REO Meatwagon",
                            tone: "threat",
                            blocks: [{ p: "The city's cut-rate ambulance contractor for everyone Trauma Team won't touch: old ambulances, half the patients dead before the hospital, rumoured links to scavs." }],
                        },
                    ],
                },
                { p: "What changed since 2045: the city is no longer a free port inside the Free State of NorCal; 911 is no longer a free automated service; the NCPD went private; districts moved or were renamed (today's Heywood stands on the old South Night City, the nuked Corporate Center is now the Corporate Plaza, Pacifica's resort became two combat zones, the old Executive Zone and New Westbrook became Westbrook). The 2045 districts and their Security and Utility Codes are in [Districts and codes, 2045](#districts).", muted: true },
            ],
            source: "Edgerunners Mission Kit, Edgerunner's Handbook pp. 15–23 (Night City, the districts, Pacifica), p. 28 (NCPD, REO Meatwagon), pp. 29–32 (Everyday Life)",
        },
        {
            id: "nightcity",
            title: "Night City 2045 {pill|NC2045}",
            blocks: [
                { p: "**2045 background**: still useful where the Mission Kit is silent. Where they disagree, the 2070s is how it is now: [Night City now](#nightcity2070s).", muted: true },
                { p: "About three million people, no real census. A third live month to month in two metres of rented space. In 2045, an independent free port at the south end of the Free State of Northern California, part of the Pacifica Confederation: looser corporate law, **no income tax** (the city lives on licences, property taxes, corporate contributions and fees). Four regions: the Island, Northside, the Mainland and Southside. {warn|Mission Kit} Now an international free city under the Arvin Accord, part of neither NorCal nor the NUSA, with a different district map: [Night City now](#nightcity2070s)." },
                { h3: "Papers" },
                {
                    table: {
                        head: ["Thing", "Cost", "How"],
                        rows: [
                            ["SIN (citizenship)", "100eb", "At City Hall with a pre-4th Corp War SIN card or a notarized letter from a NorCal citizen; biometrics recorded. Needed for a legal job, licences, registering property, guns or vehicles, voting, suing, legal contracts. Anyone arraigned without one gets one on their bill."],
                            ["CIN", "—", "Corporate ID with your employment record. If the Corp sits on the City Council it works as a SIN in NorCal."],
                            ["Nomad Temporary ID", "—", "AllNations Construction, Aldecaldo Camp: name and fingerprint, wiped after a month. Comes with diplomatic plates; hand both back when you leave."],
                            ["ID Scanner", "500eb + 100eb a year", "From City Hall when in stock; useless without the NorCal Identity Database subscription."],
                            ["Driver's / small boat licence", "100eb", "DMV, with a SIN, age 16+. No test. Other Pacifica Confederation licences count."],
                            ["Temporary licence (foreigner)", "50eb", "One month, with a passport: consulate, DMV or some hotel desks."],
                            ["Pilot's licence (air or large boat)", "500eb", "DMV, with a SIN, after a `DV17 Pilot Air Vehicle` or `Pilot Sea Vehicle` practical exam."],
                            ["Plates: land vehicle or small boat", "100eb", "Register within 30 days of buying. Visitors' one-month tag: 50eb."],
                            ["Plates: air vehicle or large boat", "500eb", "As above. Visitors' one-month tag: 100eb."],
                        ],
                    },
                },
                { h3: "Getting here" },
                {
                    table: {
                        head: ["Way", "Cost", "Notes"],
                        rows: [
                            ["Nomad caravan", "100–500eb", "From the Aldecaldo and Jodes camps several times a week. 100eb with your own vehicle and supplies, 500eb if they feed and carry you. Cheaper if you work."],
                            ["Jackson Plains Regional Airport", "500eb / 1,000eb", "Economy / first class to LA, Portland, Seattle, Vancouver. Charters, orbital included, from 5,000eb."],
                            ["Sky Queen aerozeps", "100eb / 500eb per stop", "Steerage / first class. Milwaukee (to Washington D.C.) and Omaha (Vancouver to Mexico City), monthly, about 30 days round trip."],
                            ["Snake Nation trains", "20eb / 50eb per stop", "Bench / sleeper. About four days end to end."],
                            ["Thelas ferry", "20eb / 50eb per stop", "Cot / cabin, Anchorage to Acapulco, about 10 days. Across the Pacific: a berth, about 500eb."],
                            ["Driving", "—", "Highway 101 and Interstate 9. NorCal Marshals patrol, but Raffen Shiv and bandits still hit them."],
                        ],
                    },
                },
                { h3: "Getting around" },
                {
                    table: {
                        head: ["Travel time per district", "Security Code 6+", "4–5", "3 or lower"],
                        rows: [
                            ["Driving", "15 min", "20 min", "30 min"],
                            ["AV or gyro", "8 min", "10 min", "15 min"],
                            ["Walking", "45 min", "60 min", "90 min"],
                            ["NCART", "20 min", "30 min", "40 min"],
                            ["Corporate monorail", "10 min", "10 min", "10 min"],
                        ],
                        num: [1, 2, 3],
                    },
                },
                { p: "AV and gyro: half the driving time, rounded up. Walking: triple it.", muted: true },
                {
                    cards: [
                        {
                            title: "NCART",
                            blocks: [{ p: "Subway and buses, rerouted daily by floods (get the app). **1eb a stop** or **20eb a month**; a Lifestyle of Kibble or better includes a free monthly pass. Some cars seal and fill with sleep gas when a gunshot is detected or the driver hits the panic button. (Core: lev trains 1eb per station.) {warn|Mission Kit} Now owned by Night Corp (since 2068, after poison-gas attacks on the subway), cheap and reliable; the fares above still stand." }],
                        },
                        {
                            title: "Corporate monorail",
                            blocks: [{ p: "Exec Zone to certain Corp HQs, for well-paid employees (Exec Rank 4+). CIN and biometrics; Lazarus guards it. Can't be bought." }],
                        },
                        {
                            title: "Checkpoints",
                            blocks: [{ p: "At district borders. Official ones pass legal traffic in minutes (a few eb speeds it up). Gang ones, mostly in combat zones: **10–20eb per wheel**." }],
                        },
                        {
                            title: "Parking",
                            blocks: [{ p: "Kerbside in Security Code 6+ districts: 5eb an hour. Often free elsewhere, at your risk. Lot or garage: 10eb an hour, 50eb a day. AV pad: 20eb an hour, 100eb a day." }],
                        },
                        {
                            title: "Towed",
                            tone: "threat",
                            blocks: [{ p: "Impound behind the Hall of Justice: fines plus **500eb** to get it back (the book labels it Premium). Not paid in 48 hours: the NCPD strips or sells it." }],
                        },
                    ],
                },
                {
                    table: {
                        head: ["Taxi", "Where", "Arrives in", "Cost"],
                        rows: [
                            ["Combat Cab and Delamain {warn|Mission Kit}", "The taxis the Mission Kit names; Delamain is run by an AI (HQ in Vista del Rey)", "—", "No fares given: use the 2045 fares below (Combat Cabb's for Combat Cab)"],
                            ["Red Cab", "Security Code 6+ districts only; ground and AV", "5 min", "5eb per district (min 10eb); by air 20eb per district (min 50eb); airport 50eb"],
                            ["Combat Cabb", "Anywhere in the city, combat zones too, and 10 miles out; armed and armoured", "10 min", "20eb per district; 100eb outside the city"],
                            ["Aerocab", "AV only, landing pads in Security Code 5+ districts", "5 min", "50eb per district (min 100eb); airport 100eb"],
                            ["Tyger Cab", "Kabuki, Watson, Old Japantown (Tyger Claws)", "10 min", "10eb per district; Kabuki–New Westbrook shuttle 20eb"],
                            ["Pedicab", "Within one district", "20 min (or flag one)", "20eb a trip"],
                            ["Water taxi", "Del Coronado Bay, Morro Canal, San Morro Bay", "10 min", "20eb a trip"],
                        ],
                    },
                },
                { h3: "Services" },
                {
                    list: [
                        "**Medical**: the rich at Trauma Team Tower, Kosmos or City Medical; with money, Crisis Medical or Hiroto Miyamoto Memorial; everyone else, a ripperdoc. {warn|Mission Kit} Now: Trauma Team's Night City Medical Center in Little China, REO Meatwagon for everyone else ([Night City now](#nightcity2070s)).",
                        "**Utilities**: blackouts are common; water and sewer always under repair. Rubbish collection daily in the Exec Zone, weekly in places like Charter Hill, Kabuki and Little Europe, monthly in the better combat zones, otherwise haul it yourself.",
                        "**Schools**: public ones only in the NorCal Military Base, Old Combat Zone, Reclamation Zone and Santo Domingo; elsewhere private academies or braindance home learning. Night City University and Watson Community College (Megabuilding H10).",
                    ],
                },
            ],
            source: "Night City 2045 pp. 14–26; Core Rulebook p. 325",
        },
        {
            id: "law",
            title: "The law, 2045 {pill|NC2045}",
            blocks: [
                { p: "**2045 background**: still useful where the Mission Kit is silent. Where they disagree, the 2070s is how it is now: [Night City now](#nightcity2070s).", muted: true },
                {
                    cards: [
                        {
                            title: "Cops",
                            blocks: [{ p: "The NCPD can go almost anywhere; City Managers also deputize private firms. Private cops can hold you **5 days** before handing you over, and many take a 'fine' instead. The NorCal Military Base is COG Military Police territory under military law. {warn|Mission Kit} Now the NCPD is private: half the force fired, tickets before solving crimes, investigations paid by donations, and MaxTac answering calls outside its brief ([Night City now](#nightcity2070s))." }],
                        },
                        {
                            title: "Weapons",
                            blocks: [{ p: "Only citizens may carry (visitors with credentials who check in with the NCPD get leeway). Non-automatic handguns, rifles and shotguns: no licence, no registration. **Automatic weapons, sniper rifles, heavy weapons**: licence 500eb a year plus 100eb registration each. **Grenades and explosives**: demolitions licence, 1,000eb a year. Melee weapons: no laws. Businesses can refuse you." }],
                        },
                        {
                            title: "Drugs and XBDs",
                            blocks: [{ p: "Most drugs are legal. Not combat drugs: Berserker, Black Lace, Prime Time, anything that causes Humanity Loss. XBDs (limiters lowered or removed) are illegal. Selling drugs, BDs, sex or gambling needs a city licence. Drinking and drug age: 19." }],
                        },
                        {
                            title: "Court",
                            blocks: [
                                {
                                    steps: [
                                        "Arrested; no rights read. Fee-only crimes just get a court date.",
                                        "Arraignment 3–5 days later. Bail, if any, is high and due then.",
                                        "Trial about a month later before **The Judge** (an AI, Netrunner 10): one hour to three days. No public defenders, no insanity plea, guilty until proven innocent, no appeal.",
                                        "Sentence: fine, labour in the Hall of Justice (with a brain bomb), state prison (braindance up to 12 hours a day), exile (cortex bomb), or execution within 48 hours.",
                                    ],
                                },
                            ],
                        },
                        {
                            title: "Paying it off in lashes",
                            tone: "threat",
                            blocks: [{ p: "Public electro-whipping outside the Hall of Justice: each lash does **3d6 Melee damage** and takes **25eb** off your fine. Linear frame? They may use the heavy whip: **6d6**." }],
                        },
                        {
                            title: "Running",
                            tone: "threat",
                            blocks: [{ p: "Trial in absentia always ends in a death sentence, carried out by the City Executioner, who hunts people for a living." }],
                        },
                    ],
                },
                {
                    table: {
                        head: ["Crime", "Usual sentence"],
                        rows: [
                            ["Accessing the Old NET", "1 year labour"],
                            ["Arson", "Execution"],
                            ["Assault", "5 years labour or 10 years prison"],
                            ["Burglary/Robbery (under 500eb)", "500eb fine or 1 year labour"],
                            ["Burglary/Robbery (over 500eb)", "5 years prison"],
                            ["Counterfeiting", "Execution"],
                            ["Defiling or dumping a corpse", "100eb fine or 6 months labour"],
                            ["Disturbing the peace", "100eb fine"],
                            ["Espionage", "Remanded to state custody"],
                            ["Extortion", "5 years prison"],
                            ["Fraud/Embezzlement (corporate)", "Handed to the corporation"],
                            ["Fraud/Embezzlement (other)", "1 year labour"],
                            ["Grand Theft Auto", "5–10 years prison"],
                            ["Intellectual property infringement", "1–5 years labour"],
                            ["Kidnapping", "5–10 years prison"],
                            ["Manslaughter", "1–5 years labour"],
                            ["Murder", "Execution"],
                            ["Obstruction of justice", "100eb fine or 6 months labour"],
                            ["Possessing an illegal weapon", "1 year labour"],
                            ["Possessing stolen goods", "100eb fine per item"],
                            ["Rape", "Execution"],
                            ["Rioting", "1 year labour"],
                            ["Selling without a licence", "500eb fine or 1 year labour"],
                            ["Smuggling", "1 year prison"],
                            ["Terrorism", "Execution"],
                            ["Traffic offences", "100eb, then 500eb, then 6 months labour"],
                            ["Trafficking (XBDs, illegal drugs or weapons)", "5 years labour or 10 years prison"],
                            ["Trespassing", "1 year labour"],
                            ["Vandalism", "500eb fine or 1 year labour"],
                        ],
                    },
                },
                { p: "The Judge often adds years, lashes or fines when the victim was an 'important member of society'. The Core Rulebook's general law (pp. 316–321) says full-auto weapons are banned outright; in Night City, use the licences above.", muted: true },
            ],
            source: "Night City 2045 pp. 21–23; Core Rulebook pp. 316–321",
        },
        {
            id: "districts",
            title: "Districts and codes, 2045 {pill|NC2045}",
            blocks: [
                { p: "**2045 background.** Today's district map is in [Night City now](#nightcity2070s); rows the Mission Kit changes say so. The Security and Utility Code mechanics still work as GM tools on the 2070s map.", muted: true },
                {
                    cards: [
                        {
                            title: "Security Code",
                            blocks: [{ p: "Written `Security Code #: Faction, Intensity`. When something happens, the GM rolls `1d10`: **under the number**, security responds. Response time if needed: `1d6` minutes (quick) or `1d10` (slow). Locations can have their own code. Guidelines for the GM, not rules." }],
                        },
                        {
                            title: "Intensity",
                            blocks: [{ p: "**Light**: Mooks, the odd Lieutenant; count the crew as 1–2 smaller for combat difficulty. **Medium**: Mooks and Lieutenants, sometimes a Miniboss. **Heavy**: anything; count the crew as at least 1 bigger. **Hardened**: per the free Hardened NPC rules." }],
                        },
                        {
                            title: "Utility Code",
                            blocks: [{ p: "Roll `1d10` for power, water or CitiNet: **under the number**, it's down right now. Higher is worse. For flavour or an extra complication." }],
                        },
                    ],
                },
                {
                    table: {
                        head: ["District", "Region", "Security Code", "Utility", "Core Threat Rating", "What it is"],
                        rows: [
                            ["Little Europe", "Island", "7: NCPD, Hardened Medium", "3", "Corporate/Moderate", "Old brick next to corporate towers; the spaceport site across the water, the Hot Zone to the east."],
                            ["Upper Marina", "Island", "7: NCPD, Hardened Medium", "2", "Corporate/Moderate", "Rebuilt marina: new business, sport (McCartney Field), Ziggurat's HQ. Cops with a lighter touch."],
                            ["Downtown", "Island", "8: Whitewater, Hardened Light", "3", "—", "Cut out of Little Europe by the Chamber of Commerce in 2042; old businesses giving way to towers. {warn|Mission Kit} 2070s: Downtown, in the City Center beside the Corporate Plaza."],
                            ["The Hot Zone", "Island", "2: NCPD, Hardened Heavy", "10", "Combat", "The nuked old Corporate Center. Still somewhat radioactive; no chrome, no neon, no CitiNet; gangs and scavengers. {warn|Mission Kit} 2070s: rebuilt as the Corporate Plaza, megacorp HQs and the tightest security in town."],
                            ["Little China", "Island", "5: Gold Dragons, Hardened Light", "6", "Combat", "Sprawling Chinatown holding off the Combat Zone gangs; David Ling Po's district. {warn|Mission Kit} 2070s: its people moved north; Little China is now in Watson (the Afterlife), the old site is Vista del Rey."],
                            ["University District", "Island", "6: NCU Security, Hardened Light", "5", "Corporate/Moderate", "Night City University, a walled fortress on the edge of the combat zones."],
                            ["The Glen", "Island", "8: NCPD, Hardened Medium", "3", "Corporate/Moderate", "Government district: City Hall, the Hall of Justice. Safest in central Night City. {warn|Mission Kit} 2070s: still the seat of government, now part of Heywood."],
                            ["Old Japantown", "Island", "5: Kimen-Gumi, Hardened Light", "7", "Combat", "Emptied Japanese quarter, now gangs; Sanroo bought the local government. {warn|Mission Kit} 2070s: its people moved north to Kabuki, then to Japantown in Westbrook."],
                            ["South Night City", "Island", "5: Scythe Security, Medium", "6", "Combat", "Industrial sprawl; abandoned warehouses turned gang HQs. {warn|Mission Kit} 2070s: cleaned up by Reclaimers, taken over by North Heywood's people and renamed Heywood."],
                            ["Port of Night City", "Island", "7: Thelas Marines, Heavy", "4", "—", "The harbour, run by Thelas sea nomads; split from South Night City in 2036."],
                            ["Reclamation Zone", "Island", "8: Los Perros Guardianes, Hardened Light", "5", "—", "The Dorado nomad clan's since 2039; they run NCART."],
                            ["Old Combat Zone", "Island", "3: ERI, Hardened Medium", "8", "Combat", "The original Combat Zone; the San Morro Industrial Zone, wrecked in the war."],
                            ["NorCal Military Base", "Northside", "10: COG MPs, Hardened Medium", "2", "Corporate/Moderate", "Fortified base north of the city, mostly Militech troops. City law stops at the gate."],
                            ["Watson Development", "Northside", "7: NCPD, Hardened Medium", "3", "Corporate/Moderate", "Megabuildings for the displaced (H10 first); NCCS-backed; elected a radical manager after the 2044 strike. {warn|Mission Kit} 2070s: one of the poorest districts (Kabuki, Little China, Northside Industrial, Arasaka Waterfront)."],
                            ["Kabuki", "Northside", "8: Kimen-Gumi, Hardened Light", "2", "—", "Japantown's people rehoused by Shinobu Nakagawa and the NCCS; Tyger Claws turf. {warn|Mission Kit} 2070s: the Japanese residents left; a Chinese-diaspora bazaar almost as illicit as Dogtown."],
                            ["New Westbrook", "Mainland", "6: NCPD, Hardened Light", "6", "Moderate/Combat", "The old Executive Zone turned refugee sprawl: tent cities, cubes, containers under corporate screens. {warn|Mission Kit} 2070s: cleared by mercenaries and gentrified into Westbrook, where the rich live."],
                            ["Charter Hill", "Mainland", "9: Militech, Hardened Medium", "3", "—", "Split from New Westbrook in 2037; run for its property owners. {warn|Mission Kit} 2070s: part of Westbrook, home of the lower-upper class."],
                            ["Executive Zone", "Mainland", "10: Lazarus, Hardened Heavy", "2", "Executive", "Gated Corp-elite community (Beaverville) ruled by a Home Owners Association. {warn|Mission Kit} 2070s: absorbed into Westbrook; the super-rich live in North Oak."],
                            ["Heywood Docks", "Mainland", "6: SK Securities, Hardened Light", "4", "—", "Docks built by the Skiv Family with Arroyo Concern money; SK Securities bought the seat in 2040."],
                            ["North Heywood", "Mainland", "6: 6th Street, Hardened Light", "5", "Moderate/Combat", "Heywood's better-off north (split 2038); 6th Street deputized. {warn|Mission Kit} 2070s: its people moved into the old South Night City and took the name Heywood with them."],
                            ["Heywood Industrial Zone", "Mainland", "8: NCPD, Hardened Medium", "3", "Moderate/Combat", "The biggest industrial zone: the Arroyo Concern's regional hub (Militech, Petrochem, Raven, SovOil, Trauma Team)."],
                            ["Santo Domingo", "Mainland", "7: Aldecaldo Peacekeepers", "6", "Moderate/Combat", "Heywood's poorer south; nomad-backed managers until last year. {warn|Mission Kit} 2070s: a factory district (Arroyo, Rancho Coronado); the nomads and refugees are gone."],
                            ["Pacifica Playground", "Southside", "8: Militech, Hardened Light", "2", "Corporate/Moderate", "Corporate-sponsored district around Playland by the Sea, under heavy development. {warn|Mission Kit} 2070s: the resort collapsed in the Unification War; Pacifica is now the Coastview/West Wind and Dogtown combat zones."],
                            ["Rancho Coronado", "Southside", "2: NCPD, Hardened Heavy", "9", "Moderate/Combat", "Old Beaverville housing overrun by tent cities; no City Manager. {warn|Mission Kit} 2070s: a Corp-built suburb for Arroyo's factory workers, slowly crumbling."],
                            ["The Outskirts", "Outside", "5: Sheriff, Hardened Light", "Varies", "Outskirts", "San Luis Obispo County land nobody governs; enclaves, farms, wind turbines."],
                            ["Playland by the Sea", "Outside", "6: Protective Lighting, Medium", "2", "—", "The amusement park; not a district."],
                        ],
                        num: [3],
                    },
                },
                { p: "Core Threat Ratings come from the Core Rulebook's 2045 zones, which predate some districts (marked —). Housing availability goes by Threat Rating. Heywood in the Core became North Heywood and Santo Domingo. Night City 2045 gives Santo Domingo no intensity.", muted: true },
            ],
            source: "Night City 2045 pp. 5–7 (codes), 12–14 (districts); Core Rulebook pp. 295–299",
        },
        {
            id: "weather",
            title: "Weather {pill|IR2}",
            blocks: [
                { p: "Optional. Roll `1d6` twice on the month's table: temperature, then conditions. **Strange** sends you to the Strange Weather table." },
                {
                    table: {
                        head: ["1d6", "Dec–Feb", "Mar–May", "Jun–Aug", "Sep–Nov"],
                        rows: [
                            ["1", "Cold 35°F/2°C · Clear", "Cold 40°F/4°C · Clear", "Warm 60°F/15°C · Light Rain", "Cool 40°F/4°C · Light Rain/Sleet"],
                            ["2", "Cold 40°F/4°C · Light Rain/Sleet", "Cool 50°F/10°C · Light Rain", "Warm 70°F/21°C · Clear", "Warm 60°F/15°C · Clear"],
                            ["3", "Cold 40°F/4°C · Overcast", "Cool 50°F/10°C · Overcast", "Warm 70°F/21°C · Overcast", "Warm 60°F/15°C · Overcast"],
                            ["4", "Cool 50°F/10°C · Overcast", "Cool 50°F/10°C · Light Rain", "Hot 80°F/27°C · Overcast", "Warm 60°F/15°C · Overcast"],
                            ["5", "Cool 50°F/10°C · Heavy Rain/Sleet", "Warm 60°F/15°C · Heavy Rain", "Hot 80°F/27°C · Clear", "Warm 70°F/21°C · Clear"],
                            ["6", "Cool 60°F/15°C · Strange", "Warm 70°F/21°C · Strange", "Hot 90°F/32°C · Strange", "Hot 80°F/27°C · Strange"],
                        ],
                        num: [0],
                    },
                },
                {
                    table: {
                        head: ["Weather", "Effect"],
                        rows: [
                            ["Cold", "Most of the day outside, or somewhere unheated, without protective gear: Exposure (Core p. 181)."],
                            ["Cool / Warm", "Nothing."],
                            ["Hot", "Armour Penalty to REF, DEX and MOVE is 1 worse (−2 becomes −3)."],
                            ["Light Rain/Sleet", "Slick: GM may give −1 (climbing, driving manoeuvres)."],
                            ["Heavy Rain/Sleet", "Slick and hard to see: GM may give −2, including Perception and ranged attacks at a distance."],
                        ],
                    },
                },
                {
                    table: {
                        head: ["1d10", "Strange weather", "Lasts", "Effect"],
                        rows: [
                            ["1", "Radioactive Windstorm", "1d6 × 10 min", "Bursts of 1d6 Rounds when the GM says: without a Radiation Suit or similar, high level radiation (Core p. 181)."],
                            ["2", "Ash Storm", "1d6 × 10 min", "Over a minute without Nasal Filters, Anti-Smog Mask or similar: as a Vial of Poison, plus the Foreign Object Critical Injury (no bonus damage), untreatable till you're out. GM may give −2 to seeing and long shots."],
                            ["3", "Flooding", "1d6 days", "Inches at street level; basements and tunnels fill. Deep water uses 'other form of movement' (Core p. 169)."],
                            ["4", "Blood Rain", "1d6 hours", "Roll 1d6: 1–3 acts as Acid Rain; 4–6 once a minute the unprotected are dosed as by a Vial of Biotoxin. GM may give −1."],
                            ["5", "Acid Rain", "1d6 hours", "Each full minute unprotected: all worn armour ablates 1 SP."],
                            ["6", "Deadly Thunderstorm", "1d6 × 10 min", "Every 10 minutes the GM rolls 1d6; on 4–6 lightning hits the tallest structure, or else the tallest Character or one holding a two-handed metal weapon (and anyone touching them): **6d6** and a flashbang centred there. GM may give −2."],
                            ["7", "Inversion Smog", "1d6 days", "Over a minute without filters: as a Vial of Poison. GM may give −4 to seeing and long shots."],
                            ["8", "Cold Snap or Heat Wave", "1d6 days", "Cold Snap (if Cool or Cold): below freezing, Exposure, black ice (GM may give −2 on ice). Heat Wave (if Warm or Hot): Exposure, Armour Penalty 2 worse."],
                            ["9", "Dust Storm", "1d6 × 10 min", "Over 5 minutes without filters: Foreign Object Critical Injury (no bonus damage), untreatable till you're out. GM may give −2."],
                            ["10", "Blackout", "1d6 days", "1d10 blocks or zones around the crew: no power without a generator; Agents can't call or reach the Data Pool."],
                        ],
                        num: [0],
                    },
                },
                {
                    table: {
                        head: ["Weather gear", "Cost", "Does"],
                        rows: [
                            ["Umbrella", "10eb (Cheap)", "Stops Acid Rain ablation; +2 to Resist Torture/Drugs against Blood Rain. Fills a hand."],
                            ["Waterproof Jacket Lining", "500eb (Expensive)", "On a jacket: the umbrella's protection, hands free."],
                            ["Cold-Weather Jacket Lining", "500eb (Expensive)", "Counts as gear against Exposure to cold."],
                            ["Hot-Weather Jacket Lining", "500eb (Expensive)", "Counts as gear against Exposure to heat; the hot-weather Armour Penalty increase is 1 smaller."],
                            ["Militech Tactical Umbrella", "1,000eb (Very Expensive)", "An umbrella, an Excellent Exotic Heavy Melee Weapon and a Poor Exotic Heavy Pistol (2 shots, any Heavy Pistol ammo)."],
                        ],
                    },
                },
                { p: "Night City 2045 describes the same climate: 40s °F in winter to 90s in summer, extremes from the 30s to 110s, yellow morning fog, about 19 inches of rain a year.", muted: true },
            ],
            source: "Interface RED vol. 2 \"Night City Weather\" pp. 15–20 (also free as RTG's Night City Weather DLC); Night City 2045 p. 15",
        },
    ],
    sources: [
        "Cyberpunk RED Core Rulebook: Everyday Life pp. 315–332, The New Street Economy pp. 333–339, Fashion p. 356, Services and Lifestyle & Housing pp. 376–380, Making a Living pp. 381–385, Getting Better pp. 408–411; also pp. 59, 105, 143, 295–299",
        "Cyberpunk RED FAQ v1.3 pp. 6–7 (Kibble Lifestyle, buying and selling)",
        "Interface RED vol. 2: \"Night City Weather\" pp. 15–20, \"Cargo Containers & Cube Hotels\" pp. 33–37",
        "Interface RED vol. 4: \"Stickball\" pp. 31–34, \"Corporate Conapts & Studio Apartments\" pp. 45–53",
        "Night City 2045: codes pp. 5–7, Night City Facts pp. 9–26",
        "Black Chrome: Economics 101 pp. 125–130 (finding a Fixer or Tech, Lifestyles in Detail), Other Places to Get Stuff p. 156",
        "Edgerunners Mission Kit: Expanded Availability p. 26, Humanity Loss and Gain pp. 28–29; Edgerunner's Handbook pp. 15–32 (Night City, Pacifica, Everyday Life)",
    ],
};
