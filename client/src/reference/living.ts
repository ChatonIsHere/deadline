import { itemBlock, itemTable } from './from-compendium';
import type { RefBlock, RefContent, RefTable } from './types';

/** Item tables of different kinds with the same columns, as one */
const joined = (...tables: RefTable[]): RefBlock => ({ table: { ...tables[0], rows: tables.flatMap((t) => t.rows) } });
/** In the order given */
const byIds = (ids: string[]) => (a: { id: string }, b: { id: string }) => ids.indexOf(a.id) - ids.indexOf(b.id);
const ELFLINES_COSTS = ["segotari-rush-revolution", "elflines-online", "elflines-online-subscription", "elflines-online-gold", "rank-10-elo-character", "spellstone", "spellstone-set-of-10"];

// Lifestyle: rent, food, fun, money, Improvement Points and the weather. The city itself is on night-city.ts and districts.ts.
// The campaign is set in the 2070s: Mission Kit lore is how Night City is now; Night City 2045 is background where it's silent.
// Core Rulebook first; Interface RED, the FAQ, Night City 2045, Black Chrome and Mission Kit rows are tagged.
export const living: RefContent = {
    eyebrow: "Cyberpunk RED · Lifestyle",
    blurb: "Rent and Lifestyle (and what it covers), monthly Humanity, housing and safehouses, food, fun and 2045 prices, pastimes (Elflines Online, its card game, Stickball and roller derby), getting the word, the street economy and where to shop, the Hustle, Improvement Points and the playstyle quiz, and Night City's weather. The city itself (history, corporations, gangs, the law, transit and papers) has its own pages, Night City and Districts.",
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
                { p: "Generic Prepak and up also pays an Elflines Online subscription (one character; any number from Good Prepak): [Elflines Online](#elflines). {pill|Elflines}", muted: true },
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
                itemBlock("gear", { filter: (e) => e.category === "Food & drink" && (e.sources[0].page === "339" || ["kibble-pack", "mre", "koff-pops"].includes(e.id)) }),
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
                { p: "Zones are Threat Ratings: see [Districts](/reference/districts) for which district is which.", muted: true },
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
                itemBlock("gear", { filter: (e) => e.category === "Home" && /^Furniture/.test(e.text) }),
                { h3: "Home extras" },
                joined(
                    itemTable("gear", { filter: (e) => (e.category === "Home" && !/^Furniture/.test(e.text) && ["ir2", "ir4"].includes(e.sources[0].book)) || e.id === "real-instant-coffee" }),
                    itemTable("drones", { filter: (e) => e.id === "zhirafa-an7-3tr", columns: [] }),
                ),
                { p: "Everything else for the home (Drink Masters, stoves, hammocks…): [home gear in the compendium](/compendium/gear?cat=Home).", muted: true },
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
                { h3: "Safehouses and odd lodgings, 2045 {pill|Data Pack}" },
                { p: "Places to lie low, roll `1d100` or pick. **Counts as**: the book marks these as fit for living in long term, as that Housing type (its rent, comfort and sleep); the rest are for hiding a while on the deal given. Where they are: [Districts & places](/reference/districts)." },
                {
                    table: {
                        head: ["1d100", "Safehouse", "The deal", "Counts as"],
                        rows: [
                            ["1–5", "Garment sweatshop", "Bribe the manager: hide `1d6` days in the dorm or under the cutting tables. Overpriced food Vendits, sewing machines going day and night.", "—"],
                            ["6–10", "Bodega back room", "The owner has to like you. Water and power; food if you pay. 2 Edgerunners at most.", "Cargo Container"],
                            ["11–15", "NCU theatre costume store", "A 12 × 8 m cage of costumes under a stage: Vendits, power, backstage showers. Bribe security and the supervisor; tip the student workers 10–20eb (Cheap–Everyday).", "—"],
                            ["16–20", "Evergreen Apartments", "Tenements in an old warehouse store. Bribe the slumlord to evict a family (`1d6` people) and take their cube; the ex-freezer cubes have thick walls.", "Cube Hotel"],
                            ["21–25", "Princessland!", "A Princesses of Justice shelter. No bribes: you earn your place with favours, usually dealing with someone's abusive partner.", "—"],
                            ["26–30", "Dead subway stations", "Bribe maintenance workers to let you in through the tunnels. Bring food; the restrooms work.", "—"],
                            ["31–35", "L'Ermitage", "Discreet luxury short lets: **5,000eb (Luxury) deposit per apartment**, rent and damage taken out of it. Sleeps 4 in style; delivery at a mark-up.", "Two-Bedroom Apartment"],
                            ["36–40", "The Garden of Earthly Delights", "A bordello: pay the entrance fee; the dearest thing on the menu is a private room with no joytoy. Bathhouse; someone will do food runs.", "—"],
                            ["41–45", "The Street Queens", "Couch-surf around their network. They'll call in favours (protecting their kids, say).", "—"],
                            ["46–50", "Honest Hiro's Used Cars", "Rent one of `1d6` used Kombis on his lot; water and power hooked up for a fee.", "—"],
                            ["51–55", "Lola Lola's Atelier", "An eccentric artist hosts you lavishly (booze, caviar, synthcoke) while painting you, for `2d10` days.", "—"],
                            ["56–60", "Dilly's (love hotel)", "Book at the lobby Vendit: **10eb (Cheap) an hour, 20eb (Everyday) 2 hours, 100eb (Premium) 24 hours**. Room for two, soundproof; housekeeping only after you leave. Blocks of rooms for groups.", "—"],
                            ["61–65", "Greenbox Storage Units", "2 × 2 × 2 m climate-controlled units, a monthly fee. Bored, underpaid guards; Vendit and toilet at the guard post.", "Cube Hotel"],
                            ["66–70", "Herschel's Crematorium", "Rent space among the dead (it funds charity funerals); vegetarian meals. An unregistered cremation of a fallen comrade costs extra.", "—"],
                            ["71–75", "Night City Animal Shelter", "A ripperdoc rents converted pens as recovery rooms when business is slow. Kibble and hose water.", "—"],
                            ["76–80", "The Dirty Hippies", "Food, lodging and ganja in exchange for firepower and protection.", "—"],
                            ["81–85", "The Flotsam", "Sea Nomad boats and container-port homes: seaweed, fish, reverse-osmosis water.", "Cargo Container"],
                            ["86–90", "The Boneyard", "Sinful Adams' graveyard shantytown: plain healthy food. Stay if you make no trouble, pay a small tribute (liquor, eb) and promise to defend it. Local bar: The Crypt.", "—"],
                            ["91–95", "The Signboards", "Converted spaces between highway billboards: 4 people with minimal gear. No water, plumbing or food.", "—"],
                            ["96–100", "HTown", "Gentrifying tract housing: rent a subdivided house, or an HOA gang may offer you a room.", "Upscale Conapt"],
                        ],
                        num: [0],
                    },
                },
            ],
            source: "Core Rulebook pp. 59, 377–380; Interface RED vol. 2 \"Cargo Containers & Cube Hotels\" pp. 33–37; vol. 4 \"Corporate Conapts & Studio Apartments\" pp. 45–53; Edgerunners Mission Kit pp. 28–29, Edgerunner's Handbook p. 29; Data Pack Booklet pp. 27–31 (safehouses)",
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
                            ["[Drink, Dive Bar](/compendium/drugs/drink-dive-bar)", "10eb (Cheap)"],
                            ["[Drink, Good Bar](/compendium/drugs/drink-good-bar)", "10eb (Cheap)"],
                            ["[Drink, Excellent Bar](/compendium/drugs/drink-excellent-bar)", "20eb (Everyday)"],
                            ["[Drink, Executive Bar](/compendium/drugs/drink-executive-bar)", "50eb (Costly)"],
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
                { p: "Bar menus with each drink's effect (the Data Pack's bars, Mixing Drinks' cocktails): [Drugs & drinks](/compendium/drugs).", muted: true },
                { h3: "Night City prices, 2045 {pill|NC2045}" },
                { p: "What Night City 2045's places charge: benchmarks for anything the table above doesn't cover. The places are on [Districts & places](/reference/districts).", muted: true },
                {
                    table: {
                        head: ["What", "Cost", "Where (2045)"],
                        rows: [
                            ["Automated motel room", "10eb an hour, 100eb a day (overstay and the sedative gas comes on)", "No-Tell Motel, Kabuki"],
                            ["Capsule bed", "50eb a night", "Gatcha Hotel (100 capsules), Santo Domingo"],
                            ["Game-themed cube bed", "20eb a night", "Elfhold, under EXCEL-1, Kabuki"],
                            ["Roadside motel room", "20eb a night", "Sunshine Motel, Outskirts"],
                            ["Resort hotel, per night", "200–500eb (Island Dreams 200, Grand 250, Autumn Palace 350, Wharf Hotel 500)", "Playland by the Sea"],
                            ["Armoured automated parking", "20eb an hour or 100eb a day; a week unpaid and the vehicle is forfeit", "Nakagawa Garage Tower, Kabuki"],
                            ["Yacht berth", "1,000eb a month", "Obsidian Equinox Marina, Pacifica"],
                            ["Entertainment complex", "20eb an hour to get in; arcade and claw games 5eb a go", "Segotari Station EXCEL-1, Kabuki"],
                            ["Theme park", "100eb entry (200eb on event days). Ride wristband for the day: A 10 / B 20 / C 50 / D 100 / E 200eb; one ride: A 1 / B 5 / C 10 / D 20 / E 50eb", "Playland by the Sea"],
                            ["Private school (residents)", "100eb a month, K–12 plus daycare", "Nakagawa Academy, Kabuki"],
                            ["Afternoon tea, maid café", "50eb", "Rokumei-kan, Kabuki"],
                            ["Conveyor-belt meal", "10eb (Kibble) to 200eb (real-fish sushi)", "Mister Rice Guy, Pacifica"],
                            ["Rental car for a gig", "50–100eb", "Honest Hiro's Used Cars"],
                            ["Sweatshop wage", "About 0.5eb an hour", "Rancho Coronado maquiladoras"],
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
            source: "Core Rulebook pp. 329–331, 351, 376; Night City 2045 p. 25 and pp. 202–205, 270, 276–282, 299, 302–310 (2045 prices)",
        },
        {
            id: "elflines",
            title: "Elflines Online {pill|Elflines}",
            blocks: [
                { p: "Segotari's MMO, the launch title for its **RUSH REVOLUTION Interactive Braindance headset** and Night City's favourite game: you play an elf fighting monster hordes, and other players, on CitiNet servers (Night City has its own airgapped one). Guilds are called **Elflines**. Spin-offs everywhere: Network 55's show *The Elflines Online! Chronicles*, plushies, Continental Brands' \"Sacred Herbs\" Kibble, and [the card game](#elflines-tcg)." },
                itemBlock("gear", { filter: (e) => ELFLINES_COSTS.includes(e.id), sort: byIds(ELFLINES_COSTS) }),
                {
                    cards: [
                        {
                            title: "Your elf",
                            blocks: [{ p: "A second character with no Role: 50 STAT points (each 3–8), 60 Skill points from the game's own Skill list (none above 6), no LUCK, Language (Elven) 4 free, and 200gp of gear. Rank 0 to Rank 10, about a Rank per quest or dungeon cleared; at Rank 3 the elf takes a Title for the STAT it raised most (Sage, Bowmaster, Bladedancer, Quickhand, Warmheart, Wildblood, Windkin, Barkshield, Druid, or Wayfarer for an even spread)." }],
                        },
                        {
                            title: "The Miasma",
                            tone: "threat",
                            blocks: [{ p: "Everywhere but the Major Cities and the camps players make. Out there PvP is on, there are no Treatments, and no quick healing once you're stabilized. Killed by a player outside your Elfline, they get 1,000gp of what you pay to come back." }],
                        },
                        {
                            title: "Dying",
                            blocks: [{ p: "Respawn at your last camp and pay a **2,000gp death tax**. Can't? **Revive Sickness** (MOVE 1) until you do. On Good Prepak or better you pay it off without noticing." }],
                        },
                        {
                            title: "Loot is money",
                            tone: "ok",
                            blocks: [{ p: "Everything in the game can be traded, so good loot sells on the Street like any other commodity: call your Fixer. Gold farmers pay their rent this way." }],
                        },
                        {
                            title: "Two worlds",
                            blocks: [{ p: "Dealing with another player directly (talking a guildmate round, haggling outside the game's systems) uses your RED character's Skills. Dealing with the game's NPCs uses your elf's." }],
                        },
                    ],
                },
                { p: "Making an elf, the Armory, combat, Ranks, the Night City server's players and Magic Returns' spells: [Elflines Online on Gear](/reference/gear#elflines).", muted: true },
            ],
            source: "Interface RED vol. 1 \"Elflines Online\" pp. 40–44; Elflines Online DLC pp. 2–5; Elflines Online Expansion Pack 1; Elflines Online: Magic Returns p. 5",
        },
        {
            id: "elflines-tcg",
            title: "Elflines Online: the TCG {pill|IR3}",
            blocks: [
                { p: "Night City's hottest trading card game, spun off the MMO; no headset or CitiNet needed. Playable at your real table with a poker deck, in or out of character. Some packs carry codes for Elflines Online items that change the game, to the MMO players' annoyance." },
                {
                    cards: [
                        {
                            title: "Buying",
                            blocks: [{ p: "A **pack** is 10eb (Cheap): 10 cards, 1 face card and 9 number cards. A **booster box** is 100eb (Premium): 10 packs and a random bonus face card. Singles need a card dealer: find one with `DV13 Streetwise` or `DV9 Local Expert (Elflands)`." }],
                        },
                        {
                            title: "Packs at the real table",
                            blocks: [{ p: "Split a poker deck into face cards and number cards plus jokers; shuffle each; deal 1 face and 9 from the number pile, face down. One deck makes 4 packs; the leftovers are singles to sell. A joker in a pack is a loot code (below). Mark your cards so they don't get mixed up." }],
                        },
                        {
                            title: "Decks",
                            blocks: [{ p: "**Limited** (quick game): take out the jokers, split the deck by suit; each player shuffles two suits together, a 26-card deck. **Constructed**: only cards you own; 26 cards, exactly 20 number cards (no more than two of any number; two suits recommended) and 6 face cards of any suit. Aces are number cards worth 1. Some face cards are limited to 2 a deck." }],
                        },
                    ],
                },
                {
                    table: {
                        head: ["Single", "Cost"],
                        rows: [
                            ["[Number cards](/compendium/gear/elo-tcg-number-cards)", "5eb (Dirt Cheap) for 10"],
                            ["Jack of Clubs, Jack of Diamonds", "5eb (Dirt Cheap)"],
                            ["Jack of Hearts, Jack of Spades", "10eb (Cheap)"],
                            ["Any Queen or King", "5eb (Dirt Cheap)"],
                            ["Joker (loot code)", "5eb (Dirt Cheap) to 100eb (Premium), by item"],
                        ],
                    },
                },
                { p: "Packs, boxes and every card: [the TCG in the compendium](/compendium/gear?cat=Elflines%20TCG).", muted: true },
                { h3: "Playing" },
                { p: "Pick the first player at random: they start with **20 Elf Points**, the other with **24**. The moment a player hits 0 Elf Points, they lose." },
                {
                    steps: [
                        "**Draw**: in round 1 the first player draws 6, the second 7; after that both draw back up to 7. An empty deck reshuffles its discard pile.",
                        "**Play**: the first player takes their turn, then the other. On your turn, take any of the actions below as often as you can pay for them; pass when you can't or don't want to.",
                    ],
                },
                {
                    table: {
                        head: ["Action", "Pay", "Does"],
                        rows: [
                            ["Summon", "Discard number cards adding up exactly to a number card in your hand", "Put that card down as a summoned creature (discard a 2 and a 4 to summon a 6)."],
                            ["Attack", "With a creature that hasn't attacked this turn: discard two cards of its suit, or one number card of its number", "Either discard every opposing creature of its number or lower, or deal its number in damage to the opponent's Elf Points."],
                            ["Remove", "Discard four cards of one suit", "Send one opposing creature to the discard pile."],
                            ["Activate Face Card", "Play it", "Its effect, at once or lasting. When it ends, the card leaves the game (it isn't discarded)."],
                        ],
                    },
                },
                { p: "Tournaments: turns under a minute, matches best of five, the loser of a game goes first in the next.", muted: true },
                { p: "**Number cards** (suit doesn't matter): Ace (1) Elf · 2 Slime · 3 Gremlin · 4 Cursed Head · 5 Draglin · 6 Restless Spirit · 7 Bearwolf · 8 Zazzolif · 9 Golem · 10 Dragon." },
                {
                    table: {
                        head: ["Face card", "Name", "Effect"],
                        rows: [
                            ["Jack of Clubs", "[Spreading Slime](/compendium/gear/elo-tcg-jack-of-clubs)", "Each player discards one of their summoned creatures. Limit 2."],
                            ["Jack of Diamonds", "[Gather the Elflines](/compendium/gear/elo-tcg-jack-of-diamonds)", "Swap a number card in your hand for one of your choice from your discard pile."],
                            ["Jack of Hearts", "[Hero's Tutor](/compendium/gear/elo-tcg-jack-of-hearts)", "Search your deck for a card, shuffle, put that card on top."],
                            ["Jack of Spades", "[Pot of Miasma](/compendium/gear/elo-tcg-jack-of-spades)", "Draw two cards. Limit 2."],
                            ["Queen of Clubs", "[Curse of Enthernox](/compendium/gear/elo-tcg-queen-of-clubs)", "A player loses 5 Elf Points. Limit 2."],
                            ["Queen of Diamonds", "[Blessing of Arvish](/compendium/gear/elo-tcg-queen-of-diamonds)", "Heal 7 Elf Points, not above your starting total. Limit 2."],
                            ["Queen of Hearts", "[Rank Up!](/compendium/gear/elo-tcg-queen-of-hearts)", "Discard one of your creatures, then summon one with a higher number from your hand."],
                            ["Queen of Spades", "[Rise from Bog](/compendium/gear/elo-tcg-queen-of-spades)", "Summon a card numbered 5 or less from your discard pile. Limit 2."],
                            ["King of Clubs", "[Flight of Dragons](/compendium/gear/elo-tcg-king-of-clubs)", "Discard every summoned creature numbered 6 or higher, yours too. Limit 2."],
                            ["King of Diamonds", "[Zazzolite Aura](/compendium/gear/elo-tcg-king-of-diamonds)", "Shield: lay it sideways on a creature; the next time it would be discarded, remove this card instead. One per creature."],
                            ["King of Hearts", "[Hero's Reversal](/compendium/gear/elo-tcg-king-of-hearts)", "Play when your opponent Activates a Face Card: it does nothing and leaves the game, unless they answer with their own Hero's Reversal (then play goes on and both Reversals leave the game). Limit 2."],
                            ["King of Spades", "[Warlock's Wrath](/compendium/gear/elo-tcg-king-of-spades)", "Discard every summoned creature, yours too. Limit 2."],
                        ],
                    },
                },
                { h3: "Jokers: loot codes" },
                { p: "A joker unlocks an item in Elflines Online. Roll `2d6` for which.", muted: true },
                {
                    table: {
                        head: ["2d6", "Loot", "In the game", "As a single"],
                        rows: [
                            ["2", "[Super Repair Hammer](/compendium/gear/elo-tcg-loot-super-repair-hammer)", "Repairs are instant and cost half the gold.", "100eb (Premium)"],
                            ["3", "[Tiny Tent](/compendium/gear/elo-tcg-loot-tiny-tent)", "One per player. Once per 24 hours, 1 minute to pitch (taking damage stops it): clears a small area of Miasma for 10 minutes. A cute tent in your colour.", "50eb (Costly)"],
                            ["4", "[Duel Flag](/compendium/gear/elo-tcg-loot-duel-flag)", "Agreed duels outside the Miasma: the loser drops to 1 HP instead of dying, the winner heals fully.", "50eb (Costly)"],
                            ["5", "[Weapon Glow Vial](/compendium/gear/elo-tcg-loot-weapon-glow-vial)", "One use: a weapon glows the colour you choose. Useless, coveted.", "50eb (Costly)"],
                            ["6", "[Revive Sickness Cure](/compendium/gear/elo-tcg-loot-revive-sickness-cure)", "Ends Revive Sickness without paying 2,000gp.", "20eb (Everyday)"],
                            ["7", "[500 gold](/compendium/gear/elo-tcg-loot-500-gold)", "500gp.", "5eb (Dirt Cheap)"],
                            ["8", "[10 Sacred Herbs](/compendium/gear/elo-tcg-loot-10-sacred-herbs)", "Ten healing herbs.", "5eb (Dirt Cheap)"],
                            ["9", "[Weapon Polish](/compendium/gear/elo-tcg-loot-weapon-polish)", "One use: a weapon becomes Excellent Quality.", "20eb (Everyday)"],
                            ["10", "[Rank Up Elixir](/compendium/gear/elo-tcg-loot-rank-up-elixir)", "One use: your elf gains a Rank (not past 10).", "20eb (Everyday)"],
                            ["11", "[Tiny Draglin](/compendium/gear/elo-tcg-loot-tiny-draglin)", "Cosmetic pet that follows and emotes; sad when you fight Draglins.", "50eb (Costly)"],
                            ["12", "[Dungeonstone](/compendium/gear/elo-tcg-loot-dungeonstone)", "You and up to 6 others teleport to the entrance of a dungeon you've cleared: a full minute, the Elflines 1 theme playing loudly, cancelled if anyone involved takes damage.", "100eb (Premium)"],
                        ],
                        num: [0],
                    },
                },
                { h3: "Facedowns and cheating" },
                { p: "Intimidating an opponent gets you disqualified at a tournament, but street games often start with a [Facedown](/reference/general#social), and beating someone at the game counts as defeating them for shaking off a lost Facedown's effect." },
                { p: "**Cheating** works for any street card game (poker too): `INT + Gamble + 1d10` (or the Skill given) against the DV below. Fail and your opponent and anyone watching see it. Once per game, after a cheat, a player or onlooker may oppose that roll with `Concentration`, `Gamble` or `Streetwise`; if they beat it, you're caught: thrown out of a tournament, violence on the street." },
                {
                    table: {
                        head: ["DV", "Cheat"],
                        rows: [
                            ["13", "Secretly see an opponent's hand (onlookers can too; Stealth may replace Gamble)."],
                            ["13", "Signal someone with a prepared code (onlookers can; spotting it can use Cryptography instead of Gamble)."],
                            ["15", "Palm a card, or swap a card in your hand for a palmed one (Conceal/Reveal Object may replace Gamble)."],
                            ["15", "Draw from the bottom instead of the top whenever you like this turn."],
                            ["15", "Any other Easy cheat the GM allows."],
                            ["17", "Stack the top or bottom eight cards while shuffling."],
                            ["17", "Slide a card from your hand to the bottom of your deck and draw one."],
                            ["17", "Any other Standard cheat the GM allows."],
                            ["21", "Swap in a prepared deck (Conceal/Reveal Object may replace Gamble)."],
                            ["24", "Any other Extreme cheat the GM allows."],
                        ],
                        num: [0],
                    },
                },
            ],
            source: "Interface RED vol. 3 \"Elflines Online: the TCG\" pp. 66–73",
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
                                        "**Pick Up** (half a ROF2 Attack): lock a ball within 2 m/yds into your Stick or a free hand (a hand gets shocked: Bare hands, below).",
                                        "**Guarding** (half a ROF2 Attack, Stick in hand): contested `Athletics` against someone within 2 m/yds. Win and you shadow them (up to double your MOVE) till your next Turn, matching any Trick's DV to keep up. Guarded players take −2 to pass, shoot, steal or be passed to.",
                                        "**Passing/Shooting** (half a ROF2 Attack): `Athletics` against a DV by distance (16 / 15 / 15 / 17 / 20 / 22 / 25 from 0–6 to 201–400 m/yds); by hand 24 m/yds at most. A good pass is caught automatically (Stick or hand; a hand gets shocked as for Pick Up). Miss and the GM drops it in that range band.",
                                        "**Stealing** (an Action, Stick in hand): ROF1 Attack with any weapon vs the target's `Athletics`, within 2 m/yds. Win: take one of their balls. Or Grab it barehanded.",
                                    ],
                                },
                                { p: "Half a ROF2 Attack: do it plus one other half-ROF2 thing in the same Action (say, one Heavy Pistol shot).", muted: true },
                            ],
                        },
                        {
                            title: "Bare hands",
                            tone: "threat",
                            blocks: [{ p: "Touching a ball without a Stick: **3d6 straight to HP** (stops at Unconscious, 1 HP), again at the start of each Turn you hold it." }],
                        },
                        {
                            title: "Challenges",
                            blocks: [{ p: "Either side of a **Facedown** can call a match (the loser instead of Backing Down's −2). Violence before the match is cowardly. Losing, refusing or not showing: **−1 Reputation** for everyone on that team. The Facedown's winner may demand an escalated match instead (roll or pick below): **−2 Reputation** for losing that one. A match that gets interrupted (the NCPD turns up) can be rescheduled by either side, as often as it takes. [Facedown](/reference/general#social)" }],
                        },
                        {
                            title: "Setting up",
                            blocks: [{ p: "Ideally a neutral third party paints the three circles and the six starting Xs; otherwise the challenged team does. Obstacles stay where they are. Night games use glow paint and Laser Light jackets." }],
                        },
                    ],
                },
                {
                    table: {
                        head: ["1d10", "Escalation"],
                        rows: [
                            ["1", "No armour."],
                            ["2", "On our home turf."],
                            ["3", "In a restricted area."],
                            ["4", "You get an extra player."],
                            ["5", "100eb on it."],
                            ["6", "We play with one hand cuffed behind our backs."],
                            ["7", "Streamed on the Data Pool."],
                            ["8", "Your best three against my best three."],
                            ["9", "For something symbolic to your gang: the winner keeps it as a trophy."],
                            ["10", "Losers shave their heads and bodies."],
                        ],
                        num: [0],
                    },
                },
                { p: "Gear: **Stickball Stick** 100eb (Premium): Tech-Upgraded all-metal electromagnetic lacrosse stick; One-Handed Light Melee Weapon, can't be concealed, can't cause Critical Injuries, damage that would drop someone below 1 HP leaves them Unconscious at 1 HP; in a game +1d6 damage per ball it carries (max 3d6); can't take Poison or Biotoxin. **Stickball Sanctioned Rubber Ammunition** 10eb (Cheap) for 10 arrows, bullets or slugs: Tech-Upgraded Rubber ammo, no Critical Injuries, same Unconscious-at-1-HP rule. Popular kit: Microwavers, Acid Paintballs, Heavy Pistols with sanctioned rubber, Smoke Grenades, Stun Batons, Stun Guns, Sticks; armour is standard unless the match bans it.", muted: true },
            ],
            source: "Interface RED vol. 4 \"Stickball\" pp. 31–34",
        },
        {
            id: "derby",
            title: "Roller derby {pill|IR5} {pill|Hope Reborn}",
            blocks: [
                { p: "Rabbit roller derby: each squad's **rabbit** wears a sensor target on their back, and the other squad's jammers score by hitting it with a fist or a weapon. Night City's scene restarted in 2040; the **Night City Wonderland League** runs 12 squads (plus bar, gang, youth and Elfline teams outside it), season April to November, championship bout in December. High-level amateurs: low wages, squads live on sponsors, merch and on-site betting (Fixers run the books). No squad is single-gender. Played as combat, with the changes below." },
                {
                    cards: [
                        {
                            title: "The squad",
                            blocks: [{ p: "Five players, all on skates (Roller Derby Skates or Skate Feet). **2 Jammers** (offence: tag the other rabbit), **2 Blockers** (protect your own), **1 Rabbit** (wears the target: each hit on it is a point). Blunt weapons only: bats, batons, Big Knucks. League rule: everyone wears Roller Derby Padding. No substitutes: lose a player and you play short." }],
                        },
                        {
                            title: "Winning",
                            tone: "ok",
                            blocks: [{ p: "A **jam** is won at **10 points**, or when the other squad surrenders. A squad must surrender if it can't field a Rabbit and at least one Jammer, or racks up **9 penalties** in one jam. A **bout** is several jams back to back; most jams won takes it." }],
                        },
                        {
                            title: "Flow of play",
                            blocks: [{ p: "Line up at the start line: Rabbits in front, Blockers in the middle, Jammers at the back. First whistle: everyone skates **counter-clockwise**, no contact for **2 Rounds** (6 seconds). Second whistle: play. After any pause (a penalty, a player down) everyone lines up again and the no-contact start repeats." }],
                        },
                        {
                            title: "Derby combat",
                            blocks: [
                                {
                                    list: [
                                        "Initiative is **MOVE + 1d10**, not REF.",
                                        "No Run Action. Move up to your MOVE; the derby moves below change it.",
                                        "0 HP: out of the game.",
                                        "Up to **2 Critical Injuries** and you play on; a **third** and you're ejected.",
                                        "Partial squares count as whole ones.",
                                    ],
                                },
                            ],
                        },
                        {
                            title: "Penalties",
                            tone: "threat",
                            blocks: [
                                {
                                    list: [
                                        "**Illegal Maneuver**: a move your position can't use (Guard or Whip, say).",
                                        "**Illegal Action**: contact between the whistles; aiming for the head or legs (no Aimed Shots there); attacking or Bumping a player your position can't; grabbing or grappling.",
                                        "**Improper Movement**: more than 4 m/yds (2 squares) clockwise; leaving the track on purpose; stopped for more than 1 Round (prone or stopped, you must move 2 m/yds within a Round).",
                                    ],
                                },
                                { p: "Play pauses; the offender sits in the box beside the start line for **4 Rounds** (12 s) after the next first whistle, then skates back in. **3 penalties in one jam**: ejected for that jam (later jams of the bout are fine)." },
                            ],
                        },
                        {
                            title: "Replacing players",
                            blocks: [{ p: "Rabbit out (badly hurt, down, penalised, ejected): play pauses and a Blocker becomes the Rabbit (a Jammer if there's no Blocker). Jammer out: you may move a Blocker up. Blocker out: you may move a Jammer back; a squad can play with no Blockers. A penalised player comes back in the position of whoever replaced them. No Rabbit or no Jammer: surrender." }],
                        },
                    ],
                },
                {
                    table: {
                        head: ["Position", "May attack", "May Bump"],
                        rows: [
                            ["Jammer", "Opposing Blockers and the Rabbit (not Jammers)", "Anyone"],
                            ["Blocker", "Opposing Jammers only", "Opposing Jammers and Blockers (not the Rabbit)"],
                            ["Rabbit", "Opposing Jammers only", "Anyone"],
                        ],
                    },
                },
                { p: "Only Jammers score, and only by hitting the target on the Rabbit's back. Anything else on this table is a penalty.", muted: true },
                {
                    table: {
                        head: ["Move", "Who", "Effect"],
                        rows: [
                            ["Bump", "Anyone", "An Action: opposed `Brawling` vs `Evasion` against someone adjacent. Win: no damage, push them 4 m/yds (2 squares) any way you like (not off the track or into an occupied square). If they roll a 1 on Evasion they also end prone."],
                            ["Guard", "Blockers within 4 m/yds (2 squares) of their Rabbit", "A special Held Action that goes off when a Jammer attacks your Rabbit: first move next to the Jammer (even if you've moved this Round) and attack with any weapon. Hit: their whole Attack Action is cancelled, whatever its ROF; they take the damage and are pushed 2 m/yds (1 square) away from the Rabbit, your choice of direction."],
                            ["Skate or Die", "Anyone", "Give up every other Action this Turn: `DV13 Athletics`. Success: MOVE +2 this Turn; failure: MOVE −2 (minimum 1)."],
                            ["Whip", "Blockers and Jammers", "An Action, no Check: sling an adjacent willing squadmate up to 8 m/yds (4 squares) further, even if their Turn is over. Never a Rabbit: whip one and you're both penalised."],
                        ],
                    },
                },
                {
                    cards: [
                        {
                            title: "More players",
                            blocks: [{ p: "6 a side: add a **Switch**, who picks Jammer or Blocker at the start of each of their Turns and plays as it till their next. 7: a Switch and a second Rabbit, and a jam takes **15** points. 8: as 7 with no Switch but a third Blocker and a third Jammer. 9 or more: make your own changes." }],
                        },
                        {
                            title: "Spicing it up",
                            blocks: [{ p: "Obstacles rising and falling on the rink. Dodging, jumping or ducking one mid-move isn't an Action but needs a Skill Check and may slow you ([other forms of movement](/reference/general#turn), Core p. 169)." }],
                        },
                        {
                            title: "Quick version",
                            tone: "note",
                            blocks: [{ p: "No time for a full jam: every skater makes an `Athletics` check; pair the squads' highest with highest, next with next. The squad winning more pairs wins." }],
                        },
                        {
                            title: "No Trauma Team",
                            tone: "threat",
                            blocks: [{ p: "League rule: **Trauma Team contracts are suspended** during a match (an AV once crashed into an arena and opened fire on the other squad). Hosts keep a Medtech on standby." }],
                        },
                    ],
                },
                { p: "Gear: **Roller Derby Padding** (and helmet), SP7, 50eb (Costly) each for head or body, in team colours. **Roller Derby Skates**, 50eb (Costly): quad skates with a stopper, +4 m/yds when you Run; putting them on or off is an Action; options in a leg (cyber or meat) can't be used while you wear them; the GM may make leg or balance tasks in skates a Complex Task (−2), never during a jam. Betting: favourites might pay 1.5 : 1 and underdogs 3 : 1, 500eb top bet. Slang: an **intern** has skated under a year; a **hitbitch** takes a penalty on purpose to take someone down; **watersliding** is sending someone skidding hard along the track.", muted: true },
                { h3: "Night City Wonderland League, 2045" },
                {
                    table: {
                        head: ["Squad", "Colours", "Logo", "Who they are"],
                        rows: [
                            ["Aldecaldo Warriors", "Blue and yellow", "Blue lightning bolt, yellow outline", "All Nomads (not all Aldecaldos), lineup always changing. Rarely top of the table, famous for tailgate parties, often with a Night Market run by their sponsor, the Fixer Woodchipper."],
                            ["Biotechnica Biohazards", "Neon green and black", "Laser warning symbol", "All Biotechnica staff, corp-sponsored. Train at McCartney Field Stadium but only play away. Rivals of the NCU Mortarboards."],
                            ["Combat Zone Cannons", "Copper and red", "Bullet bursting out of an explosion", "Abandoned warehouse in the Old Combat Zone. Founded and funded by a part-time Solo's crew (he owns Jesse James' Kosher Deli); a young squad that keeps OCZ kids out of gangs."],
                            ["Dockside Billhooks", "Black on ocean blue", "Sailor's billhook", "Upper Marina and Heywood Industrial dockworkers; track at the edge of a container yard. Sell homebrew booze, take a big cut of the betting, play notoriously rough on and off the track."],
                            ["Executive Zone Unicorns", "Iridescent rainbow stripes", "Unicorn head", "Corp scions with every advantage, mediocre for lack of passion, disliked. Last season Lazarus troops attacked the visiting Skidz (3 dead); several squads now refuse to play on their track."],
                            ["Industrial Zone Skidz", "Grey and black", "Tyre treads", "Recruited from a bike courier network run by the Fixer Fixie (on the drydocked D.V. Rambling Rose, Heywood Industrial). Fearless, cheerful, decide things together; a grudge against the Unicorns."],
                            ["NCU Mortarboards", "Black and yellow", "Mortarboard cap", "NCU grad students and young professors: keener than they are good, and rules lawyers. NCU keeps their fans and the Biohazards' apart before bouts."],
                            ["Pacifica Sea Shells", "Teal and sandy yellow", "Pointed spiral shell", "All Playland by the Sea staff; train like boot camp. Top three every season since 2040; current champions."],
                            ["Rancho Coronado Roosters", "Orange and red", "Orange cock's comb rising from a white egg", "From Rancho Coronado's tent cities: aggressive scrappers. Fans paint their faces white with orange mohawks."],
                            ["Trauma Team Tower Sirens", "Blue and white", "Dome light with blue flash lines", "Trauma Team staff, lineup set by shifts; play for fun. Opponents like them: medical care at their bouts is shared, so healing afterwards is cheaper."],
                            ["Watson Whammers", "Red on black", "Baseball bat with speed lines", "A founding team, champions twice; league ambassadors who play friendlies against bar and youth teams. Garden Patch VIP prize draws, Adopt-a-Whammer subscriptions."],
                            ["Woodland Park Muses", "Gold and white", "Stylised lyre", "Woodland Park (New Westbrook/North Heywood border). A squad and a poser gang (1980s big hair meets ancient Greece); parties at the Xanadu, their arena and nightclub."],
                        ],
                    },
                },
            ],
            source: "Interface RED vol. 5 \"Chasing the Rabbit\" pp. 13–22; Tales of the RED: Hope Reborn pp. 80–81, 183–186 (reprint, with the Trauma Team rule and the quick version)",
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
                            blocks: [{ p: "Each city's LAN, mostly built by Ziggurat; you need an account. Strictly, the CitiNet is the wires and the Data Pool what's on it. Night City's is the fastest in North America, and drops out often. {warn|Mission Kit} By the 2070s Netwatch runs the CitiNets and throttles them: the open Data Pool is gone, netsites are dry text and images. Calls and email inside Night City are free on your plan; outside costs a small fortune ([Night City now](/reference/night-city#now))." }],
                        },
                        {
                            title: "911",
                            blocks: [{ p: "An automated SAAI takes your SIN, location and emergency, then passes it on. Medical calls go to REO Meatwagon (Trauma Team clients call their own). Roughly 70% accurate, not Ziggurat's claimed 97%. {pill|NC2045} {warn|Mission Kit} Now: the privatised NCPD charges **5eb a minute** for a 911 call ([Night City now](/reference/night-city#now))." }],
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
                            ["100.0", "G3 Gun-Gal", "Anime soundtracks and talk"],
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
                            ["High Fashion", "Exclusive, designer, couture", "500–5,000eb; jewellery 5,000eb (Luxury)"],
                        ],
                    },
                },
                { p: "Complete Package characters get an extra 800eb for Fashion and Fashionware at creation; what's unspent is lost.", muted: true },
            ],
            source: "Core Rulebook pp. 105, 328, 356; Core errata v1.25 (High Fashion jewellery)",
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
                            ["Dirt Cheap {pill|IR3}", "5eb"],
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
                            title: "Chops {pill|Everyday Items}",
                            blocks: [{ p: "Credit chips: 1eb for the chip plus whatever's loaded (that you get back). **WORM** (write once, read many): preloaded at an Oasis or bodega; slot it as often as you like till it's empty, then bin it; sometimes passcode or biometric locked. **R/WM** (read/write many): rarer, from banks, a portable account you reload through an app like BangMe!; almost always locked. Cracking a locked Chop: `Electronics/Security Tech` against its encryption (a bodega WORM about DV13, a fancy Eurobank R/WM DV21+); then you can set your own passcode or biometric." }],
                        },
                        {
                            title: "Banks {pill|NC2045}",
                            blocks: [{ p: "Legal and posh: 1st Night City or EuroBank. Legal: small banks that lend under 50,000eb. Not legal: payday lenders and loan sharks." }],
                        },
                    ],
                },
            ],
            source: "Core Rulebook pp. 333–338, 381, 385; FAQ v1.3 pp. 6–7; Night City 2045 pp. 23–25; Black Chrome pp. 125–129; Edgerunners Mission Kit p. 26; Interface RED vol. 3 p. 67 (Dirt Cheap); Everyday Items DLC p. 3 (Chops)",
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
                { p: "What happened that week is on the role pages: [Rockerboy](/reference/rockerboy#gigs), [Solo](/reference/solo#hustle), [Netrunner](/reference/netrunner#hustle), [Tech](/reference/tech#hustle), [Medtech](/reference/medtech#money), [Media](/reference/media#hustle), [Lawman](/reference/lawman#hustle), [Exec](/reference/exec#hustle), [Fixer](/reference/fixer#hustle), [Nomad](/reference/nomad#hustle).", muted: true },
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
                { h3: "What kind of player are you?" },
                { p: "After character creation, pick the **5** things below you care about most when you play. The column with the most picks is your primary playstyle, the next your secondary." },
                {
                    table: {
                        head: ["Warrior", "Explorer", "Socializer", "Roleplayer"],
                        rows: [
                            ["Defeat an enemy in battle", "Find a new place on the map", "Reminisce about a favourite game moment", "Have a picture of your Character"],
                            ["Gain a powerful tool or weapon", "Meet someone new in the world", "Tell other people about the games you're in", "Write up your Character's background"],
                            ["Prove your Skill in battle", "Solve a difficult puzzle", "Contribute to the group's success", "Create an extended family around your Character"],
                            ["The thrill of the hunt", "Learn about the world and its lore", "Team up to beat a challenge", "Know their pets, favourite things, friends and enemies"],
                            ["Make the most powerful Character or tool", "Establish a place or alliance", "Make friends outside the game", "Act out your Character's accent and mannerisms"],
                            ["Establish a stronghold", "Contribute to the history of the world", "Be part of the group", ""],
                            ["Have a nemesis to beat", "", "", ""],
                        ],
                    },
                },
                { p: "The book's layout splits the boxes oddly; \"Establish a stronghold\" and \"Have a nemesis to beat\" sit in the Warrior box.", muted: true },
            ],
            source: "Core Rulebook pp. 143, 408–411 (playstyle quiz p. 409)",
        },
        {
            id: "weather",
            title: "Weather {pill|IR2}",
            blocks: [
                { p: "Optional. Roll `1d6` twice on the month's table: temperature, then conditions. **Strange** sends you to the Strange Weather table. When a Strange Weather event ends, or even while it lasts, the GM may roll again for the current conditions (Overcast during Flooding, sleet in a Cold Snap). Want less randomness? Use the tables as a guide to the month's usual weather." },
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
                            ["6", "Deadly Thunderstorm", "1d6 × 10 min", "Every 10 minutes the GM rolls 1d6; on 1–3 it strikes far off; on 4–6 lightning hits the tallest structure, or else the tallest Character or one holding a two-handed metal weapon (and anyone touching them): **6d6** and a flashbang centred there. GM may give −2."],
                            ["7", "Inversion Smog", "1d6 days", "Over a minute without filters: as a Vial of Poison. GM may give −4 to seeing and long shots."],
                            ["8", "Cold Snap or Heat Wave", "1d6 days", "Cold Snap (if Cool or Cold): below freezing, Exposure, black ice (GM may give −2 on ice). Heat Wave (if Warm or Hot): Exposure, Armour Penalty 2 worse."],
                            ["9", "Dust Storm", "1d6 × 10 min", "Over 5 minutes without filters: Foreign Object Critical Injury (no bonus damage), untreatable till you're out. GM may give −2."],
                            ["10", "Blackout", "1d6 days", "1d10 blocks or zones around the crew: no power without a generator; Agents can't call or reach the Data Pool."],
                        ],
                        num: [0],
                    },
                },
                joined(
                    itemTable("gear", { filter: (e) => ["umbrella", "waterproof-jacket-lining", "cold-weather-jacket-lining", "hot-weather-jacket-lining"].includes(e.id) }),
                    itemTable("weapons", { filter: (e) => e.id === "militech-tactical-umbrella", columns: [] }),
                ),
                { p: "Some public places (Corp HQs, upscale clubs) have wash or decon stations at the door to get toxic weather off you.", muted: true },
                { p: "Night City 2045 describes the same climate: 40s °F in winter to 90s in summer, extremes from the 30s to 110s, yellow morning fog, about 19 inches of rain a year.", muted: true },
            ],
            source: "Interface RED vol. 2 \"Night City Weather\" pp. 15–20 (also free as RTG's Night City Weather DLC); Night City 2045 p. 15",
        },
    ],
    sources: [
        "Cyberpunk RED Core Rulebook: Everyday Life pp. 315–332, The New Street Economy pp. 333–339, Fashion p. 356, Services and Lifestyle & Housing pp. 376–380, Making a Living pp. 381–385, Getting Better pp. 408–411; also pp. 59, 105, 143, 295–299",
        "Cyberpunk RED Core Rulebook errata v1.25 (High Fashion jewellery)",
        "Cyberpunk RED FAQ v1.3 pp. 6–7 (Kibble Lifestyle, buying and selling)",
        "Interface RED vol. 1: \"Elflines Online\" pp. 40–44",
        "Interface RED vol. 2: \"Night City Weather\" pp. 15–20, \"Cargo Containers & Cube Hotels\" pp. 33–37",
        "Interface RED vol. 3: \"Elflines Online: the TCG\" pp. 66–73",
        "Interface RED vol. 4: \"Stickball\" pp. 31–34, \"Corporate Conapts & Studio Apartments\" pp. 45–53",
        "Interface RED vol. 5: \"Chasing the Rabbit\" pp. 13–22 (roller derby)",
        "Tales of the RED: Hope Reborn pp. 80–81, 183–186 (roller derby)",
        "Elflines Online DLC, Elflines Online Expansion Pack 1, Elflines Online: Magic Returns (costs and how it's played)",
        "Data Pack Booklet pp. 27–31 (safehouses)",
        "Everyday Items DLC p. 3 (Chops)",
        "Night City 2045: codes pp. 5–7, Night City Facts pp. 9–26, district places pp. 202–310 (2045 prices)",
        "Black Chrome: Economics 101 pp. 125–130 (finding a Fixer or Tech, Lifestyles in Detail), Other Places to Get Stuff p. 156",
        "Edgerunners Mission Kit: Expanded Availability p. 26, Humanity Loss and Gain pp. 28–29; Edgerunner's Handbook pp. 15–32 (Night City, Pacifica, Everyday Life)",
    ],
};
