import type { RefContent } from './types';

// Running the game: advice, job structure, opposition, NET Architectures for GMs, solo play and table tools.
// Sections run in six groups, in this order: running the game, building jobs, NPCs & opposition, NET, playing solo, tools.
// Every rolled table and named list (encounters, hooks, names, screamsheets, Kibble, SPM lists…) is on gm-tables, not here.
// Core first; supplements are tagged. Other GMs' house rules (Listen Up, Segotari Power) are marked optional: the campaign hasn't adopted them.
export const gm: RefContent = {
    eyebrow: "Cyberpunk RED · GM",
    blurb: "Running the game: advice from the Core Rulebook and the Mission Kit, campaign frames, Beat Charts and how to build a job, NPC levels, Hardened opposition, morale and mass brawls, building and pricing NET Architectures (with six ready-made ones), Elflines Online, Single Player Mode for solo or GM-less play, the Night City Tarot, quick rulings and other table tools. Every rolled table is on [Random tables](/reference/gm-tables).",
    sections: [
        // ── Running the game ──────────────────────────────────────────────
        {
            id: "running",
            title: "Running Cyberpunk",
            blocks: [
                {
                    cards: [
                        {
                            title: "Know the world",
                            blocks: [{ p: "Soak up the genre: the fiction in the book (*Never Fade Away* p. 5, *Fall of the Towers* p. 121, *Black Dog* p. 435), novels, films. The setting is nearly always urban: towers, burned-out ruins, tenements, alleys. Show the garbage, the bodies in the gutter, taxis that won't go into Combat Zones, corner firefights. Their homes get broken into, their cars vandalised, their gear stolen: crossing town is like crossing a battlefield." }],
                        },
                        {
                            title: "Play for keeps",
                            tone: "threat",
                            blocks: [{ p: "Don't be afraid to kill Characters. Keep them in fights, traps and betrayals; nobody is fully trustworthy, nowhere fully safe. Play fair, but never let them rest. When the action drags, roll on [the encounter tables](/reference/gm-tables#encounters-core)." }],
                        },
                        {
                            title: "Set the mood",
                            blocks: [{ p: "Heavy music, dim blue or violet light, slang, leather and mirrorshades. **Contrast**: glittering luxury for the rich, cold hunger on the Street, no middle ground." }],
                        },
                        {
                            title: "The team is the hook",
                            tone: "ok",
                            blocks: [{ p: "Edgerunners have no natural reason to trust each other, so start with a group already thrown together (a job, a pack, a band, a Corp) that has to cooperate. It also lets you hand them work from a higher power. Ideas: [Teams and campaign frames](#campaigns)." }],
                        },
                        {
                            title: "Trust no one",
                            blocks: [{ p: "No telling good from bad by looks. Choices between sides are ambiguous, enemies get thrown together, heroes do dirty things and villains occasionally do good." }],
                        },
                        {
                            title: "Play your enemies smarter",
                            tone: "threat",
                            blocks: [{ p: "Enemies fear death as much as the Characters do. If the crew wears armour, so do they; if the crew sets traps, so do they. Booby-trapped doors, long-range ambushes, an AV through the hideout wall, bodysculpted decoys, hostages taken from whoever the crew values. A few smart enemies beat a horde of dumb ones." }],
                        },
                        {
                            title: "It's always street level",
                            blocks: [{ p: "The Characters are competent low-to-mid professionals with shady pasts, not superheroes. The game is about saving yourself, not the world." }],
                        },
                        {
                            title: "Using local Corps",
                            blocks: [{ p: "Local Corps make good opposition and good first employers: enough clout to worry local villains, easy prey for the big Corps, always hiring freelancers because they can't keep talent, and often paying in stock or a share because they're cash-poor, which gives the crew a reason to keep them alive (and maybe end up running one). Arasaka won't hire the crew until they've proved themselves locally." }],
                        },
                    ],
                },
                { h3: "Making it Cyberpunk {pill|Listen Up}" },
                {
                    list: [
                        "**Dangerous**: not only violence. Slander, corporate espionage, a ruined reputation.",
                        "**Dirty**: war ruin and reconstruction grime; the haves against the have-nots.",
                        "**Diverse**: people, languages, styles, architecture, vehicles, fashion.",
                        "**High tech**: neon, holograms, slick chrome, set against the Combat Zones.",
                        "**\"Yes, but…\"**: don't refuse an off-script idea; allow it with a reward, a repercussion or a complication. The Fixer hasn't got the gun, but sells coordinates to a crashed war transport; the roof hatch is rusted shut, so forcing it alerts the guard; move the defences you planned to where the crew actually goes. Sometimes just say yes.",
                        "**Build plots from Lifepaths**: their enemies are your villains, their friends your allies, and overlapping past events link the Characters to each other.",
                        "**Opening a session**: set the scene (where, why, what makes it Cyberpunk); drop them into the middle of tension; keep it moving with an obstacle (a guard, an ambush, a locked keypad) and let them solve it their way; end with a bang. Move on once a place has served its purpose. If all else fails, start shooting.",
                    ],
                },
                { p: "Listen Up! to Rob Mulligan pp. 2–3; Listen Up! to JonJonTheWise p. 3.", muted: true },
            ],
            source: "Core Rulebook pp. 276, 388–392",
        },
        {
            id: "mk-gm",
            title: "GM craft from the Mission Kit {warn|Mission Kit}",
            blocks: [
                { p: "Advice from the box set's missions. It holds for Core play; the box set's simplified rules don't." },
                {
                    cards: [
                        {
                            title: "Setting a scene",
                            blocks: [{ p: "A thumbnail: where they are, who and what is there, what's happening. Borrow real places you know; sketch the layout if it helps. Enough to act on; flourishes (smells, similes) once you're comfortable." }],
                        },
                        {
                            title: "Playing NPCs",
                            blocks: [{ p: "Start from first impressions (how the Edgerunners look and act), their background and their current stress. A quirk or two beats a lifepath. They act in their own interest: civilians flee violence, enemies fight smart toward their goals." }],
                        },
                        {
                            title: "Calling for Checks",
                            tone: "ok",
                            blocks: [{ p: "Only when the outcome is in doubt or failure matters. Something unplanned: decide if it's possible, pick the Skill and DV; if not, offer something in the same spirit. Almost everything comes down to the Skill Check, and if it fails, that's what guns are for. Forgot a rule? Make a call now, look it up later, tell the table. Anchors: [Sample DVs](#sample-dvs)." }],
                        },
                        {
                            title: "The same roll again and again",
                            blocks: [{ p: "Sneaking past one guard several times: use a static DV for each Stealth Check instead of rerolling the guard's Perception every time, and play up the tension between rolls." }],
                        },
                        {
                            title: "Split parties",
                            blocks: [{ p: "Alternate scenes evenly so neither half hogs the spotlight." }],
                        },
                        {
                            title: "GM fun and aftercare",
                            blocks: [{ p: "You should enjoy it too: pause and adjust, or swap to playing. After a big game expect the GM blues; focus on what was fun and save the self-critique for later." }],
                        },
                    ],
                },
                { p: "The Jacket uses Rep 1 after the crew's first finished gig and Rep 2 after three. That's box-set pacing; Core Reputation rules stand.", muted: true },
            ],
            source: "Edgerunners Mission Kit: The Jacket pp. 2–3, 32; Karaoke Night pp. 2–6",
        },
        {
            id: "death",
            title: "Death, lines and veils",
            blocks: [
                {
                    cards: [
                        {
                            title: "When a Character dies",
                            tone: "threat",
                            blocks: [{ p: "Either have players build a backup Character early (a relative, friend or ex who knew the dead one and can join the crew smoothly), or agree from the start that death is sudden and brutal, and make each one a memorable scene." }],
                        },
                        {
                            title: "Lines and veils",
                            blocks: [{ p: "Before mature content, agree **lines** (hard limits: it doesn't happen in this game) and **veils** (it happens, off-screen)." }],
                        },
                    ],
                },
            ],
            source: "Core Rulebook pp. 220, 231",
        },
        {
            id: "pace",
            title: "Pay and IP",
            blocks: [
                {
                    table: {
                        head: ["What", "Guideline"],
                        rows: [
                            ["Job pay", "By difficulty: [the Hustle and job pay](/reference/fixer#hustle). Mercenary Missions: [Mercenary Level](#mercenary)."],
                            ["IP {pill|Hope Reborn}", "Tales of the RED: Hope Reborn assumes about **60 IP per session** on average. The rules for earning and spending: [Improvement Points](/reference/living#ip)."],
                            ["Gear on the way", "Anything 100eb or less can be picked up on the way to a job; anything pricier needs a Fixer. {pill|Con Jobs}"],
                            ["In-world facts {pill|Hope Reborn}", "Hope Reborn gives each fact a DV: hand it over free, or ask for Education, Local Expert or Streetwise against it."],
                        ],
                    },
                },
            ],
            source: "Tales of the RED: Hope Reborn p. 6; Con Jobs Part 1 p. 12",
        },
        {
            id: "campaigns",
            title: "Teams and campaign frames",
            blocks: [
                { p: "Any team can hold a Role it isn't built for (a Rockerboy moonlighting on a Trauma Team, a Netrunner inside a Corp team): treat their main Role as a side interest that may grow." },
                {
                    table: {
                        head: ["Team", "Base", "Typical make-up"],
                        rows: [
                            ["Neocorporate", "The Corp's offices or security areas", "1+ Execs (an exec and an assistant), a Netrunner, a Fixer for Street contacts, a Tech or Medtech, 2–3 Solos"],
                            ["Band", "Practice hall, club or tour bus", "3–4 Rockerboys, a Fixer as manager, maybe a Tech for gear, Solos as bodyguards and roadies; Nomads, record-label Execs and rock-press Medias on the side"],
                            ["Cult or boostergang", "Wherever they squat", "Characters pushed onto the Street by a lost job, a tragedy, or a taste for loot and mayhem"],
                            ["Reclaimers", "Abandoned towns of Old America", "A Nomad leading the trek, Solos and Fixers guarding the supplies, Netrunners raiding old NET nodes and military systems"],
                            ["Trauma Team", "AV-4 ambulance with a belly minigun", "A driver (Nomad best; Exec, Fixer or Solo), 1+ Medtechs, 2+ Solos as security; maybe an Exec or Fixer dispatcher and a tag-along Media"],
                            ["Mercenaries", "Club, bar or hidden base camp", "A Fixer for contracts, a Netrunner, a Tech for weapons, a Medtech, Solos and Nomads as soldiers; maybe a Media war correspondent"],
                            ["Gang (as heroes)", "Clubs, bars, deserted buildings", "Neighbourhood defence or resistance: lots of Solos, Nomads and Fixers, maybe a Medtech or Tech, an Exec if a covert outfit runs it, a Media covering it"],
                            ["Nomad pack", "The caravan (RVs, trailers, buses, cars)", "A few Fixers for town deals, a Netrunner for intel, Techs and Medtechs, any number of Nomads and Solos; scouts ahead in their own vehicles"],
                            ["Lawmen", "Fortified station; highway marshals; or a PI firm", "Fixers on Vice, a Netrunner on counter-intel, an Exec captain handling City Hall, grunt cops, Solos on the Psycho Squad, a Media on the crime beat"],
                            ["Media team", "TV or radio station, paper, network bureau", "2–3 Medias, a Netrunner for comms and snooping, a Tech for gear, a couple of Solos or Nomads as muscle, one harried Exec covering for them upstairs"],
                        ],
                    },
                },
                { h3: "Ten campaign frames {pill|IR3}" },
                { p: "Alternatives to \"a Fixer brings everyone together for a job\", each with five sample missions." },
                {
                    table: {
                        head: ["Frame", "Premise", "Missions"],
                        rows: [
                            ["Guerrilla Gardeners", "Grow real food, defy Kibble", "Retrieve seeds from a lost vault · defend your Night Market stand from rivals · deal with Nomads for smuggled chickens · rescue your kidnapped master gardener from Biotechnica · stop a gang war before it wrecks the garden"],
                            ["Family Legacy", "Siblings inherit a fortune-worth MacGuffin locked in Mister Kernaghan's private vault; one long heist", "Recon Mister K to find the vault · get a laser cutter · infiltrate his security firm to put your people on the payroll · get a gang to make a distraction · the heist"],
                            ["Librarians", "Info broker Nostradamus collects paper books to restore pre-DataKrash knowledge", "A Badlands trip to an abandoned college library · steal an original *Origin of Species* from an Exec's estate · defend the collection from a Corp strike team · escort a chemist to treat it for mould · solve Nostradamus's murder"],
                            ["Food Truck War", "Aunt Andy's cheap lichen meal cookies need a food truck", "Steal a truck from Network 54 · steal Kibble from Continental Brands · mutated rats in the lichen cave · chase joyriding gangers through the Old Combat Zone · debut day against the rivals"],
                            ["Do-Gooder Clinic", "The crew works at From the Embers, a real community clinic", "Move the clinic's gear when the rent can't be paid · 4 hours to get a heart from a Body Bank for a patient who can't take clones or cyberware · the boostergang wants protection money · train the clinic's volunteer ambulance corps · find the missing Phoenix Redwyne"],
                            ["Prankster Gang", "Punch up and humiliate the elite", "Recon a building · supply run (a lot of red paint) · break in to prep · make the building bleed · escape the Corp cops"],
                            ["Paracy(ber)cology", "A pop Media show chasing the paranormal", "A Reclaimer suburb seems haunted · cyberpsycho or werewolf? · Badlands mushroom circles (fairies or Biotechnica?) · a small-Corp CEO's UFO abduction · a yogang with strange powers"],
                            ["Sapience Liberation Front", "Free clones and AIs from Corp control", "Extract Network 54's weather-prediction AI · a liberated clone has vanished · the safe house is compromised · root out the mole · free stored Soulkilled AIs at Ziggurat HQ"],
                            ["Mr. K's Collectors", "Acquire collectibles for Mister Kernaghan's Midnight Market", "Richard Night's class ring off a mob boss's finger · one of the first cyberdecks, in the old EBM building in the Hot Zone · 50 Bozo noses for an artist · a signed first edition of the TTRPG *Cyborg Anarchist* · a limited-edition AV-4 from a Nomad pack"],
                            ["The Perfect Prison", "The crew wakes up in an idyllic suburb with no idea how", "A neighbour who knew something vanishes · a crew member is replaced by a biosculpted double · one is elected to the HOA board · half-remembered people appear (real or implanted memories?) · a way out"],
                        ],
                    },
                },
                { p: "Quick random premises: [the Quick Campaign Builder](/reference/gm-tables#quick-campaign-builder) {pill|Listen Up} and [the Mission Builder](#spm-missions) {pill|SPM}.", muted: true },
            ],
            source: "Core Rulebook pp. 390–392; Interface RED vol. 3 \"Collecting the Random\" pp. 53–55",
        },
        {
            id: "concepts",
            title: "Reskins and multiclass concepts {pill|IR3}",
            blocks: [
                { p: "**Reskinning** a Role reflavours it and its ability for another concept, with no rule changes (Role-based Lifepaths may need adjusting)." },
                {
                    table: {
                        head: ["Role", "Reskin", "How the ability reads"],
                        rows: [
                            ["Rockerboy", "Grifter", "Charismatic Impact: convincing people your cover identity is worth their time and resources"],
                            ["Solo", "Athlete", "Combat Awareness learned in violent arena sports"],
                            ["Netrunner", "Thief", "Infiltration with Electronics/Security Tech, Stealth and Interface"],
                            ["Tech", "Cleaner", "Untraceable gear, sterilised crime scenes, jury-rigging on the fly"],
                            ["Medtech", "Agent (talent agent)", "Keeps the client performing: drugs, burn salve, ego care"],
                            ["Media", "Private Investigator", "Credibility: rumours and a \"here's what happened\" story the authorities act on"],
                            ["Exec", "Mobster", "The mob pays for your home and gives you underlings"],
                            ["Lawman", "Ganger", "Backup: fellow gang members, or allied gangers who owe you"],
                            ["Fixer", "Spy", "Operator: who you know, what you can get without blowing cover, blending into cultures"],
                            ["Nomad", "Racer", "Moto: your race crew's vehicle pool"],
                        ],
                    },
                },
                { h3: "Multiclass concepts" },
                { p: "Primary Role first, then the second Role = the concept." },
                {
                    table: {
                        head: ["Primary", "Second Role: concept"],
                        rows: [
                            ["Rockerboy", "Solo: the Johnny Silverhand (ex-soldier singing out war crimes) · Netrunner: Virtual Prankster (a Virus turns an Architecture into a protest, recorded for the Data Pool) · Tech: Musical Craftsman (custom instruments) · Medtech: Spiritual Healer (music therapy) · Media: Influencer (dirt turned into Garden vids) · Exec: Producer (runs a label) · Lawman: Mascot (PR face of a security force) · Fixer: Indie Networker (gear, roadies, venues) · Nomad: Singing Cowboy"],
                            ["Solo", "Rockerboy: Eurosolo (suave infiltration, loud exit) · Netrunner: Tomb Raider · Tech: Gun Crafter · Medtech: Field Medic · Media: War Correspondent · Exec: Revolutionary (leads from the front) · Lawman: Bounty Hunter · Fixer: Arms Dealer · Nomad: Babysitter (keeps Pack kids alive in the city)"],
                            ["Netrunner", "Rockerboy: Drone Dancer (drone light shows) · Solo: Lone Runner · Tech: Builder (makes their own deck and programs) · Medtech: MedRaider (steals and frees medical breakthroughs) · Media: Whistle Blower · Exec: Clonerunner (Corp runner with a team) · Lawman: NET-tective · Fixer: Information Broker · Nomad: Night Rider (a car with its own Architecture and Demon)"],
                            ["Tech", "Rockerboy: Educator (engineering Garden Patch) · Solo: Boom Brigadier (demolitions) · Netrunner: Security Specialist · Medtech: Flipper Ripper (rips, repairs and resells cyberware) · Media: Braindance Tuner · Exec: Disruptor · Lawman: CSI · Fixer: Tech Networker · Nomad: Restorer (junkers for the Family fleet)"],
                            ["Medtech", "Rockerboy: Celebrity Doc · Solo: Angel (of mercy, and of death) · Netrunner: Biosculptor (steals biometrics to sculpt doubles) · Tech: Bad Breaker (pure street drugs) · Media: Secret Hunter (mics implanted during surgery) · Exec: Clinic Operator · Lawman: Emergency Responder · Fixer: Doc Connection (paid in favours) · Nomad: Family Doctor"],
                            ["Media", "Rockerboy: Documentarian · Solo: the Thompson (gonzo, front line) · Netrunner: Virtual Journalist (a studio inside a custom Architecture) · Tech: Producer (camera, editing, effects) · Medtech: Storyteller (therapist and truth teller) · Exec: Star Reporter · Lawman: Embed · Fixer: Independent Journalist · Nomad: Wandering Eye (documents real Nomad life)"],
                            ["Exec", "Rockerboy: Club Owner · Solo: Gang Leader · Netrunner: Corp Spy · Tech: NetWatch Agent (shuts down links to the Old NET) · Medtech: Trauma Captain · Media: Anchor · Lawman: Negotiator · Fixer: Buyer (supply chain) · Nomad: Ambassador"],
                            ["Lawman", "Rockerboy: Celebrity Bounty Hunter · Solo: C-SWAT (cyberpsycho squad) · Netrunner: NET Cracker (disarms traps before warrants are served) · Tech: Quartermaster · Medtech: Social Worker · Media: Psychic Detective (cold reading) · Exec: Senior Security · Fixer: Evidence Clerk · Nomad: Ranger (patrols the Reclaimer territories)"],
                            ["Fixer", "Rockerboy: Old Guard · Solo: Monarch (runs one neighbourhood) · Netrunner: Gamemaster (a deadly NET Architecture race for sport) · Tech: Ultimate Mechanic · Medtech: Dealer (pharmacy supplier) · Media: Gossip Monger · Exec: Bookie · Lawman: Undercover · Nomad: Organizer (matches Pack labour to employers)"],
                            ["Nomad", "Rockerboy: Circus Performer · Solo: Scout · Netrunner: Cargo Hacker (beached AI ships) · Tech: Acquisitions Specialist (steals vehicles) · Medtech: Barber (hair, tattoos, cyberware, healing) · Media: Pirate (pirate radio) · Exec: Teacher · Lawman: Hunter (camp security) · Fixer: Clerk"],
                        ],
                    },
                },
            ],
            source: "Interface RED vol. 3 \"Collecting the Random\" pp. 52–53, 56–62",
        },
        {
            id: "mercenary",
            title: "Mercenary Level campaigns {warn|IR5 SoF}",
            blocks: [
                {
                    callout: "Solo of Fortune gear is above Street Level. Letting players have it turns the campaign into mercenary stories; for Street Level, keep it to a one-off or disallow it. Any Edgerunner equipping Solo of Fortune items is Hardened at once, and the GM fields [Hardened](#hardened) threats.",
                    tone: "ice",
                },
                {
                    cards: [
                        {
                            title: "What it is",
                            blocks: [{ p: "Tactical combat and planned **missions** with objectives instead of street jobs (heists stay Street Level). A successful mission can tip a region's balance of power. Every Role fits with some creativity: Lawmen and Execs may work through local factions; the GM adapts Role Abilities abroad. Little moral room: most merc work is paid for by Corps, governments and the very rich." }],
                        },
                        {
                            title: "Balancing",
                            tone: "threat",
                            blocks: [{ p: "Everything is Hardened. The situation sets the opposition, not the crew's size. **Hardened Lieutenants** are the average enemy; Hardened Mooks are trainees and new hires; Hardened Mini-Bosses and Bosses are for climaxes and fierce resistance. Enemies carry military-grade gear. **Rival crews**: Complete Package characters with Role Abilities, extra IP to match the crew, and LUCK; hired to stop, interfere with or steal the objective. Good recurring rivals, or later allies." }],
                        },
                        {
                            title: "Resources",
                            blocks: [{ p: "Pay plus an **Operational Budget** handed over at the start: nothing bought with it is kept and what's left goes back. The employer may provide a Fixer; your own contacts are fine. Not balanced around looting: spoils belong to the employer and gear goes back to the armoury after." }],
                        },
                        {
                            title: "Far from home",
                            blocks: [{ p: "No rent while away. On site the crew usually gets a Headquarters ([Crew HQ](/reference/crew)) until the job ends. Travel is handwaved or its own session. Operator negotiates mission pay as for jobs. IP as normal, but every Mercenary Mission survived counts as at least a successful Mission for Group IP." }],
                        },
                    ],
                },
                {
                    table: {
                        head: ["Mission", "Example", "Operational budget", "Pay per person"],
                        rows: [
                            ["\"Easy\"", "Organised, armed resistance expected (no mission is truly easy). Destroy a convoy, spare one driver, kill the ACPA pilot who intervenes.", "1,000–5,000eb", "3,000–4,000eb"],
                            ["Typical", "An entrenched enemy that outnumbers you, but the crew has tactical advantages. A night raid on a mountain base to capture any leader.", "2,000–7,000eb", "4,000–7,000eb"],
                            ["Dangerous", "Outnumbered, outclassed, outgunned. Destroy three research bases in two weeks, deniably, no identifiers.", "10,000–30,000eb", "6,000–9,000eb"],
                        ],
                    },
                },
                { p: "Mission hooks: [the Solo of Fortune Hiring Hall](/reference/gm-tables#merc-hooks).", muted: true },
            ],
            source: "Interface RED vol. 5, Solo of Fortune 2045 pp. 106–108",
        },
        {
            id: "listen-up",
            title: "Other GMs' house rules {pill|optional}",
            blocks: [
                {
                    callout: "Optional ideas from RTG's *Listen Up!* columns. **The campaign hasn't adopted any of them**: they're here for reference, not in play.",
                },
                { h3: "JonJonTheWise {pill|Listen Up}" },
                { p: "His homebrew guidelines: know the rules as written first; make small, soft changes; after playing with one, review it and pull back, double down or drop it; keep it fun.", muted: true },
                {
                    cards: [
                        {
                            title: "No Death Saves for Mooks {pill|optional}",
                            blocks: [{ p: "A Mook less important than their boss dies outright at 0 HP. Death Saves only for bosses, leaders and other important NPCs." }],
                        },
                        {
                            title: "Excessive Damage Stun Saves {pill|optional}",
                            blocks: [{ p: "Anyone hit by a **single Attack dealing 20+ damage** after all damage reduction makes a `DV13 Resist Torture/Drugs` Check. Fail: **Stunned and Prone**. A Stunned character spends their next Action shaking it off, stays Prone after that, and needs their Move Action to stand." }],
                        },
                        {
                            title: "Major Successes and Failures {pill|optional}",
                            blocks: [{ p: "A Skill Check result of **25+** against DV21 or lower is a Major Success: the GM adds a narrative bonus (a great Evasion roll also lands them behind cover) rather than a flat bonus. A result of **5 or less** is a Major Failure: extra narrative complications." }],
                        },
                        {
                            title: "Police Response Time {pill|optional}",
                            blocks: [{ p: "At the **start of Round 2** of a fight in a public place with a police or security presence (not Combat Zones), roll `1d6 ÷ 2` (round up): a patrol or security force arrives in that many Rounds. Start small and add more, better-armed responders every Round it drags on. Compare the Lawman's Backup response times." }],
                        },
                    ],
                },
                { h3: "The 3-Goon Method {pill|optional}" },
                { p: "Improvised opponents for unplanned fights, modelled on a Demon's Combat Number. Each goon has **one Skill number** for every Skill it would logically know (`Skill + 1d10` vs the DV); Skills it wouldn't know add 0. Give +1 to +3 or −1 to −3 on particular Skills to taste (a stoned boosterganger −1 Human Perception). Initiative = Init + 1d10. Pick weapons (special ammo and grenades included) from the list; pick or roll cyberware, plus any foundational cyberware it needs. **Only Elite goons can dodge bullets.** Bosses and unique enemies are hand-built; the method can be a starting point." },
                {
                    table: {
                        head: ["Goon", "Skill", "Init", "MOVE", "SP head / body", "HP", "Weapons", "Cyberware (choose or 1d6)"],
                        rows: [
                            ["Easy: pickpockets, low-level enforcers", "8", "4", "5", "0 / 7", "15", "Light Melee, Medium Melee, SMG, Medium Pistol", "One: 1 Light Tattoo · 2 Big Knucks · 3 Chipware Socket · 4 Chyron · 5 Internal Agent · 6 Grip Foot"],
                            ["Average: beat cops, Corp security, bodyguards, militia", "11", "6", "6", "4 / 7", "25", "Heavy Melee, Heavy Pistol, Heavy SMG, Very Heavy Pistol, Very Heavy Melee; plus 2 Armor-Piercing Grenades or one gun with special ammo", "One: 1 Skate Foot · 2 Rippers · 3 Pain Editor · 4 Anti-Dazzle · 5 Internal Agent · 6 Talon Foot"],
                            ["Elite: veteran Solos, hitmen, MAX-TAC, cyber-ninjas (sparingly)", "14 (dodges bullets)", "8", "7", "11 / 11", "35", "Very Heavy Pistol, Very Heavy Melee, Shotgun, Assault Rifle; plus 2 grenades of choice and one gun with special ammo", "Two: 1 Skate Foot · 2 Wolvers · 3 Pain Editor · 4 Anti-Dazzle · 5 Sandevistan · 6 Low Light/Infrared/UV"],
                        ],
                        num: [1, 2, 3, 5],
                    },
                },
                { h3: "Rob Mulligan {pill|Listen Up}" },
                {
                    cards: [
                        {
                            title: "Luck Mulligan {pill|optional}",
                            blocks: [{ p: "LUCK may be spent **after** a Check is rolled, at double cost: **2 LUCK per +1**. (The rule is 1 LUCK per +1, declared before rolling.) Bonus: **LUCK Saves** for random-feeling outcomes (is it in stock? does the NPC pick up?): roll 1d10, under the Character's current LUCK = yes." }],
                        },
                        {
                            title: "Memory Checks {pill|optional}",
                            blocks: [{ p: "When a player has forgotten something their Character would know (a clue, an NPC, a place, part of their Lifepath), the GM may call a **Concentration** Check: success, it just came back to you. Call one a few scenes earlier so players learn the Skill can do this." }],
                        },
                        {
                            title: "Damage with every hit {pill|optional}",
                            blocks: [{ p: "An Attack that hits but doesn't get through armour doesn't ablate SP; it deals **1 damage straight to HP**. Harder variant: also ablate SP by 1 after every **two** such hits. Agree it in session zero." }],
                        },
                        {
                            title: "GM Report Card",
                            tone: "note",
                            blocks: [{ p: "An anonymous feedback form at the end of a campaign (one player collects them). Rated Well Done / More Please: describing people, places and things; voices, accents and mannerisms; sound, lighting and props; keeping the world open; attention to each Character; running rules efficiently; bringing in lore. Pacing: too fast / just right / too slow. Metagaming: too much / just right / too little. Overall fun. Then \"I want more of…\": action, puzzles and mystery, roleplay, Lifepaths, Corps, tech and gear, weapons and cyberware, gangs, Nomad packs, Combat Zones, the Badlands, other cities and countries, sea, air and land themes, NPCs, allies, enemies, crime bosses, Corporate assassins, comedy, drama, romance, violence and gore, and so on. Apply changes gradually." }],
                        },
                    ],
                },
            ],
            source: "Listen Up! to JonJonTheWise (2023) pp. 2–7; Listen Up! to Rob Mulligan (2023) pp. 4–7",
        },

        // ── Building jobs ─────────────────────────────────────────────────
        {
            id: "beat-charts",
            title: "Beat Charts",
            blocks: [
                { p: "Script a session as **Beats**: a **Hook**, then **Developments** and **Cliffhangers** in turn, a **Climax** and a **Resolution**. The Hook, Climax and Resolution happen once each. What each Beat can be: [A few good Beats](#beats)." },
                {
                    steps: [
                        "**Always open with a Hook**: short action or suspense that pulls them in.",
                        "**Alternate** Developments (no action: clues, revelations, talk, character moments) and Cliffhangers (always action: chases, dogfights, battles). Never two of the same in a row. An action Hook is followed by a Development, a cerebral Hook by a Cliffhanger.",
                        "**Always end on a Climax, then a Resolution** (the tag: what happens because of the Climax). Before an action Climax put a Development; before a mental one, a Cliffhanger.",
                    ],
                },
                {
                    cards: [
                        {
                            title: "How long",
                            blocks: [{ p: "One Beat is about **half an hour** of play. Hook, Climax and Resolution together take about **1½ hours**; split the rest between Developments and Cliffhangers. A 6-hour night leaves 4½ hours: about 9 more Beats." }],
                        },
                        {
                            title: "Writing one",
                            blocks: [{ p: "Jot the Hook, the alternating middle, the Climax and Resolution, and number them. Core's example: Discovery (an encrypted chip found in a bar) → Ambush (boostergangers) → Warning (a netrunner ally explains the chip) → Pursuit (gangers on bikes) → Advantage Revealed (a pre-War cache) → Confrontation (a Corp agent demands the chip) → Lie Revealed → Final Battle → Happy Ending." }],
                        },
                        {
                            title: "Losing the Beat",
                            tone: "note",
                            blocks: [{ p: "Players won't follow the chart and dice go wrong. Don't railroad: improvise. They lost the clue? Put it somewhere else (a Fixer sells it, the gangers stole it after the fight). Take a break to rethink if you need to. It's a shared story, not GM storytime." }],
                        },
                    ],
                },
                { h3: "Writing a job up {warn|Mission Kit} {pill|Street Stories}" },
                { p: "The published missions use the same chart: **Background** (mood) → **The Rest of the Story** (the GM-only truth) → **Setting** and **Opposition** → **Hook** → Developments and Cliffhangers (optional ones marked OpDev / OpCliff; flows can branch) → **Climax** → **Resolution**. Give each Beat a stated purpose and tone; put downtime of 1–3 days between pings." },
                { p: "Rolling one at random: [the random Beat Chart](#spm-missions).", muted: true },
            ],
            source: "Core Rulebook pp. 395–397, 408; Edgerunners Mission Kit: The Jacket; Tales of the RED: Street Stories p. 4",
        },
        {
            id: "beats",
            title: "A few good Beats",
            blocks: [
                { h3: "Hooks" },
                { p: "Get the crew moving at once. Needn't tie to the main plot, but must wake them up." },
                {
                    table: {
                        head: ["Hook", "What"],
                        rows: [
                            ["Coronet Blue", "They wake in danger with no memory of who they are or how they got there; everyone else acts as if they know."],
                            ["Crisis", "Already caught in a city- or world-sized disaster tied to the plot: Corp war on the streets, gang rampage, quake, plague."],
                            ["Discovery", "They find something (pre-War tech, a dangerous datafile) that links to later events."],
                            ["False Accusation", "Blamed for a crime they didn't commit; only bad options: fight impossible odds or flee everyone."],
                            ["Kidnapped", "They, or a friend, are taken by a mysterious, much stronger force."],
                            ["Looming Threat", "Like Crisis, but it hasn't broken yet: gangs massing, Corps arming, the first plague deaths."],
                            ["Murder", "A friend or an innocent is killed near them or found by them; the killer mustn't be caught yet."],
                            ["Play a Cliffhanger", "Open on action: Confrontation, Ambush or Fist Fight work best; introduce enemies or allies."],
                            ["Play a Development", "Open on a Secret Meeting, Mistaken Identity, Romance or treachery."],
                            ["Revelation", "A hidden fact changes their lives: an inheritance, a secret past, unknown parents, an unpurgeable virus in their cyberware."],
                        ],
                    },
                },
                { h3: "Cliffhangers" },
                { p: "Physical conflict or peril, outcome in doubt to the end. Keep them short and deadly; don't stack them; start with beatable forces and save the toughest for last." },
                {
                    table: {
                        head: ["Cliffhanger", "What"],
                        rows: [
                            ["Ambush", "One side gets a free first shot. Against the crew: Perception vs the ambushers' Stealth to see it coming."],
                            ["Battle", "An open fight, both sides ready, anyone joins in. Escalate from battle to battle: [how big a fight](#npc-levels)."],
                            ["Chase", "The crew pursues the opposition; needs a reason (best after a Kidnapping or Revelation)."],
                            ["Confrontation", "A verbal fight of threats and intimidation; the stronger opposition holds off unless pushed."],
                            ["Contest", "A ritual one-on-one competition (riddles, strength, memory); never fixed by fiat: the crew must have a real chance."],
                            ["Dogfight", "Vehicle combat of any kind: air, bikes, cars, boats."],
                            ["Duel", "One-on-one with equal weapons, often not to the death; can settle a dispute. Some bars have combat pits for it."],
                            ["Fist Fight", "Weaponless combat, often with ritual rules."],
                            ["Monster", "A non-intelligent threat: a guard drone, wall turrets, a swarm of mini drones."],
                            ["Obstacles", "Traps and hazards, lethal or not; must be beatable, with clues given in that scene or earlier."],
                            ["Pursuit", "The crew is chased by a clearly superior force."],
                            ["Race", "Reach a person, place or thing before the opposition; best after a Revelation or Discovery."],
                            ["Skirmish", "A short fight. Crew wins: the enemy escapes by a trick. Crew loses: captured or left alive."],
                        ],
                    },
                },
                { h3: "Developments" },
                { p: "The plot moves on without a fight: clues, information, warnings, new sides to the story." },
                {
                    table: {
                        head: ["Development", "What"],
                        rows: [
                            ["Advantage Revealed", "A new ability, tool, weapon or technique that matters later."],
                            ["Alliance", "Outside help (a veteran Solo, the locals): useful manpower, not enough to win alone."],
                            ["Back from the Dead", "An old enemy returns with a believable excuse. Once only; best when the crew crushed them early."],
                            ["Betrayal", "A trusted ally, lover or bartender betrays them; they must get a chance to catch it."],
                            ["Clue", "Part of the puzzle, not the whole."],
                            ["Foreshadowing", "A vague hint of what's coming (not right before it happens)."],
                            ["Framed", "A crime pinned on them: obvious to all but the authorities."],
                            ["Gain Mastery", "Training montage: time with a master gives the skills needed to win."],
                            ["Hazardous Quest", "A long, dangerous journey; fights on the way are minor (wildlife, old drones, random gangers)."],
                            ["Hesitation", "The enemy pauses mid-fight to offer a truce; usually backstabs later."],
                            ["Lie Revealed", "Something they believed is false (the truth isn't given yet)."],
                            ["Mistaken Identity", "A Character is taken for (or poses as) someone important: trouble, perks or information."],
                            ["Monologue", "The captor brags about the plan; only when the crew is in their power."],
                            ["Not What It Seems", "An earlier event meant something else (the turncoat was a double agent)."],
                            ["Obsession", "Someone fixates on a Character (love, hate, curiosity) and follows them but avoids fights."],
                            ["Personal Stake", "Raises the stakes: poisoned with the antidote held by the enemy, a loved one kidnapped, names to clear."],
                            ["Puzzle", "Something to solve before they can go on; must have a solution, with clues given."],
                            ["Rescuers", "Save someone, with a compelling reason."],
                            ["Retreat", "After a fight the enemy suddenly withdraws, covering its tracks (stairway collapsed, grenades, traffic)."],
                            ["Revealed Weakness", "A clear flaw in the enemy: physical, mental, a weapon that works, a traitor inside."],
                            ["Revelation", "The whole story at once; only when knowing it won't change the outcome."],
                            ["Romance", "Someone falls for a Character; may bring secret ties, jealous rivals, angry family."],
                            ["Sabotage", "A key weapon, cyberware or vehicle disabled; they get a chance to spot and fix it."],
                            ["Second Chance", "Rescues a failing game: new allies, clues, or a \"dead\" comrade returns. Use with care."],
                            ["Secret Meeting", "Brings allies or information; usually before a Clue, Revelation or Alliance; maybe broken up by an Ambush."],
                            ["Strange Bedfellows", "A common threat forces an alliance with the enemy."],
                            ["Turnabout", "An enemy switches to help the crew (ambition, love); balances a weakened crew."],
                            ["Vengeance", "One Character becomes the enemy's personal target in every fight."],
                            ["Warning", "An explicit warning of a coming threat (unlike Foreshadowing)."],
                        ],
                    },
                },
                { h3: "Climaxes and Resolutions" },
                {
                    table: {
                        head: ["Beat", "What"],
                        rows: [
                            ["Climax: Final Battle", "A big free-for-all with the Antagonist, henchmen and anything else."],
                            ["Climax: Final Revelation", "Everyone gathered, the whole truth exposed, its consequences already set."],
                            ["Climax: Final Act", "The crew's plan plays out (theft, virus, bomb); fights matter less than how the plan comes together."],
                            ["Resolution: Antagonist Escapes", "A clean, untraceable getaway. Don't overuse it."],
                            ["Resolution: Antagonist Killed", "Dead."],
                            ["Resolution: Antagonist Toppled", "Survives, but neutralised: jailed, exiled, followers gone."],
                            ["Resolution: Edgerunners Captured", "When they've really messed up. Tip: run a different game with new characters before picking it up again."],
                            ["Resolution: Edgerunners Escape", "Rescued from a losing fight by a quake, a third party, a mystery AV. Rarely."],
                            ["Resolution: Ending Cliffhanger", "A new threat arrives just as they celebrate."],
                            ["Resolution: Greater Threat", "The beaten foe served someone bigger."],
                            ["Resolution: Happy Ending", "They win, even if it's just getting paid."],
                            ["Resolution: Pyrrhic Victory", "They win but pay dearly: the HQ burned, a key NPC dead."],
                        ],
                    },
                },
                { p: "Rolling them instead: [the random Beat Chart tables](/reference/gm-tables#random-beat-chart).", muted: true },
            ],
            source: "Core Rulebook pp. 397–407",
        },
        {
            id: "capers",
            title: "Capers and story",
            blocks: [
                { p: "A **Caper**: a crew of dubious professionals hired to steal, kidnap, sabotage or kill. The best way to keep a group together and focused, with a payoff at the end. A crew with a rep gets rehired on terms its Fixer sets. Use as many Roles as you can." },
                {
                    table: {
                        head: ["Slot", "Does", "Good Roles"],
                        rows: [
                            ["Mastermind", "Organises and often bankrolls the job; may stay home but has a stake", "Fixer, Exec"],
                            ["Runner", "NET cover: remote doors, cyberspace traps, security systems, scouting ahead", "Netrunner"],
                            ["Tech", "Brings the gear and keeps it running; improvises fixes", "Tech"],
                            ["Medtech", "Patches holes; the medical parts of the job (extraction, interrogation drugs)", "Medtech"],
                            ["Ninja", "Gets in quietly and takes out opposition silently", "Solo"],
                            ["Face", "In front of the target: distraction, pumping for information, smooth talk", "Rockerboy (fans get starstruck), Media, Fixer"],
                            ["Driver", "Transport, maybe several kinds of vehicle in one job", "Nomad"],
                            ["Muscle", "Raw strength and hand-to-hand; the slot for anyone without another", "Anyone"],
                            ["Killer", "Weapons work: snipers, hits, drive-bys", "Solo"],
                            ["Scrounger", "Finds whatever the crew needs through a chain of cousins and friends", "Fixer, Tech, Exec"],
                        ],
                    },
                },
                {
                    cards: [
                        {
                            title: "Add twists",
                            blocks: [{ p: "On a rising arc of danger and opportunity. Random ones: [plot twists](/reference/gm-tables#plot-twists)." }],
                        },
                        {
                            title: "It's always personal",
                            blocks: [{ p: "Tie the main plot to the Characters and use their Lifepaths for hooks, even when it grows into a Corp war." }],
                        },
                        {
                            title: "Don't lose the main plot",
                            blocks: [{ p: "The original grievance keeps coming back, with bigger threats." }],
                        },
                        {
                            title: "Story spikes",
                            blocks: [{ p: "Start from Role: **Technical** (new tech, fixed with Tech skills), **Combat** (a physical threat), **Persuasion** (a con, or talking round the danger). Give **side quests** per player type, or spanning two: experimental tech whose maker sends Solos to get it back; the NCPD hires the crew to hunt a methodical cyberpsycho; a Nomad's Pack reports a relative gone rogue; a new band hires the crew as muscle for its Night City gigs." }],
                        },
                        {
                            title: "One-shot hooks {pill|Con Jobs}",
                            tone: "note",
                            blocks: [{ p: "When each Edgerunner needs their own reason to be at the big event, let each player secretly pick one: buy uncut drugs in bulk from the hosts; meet a high-end Fixer for better work; get a star to autograph their cyberware; network into a Night Market invitation; bribe a City Manager; just party all night; (Media) get a story; win the hosts' trust for access to their turf; take a first step to joining the hosting gang; forget their stress for one night." }],
                        },
                    ],
                },
            ],
            source: "Core Rulebook pp. 393–394; Con Jobs Part 2 p. 17",
        },
        {
            id: "flash-of-luck",
            title: "Flash of Luck: the GM's side {pill|Going Quiet} {pill|Hope Reborn}",
            blocks: [
                { p: "Players spend LUCK to retcon something their Edgerunner did earlier into existence (2, 4 or 8 LUCK by how likely it was; up to 100, 500 or 1,000eb of spending, still paid). The rule: [Flash of Luck](/reference/general#flash-of-luck)." },
                {
                    list: [
                        "Meant for heists, infiltrations and cons, so players don't spend hours planning.",
                        "Once per Beat, three times per Mission per player; an Action in combat.",
                        "Allow it when it adds to the game. Veto anything impossible or too strong (no sugar in the tank of a car they couldn't have known about; no sniper rifle hidden in a skintight bodysuit).",
                        "You may switch it off for combat-heavy missions.",
                    ],
                },
            ],
            source: "Going Quiet pp. 2–3; Tales of the RED: Hope Reborn pp. 186–187",
        },
        {
            id: "task-clock",
            title: "Task Clocks {pill|Hope Reborn}",
            blocks: [
                { p: "Pressure for an investigation against a deadline. Set the deadline in hours, give each task a time cost, show the clock to the players, and let clever ideas cut it." },
                {
                    table: {
                        head: ["Task (examples)", "Time"],
                        rows: [
                            ["Questioning staff", "0.5 h with Conversation, 0.25 h with Interrogation"],
                            ["Checking a building", "0.5 h per floor"],
                            ["A trip across town", "2.5 h; `DV17 Drive Land Vehicle` or `Streetwise` trims 15 minutes"],
                        ],
                    },
                },
                { p: "For a hidden, random deadline instead: [Solo Play Clocks](#spm-clocks).", muted: true },
            ],
            source: "Tales of the RED: Hope Reborn p. 121",
        },
        {
            id: "travel",
            title: "Getting around",
            blocks: [
                { h3: "Travel time across Night City {pill|Street Stories}" },
                { p: "On a Night City map, about **10 minutes per ½ inch** (1.27 cm) by ground vehicle; **double** by public transport, **triple** on foot. It measures how hard the city is to get through, not distance. Fares and transit: [Living in Night City](/reference/night-city#travel-2045)." },
                { h3: "Crossing the Hot Zone {pill|Gen Con}" },
                {
                    list: [
                        "Disposable cell phones don't work. Agents reach the CitiNet or call out only on a 6 on 1d6. Radios work inside the Zone but struggle to reach outside.",
                        "Noise can bring ruined buildings down like an avalanche.",
                        "**Finding a place**: three successful navigation Checks at DV13, using any of Concentration, Deduction, Education, Local Expert (Hot Zone), Streetwise, Tracking or Wilderness Survival; −2 for each reuse of a Skill. A Media or Fixer may once each swap one Check for a `DV9 Streetwise` (a contact's directions).",
                        "After each navigation Check, pass or fail, roll on [the Hot Zone hazards](/reference/gm-tables#hot-zone-hazards); each hazard happens once.",
                    ],
                },
                { p: "Off-road chases in the Badlands: [Badlands road hazards](/reference/gm-tables#badlands-road-hazards) with the [chase rules](/reference/vehicles#chases).", muted: true },
            ],
            source: "Tales of the RED: Street Stories p. 175; So You Missed Gen Con pp. 27–30",
        },

        // ── NPCs & opposition ─────────────────────────────────────────────
        {
            id: "npc-levels",
            title: "NPC levels: how big a fight",
            blocks: [
                { p: "Ready stat blocks: [NPCs & threats](/reference/npcs) and [the NPC table](/compendium/npcs). Scale them like this:" },
                {
                    table: {
                        head: ["Level", "Counts as", "What it is", "Typical fight"],
                        rows: [
                            ["Mook", "1 Edgerunner", "Weaker than an average edgerunner; Role Rank 2 at most, often none", "Battle 1: as many Mooks as Edgerunners (2 each if the crew is combat-heavy)"],
                            ["Lieutenant", "2 Edgerunners", "As good as an edgerunner or slightly better; often Role Rank 4", "Battle 2: 1 per 2 Edgerunners, topped up with Mooks to match the crew's numbers"],
                            ["Mini-Boss", "3 Edgerunners", "The best the opposition has short of the villain; always clearly stronger, always has a Role Rank", "Battle 3: 1 per 3 Edgerunners, with Lieutenants and Mooks to match the crew (vs six: a Mini-Boss, a Lieutenant and a Mook)"],
                            ["Boss", "The whole crew", "Can take on a crew alone or with a few Mooks (Core's Cyberpsycho)", "A boss battle: sparingly, and only when the crew is ready"],
                        ],
                    },
                },
                {
                    cards: [
                        {
                            title: "Escalate",
                            blocks: [{ p: "Mooks, then Lieutenants, then the Mini-Boss, across the session." }],
                        },
                        {
                            title: "Gear counts as much as numbers",
                            tone: "threat",
                            blocks: [{ p: "A Mook who swaps a Poor Quality pistol for a Malorian Arms 3516 is far deadlier. Count Characters with powerful weapons or cyberware as 2 or even 3 Edgerunners when you build fights." }],
                        },
                        {
                            title: "Non-combat NPCs {pill|DGD}",
                            blocks: [{ p: "Same levels: a Fixer meant to rival the crew's talker is a Lieutenant, to really challenge them a Mini-Boss, to win a Boss. A Boss-level Fixer with Mook-level combat Skills counts as a Mook when you build a fight." }],
                        },
                        {
                            title: "Short blocks {pill|Hope Reborn}",
                            tone: "note",
                            blocks: [{ p: "Hope Reborn's mooks carry a short block: one **Combat #** for every attack and for evading melee (they can't dodge ranged attacks), INIT, MOVE, HP, Reputation, a few Skills, two attacks, armour, gear. Its full NPCs give a Combat # per attack to speed play. The 3-Goon Method works the same way ([Other GMs' house rules](#listen-up))." }],
                        },
                        {
                            title: "Single Shot Pack pregens",
                            tone: "note",
                            blocks: [{ p: "Each of the ten Single Shot Pack characters counts as a **Lieutenant** if used as an NPC." }],
                        },
                    ],
                },
                { h3: "Building your own NPC {pill|DGD}" },
                {
                    steps: [
                        "Concept. A Lifepath run helps if you're stuck: Lifepaths aren't only for Characters.",
                        "Pick the level, and whether to Harden it ([Hardened](#hardened)).",
                        "Free Skills, outside the budget: Native Language 4; and 2 each in Athletics, Brawling, Concentration, Conversation, Education, Evasion, First Aid, Human Perception, Language (Streetslang), Local Expert (home), Perception, Persuasion, Stealth.",
                        "Spend the STAT and Skill budget from the template; work out HP and the rest. Optionally a Role and Rank (NPCs needn't reach Rank 4 before multiclassing). No STAT below 2 (except EMP) or above 8 (except BODY with the right cyberware). NPCs rarely have LUCK.",
                        "Outfit from the budget. You needn't spend it all, especially on cyberware; signature gear (a Rockerboy's instrument, a Tech's tools, a Lawman's issued kit) can go over. Optional: −1 EMP per five pieces of cyberware.",
                        "Tweak anything. These are guidelines; bend them for the story.",
                    ],
                },
                {
                    table: {
                        head: ["Level", "STAT points (max)", "Skill points (max)", "HP", "SP", "Key combat Skill bases", "Key other Skill bases", "Gear", "Cyberware", "Role", "To Harden"],
                        rows: [
                            ["Mook", "33 (6)", "30 (10)", "20–35", "4–7", "10–12", "8–10", "300eb, Poor Quality weapons", "500eb", "—", "+6 STAT points (max 7), +200eb gear, +500eb cyberware, maybe a Role Ability at Rank 2"],
                            ["Lieutenant", "44 (8)", "60 (10)", "30–40", "11–13", "13–14", "10–12", "700eb, no Excellent weapons", "1,000eb", "Maybe (Rank 4)", "+4 STAT points, +300eb gear, +500eb cyberware, likely a Role Ability at Rank 4"],
                            ["Mini-Boss", "52 (8)", "90 (10)", "35–50", "11–15", "14–16", "13–14", "1,200eb", "2,000eb", "Yes (Rank 4)", "+2 STAT points, +800eb gear, +1,200eb cyberware, maybe Rank 6"],
                            ["Boss", "57 (8)", "120 (10)", "45–50", "11–18", "16", "14–16", "3,300eb", "10,000eb", "Yes (Rank 6)", "+5 STAT points, +5,000eb gear, unlimited cyberware (30+ pieces: likely a cyberpsycho at EMP 0), maybe Rank 8"],
                        ],
                    },
                },
            ],
            source: "Core Rulebook pp. 399–400, 412–415; Danger Gal Dossier pp. 150–152; Tales of the RED: Hope Reborn p. 38; Single Shot Pack p. 2",
        },
        {
            id: "hardened",
            title: "Hardened opposition {pill|IR2} {pill|IR3}",
            blocks: [
                { p: "**Hardened** means combat-optimised: a tier that challenges combat-built crews without changing the economy or the number of enemies. A Character is Hardened if **any** of these is true:" },
                {
                    list: [
                        "REF 8 with Evasion 6+",
                        "Attacks at STAT + Skill + modifiers of 15+",
                        "WILL + BODY of 16+",
                        "Owns a weapon worth Luxury or more",
                        "DEX 8 and MOVE 8",
                        "Autofire or any Martial Arts Skill at 6+",
                        "Solo (Combat Awareness) Rank 4+",
                        "Equips any Solo of Fortune gear {warn|IR5 SoF}",
                    ],
                },
                {
                    callout: "A **Hardened crew** is one where every Character is Hardened. If even one isn't, Hardened opponents will probably kill them.",
                    tone: "ice",
                },
                {
                    table: {
                        head: ["Hardened", "Replaces", "How many", "Notes"],
                        rows: [
                            ["Mooks", "Core Mooks", "1 per Edgerunner", "Only against combat-built crews. With any non-Hardened Character in the crew, mix a few in among ordinary Mooks. Loot matches Core Mooks."],
                            ["Lieutenants", "Core Lieutenants", "1 per 2 Edgerunners", "Only against a Hardened crew, never otherwise. In a mixed fight one is worth two Hardened Mooks."],
                            ["Mini-Bosses", "Core Mini-Bosses", "1 per 3 Edgerunners", "For Hardened crews. Deadlier: don't chain several such fights in one job. Apply their gear, cyberware and Role Abilities (decide whether the Veteran took Black Lace before the fight)."],
                            ["Bosses", "—", "—", "Can overwhelm any crew that isn't fully Hardened. Keep for special challenges."],
                        ],
                    },
                },
                {
                    cards: [
                        {
                            title: "A partly Hardened crew {pill|DGD}",
                            blocks: [{ p: "If more of the crew are Hardened than not, add some Hardened enemies. If only a few are, Harden only Mooks and maybe Lieutenants." }],
                        },
                        {
                            title: "Hardening an NPC fast {warn|IR5 SoF}",
                            tone: "ok",
                            blocks: [{ p: "Raise all its attacking and defending Skills by 2 and Tech-upgrade its armour (−1 to every armour penalty, or +1 SP). Hardened NPCs shouldn't carry Poor Quality items unless they're Mooks." }],
                        },
                        {
                            title: "Make Mooks distinct",
                            tone: "note",
                            blocks: [{ p: "Give each one a canned combat line ready in advance: \"I'll hold them off!\", \"This one looks full of parts…\"" }],
                        },
                    ],
                },
                { p: "Hardened stat blocks: [the NPC table](/compendium/npcs).", muted: true },
            ],
            source: "Interface RED vol. 2 pp. 4–5, 10 (Hardened Mooks and Lieutenants); vol. 3 pp. 4–5 (Hardened Mini-Bosses); vol. 5 Solo of Fortune 2045 pp. 106–107; Danger Gal Dossier p. 151",
        },
        {
            id: "opposition",
            title: "Morale and the opposition's side",
            blocks: [
                { p: "Know **why** they fight and what they want: cops who've grabbed their target leave. None of the street's encounters should be to the death; you decide when enemies retreat." },
                { h3: "Morale {pill|SPM}" },
                { p: "At the start of a fight set the opposition's **stress point**: the group breaks once over half are down; or each one once Seriously Wounded; or from Round 5. When it's reached, roll `1d10` on their row. Elite Corp troops rarely break, but may still retreat tactically or on orders." },
                {
                    table: {
                        head: ["Mentality", "Flees or surrenders", "Keeps fighting"],
                        rows: [
                            ["Lost to violence or fully dedicated: raging cyberpsycho, ganger on combat drugs, a Boss's last stand", "1–2", "3–10"],
                            ["Experienced, with a mission or a death wish: hardened ganger, elite security, Mini-Boss", "1–4", "5–10"],
                            ["Trained: experienced ganger, regular security, Lieutenant", "1–6", "7–10"],
                            ["Inexperienced: new ganger or guard, Hardened Mook", "1–8", "9–10"],
                            ["Unsure streetrat: cannon fodder, Mook", "1–9", "10"],
                        ],
                        num: [1, 2],
                    },
                },
                { p: "Quicker: when an enemy reaches Seriously Wounded, roll 1d10: 1–6 it flees, 7–10 it keeps fighting. {pill|Con Jobs}", muted: true },
                { h3: "Don't over- or underscale {pill|SPM}" },
                { p: "For an important fight, prepare a weak, an average and a strong enemy team and roll for which shows up. For reinforcements, run a [Solo Play Clock](#spm-clocks) rolled at the start of each Round: when it empties, backup arrives." },
            ],
            source: "Single Player Mode pp. 19–21; Con Jobs Part 1 pp. 10–11",
        },
        {
            id: "mass-brawl",
            title: "Mass brawls {pill|Hope Reborn}",
            blocks: [
                { p: "For a big fight where the crew fights alongside a crowd of allies against a crowd of enemies." },
                {
                    steps: [
                        "Each side has a **Combat Number**, starting at **10**. Add +1 for each thing in that side's favour: preparations, morale, sabotage done or missed, traps, extra muscle (up to +3), a Lawman's Backup arriving (+1).",
                        "At the **end of each Round**, an opposed **Brawl check**: each side's Combat Number + 1d10, rolled even in Rounds when no Edgerunner is on the floor. The loser's Combat Number drops by 1 (their people fall or flee). Always describe how the fight is going.",
                        "Around the crew there are always as many **trash mobs** as there are Edgerunners: HP 10, no Death Saves, out at 0 HP, and another steps up at once. Every 2 the crew drops in a Round = +1 to their side's next Brawl check.",
                        "Ranged attacks into the crush take **−2**. A natural 1 misses and drops an allied NPC (that side's Combat Number −1); a Solo's Fumble Recovery prevents it.",
                        "Run a countdown of Rounds (the book uses 20) for scripted events. Let the party split; keep everyone in one Initiative queue.",
                    ],
                },
                { h3: "Chaos effects (optional)" },
                { p: "From the second Round, roll 1d6 each Round: **1–2** it hits the crew's side, **3–5** the enemy's, **6** both. The side hit takes −1 to that Round's Brawl check; on the crew's side, a random Edgerunner on the floor suffers it. Then roll 1d10:" },
                {
                    table: {
                        head: ["1d10", "Crew's side", "Enemy side"],
                        rows: [
                            ["1", "Something small explodes: an Edgerunner takes 3d6, no dodging", "An enemy drops to half HP (0 if already below half); Combat Number −1 more"],
                            ["2", "Wall or ceiling falls: `DV15 Evasion` or prone", "An enemy is knocked prone"],
                            ["3", "A gun or turret sprays wildly: 4d6 to an Edgerunner, no dodging", "An enemy dies; Combat Number −1 more"],
                            ["4", "A sniper on the high ground attacks an Edgerunner (Shoulder Arms base 14): 5d6", "An enemy explodes into mist; Combat Number −1 more"],
                            ["5", "A combat-drugged rager stabs an Edgerunner with poison, no dodging", "One enemy stabs another (half HP or 0); Combat Number −1 more"],
                            ["6", "Flashbang: an Edgerunner resists its effects", "An enemy is blinded"],
                            ["7", "Blood on the floor: `DV13 Athletics` or prone", "An enemy falls prone"],
                            ["8", "Electrical sparks: `DV13 Evasion` or **On Fire (Mild)**", "An enemy catches fire (Mild) and spends a Round putting it out"],
                            ["9", "The crowd surges: `DV13 Endurance` or prone", "An enemy is knocked prone"],
                            ["10", "EMP grenade: an Edgerunner resists its effects", "An enemy can't act for a Round"],
                        ],
                        num: [0],
                    },
                },
            ],
            source: "Tales of the RED: Hope Reborn pp. 134–137 (a generic version)",
        },

        // ── NET ───────────────────────────────────────────────────────────
        {
            id: "net-architecture",
            title: "Building a NET Architecture",
            blocks: [
                { p: "How a NET Architecture works for the runner: [The Architecture](/reference/netrunner#arch). Black ICE stats: [Black ICE](/reference/netrunner#ice)." },
                { h3: "Step 0: Difficulty" },
                {
                    table: {
                        head: ["", "Basic", "Standard", "Uncommon", "Advanced"],
                        rows: [
                            ["Password, File and Control Node DV", "6", "8", "10", "12"],
                            ["Interface of a Netrunner with a fighting chance", "2", "4", "6", "8"],
                            ["Interface of a Netrunner who might die before the bottom", "—", "2 or less", "4 or less", "6 or less"],
                        ],
                        num: [1, 2, 3, 4],
                    },
                },
                {
                    steps: [
                        "**Shape**: roll 3d6 for the total number of floors. Roll 1d10: on 7+ there's a branch; keep rolling for more until you miss. Split the floors between the main branch and the branches as you like; no branching before the main branch's 2nd floor. Make one branch the longest, so there's a defined bottom for Viruses.",
                        "**Fill it**, top down: the first two floors on the Lobby table (1d6), the rest on the body table (3d6) for the chosen difficulty. Reroll any Program or Password already rolled. Deeper floors tend to hold the Files and Control Nodes.",
                        "**Fit it to the world**: every File and Control Node needs a meatspace reason (cameras, sprinklers, sirens, conveyor belts, video feeds, door locks, massage chairs, soda machines, air conditioning…). Someone important in the building probably knows the Passwords. Decide which Control Nodes exist and whether a Demon runs them: Active Defenses need a Demon. When in doubt, an Imp.",
                        "**Tune it**: swap any generated Program for another of the same cost, reorder floors, hand-pick floors, and sparingly use one floor from the next difficulty up as a boss floor.",
                    ],
                },
                { h3: "Lobby (first two floors), 1d6" },
                {
                    table: {
                        head: ["1d6", "1", "2", "3", "4", "5", "6"],
                        rows: [["Floor", "File DV6", "Password DV6", "Password DV8", "Skunk", "Wisp", "Killer"]],
                    },
                },
                { h3: "Every other floor, 3d6" },
                {
                    table: {
                        head: ["3d6", "Basic", "Standard", "Uncommon", "Advanced"],
                        rows: [
                            ["3", "Hellhound", "Hellhound ×2", "Kraken", "Hellhound ×3"],
                            ["4", "Sabertooth", "Hellhound, Killer", "Hellhound, Scorpion", "Asp ×2"],
                            ["5", "Raven ×2", "Skunk ×2", "Hellhound, Killer", "Hellhound, Liche"],
                            ["6", "Hellhound", "Sabertooth", "Raven ×2", "Wisp ×3"],
                            ["7", "Wisp", "Scorpion", "Sabertooth", "Hellhound, Sabertooth"],
                            ["8", "Raven", "Hellhound", "Hellhound", "Kraken"],
                            ["9", "Password DV6", "Password DV8", "Password DV10", "Password DV12"],
                            ["10", "File DV6", "File DV8", "File DV10", "File DV12"],
                            ["11", "Control Node DV6", "Control Node DV8", "Control Node DV10", "Control Node DV12"],
                            ["12", "Password DV6", "Password DV8", "Password DV10", "Password DV12"],
                            ["13", "Skunk", "Asp", "Killer", "Giant"],
                            ["14", "Asp", "Killer", "Liche", "Dragon"],
                            ["15", "Scorpion", "Liche", "Dragon", "Killer, Scorpion"],
                            ["16", "Killer, Skunk", "Asp", "Asp, Raven", "Kraken"],
                            ["17", "Wisp ×3", "Raven ×3", "Dragon, Wisp", "Raven, Wisp, Hellhound"],
                            ["18", "Liche", "Liche, Raven", "Giant", "Dragon ×2"],
                        ],
                        num: [0],
                    },
                },
                {
                    cards: [
                        {
                            title: "Example (Core)",
                            blocks: [{ p: "1 File (Eye-Dee DV6) · 2 Password DV8 · 3 Control Node: cameras DV10 · 4 Password DV8 · 5 Asp · 6 Control Node: security door DV10 · 7 Hellhound." }],
                        },
                        {
                            title: "Remember when running it",
                            tone: "threat",
                            blocks: [{ p: "A Netrunner can descend as many floors a Turn as they like unless blocked, but never skips one. Black ICE behind a door gets its free hit if it's faster, and enters at the top of Initiative even if the runner won the Speed Check." }],
                        },
                    ],
                },
                { p: "Pre-made ones: [Ready-made NET Architectures](#sample-architectures).", muted: true },
            ],
            source: "Core Rulebook pp. 209–211",
        },
        {
            id: "home-security-core",
            title: "Buying a NET Architecture (Core prices)",
            blocks: [
                {
                    callout: "These are the **Core Rulebook's** prices. The campaign prices NET Architectures its own way: [Crew HQ: NET Architectures](/reference/crew#net). Use these for NPCs' Architectures and published material.",
                },
                { p: "Everything here is sold only at a Night Market with Personal Electronics, run by a Fixer of Operator Rank 4+. You can't add floors after buying." },
                {
                    table: {
                        head: ["Floors", "Price per floor", "Control Nodes (max)", "Portable?"],
                        rows: [
                            ["3–6", "1,000eb (V. Expensive)", "2", "Yes (a large-backpack server)"],
                            ["7–12", "5,000eb (Luxury)", "3", "No"],
                            ["13–18", "10,000eb (Super Luxury)", "No limit", "No"],
                        ],
                    },
                },
                {
                    table: {
                        head: ["Filling it", "DV6 / DV9", "DV8 / DV13", "DV10 / DV17", "DV12 / DV21"],
                        rows: [
                            ["Password, File or Control Node (by Netrunner DV: 6/8/10/12)", "500eb", "1,000eb", "5,000eb", "10,000eb"],
                            ["Defence on a Control Node (by DV to counter with Electronics/Security Tech: 9/13/17/21)", "500eb", "1,000eb", "5,000eb", "10,000eb"],
                        ],
                    },
                },
                {
                    cards: [
                        {
                            title: "Black ICE",
                            blocks: [{ p: "Same price as for cyberdecks ([programs](/compendium/programs)). Two on one floor: each costs **double**; three on one floor: each costs **triple**." }],
                        },
                        {
                            title: "Demons",
                            blocks: [{ p: "Imp 1,000eb · Efreet 5,000eb · Balron 10,000eb. Never doubled up on a floor; at most **one per six floors**." }],
                        },
                        {
                            title: "Defences by counter DV",
                            blocks: [{ p: "Observation Cameras DV9 (500eb) · Tanglefoot or Electrical Flooring DV13 (1,000eb) · Automated Turret, Automated Melee Weapon, Mini Air Drone, Air Swarm Drone Cloud DV17 (5,000eb) · Automated Blood Swarm, Ground, Large Air and Spider Walking Drones DV21 (10,000eb). The turret's weapon is extra. Full list: [Physical security](/reference/netrunner#security)." }],
                        },
                        {
                            title: "Worked example (Core)",
                            tone: "note",
                            blocks: [{ p: "4 floors (4,000eb) · floor 1 Hellhound + Killer (1,000eb each, doubled) · floor 2 Password DV8 (1,000eb) · floor 3 Hellhound (500eb) · floor 4 Control Node DV8 (1,000eb) running an Automated Turret (5,000eb). **13,500eb**." }],
                        },
                    ],
                },
                { p: "Anything you install can be turned against you. Subtle: cameras and an alarm, a File of the video logs guarded by nasty ICE. Lethal: as many short Architectures as your Fixer can find, each with two turrets. A Netrunner can do nothing until they get within range.", muted: true },
            ],
            source: "Core Rulebook pp. 217–218, 372–374",
        },
        {
            id: "sample-architectures",
            title: "Ready-made NET Architectures {pill|Single Shot Pack}",
            blocks: [
                { p: "Six plug-and-play Architectures, for a Netrunner to run or as a guide to what a place has. Floors top (1) to bottom; Black ICE has no DV. Prices are **Core prices** ([above](#home-security-core)); the campaign's own: [Crew HQ: NET Architectures](/reference/crew#net)." },
                {
                    table: {
                        head: ["Architecture", "Where", "Floors", "Demons", "Core price"],
                        rows: [
                            ["Starter Drone Rig", "Backpack-sized; a drone hobbyist or a crew's drone", "1 Password DV6 · 2 Raven · 3 Control Node: Mini Air Drone DV6", "Imp", "**10,050eb**\n3 floors 3,000 · Password 500 · Node 500 · Raven 50 · Imp 1,000 · Mini Air Drone 5,000"],
                            ["Conapt Security", "A successful edgerunner's conapt; bars, Nomad camps, anywhere cost or portability matter", "1 Password DV6 · 2 Wisp · 3 Control Node: Ground Drone DV6", "Imp", "**15,050eb**\n3 floors 3,000 · Password 500 · Node 500 · Wisp 50 · Imp 1,000 · Ground Drone 10,000"],
                            ["Oasis Security", "Most Continental Brands Oasis stores; small warehouses, executive apartments, low-level Night Markets, cargo trains", "1 Password DV6 · 2 Control Node: Observation Cameras (1 in, 1 out) DV8 · 3 Password DV8 · 4 Hellhound · 5 Control Node: Automated Turret (in the store) DV8", "Imp", "**16,000eb**\n5 floors 5,000 · Password DV6 500 · Nodes DV8 ×2 2,000 · Password DV8 1,000 · Hellhound 500 · Imp 1,000 · Cameras ×2 1,000 · Turret 5,000"],
                            ["Clinic Security", "A clinic or small two-storey business: lobby below, surgery or CEO office above", "1 Password DV6 · 2 Control Node: Observation Cameras (outside, in the elevator) DV6 · 3 File: appointment schedule DV6 · 4 Password DV6 · 5 Wisp · 6 Control Node: Sleep Gas Elevator DV8", "Imp", "**16,050eb**\n6 floors 6,000 · Passwords ×2 1,000 · Node DV6 500 · File 500 · Node DV8 1,000 · Wisp 50 · Imp 1,000 · Cameras ×2 1,000 · Sleep Gas Elevator 5,000"],
                            ["Small Corp Facility", "A five-storey Corp research site, auxiliary office or first foothold in a district; one Architecture for the building", "1 Password DV8 · 2 File: appointment schedule DV8 · 3 Raven, then two branches. **A**: 1a Password DV8 · 2a Hellhound · 3a Control Node: Cleaning Drones DV6. **B**: 1b Password DV10 · 2b Kraken · 3b Control Node: Cameras (1 per floor) DV10 · 4b Control Node: Large Air Drone DV10", "Imp, Efreet", "**88,550eb** plus the cleaning drones: 10 floors 50,000 · Passwords DV8 ×2 2,000 · File DV8 1,000 · Node DV6 500 · Password DV10 5,000 · Nodes DV10 ×2 10,000 · Raven 50 · Hellhound 500 · Kraken 1,000 · Imp 1,000 · Efreet 5,000 · Cameras ×5 2,500 · Large Air Drone 10,000"],
                            ["Vault", "Keeping secrets and treasures", "1 Password DV10 · 2 File: vault manifest DV6 · 3 Control Node: Observation Cameras (outside, inside the vault) DV8 · 4 Hellhound + Killer · 5 Control Node: Vault Door DV10 · 6 Control Node: Automated Blood Swarm (in the vault) DV10 · 7 Hellhound + Scorpion · 8 File: sensitive data DV10 · 9 File: very sensitive data DV12", "Balron", "**100,700eb** plus the vault door: 9 floors 45,000 · Password DV10 5,000 · File DV6 500 · Node DV8 1,000 · Nodes DV10 ×2 10,000 · File DV10 5,000 · File DV12 10,000 · Hellhounds ×2 2,000, Killer 1,000, Scorpion 200 (doubled for sharing floors) · Balron 10,000 · Cameras ×2 1,000 · Blood Swarm 10,000"],
                        ],
                    },
                },
            ],
            source: "Single Shot Pack (free DLC, February 2021) pp. 1, 24–28; reprinted in Interface RED vol. 1 pp. 32–36",
        },
        {
            id: "elflines-gm",
            title: "Running Elflines Online {pill|Elflines}",
            blocks: [
                {
                    cards: [
                        {
                            title: "What it's for",
                            blocks: [{ p: "Blowing off steam after a job, a session zero, or bringing in new characters. Jobs can reach into it: infiltrate or kill off a rival Elfline, or rob a rich player of their loot at gunpoint in real life. Drama: your ELO best friend works for the Corp trying to kill you." }],
                        },
                        {
                            title: "Monsters",
                            blocks: [{ p: "Take any RED Mook block, swap its best ranged weapon Skill for Melee Weapon or Archery (with the weapon), and theme it on a piece of its cyberware: a Boosterganger becomes a gremlin, a Security Officer with Wolvers a bearwolf. Difficulty as for RED characters; ELO fights end quicker, so run more of them. A late threat: the Green Dragon is a Pyro with a ROF 2 Flamethrower." }],
                        },
                        {
                            title: "Loot",
                            blocks: [{ p: "Sparingly: Excellent versions of Armory weapons for epic drops. Monster packs drop gp, a 50gp monster part or Armory items; a dungeon's final boss gives gp equal to the eb of a RED job of that difficulty." }],
                        },
                        {
                            title: "Real life intrudes",
                            tone: "threat",
                            blocks: [{ p: "You can't pause an online game." }],
                        },
                    ],
                },
                { h3: "Daeric Sylar's guide: the leveling path {pill|IR2}" },
                { p: "A city or village is safe from Miasma; dungeons and raids aren't. Raids take an Elfline of 7 unless noted." },
                {
                    table: {
                        head: ["Stop", "Kind", "Rank", "Notes (boss → drop)"],
                        rows: [
                            ["A Elfhold", "City", "0", "Spawn point by Lake Arvish. Do the tutorial but skip its Miasma part: PKers camp new players there."],
                            ["B Hero's Point", "Village", "0–1", "Farm monsters to Rank 1; the quest Reinforcements for Hero's Point gives armour."],
                            ["C Black Mountain Pass", "Dungeon", "1", "A PvP hotspot you must pass; only 2 packs and the Raging Gremlin (Elite Gremlin, always in Bloodrage) need killing, sneak the rest. Quietest on weekday nights."],
                            ["D Autumn Palace", "City", "1–2", "Biggest player hub in the Dark Lowlands: join a beginner Elfline, reach Rank 2."],
                            ["E Old Hero's Point", "Dungeon", "2", "3+ players. Three bosses, return their gems to the gold statue, then Shadow of Pain (Restless Spirit, 70 HP) → Shadow's Charm."],
                            ["F Empty Vein", "Dungeon", "3", "First underground dungeon; PKers wait at the entrance. Miasma Golem, then a timed escape under Zazzolif attack → Golemheart."],
                            ["G Dripping Cove", "Dungeon", "3", "Best Sacred Herb farm (Gremlin Gardener spawns start PvP). Child of Slime (Elite Slime, summons 2 Elite Slimes on death) → Elemental Slime; Children of Slime may drop the Emerald Slimebow."],
                            ["H Port Treasure", "Village", "4", "Second hub; boats need Rank 4; raid staging point."],
                            ["I Deepgrave", "Dungeon", "4", "Layout changes monthly. Ghost of Amberina (Elite Restless Spirit, 70 HP) → Ghostfinger Gloves."],
                            ["J Point of No Return", "Village", "5", "The only elf town on Enthenox; Elite Cursed Heads and Bearwolves nearby."],
                            ["K Firsthold", "Dungeon", "5", "Hunt Elite Zazzolifs for the Treasury key. Treasure Golem summons 2 Cursed Heads at half HP; one (unknown which) must die before the Golem can → Poisonknife."],
                            ["L Scorched Pass", "Dungeon", "5", "Worst PvP chokepoint: whole Elflines block it and charge tolls (passlocked)."],
                            ["M Valley of Cinders", "Dungeon", "6", "Final boss is one of 10 at random, each with its own loot."],
                            ["N Charred Grove", "Dungeon", "6", "Story dungeon; unlocks Twisted Eldertree. Spirit of Enthenox fought twice (Elite Restless Spirit, 60 HP; Spectral Shriek leaves targets Deadly On Fire) and waves of Draglins → Sword of Enthenox."],
                            ["O Whispering Cave", "Dungeon", "7", "Eight Elite Cursed Heads marked with runes, killed in an order printed inside that server's Sacred Herbs Kibble bags → Whispering Orb (guaranteed)."],
                            ["P Rotten Grotto", "Dungeon", "7", "Costs 1 Elemental Slime per entry; near the Scorched Pass PKers; gives the key to the Temple of Slime."],
                            ["Q Temple of Slime", "Dungeon", "8", "Three wings in one go, about 6 hours; locked in (respawn in the antechamber) until you finish."],
                            ["R Razorfire Caverns", "Dungeon", "8", "A maze in Mt. Fire; bosses appear when you corner yourself in dead ends → Cloak of Shadowfang. Secret door to the Altar of Fire."],
                            ["S Altar of Fire", "Dungeon", "9", "Best pre-raid gear → Sword of Arvish, Heart of Mt. Fire."],
                            ["T Port Forsaken", "Village", "9", "Endgame town (Miasmalands expansion); mostly empty."],
                            ["U Bog of Shadows", "Dungeon", "9", "New pre-raid dungeon, overpowered loot → Shadowplate. Ghost quest chains lead to the raids; the secret crypt boss Zarzamel the Cursed (Elite Dragon) → Ring of Dragonkind."],
                            ["V Twisted Eldertree", "Raid", "10", "Needs Charred Grove done; talk to Tree Guardian Selina. Hordes, two elite packs (split the party), two random Valley of Cinders bosses (no loot), then the Elite Dragons Miasmafire Chedul and Miasmafrost Narvix, fought apart: once one dies, the other at 1 HP takes damage only from the weapon that struck the killing blow → Scarlet Blackbow."],
                            ["W Flooded Palace", "Raid", "10", "One boat a day from Port Treasure, for the first Elfline to sign 7 with Captain Pointy-Ear Ravish. Timed and broadcast server-wide: find 4 random bosses with Elite Slime abilities, take their orbs to the throne room, kill Mother of Slime (Elite Slime, 70 HP; summons a Child of Slime at 75% HP and two at 50%, all exploding like Draglins). Loot only from the final chest; time out and you get nothing. (The guide gives both two and three hours.)"],
                            ["X Pit of Dragons", "Raid", "10", "Needs one member who finished Twisted Eldertree. Three rounds, one attempt, fail = locked out a week: 2 random elves vs Karvox the Wise (Elite Dragon); 4 vs Vexrom the Ancient (Elite Dragon, 120 HP); the last elf alone vs Wolvar the Brash (Dragon) → Wolvar's Blessing, Dragonscale Armor and Helm."],
                            ["Y Warlock's Tower", "Raid", "10", "Even trash is Elite. Majordomo (Elite Zazzolif: teleports, summons a Golem each turn, can't be hurt for 2 turns; ends when all Golems die); the War Room (all but one elf shrunk onto a strategy table defending a model Firsthold from Elite Gremlins on Bearwolves); the Void Library; the Warlock (Elite Restless Spirit, 100 HP, 3 phases; between phases drains the healthiest elf to 1 HP and heals that much; at 0 HP fights on until given a Critical Injury)."],
                            ["Z Heart of Miasma", "Raid (4 Elflines)", "10", "Needs Warlock's Tower. Four chambers, each Elfline one a week for 3 hours (Right Atrium: damage races; Left Atrium: simulated PvP; Right Ventricle: two random bosses at once; Left Ventricle: a boat on a slime lake, Pilot Sea Vehicle, 3 Treasure Golems). All four must clear in the same 3 hours to reach Warlock's Soul."],
                        ],
                    },
                },
                { p: "ELO monsters are in [the compendium](/compendium/npcs?cat=Elflines%20monster); making an elf, the named loot and the magic are on [Gear](/reference/gear#elflines). People and elves to meet: [ELO players and characters](/reference/gm-tables#elflines-npcs).", muted: true },
            ],
            source: "Interface RED vol. 1 p. 44 (Elflines Online); vol. 2 pp. 41–49 (Daeric Sylar's Guide to ELO)",
        },

        // ── Playing solo ──────────────────────────────────────────────────
        {
            id: "spm",
            title: "Single Player Mode {pill|SPM}",
            blocks: [
                { p: "RTG's solo-play guide and **GM emulator**: an optional way to play, with the Core Rulebook. Ways to use it:" },
                {
                    table: {
                        head: ["Mode", "How"],
                        rows: [
                            ["Single-player solo", "One player, one or more Edgerunners, no GM."],
                            ["Multiplayer, GM-less", "Everyone plays. The group agrees questions by consensus, or a chosen guide turns ideas into Oracle questions."],
                            ["Assistant GM", "A GM generating missions or encounters on the fly, a night off at the bar, or players resolving **downtime** stories with little GM input."],
                        ],
                    },
                },
                {
                    list: [
                        "A solo crew can be any Roles. A one-person crew may dip into other Roles' skills (some Interface, Maker or Medicine) without spending IP, if you like. Up to six or more Edgerunners, with challenges scaled to match.",
                        "Fudging rolls is allowed, but too much takes the fun out.",
                        "Take notes; the book has blank trackers (NPCs, clocks, investigations, social challenges, Quick and Dirty combat and netruns, missions, Beat Charts, IP).",
                        "Narrate as much or as little as you like.",
                        "With a published mission, use it for NPC details and answering GM-only questions, not for generating the plot.",
                        "Its lists and tables: [Random tables](/reference/gm-tables).",
                    ],
                },
            ],
            source: "Single Player Mode (2025) pp. 5–9",
        },
        {
            id: "spm-oracle",
            title: "The Oracle {pill|SPM}",
            blocks: [
                { p: "Ask a question whenever something is in doubt. Three kinds:" },
                {
                    table: {
                        head: ["Question", "Answered by"],
                        rows: [
                            ["Check question", "A normal Skill Check vs a DV, or an Opposed Check. \"Can Swirl sneak past the cop?\""],
                            ["Closed question", "A concrete yes/no, on the Closed Question Oracle below. Frame it so **yes is the more interesting answer**: \"Will the cops stand and fight?\", not \"Will they run?\""],
                            ["Open question", "The lists: start with one roll each on Verbs, Nouns and Adjectives and interpret; roll more if needed. [SPM lists](/reference/gm-tables#spm-lists). Don't let the dice box you into a story you don't enjoy."],
                        ],
                    },
                },
                {
                    steps: [
                        "Choose a probability, Certain to Impossible.",
                        "Roll **1d100** on its row.",
                        "Apply it and play it out.",
                    ],
                },
                {
                    table: {
                        head: ["Probability", "No", "No, with complication", "Complicated", "Yes, with complication", "Yes"],
                        rows: [
                            ["Certain", "1–5", "6–10", "11–15", "16–40", "41–100"],
                            ["Likely", "1–15", "16–25", "26–35", "36–55", "56–100"],
                            ["50/50", "1–20", "21–30", "31–40", "41–60", "61–100"],
                            ["Unlikely", "1–40", "41–55", "56–65", "66–75", "76–100"],
                            ["Impossible", "1–75", "76–85", "86–90", "91–95", "96–100"],
                        ],
                        num: [1, 2, 3, 4, 5],
                    },
                },
                { p: "\"Is there a police blockade?\" **No**: none tonight. **No, with complication**: no roadblocks, but more patrols. **Complicated**: neither; the question turns into a different problem (cameras along the road, consequences later). **Yes, with complication**: roadblocks, and they're looking for the stolen goods in your trunk. **Yes**: roadblocks; it's the end of the month and they have ticket quotas." },
            ],
            source: "Single Player Mode pp. 12–13, 32",
        },
        {
            id: "spm-challenges",
            title: "Investigations and social challenges {pill|SPM}",
            blocks: [
                { h3: "Investigation" },
                {
                    steps: [
                        "**Set a goal**: the information needed to move on. Don't know it yourself? Aim for one general and one specific piece of information and generate the clues from the lists as you go.",
                        "**Number of Checks**: Simple 3, Average 5, Difficult 7. Stop early if you have enough or it drags.",
                        "**Skills, DVs, actions**: pick the Skill and DV, or an Opposed Check; all the usual rules apply (complementary Checks, taking your time, modifiers). Ask what they find and how.",
                        "**Successes and failures**: a success is a clue; enough clues and you reach the next Beat. On enough failures, **fail forward** with a complication: an **Encounter** (a fight or confrontation), a **Resource Drain** (money, favours, gear), or an **Extended Check** (an extra Education or Streetwise roll to make sense of it). Now and then a full failure is right: park the mission until something (a ransom demand) brings it back.",
                        "**Narrate** the discovery.",
                    ],
                },
                { h3: "Social challenges, by who they're with" },
                {
                    table: {
                        head: ["NPC", "Build", "Resolve"],
                        rows: [
                            ["Background", "Abstract them, or answer four questions: what they look like, what they do, one quirk, a name (roll the lists)", "Narrate it"],
                            ["Supporting (a one-episode guest: the Fixer, the bartender)", "The four questions, maybe a step or two of the Lifepath or \"what do you value most\", maybe a dream-cast actor", "A [Facedown](/reference/general#social) or, usually, a single Skill Check vs a fitting DV; fail forward if needed"],
                            ["Key (villains, key allies, Lifepath friends and enemies)", "Full background and stat block", "A full challenge: below"],
                        ],
                    },
                },
                {
                    steps: [
                        "Set a reasonable goal.",
                        "Set the number of Checks (3 or 5): the Edgerunners must **win the majority**.",
                        "Each is an **Opposed Skill Check** against the NPC, with a Skill matching the approach; vary it (Wardrobe & Style to impress, Bribery, Conversation, even Bureaucracy or Education). Optional: an exploding 10 counts as **two** successes. Situation modifiers apply (−2 to a drunk NPC).",
                        "Success: the goal is reached. Failure: find another way, or fail forward.",
                        "Narrate it.",
                    ],
                },
            ],
            source: "Single Player Mode pp. 13–18",
        },
        {
            id: "spm-combat",
            title: "Quick and Dirty Combat {pill|SPM}",
            blocks: [
                { p: "Ask first whether the fight is needed, or could be a Skill Check or a Facedown. Quick and Dirty Combat resolves a minor fight as a montage; Mini-Bosses and Bosses deserve full fights. When the opposition breaks: [Morale](#opposition)." },
                {
                    steps: [
                        "**Know your combatants**: each NPC's level (Mook, Lieutenant, Mini-Boss, Boss) and who is [Hardened](#hardened) (SPM's stat blocks mark them).",
                        "**Tactics Check**: one Edgerunner vs one enemy, Opposed Tactics (an NPC without it rolls INT alone). Note the winner.",
                        "**Count Attack Checks.** Crew: +1 per member present (NPC helpers like an Exec's Team Members included), +1 per Hardened member, +1 per member with Speedware, +1 if they won Tactics. Opposition: +1 per Mook, +2 per Lieutenant, +3 per Mini-Boss, +4 per Boss, +1 per Hardened member, +1 per member with Speedware, +1 if they won Tactics.",
                        "**Make the attacks**: each is rolled by the character who earned it, with any Skill and weapon they choose. A natural 1 still counts, but they lose their next Attack Check (if any).",
                        "**Compare**: list each side's results, highest against highest, next against next. Ties go to the defender; unopposed Attack Checks win. Someone who can dodge bullets may cancel one Ranged Attack Check aimed at them. Count each side's hits.",
                        "**Outcome**: more hits wins; the losers surrender, flee or die as fits the story. Ignore damage to NPCs. For each hit on the crew, roll that attack's weapon damage **to the body**: normal SP, ablation and Critical Injuries.",
                    ],
                },
                { p: "Losing needn't mean death: capture, escape, or an interruption (roll the Oracle or a faction). Fail forward unless a total party kill suits the story." },
            ],
            source: "Single Player Mode pp. 19–23",
        },
        {
            id: "spm-netrun",
            title: "Quick and Dirty Netrunning {pill|SPM}",
            blocks: [
                { p: "Not for netruns that carry the story." },
                {
                    steps: [
                        "**Set a goal**: take a Control Node, get a File…",
                        "**Size sets the Checks**: 3–6 floors = 3 Checks; 7–12 = 5; 13+ = 7. The Netrunner must succeed at the majority.",
                        "**Make the Checks**, with program bonuses, against DVs or as Opposed Checks. Each Black ICE is a **single Opposed Check**: Slide against its Perception, or trade Attack Checks if fighting.",
                        "**Success**: the goal is reached, but they still take **one hit per failed Check against Black ICE** (a failed Password is assumed retried off-screen). **Failure**: unsafely Jacked Out: hit by every Black ICE they failed against, **and hit again** on the way out (an Asp hit deletes a random program).",
                        "Narrate it.",
                    ],
                },
            ],
            source: "Single Player Mode pp. 23–25",
        },
        {
            id: "spm-clocks",
            title: "Solo Play Clocks {pill|SPM}",
            blocks: [
                { p: "A random countdown for an event whose timing you don't know. Useful to any GM." },
                {
                    steps: [
                        "**Outcome**: what happens when it runs out (the bomb goes off, the NCPD arrives).",
                        "**Dice pool** of d6: 3–4d6 for the short term, 5–8d6 for longer suspense.",
                        "**Triggers**: time (top of each Round, each hour), mechanics (a failed Check) or story (too much noise). Several are fine.",
                        "On each trigger, roll the pool and **remove every die showing 1**. When the pool is empty, the outcome happens. Run several clocks at once if you like.",
                    ],
                },
                {
                    table: {
                        head: ["Clock", "Pool", "Roll when", "Outcome"],
                        rows: [
                            ["Bomb!", "3d6", "Anyone fails a Check to defuse or move it, or rolls a 1 while in its room", "8d6 to everyone in the room; the HQ is destroyed"],
                            ["Corporate Heist", "5d6", "Every failed Stealth or Electronics/Security Tech Check; every in-game minute spent in one room", "A security squad arrives demanding surrender"],
                            ["Strike Team Stalkers", "8d6", "Every failed Perception Check, every loud public display, and once per in-game hour", "The strike team finds and attacks the crew"],
                        ],
                    },
                },
                {
                    cards: [
                        { title: "Scale up", blocks: [{ p: "Remove dice on a 1 or a 6." }] },
                        { title: "The Devil's Luck", blocks: [{ p: "An Edgerunner may remove a d6 to refresh their LUCK pool (once per clock, suggested)." }] },
                        { title: "Reclaiming their time", tone: "ok", blocks: [{ p: "A hard, risky success (hacking the bomb) adds a d6 back." }] },
                        { title: "Degrees of consequence", tone: "threat", blocks: [{ p: "If the pool empties with two or more 1s at once, it's worse: the strike team arrives in an armoured vehicle with a rocket turret." }] },
                    ],
                },
            ],
            source: "Single Player Mode pp. 25–26",
        },
        {
            id: "spm-missions",
            title: "Mission Builder and random Beat Charts {pill|SPM}",
            blocks: [
                { h3: "Mission Builder" },
                { p: "Skip any step." },
                {
                    steps: [
                        "**Who's hiring?** [People of Night City](/reference/gm-tables#spm-people).",
                        "**What's the mission?** [Mission types](/reference/gm-tables#mission-types) and [MacGuffins](/reference/gm-tables#mission-items).",
                        "**Define the focus**: roll the lists until you have who, what, when, where and why.",
                        "**Payment** by difficulty ([job pay](/reference/fixer#hustle)); it can be information, favours or gear.",
                        "**Add a twist** near the end if it needs tension ([plot twists](/reference/gm-tables#plot-twists)). Not every job.",
                    ],
                },
                { h3: "A random Beat Chart" },
                {
                    steps: [
                        "Roll a **Hook**, if you don't already have one.",
                        "Roll a d6 or flip a coin: **odd = Cliffhanger, even = Development**. Then alternate, rolling at the end of each Beat.",
                        "When it's time, roll or choose the **Climax** and **Resolution**. Three cycles of Cliffhanger + Development is usually enough; more is hard to track.",
                    ],
                },
                {
                    list: [
                        "Option: a [Solo Play Clock](#spm-clocks) rolled at the end of each Beat; when it empties, go to the Climax.",
                        "If a result doesn't fit after a few minutes' thought, reroll or pick (a neighbouring row is fine).",
                        "**Future Beats**: roll the next Beat at the start of the current one, for more structure.",
                        "The tables: [random Beat Chart](/reference/gm-tables#random-beat-chart). What each Beat means: [A few good Beats](#beats).",
                    ],
                },
                { h3: "Campaigns" },
                { p: "Keep a running list of loose ends as hooks: rescued NPCs, people you owe, enemies made, Lifepath ties. Missions are episodes, campaigns seasons; side arcs are fine; follow the dice when they veer." },
            ],
            source: "Single Player Mode pp. 28–30",
        },

        // ── Tools ─────────────────────────────────────────────────────────
        {
            id: "tables",
            title: "Random tables",
            blocks: [
                { p: "Everything you roll on is on its own page: [Random tables](/reference/gm-tables). Among them: street encounters by time of day, district hooks, rumours, Vendit and bodega contents, screamsheet and headline generators, Gunpath, the Datepath, Kibble flavours, the Single Player Mode lists (words, places, factions, people, missions, plot twists, encounters), Mook complications and Mini-Boss promotions, and what's playing in the clubs." },
                { p: "Weather: [Night City weather](/reference/living#weather). Night City Nightmares has optional urban-legend rules; it asks players not to read them, so they aren't in this reference.", muted: true },
            ],
        },
        {
            id: "tarot",
            title: "Night City Tarot {pill|NC Tarot}",
            blocks: [
                { p: "Optional: rare, wild Critical Injuries. You need the 22 Major Arcana of any tarot deck (the DLC has printable cards)." },
                {
                    list: [
                        "**When**: three or more damage dice from a Melee or Ranged Attack come up 6. Draw the top card and apply it **instead of** the normal Critical Injury.",
                        "Only for an Attack against a **single target**: never grenades, rockets or anything with an area of effect.",
                        "Only if **both** attacker and defender can suffer Critical Injuries (not if a drone is involved).",
                        "A card that inflicts several Critical Injuries: **each** deals its 5 bonus damage straight to HP, unless the card says otherwise.",
                        "Then put the card on the bottom and put the deck away: **one card per session**.",
                        "Don't reshuffle until the campaign has seen every card once.",
                        "Older decks swap Strength and Justice (VIII or XI). Use one of each.",
                    ],
                },
                {
                    table: {
                        head: ["Card", "Effect"],
                        rows: [
                            ["0 The Fool", "All the victim's cyberware stops working for 1 hour; dead cyberlimbs act like dismembered meat limbs (but still hang there). If that leaves them unable to sense an opponent, their Checks take another −4 (as in smoke or darkness). No cyberware: Foreign Object and 3d6 Humanity Loss instead."],
                            ["I The Magician", "The GM picks one of the victim's cyberware: destroyed (not beyond repair). The victim is **Deadly On Fire**. No cyberware: Deadly On Fire, and one worn or held weapon malfunctions (an Action to clear)."],
                            ["II The High Priestess", "Foreign Object, but instead of retaking the bonus damage when moving more than 4 m/yds on foot in a Turn, they must beat `DV15 Resist Torture/Drugs` or take 3d6 straight to HP."],
                            ["III The Empress", "The next **three** successful Attacks against a single opponent this combat each inflict a Critical Injury, whatever the damage dice. Works for Light Melee Weapons; not for biotoxins, poisons, stun batons or other weapons that can't normally cause Critical Injuries."],
                            ["IV The Emperor", "The GM picks a **player** to choose one Critical Injury from the Head table and one from the Body table; the victim suffers both."],
                            ["V The Hierophant", "**Double** damage, after armour and any multipliers. If it was made with a weapon, the weapon is destroyed beyond repair."],
                            ["VI The Lovers", "Hits the head even if aimed elsewhere. A Melee Attack also puts the victim in a grapple with the attacker, as the defender."],
                            ["VII The Chariot", "The victim's armour in that location is ablated 5 more points, even if the Attack didn't get through."],
                            ["VIII (or XI) Strength", "**+25 damage**, added to the roll before SP and any multipliers."],
                            ["IX The Hermit", "Lost Eye **twice** (the penalty applies once). If that leaves them unable to sense an opponent, their Checks take another −4."],
                            ["X Wheel of Fortune", "Ranged: the GM picks a new target at random in place of the intended one. Melee: whoever caused the draw falls prone and misses. Either way the weapon malfunctions (an Action to clear)."],
                            ["XI (or VIII) Justice", "Winded: for the next minute, −5 to Evasion against Melee Attacks and no dodging Ranged Attacks at all."],
                            ["XII The Hanged Man", "Knocked prone; Spinal Injury and Whiplash."],
                            ["XIII Death", "The victim rolls one Death Save at once. Fail: 0 HP and unconscious for 1 minute; on waking, they regain 3d6 Humanity (up to their maximum)."],
                            ["XIV Temperance", "The victim chooses one limb to be Dismembered and a different one to be Broken."],
                            ["XV The Devil", "Hits the head even if aimed elsewhere; Brain Injury and Lost Ear."],
                            ["XVI The Tower", "Cracked Skull, Crushed Windpipe and Whiplash, with **no** bonus damage. For 1 hour they feel no pain and ignore the Seriously Wounded Wound State."],
                            ["XVII The Star", "Ranged: passes through and ricochets into a second enemy within 20 m/yds, chosen by the GM (if there's none, it hits the first target again); the ricochet always hits, in the body, with new damage. Melee: Broken Ribs and Collapsed Lung."],
                            ["XVIII The Moon", "Foreign Object twice, once in the body and once in the head. From a Melee Attack with a melee weapon, the weapon is stuck in the victim and the attacker is disarmed."],
                            ["XIX The Sun", "If the victim carries grenades or other explosives, the GM picks one to explode at once. If not, the GM picks a non-weapon item on them to destroy beyond repair."],
                            ["XX Judgement", "Crushed Fingers on one hand and Dismembered Hand on another."],
                            ["XXI The World", "Whoever caused the draw takes an extra Turn right after this one: +5 to any Skill Check, no Wound State penalties, no Death Save if Mortally Wounded."],
                        ],
                    },
                },
                { p: "The Critical Injury tables: [Wounds](/reference/general#wounds).", muted: true },
            ],
            source: "Night City Tarot (DLC, October 2021) pp. 2–5",
        },
        {
            id: "quick-rulings",
            title: "Quick rulings",
            blocks: [
                {
                    table: {
                        head: ["Situation", "Ruling"],
                        rows: [
                            ["Arm wrestling {pill|Con Jobs}", "Opposed Athletics. BODY 5 or less: −2. If one has BODY 9 or more, their opponent takes −2."],
                            ["Drinking challenge {pill|Con Jobs}", "Seven shots in a row: `DV20 Resist Torture/Drugs` to stay standing; fail by 5 or more and it gets sloppy."],
                            ["Lights out {pill|Con Jobs}", "Shooting out or hacking off all the floodlights: low light, −1 to sight-based Checks without countermeasures (low-light vision etc.)."],
                            ["Cargo container door {pill|Con Jobs}", "Thin cover, 25 HP; `DV15 Pick Lock` or `DV21 BODY` to force."],
                            ["Darkened glass partition {pill|Con Jobs}", "Thin cover, 15 HP."],
                            ["Re-activating a used day pass or wristband {pill|NC2045}", "`DV13 Electronics/Security Tech`"],
                            ["Switching off in-ride ads {pill|NC2045}", "`DV13 Basic Tech`"],
                        ],
                    },
                },
            ],
            source: "Con Jobs Part 1 pp. 11–12, 16; Con Jobs Part 2 p. 12; Night City 2045 pp. 302, 311",
        },
        {
            id: "sample-dvs",
            title: "Sample DVs for improvising {warn|Mission Kit}",
            blocks: [
                { p: "Anchors from the Mission Kit's missions." },
                {
                    table: {
                        head: ["Task", "Check"],
                        rows: [
                            ["Spot a broken dummy camera", "`DV13 Perception` or `DV9 Electronics/Security Tech`"],
                            ["Get a bouncer talking", "`DV13 Conversation`"],
                            ["Talk a bouncer out of checking your story", "`DV15 Conversation` or `Persuasion`"],
                            ["Bribe a bouncer to look away", "100eb and `DV17 Bribery` (500eb: DV15)"],
                            ["Create a distraction", "DV13–15: a fake warning `DV15 Persuasion`; pay locals 20eb to throw garbage `DV13 Bribery`; blow a street lamp `DV13 Electronics/Security Tech`"],
                            ["Hide in a camera's blind spot", "`DV13 Stealth` (room for one)"],
                            ["Hardwire a camera's junction box", "`DV15 Electronics/Security Tech`"],
                            ["Open a back door", "`DV13 Pick Lock`; or a `DV15 BODY` check (no Skill) to pry it quietly; or 25 damage to break it (loud)"],
                            ["Find someone's number through contacts", "`DV15 Streetwise`"],
                            ["Win over a crowd with a stunt", "`DV17` Skill Check (or opposed)"],
                            ["A safe without the key", "`DV15 Pick Lock` on the manual override; lift the key `DV13 Pick Pocket`; recall a known flaw in the model `DV21 Concentration`, `Deduction` or `Education`"],
                            ["Sneak down a guarded hallway", "`DV9 Stealth` per action"],
                            ["Recognise gang tattoos", "`DV13 Streetwise`"],
                            ["Get a witness to talk", "A 50eb bribe and Bribery, or `DV15 Persuasion`"],
                            ["Weave through a crowd in a chase", "`DV13 Evasion`"],
                            ["Steer a parachute under fire / catch a falling ally", "`DV13` / `DV15 Athletics`"],
                            ["Bluff or bargain with a hostile Solo", "`DV17 Acting`, `Business`, `Bribery` or `Trading`"],
                        ],
                    },
                },
                { p: "The box set also has devices hacked with one Interface roll (a camera DV8, a street camera DV9, a dead elevator DV9, a floodlight DV6, a mounted turret DV12). That's a box-set shortcut: in Core they're Control Nodes in a NET Architecture ([The Architecture](/reference/netrunner#arch)), or quickhacks in the 2070s.", muted: true },
            ],
            source: "Edgerunners Mission Kit: Karaoke Night pp. 3–6; The Jacket pp. 7, 10–12, 16, 19, 30",
        },
        {
            id: "convert-2020",
            title: "Converting Cyberpunk 2020 weapons {pill|Old Guns Never Die}",
            blocks: [
                {
                    steps: [
                        "Doesn't fire bullets, shells, explosives or arrows, or has special rules? It's an **Exotic** weapon: find a RED exotic that matches, or work one out with the GM (beware balance).",
                        "Pick the closest RED **weapon type**. It sets everything but accuracy and reliability: damage, Autofire multiplier, magazine and ammo, ROF, hands, cost, concealability. 2020 range and availability are dropped.",
                        "**Flatten WA**: 2020 WA −1 or worse → 0; +1 or better → +1 (that makes it Excellent).",
                        "**Flatten reliability**: 2020 Unreliable (UR) → **Poor Reliability**: on a Critical Failure attacking, it Malfunctions and needs an Action to clear before it fires or swings again. Other reliabilities don't matter.",
                        "**Quality**, sold at the highest it qualifies for: Poor = Poor Reliability with +0 WA; Standard = +0 WA and not Poor Reliability; Excellent = +1 WA, even with Poor Reliability (an Excellent gun can still jam: price it accordingly).",
                        "Strip the old attachments and replace them with RED ones. A 2020 magazine bigger than RED's standard: consider an Extended or Drum Magazine. Non-exotic weapons have **3 attachment slots**; needing more makes it Exotic. Some attachments change concealability.",
                        "The GM sets the final cost by market value.",
                    ],
                },
                { p: "Example: the Stolbovoy St-5 (a 2020 assault rifle with a Smartgun Link, 30 rounds) → Assault Rifle, Shoulder Arms, 5d6, 35 rounds with an Extended Magazine, ROF 1, 2 hands, not concealable, Autofire (4), Suppressive Fire, Smartgun Link: **1,100eb** (500 + 500 Smartgun Link + 100 Extended Magazine).", muted: true },
            ],
            source: "Old Guns Never Die (DLC, November 2020) pp. 2–3",
        },
        {
            id: "minigames",
            title: "Video-game minigames {pill|Segotari Power} {pill|optional}",
            blocks: [
                { callout: "Silly optional table rules inspired by in-world games. The campaign doesn't use them." },
                {
                    cards: [
                        {
                            title: "Dice Stacking",
                            blocks: [{ p: "In combat, a player who rolls a die's maximum must, at the end of their Turn, stack all the dice rolled for that Attack Check and its damage. If the tower falls while stacking or within 7 minutes, their character takes a random Critical Injury to the head." }],
                        },
                        {
                            title: "Inyo",
                            blocks: [{ p: "Each player starts the session with an Inyo token. On a natural 1 on a d10 they may hand it to the GM and reroll until it isn't a 1. The GM may spend a collected token after rolling a d10 to reroll once (keeping the second result); the token goes back to its player." }],
                        },
                        {
                            title: "The Main Character",
                            blocks: [{ p: "One chess piece in the middle of the table. A player who rolls a 10 on a d10 takes it: their Edgerunner can't be Critically Injured, but they must narrate the character's inner monologue nonstop. It goes back to the middle on their 1, or passes to anyone else who rolls a 10." }],
                        },
                        {
                            title: "Parlor Panic",
                            blocks: [{ p: "The GM keeps a 52-card deck minus Jokers, Aces and face cards. At the start of combat, after Initiative, shuffle and deal the GM and each player three cards. Whenever anyone rolls a d10 for a character, vehicle, program or hazard, anyone may play a card matching the roll: what it was rolled for takes 5 damage straight to HP, SDP or REZ. Played cards go back in the deck." }],
                        },
                        {
                            title: "Tactical Overwatch",
                            tone: "ok",
                            blocks: [{ p: "An ROF 1 Action: `DV15 Tactics`. On a success, each member of your crew gets +1 (a Complementary Skill Check bonus) to any one Check before the end of their next Turn. The only one usable as a straight rule." }],
                        },
                    ],
                },
            ],
            source: "Segotari Power (DLC, October 2025) p. 12",
        },
        {
            id: "make-a-table",
            title: "Rolling a list of any length {pill|SPM}",
            blocks: [
                { p: "Your own list, rolled with RED's dice." },
                {
                    table: {
                        head: ["Entries", "Roll and ranges"],
                        rows: [
                            ["3", "1d6: 1–2, 3–4, 5–6"],
                            ["4", "1d100: 1–25, 26–50, 51–75, 76–100"],
                            ["5", "1d6: 1, 2, 3–4 (twice as likely), 5, 6"],
                            ["6", "1d6"],
                            ["7", "1d10: 1–2, 3, 4, 5, 6–7, 8, 9–10"],
                            ["8", "1d10: 1–2, 3, 4, 5, 6, 7, 8, 9–10"],
                            ["9", "1d10: 1, 2, 3, 4, 5–6, 7, 8, 9, 10"],
                            ["10", "1d10"],
                            ["11", "2d6: 2 to 12 (a bell curve: 7 is 16.7%, 2 and 12 are 2.8% each)"],
                            ["12", "2d10: 2–5, 6–7, 8, 9, 10, 11, 12, 13, 14, 15, 16–17, 18–20"],
                            ["13", "2d10: 2–4, 5–6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16–17, 18–20"],
                            ["14", "2d10: 2–4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16–17, 18–20"],
                            ["15", "2d10: 2–4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18–20"],
                            ["16", "2d10: 2–3, 4, 5, 6 … 16, 17, 18–20"],
                            ["17", "2d10: 2–3, 4, 5 … 17, 18, 19–20"],
                            ["18", "2d10: 2, 3, 4 … 17, 18, 19–20"],
                            ["19", "2d10: each result 2–20"],
                            ["20", "1d100 in bands of 5"],
                        ],
                        num: [0],
                    },
                },
                { p: "2d10 totals cluster around 11 (10%), so the middle entries come up most and the ends least: put the common results in the middle.", muted: true },
            ],
            source: "Single Player Mode pp. 85–90",
        },
    ],
    sources: [
        "Cyberpunk RED Core Rulebook: GM sidebars pp. 220, 231, 276; NET Architectures pp. 209–211, 217–218, 372–374; Running Cyberpunk pp. 388–408; NPCs pp. 412–415",
        "Edgerunners Mission Kit: The Jacket, Karaoke Night (GM advice and sample DVs)",
        "Interface RED vol. 1 (Elflines Online p. 44; Single Shot Pack architectures pp. 32–36); vol. 2 (Hardened Mooks and Lieutenants pp. 4–10; Daeric Sylar's Guide to ELO pp. 41–49); vol. 3 (Hardened Mini-Bosses pp. 4–5; Collecting the Random pp. 52–62)",
        "Interface RED vol. 5, Solo of Fortune 2045 pp. 106–108 (Mercenary Level)",
        "Danger Gal Dossier pp. 150–152 (NPC levels, Hardening, building NPCs)",
        "Tales of the RED: Street Stories pp. 4, 175; Tales of the RED: Hope Reborn pp. 6, 38, 121, 134–137, 186–187",
        "Single Player Mode (2025) pp. 5–30, 85–90",
        "Free DLC: Old Guns Never Die (2020), Single Shot Pack (2021), Night City Tarot (2021), Listen Up! to JonJonTheWise (2023), Listen Up! to Rob Mulligan (2023), Going Quiet (2025), So You Missed Gen Con (2025), Segotari Power (2025), Con Jobs Parts 1–2 (2026)",
        "Night City 2045 pp. 302, 311",
    ],
};
