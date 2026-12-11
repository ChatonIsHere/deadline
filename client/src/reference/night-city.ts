import type { Entry, Kind } from '@shared/compendium';
import { PAPERS } from '@shared/compendium/papers';
import {
    advisorySeatsBlock,
    brandsBlock,
    bylinesBlock,
    corpsBlock,
    corpsNowBlock,
    crimeBlock,
    gangsBlock,
    gangsNowBlock,
    nomadNationsBlock,
    othersOnFileBlock,
    peopleBlock,
    radioBlock,
    securityBlock,
} from './compendium-world';
import { itemBlock } from './from-compendium';
import type { RefContent } from './types';

// The setting: Night City's history, timeline, corporations, gangs and factions, government and law, media, culture and slang.
// The campaign is set in the 2070s: the Mission Kit's Edgerunner's Handbook is how Night City is now, and comes first.
// Everything set in 2045 (Core Rulebook, Night City 2045, the Atlas, Gang Guide, Danger Gal Dossier, Tales of the RED) is background, tagged by era or source.
// Places live on the Districts & places page; money, housing and Lifestyle on Living in Night City. Player-safe: no adventure secrets.
// The factions, people, music, slang, legends, crimes and papers tables come from the compendium (compendium-world.ts).

/** Fixers and public figures of the 2070s, in the Mission Kit's order */
const FIXERS_NOW: [Kind, string][] = [
    ...(['dakota-smith', 'muamar-reyes', 'rogue', 'padre', 'wakako-okada', 'lucius-rhyne', 'kurt-hansen', 'jack-mausser', 'mama-welles', 'johnny-silverhand', 'kerry-eurodyne', 'lizzy-wizzy', 'rearview', 'jeremy-taylor', 'maximum-mike', 'morgan-blackhand', 'boa-boa-weyland', 'david-martinez'] as const).map((id): [Kind, string] => ['people', id]),
    ['npcs', 'adam-smasher'],
];

/** People to know, 2045, by name */
const PEOPLE_2045: [Kind, string][] = [
    ['people', 'bes-isis'], ['people', 'billy-joe-brentwood'], ['people', 'blacklist'], ['people', 'brick-coleman'], ['people', 'david-ling-po'], ['people', 'dillon-murphy'], ['people', 'edward-michaels'], ['people', 'wu-chii-lee'],
    ['people', 'eran-malour'], ['people', 'father-kevin'], ['npcs', 'fiona-hayes'], ['people', 'fireman'], ['people', 'fox'], ['people', 'franklin-mbolu'], ['people', 'garven-haakensen'], ['people', 'green-thumb'], ['people', 'hornet'],
    ['people', 'kenshiro-saeba'], ['people', 'the-knife'], ['people', 'lucius-rhyne'], ['people', 'max-hammerman'], ['people', 'michiko-sanderson'], ['npcs', 'mister-kernighan'], ['people', 'nostradamus'], ['people', 'the-other-dr-bob'],
    ['people', 'phoenix-redwyne'], ['people', 'queen-morosha'], ['people', 'recluse'], ['npcs', 'rex-royale'], ['people', 'rogue'], ['npcs', 'the-gentleman-hr'], ['npcs', 'woodchipper'],
];

/** Interface RED vol. 5's bylines */
const BYLINES: [Kind, string][] = [
    ['people', 'angie-wu'], ['people', 'gf-bits'], ['people', 'jackie-mcgee'], ['people', 'je-munroe'], ['people', 'jericho-hunt'], ['npcs', 'jumpshot'], ['people', 'kelly-oddmeyer'], ['people', 'lana-smithee'], ['people', 'lindsey-tabor'],
    ['people', 'miller-marcus'], ['people', 'thompson'], ['people', 'ziggy-front-page'],
];

/** The people with a stat block: their compendium entry is the block, so what they're known for is here */
const NPC_KNOWN = {
    'adam-smasher': { known: "Arasaka's full-borg enforcer, nearly a century old by rumour: an ex-Marine turned edgerunner, put in a borg body on a lifetime contract after RPGs ended his career. Led massacres in the 4th Corporate War, rumoured to have survived the 2023 nuke, now said to be back in Night City (or someone claiming to be him)." },
    'fiona-hayes': { role: 'Media', known: "Net 54's star investigator: ambushes targets on camera somewhere public, often in hiding; rumoured not the first Fiona." },
    'mister-kernighan': { role: 'Fixer', known: 'Ex-Port Authority IT; runs quarterly **Midnight Markets** for the elite (aerozeps, Cryo-Max suits, one-offs); cat Kosmos.' },
    'rex-royale': { role: 'Fixer', known: 'Protection racket and community Solos on the Combat Zone edge (One Block).' },
    'the-gentleman-hr': { role: 'Fixer', known: 'Loan shark at the Highcourt Plaza Hotel, known for being reasonable ("dead clients can\'t repay"); his own Garden Patch.' },
    woodchipper: { role: 'Nomad', known: 'Linear-framed Fixer at her garage in Santo Domingo: settles disputes between nomad packs for the Aldecaldos (dock space, camping lots) and runs a clearing house for Fixers trading with the packs, mostly heavy weapons from decommissioned Badlands military sites. No weapons allowed; won\'t deal with Corps.' },
    jumpshot: { known: 'Freelance combat-zone journalist' },
};

/** Papers in Night City 2045's order, the ID Scanner (a gear entry) fourth */
const PAPER_ORDER = PAPERS.map((e) => e.id);
PAPER_ORDER.splice(3, 0, 'id-scanner');
const paperRank = (e: Entry) => PAPER_ORDER.indexOf(e.id);

export const nightCity: RefContent = {
    eyebrow: "Cyberpunk RED · The setting",
    blurb: "Night City in the 2070s, where the campaign is set (history, districts, megacorps, gangs, fixers, nomads, the law, tech and everyday life), then the full timeline from 1990 to 2076, the world's history and the Time of the Red, the corporations, every gang and faction, organised crime, cops and security firms, the City Council and the law in 2045, papers and getting around, people to know, media and radio, culture and urban legends, and the streetslang.",
    sections: [
        {
            id: "now",
            title: "Night City in the 2070s {warn|Mission Kit}",
            blocks: [
                { callout: "**The campaign is set in the 2070s.** This is Night City as it is now. Everything tagged 2045 on this page is background: use it where the Mission Kit is silent (prices, papers, licences, travel times, the courts), and the 2070s wherever they disagree." },
                { p: "After the Unification War NUSA troops reached the outskirts in 2070; councilman Lucius Rhyne called in Arasaka, whose supercarrier in Coronado Bay sent them home. Under the **Arvin Accord** Night City is an **international free city**, part of neither North California nor the NUSA. **Mayor Lucius Rhyne** runs it, Arasaka dominates its politics and is its largest employer, and the megacorps bought their seats on the City Council. The Mission Kit sets lore, not prices: costs on the [Living](/reference/living) page and in the 2045 sections still apply unless noted." },
                {
                    cards: [
                        {
                            title: "What changed since 2045",
                            blocks: [{ p: "The city is no longer a free port inside the Free State of NorCal. 911 is no longer a free automated service. The NCPD went private. Netwatch took over the CitiNets and the open Data Pool is gone. Kibble gave way to scop. Districts moved or were renamed: today's Heywood stands on the old South Night City, the nuked Corporate Center is now the Corporate Plaza, Pacifica's resort became two combat zones, the old Executive Zone and New Westbrook became Westbrook, Old Japantown's people went north to Kabuki and then Japantown, and Little China moved to Watson." }],
                        },
                        {
                            title: "Who's who",
                            blocks: [{ p: "Megacorps: [The megacorps](#corps-now). Gangs: [The gangs](#gangs-now). Fixers and famous names: [Fixers and public figures](#fixers-now). Cops, MaxTac, REO Meatwagon and Netwatch: [Law and authorities](#law-now)." }],
                        },
                    ],
                },
            ],
            source: "Edgerunners Mission Kit, Edgerunner's Handbook pp. 15–17, 28–32",
        },
        {
            id: "districts-now",
            title: "The districts, 2070s {warn|Mission Kit}",
            blocks: [
                { p: "Districts have risen, fallen and even moved since the founding. Six districts, each with subdistricts. Every place, map code and the 2045 districts with their Security and Utility Codes: [Districts & places](/reference/districts)." },
                {
                    table: {
                        head: ["District", "Subdistrict", "What it's like", "Worth knowing"],
                        rows: [
                            ["City Center", "Corporate Plaza", "Megacorp regional HQs (Arasaka, Biotechnica, Kang Tao, Militech, Petrochem). Few places are more secure: NCPD and Corp guards everywhere.", "The View: luxury mall. Arasaka Memorial under Arasaka Tower. Memorial Park. Arasaka Academy. Empathy (BD club)."],
                            ["City Center", "Downtown", "Two worlds: gleaming avenues, dark alleys where rich and poor mix.", "Electric Orgasm: unlisted bar where edgerunners plan gigs. 7th Hell club. Jinguji clothing. N54 and Night Corp HQs."],
                            ["Heywood", "The Glen", "Seat of city government; tidy round Reconciliation Park, shabby at the edges. NCPD protects the government first.", "City Hall. El Coyote Cojo (Valentinos bar). Embers (exec club). Time Machine music store."],
                            ["Heywood", "Vista del Rey", "Heywood's poorest, Valentinos turf, gangs nibbling at the edges.", "Delamain HQ (the AI-run cab company). Mercado Sonora market by Megabuilding H5. Dicky Twister. La Catrina."],
                            ["Heywood", "Wellsprings", "Safe middle-class housing by the City Center; old and shabby further out.", "Bulwark shopping centre. The defunct water treatment plant is a quiet meeting spot."],
                            ["Pacifica", "Coastview and West Wind", "**Combat zone.** The half-built resort the city abandoned; the Council cut water, power and CitiNet. The Voodoo Boys run it as a de facto government.", "Batty's Hotel: Voodoo Boys base with a local market. Grand Imperial Mall (unfinished). Pacifica Serenity Bible Church (Haitian community). Eden Beach Mega Ride (ruined)."],
                            ["Pacifica", "Dogtown", "**Combat zone** held by Colonel Kurt Hansen's BARGHEST militia. The black-market heart of the West Coast: anything, if you'll pay.", "EBM Petrochem Stadium: the black market, powered by a crashed aerozep's fission engine. Black Sapphire tower and its elite club. Heavy Hearts."],
                            ["Santo Domingo", "Arroyo", "Automated factories under constant retooling; tight Corp security.", "Dewdrop Inn: low-rent motel to lie low, unless 6th Street is after you. Night City Prison. Red Dirt bar. Arasaka Industrial Park."],
                            ["Santo Domingo", "Rancho Coronado", "Corp-built suburb for Arroyo's workers, slowly crumbling.", "A real public high school. Psychiatric Health centre (cyberpsychosis). Tripple Xtreme gym and fight pit (Animals)."],
                            ["Watson", "Arasaka Waterfront", "Arasaka's main western port, locked down. Not Arasaka, not getting in.", "Konpeki Plaza: the city's most exclusive hotel."],
                            ["Watson", "Kabuki", "Chinese-diaspora bazaar almost as illicit as Dogtown: buy anything but safety.", "Kabuki Roundabout stalls (brands cheap). Ho-Oh (Tyger Claws casino). Lizzie's Bar (Mox BD club). No-Tell Motel (automated)."],
                            ["Watson", "Little China", "The first megabuildings; condos beside brothels and gambling dens.", "**The Afterlife**: Rogue's edgerunner bar, prove yourself to get in. Night City Medical Center (Trauma Team). Urmland Street: clothes, flashy cyberware. Tom's Diner. Riot."],
                            ["Watson", "Northside Industrial", "Dead Co-Prosperity Sphere factories, now gang hideouts and warehouses.", "Maelstrom's All Foods factory. Totentanz (any gang welcome under Maelstrom's rules)."],
                            ["Westbrook", "Charter Hill", "Clean, safe and lower-upper class: proof you've climbed out.", "Kiroshi campus. Dynalar HQ. Red Queen's Race (invite-only BD club)."],
                            ["Westbrook", "Japantown", "Entertainment hub; the Tyger Claws take a cut of every eddie.", "Cherry Blossom market (goods found nowhere else). Jig-Jig Street. Clouds. Dark Matter. Fourth Wall Studios."],
                            ["Westbrook", "North Oak", "Estates of the super-rich, private security that shoots first. No invite, no entry.", "Columbarium. Chram Denya Jinja shrine. North Oak Casino and Country Club (AV only). Arasaka Estate. Villa Eurodyne."],
                        ],
                    },
                },
                { p: "Outside: the **Badlands**, desert left by climate change and exploitation; **Biotechnica Flats**, the protein (worm) farms south of the city; **Coronado Bay**. Megabuildings are numbered (H4, H5, H8…).", muted: true },
            ],
            source: "Edgerunners Mission Kit, Edgerunner's Handbook pp. 17–23",
        },
        {
            id: "history-now",
            title: "How Night City got here {warn|Mission Kit}",
            blocks: [
                {
                    steps: [
                        "**Founding.** Richard Night planned a self-sufficient, defensible, corporate-friendly model city. He bought land cheap after a massacre in Morro Bay and brought in Petrochem, Asukaga & Finch and Arasaka to clear and finance it. **Coronado City**: the hills were levelled into the bay to make new land, the harbour dredged for big cargo ships, every neighbourhood planned theme-park style.",
                        "**Night's murder.** Shot dead in his penthouse on **20 September 1998**; the killer was never caught. The city was renamed **Night City** and, without him, organised crime moved in.",
                        "**The Mob Wars.** About a decade of crime-family rule, new gangs and cyberterrorism. When the mob muscled in on Corp business, the Corps struck back: **by 2011** Corp-funded troops had broken the underworld and installed a puppet mayor. The official histories call it a golden age.",
                        "**Early 21st century.** The Corps wrote the laws; money went to rich districts, poor ones decayed, and the combat zone grew inch by inch. Corps fought each other through deniable edgerunners: the **client → fixer → edgerunner** chain dates from then and still holds.",
                        "**4th Corporate War.** Arasaka and Militech fought in the streets; thousands fled. It ended for Night City with a small nuke that destroyed **Arasaka Towers** and the Corporate Center; the blast liquefied the landfill, so an earthquake came with it. The NUSA says Arasaka did it; Arasaka blames Militech- and NUSA-backed terrorists under Johnny Silverhand; rumours name Morgan Blackhand or an elite Aldecaldo squad, the Lobos.",
                        "**Time of the Red.** Red skies from war debris. Materials and labour were impossible to get until the nomads, led by the **Aldecaldos** (veterans of rebuilding LA, Chicago and Mexico City), came en masse on contract with their own supplies. By **2045** much of the city was recovered or rebuilding with megabuildings; from **2052** the Corps raised new towers.",
                        "**Dreaming once more.** The recovered Corps pushed the nomads out, **bought seats on the City Council** and avoided electing a mayor (no Corp would let a rival own the one person in charge). In the 2060s boom Night City became one of the West Coast's most influential cities, and the Council planned to turn **Pacifica** into a world-class resort.",
                        "**War changes everything.** The Unification War stopped Pacifica's build-out and crashed the economy. South California sided with the NUSA; North California, Night City's state, opposed it. In **2070** NUSA troops reached the outskirts; councilman **Lucius Rhyne** asked Arasaka for help, an Arasaka supercarrier sailed into **Coronado Bay**, the NUSA withdrew and the **Arvin Accord** was signed. Night City became an international free city, Rhyne was elected **mayor by popular acclaim**, and Arasaka openly dominates city politics again.",
                    ],
                },
            ],
            source: "Edgerunners Mission Kit, Edgerunner's Handbook pp. 15–17",
        },
        {
            id: "world-now",
            title: "The world: Collapse to Unification {warn|Mission Kit}",
            blocks: [
                {
                    cards: [
                        {
                            title: "The Collapse (1990s)",
                            blocks: [{ p: "The US fell apart under environmental ruin, inequality, plague, corruption and greed: martial law, and several states declared themselves **Free States**. Meanwhile the Corps merged flesh and machine." }],
                        },
                        {
                            title: "The Corporate Wars",
                            blocks: [{ p: "Four in the modern era. The 4th began as two small Corps fighting over a third; one hired **Militech**, the other **Arasaka**, and the two forgot their clients and fought each other. It wrecked supply chains and cities, the DataKrash destroyed the Net, and it ended after the nuke in Night City: the US **nationalised Militech**, Japan **confined Arasaka** to its own sphere. Details: [The Corporate Wars](#corp-wars)." }],
                        },
                        {
                            title: "The Time of the Red (the Red Decades)",
                            blocks: [{ p: "Red skies from the nuke, orbital strikes and firestorms; decades of rebuilding supply lines. President **Elizabeth Kress** ruled under martial law, her reach barely past the Mississippi. **Netwatch** failed to recover the Net and walled it off with the **Blackwall**, between the new **CitiNets** and the AI-ruled **Old Net**. Kress stepped down; a new constitution created the **New United States of America (NUSA)**, whose first president, **David Whindam**, came from the Corp ranks, as did his successor." }],
                        },
                        {
                            title: "The Unification War (the Metal Wars)",
                            tone: "threat",
                            blocks: [{ p: "NUSA President **Rosalind Myers** (elected 2065, ex-CEO of Militech) set out to bring the Free States back under federal rule with nationalised Militech forces. It ended in 2070 at Night City. Most Free States joined the federal government, keeping some autonomy, in exchange for peace. For now." }],
                        },
                    ],
                },
            ],
            source: "Edgerunners Mission Kit, Edgerunner's Handbook pp. 3–6",
        },
        {
            id: "corps-now",
            title: "The megacorps {warn|Mission Kit}",
            blocks: [
                corpsNowBlock(),
                { p: "Also named in the Mission Kit: **Petrochem** (HQ in the Corporate Plaza) and **SovOil**, both CHOOH2 licensees; **Network 54 (N54)** and **WNS** (news and broadcast); **Dynalar** (cyberware, Charter Hill); **Rocklin Augmentics** (invented the Neuroport: [2070s tech](#tech-now)); **Orbital Air**; **EBM**; **Asukaga & Finch**; **Delamain** (AI-run cabs); **Combat Cab**; **All Foods** (NUSA food giant and chain); **Jinguji** (clothing); **Zhirafa** (cargo aerozeps); gunmakers **Budget Arms, Constitutional Arms, Rostovi, Techtronika, Tsunami Arms**. The 2045 picture of each is in [Corporations, 2045](#corps).", muted: true },
            ],
            source: "Edgerunners Mission Kit, Edgerunner's Handbook pp. 8, 14, 17–24, 29–31",
        },
        {
            id: "gangs-now",
            title: "The gangs {warn|Mission Kit}",
            blocks: [
                gangsNowBlock(),
                { p: "The 2045 gangs, many of them still around in some form: [Gangs and factions](#gangs).", muted: true },
            ],
            source: "Edgerunners Mission Kit, Edgerunner's Handbook pp. 10, 25–28",
        },
        {
            id: "fixers-now",
            title: "Fixers and public figures {warn|Mission Kit}",
            blocks: [
                { p: "Fixers are the backbone of the edgerunning economy, from street-corner rats to corner offices that work only for Corps. The ones edgerunners deal with specialise by job type, trade or district, and most gigs flow through them." },
                peopleBlock(FIXERS_NOW, "2070s", NPC_KNOWN, false),
            ],
            source: "Edgerunners Mission Kit, Edgerunner's Handbook pp. 1, 6, 18, 22, 27, 31, 34, 37",
        },
        {
            id: "nomads-now",
            title: "Nomads",
            blocks: [
                { h3: "In the 2070s {warn|Mission Kit}" },
                { p: "Born in the Collapse, when families and groups took to the road for work, they grew into millions and into nations of their own. City folk saw them as a necessary evil: called thieves and raiders, yet needed as labour, construction crews, carnival and circus shows, and smugglers. In the Time of the Red they kept goods moving between cut-off cities and rebuilt war-torn ones." },
                { p: "Then construction firms underbid them, mass media beat their shows, and one nation, **Meta**, betrayed the rest: able to \"speak corpo\", its shipping company **DTS** undercut everyone and locked in exclusive contracts until it was North America's biggest transporter. The rest chose between long-term Corp contracts (food and money for autonomy) and freedom at the risk of a slow cultural death." },
                { p: "In Night City the most common are the **Aldecaldo Nation** (from East Los Angeles; led the post-war rebuild). The **Jodes** formed in 1993. The **Wraiths** are exiles who raid Badlands traffic. Nomads call non-nomads **statics**." },
                { h3: "In 2045 {pill|2045}" },
                { p: "Nomads carry almost everything since the war cut global shipping: land convoys of 100+ vehicles on guarded **Nomad High Roads**, Nomad-run armoured maglev lines to Chicago and St. Louis, **Ship Rats** (sea nomads, ex-anti-pirate crews who took over their ships), and **Sky Pirates** (aerozep nomads and **Deltajocks** flying suborbital scramjets). Citizenship is fluid: you can be a citizen of the Pacifica Confederation, Night City and a Nomad Family at once." },
                nomadNationsBlock(),
                { p: "Others seen around the city: the Dorado Family (Reclaimers who ran NCART in 2045), the Vyriy (Russian sea nomads, allied with the Consortium), the Darangen, the Navad family, and packs outside the Seven Nations such as the Steel Vaqueros. Nomad rules and packs: [Nomad](/reference/nomad).", muted: true },
            ],
            source: "Edgerunners Mission Kit, Edgerunner's Handbook pp. 5, 16, 27–28, 33; Core Rulebook pp. 259, 303, 336–337; Single Player Mode p. 48; Night City 2045 pp. 20, 45",
        },
        {
            id: "law-now",
            title: "Law and authorities {warn|Mission Kit}",
            blocks: [
                {
                    cards: [
                        {
                            title: "City government",
                            blocks: [{ p: "Mayor **Lucius Rhyne**, elected by acclaim after the Arvin Accord. City Hall is in the Glen. The megacorps bought seats on the City Council and Arasaka dominates its politics. As an international free city, Night City answers to no state or nation." }],
                        },
                        {
                            title: "The NCPD",
                            tone: "threat",
                            blocks: [{ p: "Serves its megacorp masters: assume every cop is corrupt (if not them, their partner or boss). Recently **privatised** under a **non-cop CEO** who replaced the chief: half the force fired, patrols cut, tickets over stopping or solving crimes. **911 costs 5eb a minute**, and investigations run on citizens' \"donations\". Still armed like a small army: armoured vehicles, AVs, every kind of gun. Clears squatter camps violently." }],
                        },
                        {
                            title: "MaxTac",
                            tone: "threat",
                            blocks: [{ p: "The militarised anti-cyberpsycho force. Its funding stays a priority because every action is a PR win, and as the rest of the NCPD weakens it answers crimes well outside its brief: land on its radar and they put you down, cyberpsycho or not. Early adopters of experimental gen-four chrome have ended up full of holes, and full borgs are on its watchlist just for existing." }],
                        },
                        {
                            title: "REO Meatwagon",
                            tone: "threat",
                            blocks: [{ p: "The city's cut-rate ambulance contractor for everyone Trauma Team won't touch (most people): ancient duct-taped ambulances, half the patients dead before the hospital, some never arriving, rumoured links to scavs. Some good paramedics; don't count on getting them." }],
                        },
                        {
                            title: "Netwatch",
                            blocks: [{ p: "Polices the Net and monitors AI development. Has run the CitiNets since the 2050s, throttles the data flow, and probably reads your email." }],
                        },
                        {
                            title: "Facilities",
                            blocks: [{ p: "**Night City Prison** (Arroyo). **Night City Center for Psychiatric Health** (Rancho Coronado), whose \"safe space\" programme isolates patients completely. **City Hall** (the Glen)." }],
                        },
                    ],
                },
                { p: "The Mission Kit gives no courts, sentences or weapon laws: use [The law, 2045](#law-2045), with the NCPD now private.", muted: true },
            ],
            source: "Edgerunners Mission Kit, Edgerunner's Handbook pp. 9–12, 16–18, 20, 28–30, 32",
        },
        {
            id: "tech-now",
            title: "2070s technology {warn|Mission Kit}",
            blocks: [
                { p: "Lore only: the rules are on [Cyberware](/reference/cyberware#neuroport), [Netrunner](/reference/netrunner#quickhack) and [Weapons](/reference/weapons#firearm-types).", muted: true },
                {
                    cards: [
                        {
                            title: "Cyberware generations",
                            blocks: [{ p: "1990s mind/machine interfaces and myomar (synthetic muscle). Militaries fitted **gen zero** chrome, tested on troops in Central and South America. Commercial chrome skipped a first generation straight to **gen two**: celebrity runway chrome (Johnny Silverhand praising a woman's Teknics 2350 eyes quadrupled their sales). The frenzy peaked in the 4th Corporate War (FBCs for hazardous work; the \"cyberpillow\" you could install in a cyberarm). The Red brought less production and more street innovation, later absorbed by the Corps: **gen three**, defined by the Neuroport. **Gen four** is in development, bleeding edge for the ultra-rich or for poor test subjects." }],
                        },
                        {
                            title: "The Neuroport",
                            blocks: [{ p: "A central OS for all your body's cyberware: it ends the old conflicts between independent implants (a cybereye's frame rate against a cyberhand's reflexes), gives faster upgrades, firmware updates and maintenance readouts, and powers most implants from its battery. An idea of **Jacinda Hidalgo**, transhumanist CEO of **Rocklin Augmentics** (her goal: one mind across several bodies), copied by bigger Corps. Most people get one in **childhood**; learning it is in many primary-school curricula, early fitting is tied to better adult outcomes, and families who can't afford one face predatory loans or back-alley ripperdocs. Standard: shard slots, a holophone and HUD linked to brain and optics, interface plugs (**personals**). Even cheap regurgitated gen-two chrome is retooled to need one." }],
                        },
                        {
                            title: "Reading a Neuroport",
                            tone: "note",
                            blocks: [{ p: "Eyes glow **blue** while transferring data or money or accessing a computer, **gold** while on a call. Thought-calls sound artifacted to the listener (repeated words, odd word order). Trauma Team clients' Neuroports call TT in an emergency. The NCPD says random quickhack attacks are \"down a whole five percent\"." }],
                        },
                        {
                            title: "Fashionware",
                            blocks: [{ p: "Most common: **EMP Threading**, the metal lines in everyone's faces, once believed to shield from EM radiation and purely cosmetic. Also programmable hair, custom eye colours and designs, skin pattern and hue changes, light tattoos." }],
                        },
                        {
                            title: "Cyberpsychosis",
                            blocks: [{ p: "Officially doesn't exist: a public blanket term for dissociative disorders linked to cybernetics. Not caused by simple replacement limbs but by pushing far past baseline (cutting off a healthy arm for a mantis-blade arm), with other biological, neurological or environmental factors (coerced, ill-fitted or painful implants charged to your pay are a risk). Many sufferers just show low empathy or poor impulse control and hurt no one; rampages are rare but loud news, which suits MaxTac's budget. Treatment: therapy (drugs, braindance, talk), social connection, rest, and **immunoblockers** (anti-rejection plus anti-depressants or anti-psychotics). Beware ripperdocs selling cheap synthetic opioids as immunoblockers: addictive and useless. Rules: [Humanity](/reference/general#humanity)." }],
                        },
                        {
                            title: "The Net, the Blackwall and the CitiNets",
                            blocks: [{ p: "The unstandardised early Net was fixed in **2014** by the **Ihara-Grubb Transformation Algorithms** (IGTA; Nobuhiko Ihara and Janice A. Grubb). **Rache Bartmoss** hid the **DataKrash** in them as a dead-man switch: when he was killed it scrambled files across almost everything and released the **R.A.B.I.D.S.** (Roving Autonomous Bartmoss Interface Drones). Netwatch shut the access points; many servers ran on in abandoned cities, and rumour says the Old Net's AIs struck a deal. **Ziggurat** built the first CitiNet on old public-dataterm backbones; inter-city traffic moves only in quick, Netwatch-regulated bursts. The **Blackwall** separates the Old Net from the CitiNets, but points of connection exist. In the **2050s Netwatch shut Ziggurat down**, took the CitiNets and classified its files. Netrunners **deep dive** by sliding along the Blackwall from one point of a CitiNet to another; fall in and your brain is eaten. Maybe the AIs wanted the Blackwall." }],
                        },
                        {
                            title: "AVs",
                            blocks: [{ p: "Aerodynes: flying cars, vans and trucks on ducted jet fans, easier to fly than aircraft. For the rich." }],
                        },
                        {
                            title: "Braindance",
                            blocks: [{ p: "Recorded (**scrolled**), edited and played through a **wreath**: you feel everything. Commercial BDs have **limiters**; **XBDs** are illegal black-market BDs with the limiters down or off (deaths included), intense, often badly tuned, and can fry you. Also used for therapy, and to pacify, brainwash and torture (common in some prisons). 90% of BDs are porn." }],
                        },
                        {
                            title: "CHOOH2",
                            blocks: [{ p: "\"Chew-two\": the world's commonest fuel, a Biotechnica biofuel from the GM wheat *Triticum Vulgaris Megasauvis*, licensed to Petrochem and SovOil. More farmland grows it than food." }],
                        },
                        {
                            title: "Guns",
                            blocks: [{ p: "**Power** weapons: the least advanced, reinforced for modern rounds; more damage, ricochet trick shots (Masamune, Carnage, Crusher). **Smart** weapons sync with your Neuroport through a personal or subdermal grip; their gyrojet rounds swerve mid-flight, so smoke, mist and darkness won't hide you (Yukimura, Shingen, Zhuo). **Tech** weapons are railguns: slow, but they fire through walls and cover, and their sights show faint outlines through thin obstacles (Omaha, Satara, Nekomata). Monoblades and monowires: one-molecule edges plus vibration." }],
                        },
                    ],
                },
            ],
            source: "Edgerunners Mission Kit, Edgerunner's Handbook pp. 7–14; Rule Book p. 35",
        },
        {
            id: "everyday-now",
            title: "Everyday life in the 2070s {warn|Mission Kit}",
            blocks: [
                { p: "Prices and Lifestyles stay as on [Living in Night City](/reference/living).", muted: true },
                {
                    cards: [
                        {
                            title: "Housing",
                            blocks: [{ p: "From the bottom: homeless (the NCPD violently clears squatter camps; the city fumigates the sewers as if sleepers were vermin) → lower megabuilding floors, mouldy small-complex flats or a trailer in an outskirts camp, shared bathroom → middle megabuilding floors, roomier, your own bathroom, some with only wall vending-machine food → **Corp-subsidised housing** (clean city flats for middle management, small homes in Rancho Coronado for important factory staff) → top floors of skyscrapers and secure towers, or a house in Charter Hill or North Oak." }],
                        },
                        {
                            title: "Food",
                            blocks: [{ p: "**Kibble** (dog food for people) was the staple before the Unification War; now only the desperate eat it. Most food is **scop**: worms farmed in Biotechnica Flats, ground to paste, moulded, flavoured and dyed. \"Veg\" comes from algae and soy; vat cheese, some cloned fruit and in-vitro meat. Real food is a luxury, since farmland goes to CHOOH2 wheat. Rumour has guerrilla gardens and livestock in Pacifica." }],
                        },
                        {
                            title: "Getting stuff",
                            blocks: [{ p: "With the eddies, just buy it: chain stores (All Foods, a Kiroshi outlet), or remote order from a dataterm if you'll pay delivery; markets, alleys and back streets for the personal (riskier) touch. Scarce or illegal? A Fixer, or the black markets of **Kabuki** or **Dogtown**; or steal it and face the consequences. Beyond your reach, the manufacturer sells at double ([Fixer](/reference/fixer#sourcing))." }],
                        },
                        {
                            title: "Getting around",
                            blocks: [{ p: "Walking (or assisted walking) is still the commonest way within a subdistrict. **NCART** is cheap and reliable; Night Corp bought it in 2068 after poison-gas attacks on the subway. Driving through your personal is possible but the NCPD says it causes accidents and frowns on it. Taxis: **Combat Cab** or **Delamain** (run by an AI). AVs are for the rich. The Mission Kit gives no fares or times: use the 2045 ones in [Getting around, 2045](#travel-2045)." }],
                        },
                        {
                            title: "Staying in touch",
                            blocks: [{ p: "Your Neuroport has a holophone: calls show a reconstructed face in a HUD box if the data's sent, plus texts. Handheld holophones serve as second lines or burners (speaker or earbuds). Calls and email **inside Night City are free** on your plan; outside goes by satellite and costs a small fortune (Netwatch probably reads your mail). Public dataterms charge by the minute, for those without a holophone or avoiding a trace. Letters need a private courier: a few eddies for a street kid, a few hundred for an armed, reputable one." }],
                        },
                        {
                            title: "News",
                            blocks: [{ p: "**N54 News** and **WNS** control most news and sell packaged content to nearly everyone else. Netwatch throttles the CitiNets, so netsites are dry text and images; the old **Data Pool** of shared video, audio and text is gone." }],
                        },
                        {
                            title: "Fun",
                            blocks: [{ p: "Hundreds of clubs, bars, casinos, gambling dens, brothels and BD clubs, the odd museum or cinema. Broadcast and cable vid: only **WNS** and **Network 54** (sanitised news, reality dramas, talk shows; current hit *Watson Whore*). Radio is strong: at least **14 stations** (107.3 Morro Rock Radio among them) plus pirate radio and TV (old shows, rebel propaganda). Video games, books and screamsheets on shard or pulp. BDs are 90% porn; XBDs are illegal." }],
                        },
                    ],
                },
            ],
            source: "Edgerunners Mission Kit, Edgerunner's Handbook pp. 29–32",
        },
        {
            id: "timeline",
            title: "Timeline, 1990–2076",
            blocks: [
                { p: "One timeline from the Core Rulebook (to 2045), Night City 2045 (the city's own dates) and the Mission Kit (to 2076). Rows from the last two are tagged. The Mission Kit's last entry is 2076: the campaign's year is the GM's call.", muted: true },
                {
                    table: {
                        head: ["Year", "What happened"],
                        rows: [
                            ["1990", "The **Gang of Four** (NSA, CIA, DEA and FBI under the Vice President) stage a secret coup that ends federal democracy; states start ignoring Washington as **Free States**. First Central American Conflict: maimed veterans drive demand for cyberware."],
                            ["Early 1990s", "USSR breaks up; the Neo-Soviets ally with Western Europe. First arcology (Jersey City): 16 begun, left half-built by 1996 and filled with squatters. DEA designer plagues wipe out coca and opium crops; Chile, Ecuador and Afghanistan collapse; drug war across the Americas. First biologic interface chips (Munich). AV-4 developed for riot control. Colombian drug lords nuke New York in retaliation for Bogotá (15,000 dead)."],
                            ["1991", "Biotechnica develops **CHOOH2**; artificial muscle fibre developed at Stanford. Richard Night draws up plans for Coronado City {pill|NC2045}."],
                            ["1992", "Treaty of 1992: the European Economic Community and the Eurodollar. Night gets Arasaka, EBM and Petrochem to fund Coronado City {pill|NC2045}."],
                            ["1993", "First nomad packs: the **Aldecaldos** (ex-East Los Angeles) and the **Jodes** (farmers pushed off their land). California's National Guard sides with San Francisco against federal paramilitaries and the state secedes, dynamiting the passes from Nevada and Arizona. Construction of Coronado City begins {pill|NC2045}."],
                            ["1994", "World Stock Market Crash after the US is caught manipulating markets. New space race (US, EC, Neo-Soviets); the Kilimanjaro mass driver begun. Coronado City incorporated; Richard Night University (later Night City University) founded {pill|NC2045}."],
                            ["1996", "**Collapse of the United States**: local governments fail, 1 in 4 Americans homeless, the Nomad (Homeless) Riots, nomad packs spread from the west coast, first boostergangs; the Constitution suspended, martial law."],
                            ["1997", "**Mideast Meltdown**: a limited thermonuclear war glasses most of the Middle East; world oil supply halves. Rockerboy Manson murdered in England: his name becomes the word for political musicians."],
                            ["1998", "Drought turns the Midwest into a dust bowl and kills the family farm. A 10.5 quake drowns 35% of Los Angeles (~65,000 dead). **20 September: Richard Night assassinated**; the city is renamed Night City and the mob takes power."],
                            ["1999", "Martial law brings the Uniform Civilian Justice Code and the Federal Weapons Statute. The Wasting Plague (to 2000) kills ~14 million in the US before a Japanese vaccine. The New-Soviet Party takes Russia."],
                            ["2000", "Millennium cults; mass suicides on 1 January. Tycho Colony and a lunar mass driver; Crystal Palace begun at L-1. First \"extended family\" posergangs."],
                            ["2001", "The WorldSat network lays the Net's framework."],
                            ["2002", "Food Crash: a plant virus wipes out Canadian and Neo-Soviet crops; the US is accused of biowarfare. California formally declares itself a Free State {pill|NC2045}."],
                            ["2003", "Second Central American War (the US invades Colombia, Ecuador, Peru and Venezuela; troops stranded). Media Tesla Johanneson exposes the NSA; the Gang of Four is swept away; elections resume under heavy Corp influence."],
                            ["2004", "**1st Corporate War** (EBM vs Orbital Air). First cloned tissue in vitro. Johanneson assassinated in Cairo. Rocklin Prosthetics founded."],
                            ["2005", "Cybermodem (cyberdeck) invented."],
                            ["2006", "1st Corporate War ends when Orbital Air commandos capture EBM's CEO Ulf Grunwalder. First human clone (mindless; lives 6 hours)."],
                            ["2007", "Braindance developed at UC Santa Cruz. Playland by the Sea bought and rebuilt by Tower of Dark {pill|NC2045}."],
                            ["2008", "**2nd Corporate War** (SovOil vs Petrochem over South China Sea oil). A US assault on the Russian platform MIR XIII starts the Orbital War, ended when Tycho drops a two-ton rock on Colorado Springs. Cross Continental Maglev, Washington D.C.–Night City {pill|NC2045}."],
                            ["2009", "The Mob War begins in Night City. ESA drops a five-ton rock off Washington D.C. as a warning."],
                            ["2010", "2nd Corporate War ends unofficially (Petrochem's losses); decades of cold war follow. Network 54 controls 62% of US broadcasting. Human clones viable but personality-less: spare parts for the rich."],
                            ["2011", "Corp troops break Night City's mob and install a puppet mayor; mass evictions begin chronic homelessness. Crystal Palace finished; ESA/Soviet Mars landing. The Forlorn Hope opens {pill|Hope Reborn}. Northern Separation War, NorCal vs SoCal, wrecks the highways {pill|NC2045}."],
                            ["2012", "Northern Separation Treaty ends the NorCal–SoCal war {pill|NC2045}."],
                            ["2013", "**13 April: the Johnny Silverhand concert riot** at Arasaka's Night City complex (18 dead, 51 wounded); the old HQ is gutted and replaced by twin towers. Altiera Cunningham creates **Soulkiller**; Arasaka kidnaps her to weaponise it. Netwatch made worldwide by a US/EuroTheatre treaty. First true AI at Microtech. City police, fire and services restored."],
                            ["2014", "The **Ihara-Grubb Transformation Algorithms** redesign the Net; Rache Bartmoss hides the DataKrash in them. Chromer gang turf wars; a city official first calls an area \"the Combat Zone\" {pill|NC2045}."],
                            ["2016", "**3rd Corporate War** (Merrill, Asukaga & Finch vs the Rothstein Fund), fought mostly in the Net."],
                            ["2020", "**Carbon Plague**: a Corp AV crash near Night City releases a nanotech plague for two weeks; it kills adults and orphans the young. The Chicago Rebuilding Project unites nomads under the Aldecaldo and Jode Families."],
                            ["2021", "CINO tries to take over bankrupt IHAG; OTEC steps in. Arasaka and Militech take sides: the **4th Corporate War** begins, with Night City a regular battleground."],
                            ["2022", "Bartmoss killed in a Corp raid; two weeks later the DataKrash triggers. The 4th Corporate War goes hot."],
                            ["2023", "Arasaka virus bombs destroy the Chicago Rebuilding Project. The DataKrash infests 78.2% of the Net; **5 March**: Netwatch's Magnificent Curtis triggers IGTA Dissolution Prime and the Net dies. **Seven-Hour War**: the Highriders declare independence with ortillery strikes on both sides. **20 August: the Night City nuke** destroys Arasaka Towers and the city centre (over 500,000 dead and 250,000 more after; Night City 2045 says nearly a million). President **Kress** nationalises Militech and expels Arasaka from the US. **The Time of the Red** begins; Arasaka splits into three factions; the remaining US becomes a dictatorship under Kress's State of Emergency. Andrew Rocklin disappears."],
                            ["2025", "The 4th Corporate War ends (a three-year mop-up). Netwatch declares the Net officially down; Alt Cunningham founds the Ghost World. Arasaka is Japan-only for a decade; the EU is mostly restored."],
                            ["2026–2030", "**The Diaspora**: displaced groups Reclaim cities abandoned since the 1990s, with nomad convoys between them. Mass looting of old tech; local businesses replace dead Corps. AIs creep into old city nets to join the Ghost World."],
                            ["2027", "The military base north of the city swears allegiance to NorCal as the Estero Bay Military COG {pill|NC2045}."],
                            ["2028", "Miriam Night and Night Corp's new charter: districts run by City Managers sitting as a City Council, no mayor (the Glen, Heywood, Hot Zone, Little China, Little Europe, New Westbrook, NorCal Military Base, Old Japantown, Pacifica Playground, South Night City, University District, Upper Marina, Watson Development) {pill|NC2045}."],
                            ["2029", "The Second Comming cult car-bombs construction sites; Max Hammerman re-forms MAX-TAC as a private company, hunts and executes the cult and bills the City Council {pill|NC2045}."],
                            ["2030", "Reconstruction of Night City begins. **Ziggurat** founded; the first CitiNet and the first Data Pool go live in Night City. Rocklin Augmentics reborn with its Signature Cybernetics Series. Refugees from the radioactive centre resettle the suburbs (to 2035)."],
                            ["2031", "Shinobu Nakagawa buys a Council seat for Kabuki; the Night City School District abolished {pill|NC2045}."],
                            ["2033", "A 7.3 earthquake: liquefaction sets reconstruction back months or years {pill|NC2045}."],
                            ["2035", "Corps rebuild factories; nomads reopen ports and railways and restart regional trade; the First Wave Cities reclaimed (to 2045). Night City Spaceport begun; the Heywood Industrial Zone made a district {pill|NC2045}."],
                            ["2036", "Varicella-H (\"V-H\", slurred as \"Nomad Pox\") epidemic and anti-nomad mobs; Biotechnica's vaccine, distributed with Night Corp and Trauma Team, has it under control by mid-2037. The Port of Night City splits from South Night City. Playland by the Sea reopens {pill|NC2045}."],
                            ["2037", "Charter Hill splits from New Westbrook. City Hall and the Hall of Justice open. Sister Shelly Simpson buys Rancho Coronado's seat, empty since her death later that year {pill|NC2045}."],
                            ["2038", "Heywood splits into Santo Domingo and North Heywood {pill|NC2045}."],
                            ["2039", "Zhirafa's GRAF3 construction robot. The Dorado Family claims the Reclamation Zone and takes over NCART and NCTC; Night Corp proposes megabuildings {pill|NC2045}."],
                            ["2040", "First megabuildings, part-financed by Corps housing their workforce; the NCCS funds Megabuilding H10. SK Securities buys a seat for the Heywood Docks {pill|NC2045}."],
                            ["2041", "**Badlands Incident**: Jodes and Aldecaldo convoys escorting CHOOH2 tankers clash a day east of the city (3 tankers exploded, 15 dead); a month of near-war until Ziggy \"Front\" Page shows SovOil and Petrochem drivers started it; the Jodes set up their own camp {pill|NC2045}."],
                            ["2042", "Downtown secedes from Little Europe; Brick Coleman buys the Old Combat Zone's seat; Hayato Nakagawa takes over the Tyger Claws {pill|NC2045}."],
                            ["2043", "Continental Brands spins itself out of Petrochem. Ziggurat reaches London and Melbourne."],
                            ["2044", "Netwatch fails to clear rogue AIs from the Old Net; **Blackwall** construction begins and old nodes are sealed {warn|Mission Kit}. Lucius Rhyne leads a district-wide strike in the Watson Development; 6th Street deputized for North Heywood {pill|NC2045}."],
                            ["2045", "The present of the Core Rulebook and Night City 2045. The Bozo clown civil war begins at Hilaria."],
                            ["2051", "\"Bird flu\" kills 7,000 in Night City (a deadlier outbreak follows in 2059); the city sets out to wipe out every bird within city limits {warn|Mission Kit}."],
                            ["2052", "The Hot Zone is finally cleared; a new Corporate Center begins and the Corps plan their HQs there {warn|Mission Kit}."],
                            ["2053", "New US Constitution ratified; Kress steps down after 30+ years; **David Whindam** (Biotechnica exec turned political operative) elected first NUSA President {warn|Mission Kit}."],
                            ["2050s", "Netwatch shuts Ziggurat down and takes over the CitiNets {warn|Mission Kit}."],
                            ["2062", "Caribbean Exodus: islanders flee rising seas {warn|Mission Kit}."],
                            ["2065", "**Rosalind Myers**, ex-CEO of Militech, elected third NUSA President {warn|Mission Kit}."],
                            ["2067", "An Arasaka bodyguard foils an assassination attempt on the Emperor of Japan: big goodwill for Arasaka. The Mox form after Lizzie Borden's murder {warn|Mission Kit}."],
                            ["2068", "Night Corp buys NCART after poison-gas attacks on the subway {warn|Mission Kit}."],
                            ["2069", "**Unification War**: the NUSA attacks the allied Free States to \"reunify America\" {warn|Mission Kit}."],
                            ["2070", "An Arasaka supercarrier arrives in Coronado Bay; the war ends with the **Arvin Accord** (Treaty of Reunification). Night City becomes an international free city {warn|Mission Kit}."],
                            ["2072", "The Voodoo Boys drive off an NCPD task force and become the de facto authority in western Pacifica {warn|Mission Kit}."],
                            ["2076", "An Arasaka–Militech incident damages the Corporate Center; the media call it terrorism by unknown forces; rumour says it was the last stand of edgerunner David Martinez {warn|Mission Kit}."],
                        ],
                    },
                },
            ],
            source: "Core Rulebook pp. 236–241, 246, 267–282, 284–294 (errata v1.25: Rocklin vanished in 2023); Night City 2045 pp. 10–14; Edgerunners Mission Kit, Edgerunner's Handbook pp. 4–6, 12, 15, 26, 30; Tales of the RED: Hope Reborn p. 9",
        },
        {
            id: "dark-future",
            title: "How it got this way: 1990–2045 {pill|2045}",
            blocks: [
                { p: "The 20th-century slide: cities collapsed into clean corporate business districts ringed by Combat Zones, with guarded corporate suburbs outside. States broke away as **Free States** (North and South California, Texas, Oregon, Washington, the Dakotas). Drought made a New Rustbowl; Agricorps bought up the surviving farms. Homeless millions took to the freeways, preyed on by boostergangs. Plagues (the **Wasting Plague** of 1999 killed ~14 million in the US). Cybernetics, cyber-enhanced soldiers and police, and the first **cyberpsychosis**. Endless foreign wars. And **technoshock**: change faster than people could absorb, met by retreating into corporate neo-feudalism, by the anti-tech Neo-Luddites, or by adding machines to yourself: the Edgerunners." },
                {
                    cards: [
                        {
                            title: "The Gang of Four",
                            blocks: [{ p: "President James Richard Allen (amiable, manipulated) and Vice President **Harold Harrison Hunt** ran a cabal of the NSA, CIA, DEA and FBI. DEA bio-agents destroyed SouthAm coca and Central Asian poppy fields (1991) to destabilise lithium-rich Chile and Bolivia; drug wars followed, with SouthAm guerrillas striking inside the US and the New York nuke. CIA arms sales laundered through foreign markets caused the Crash of '94. Allen was assassinated and Hunt became President: martial law, unmarked federal paramilitaries, the Houston Incident (2,000+ marchers killed by artillery)." }],
                        },
                        {
                            title: "The Succession Wars",
                            blocks: [{ p: "Tax strikes and blockades. In 1993 California's National Guard sided with San Francisco against the federal paramilitaries and the state seceded; the military refused to reconquer the Free States (Posse Comitatus). A second SouthAm war with 10,000 cybered troops in AVs bogged down; Johanneson's NSA leak brought mobs, mutinous troops and Corp mercs to the Capitol. Hunt was burned by a mob in the Florida swamps, Secretary of Defense **John Seward** became President, and the \"Ten Thousand\" walked home through hostile jungle." }],
                        },
                        {
                            title: "The rise of the megacorps",
                            blocks: [{ p: "With governments discredited, megacorps (nearly nations, with their own laws, cities and armies) filled the vacuum. Mediacorps centralised news and entertainment and helped legitimise corporate rule. By the mid-2010s the megas ran the world economy and bought judges, police chiefs and politicians." }],
                        },
                    ],
                },
                { h3: "The world of the 2020s" },
                {
                    table: {
                        head: ["Where", "Before the war"],
                        rows: [
                            ["Unified Europe", "Stable, prosperous, corporate-run, a bit dull (Greece, parts of Central Europe and Britain lag)."],
                            ["Russia", "The New-Soviet Party (NSP) has ruled since 1999: a crony kleptocracy run by a rotating Central Authority."],
                            ["Asia", "Switched early from coal and oil to ocean algae for CHOOH2: crowded but food-secure, safe and comfortable, with fewer personal freedoms."],
                            ["Middle East", "Iran, Libya, Iraq, Chad and the Emirates glassed in the Meltdown; only Egypt, Syria and Israel intact; scavengers hunt the hot zones."],
                            ["Africa", "The Pan-African Alliance formed round the Kilimanjaro mass driver; a third of all space workers are African, and the space-born **Highriders** grew from them."],
                            ["Central and South America", "Central America a strong union after its wars with the US (which holds only the Panama Canal Zone, by force). Argentina, Chile and Brazil lead the OAS, a world power on the EU's level."],
                            ["America", "Drowned coasts, New Orleans on stilts, the Plains and Southwest turned desert, twenty years of drought and fire in the Northwest, acid rain, abandoned leaking reactors, rock strikes on Tampa and Colorado Springs, dying oceans. Water is the west coast's big issue."],
                            ["Night City's climate", "Sweltering dry summers, cool dry winters, periodic acid rainstorms and choking poison ground smog. Plagues: AIDS II, the Wasting Plague (1999), the Carbon Plague (2020)."],
                        ],
                    },
                },
                { p: "Most narcotics by 2045 are synthetic.", muted: true },
            ],
            source: "Core Rulebook pp. 234–249",
        },
        {
            id: "corp-wars",
            title: "The Corporate Wars",
            blocks: [
                {
                    table: {
                        head: ["War", "When", "Sides", "What happened"],
                        rows: [
                            ["1st", "Aug 2004 – Feb 2006", "EBM vs Orbital Air (with Zetatech, briefly)", "EBM's buyout of Transworld Airlines turned hostile: a botched kidnapping, Net attacks, terrorism and piracy, then two battles (a captured EBM space station; OA commandos seizing EBM's CEO Ulf Grunwalder in Bavaria, forcing surrender). Set the precedent for open corporate war."],
                            ["2nd", "Apr 2008 – Aug 2010", "SovOil vs Petrochem", "A failed merger and a rig accident; fighting across the Pacific Rim. Petrochem took the Spratly Islands and assassinated SovOil's founder Anatoly Novikovo with borrowed Malaysian jets, but SovOil won. The first open defiance of national governments; the South China Sea was left a lifeless chemical stew for decades."],
                            ["3rd", "Feb – Nov 2016", "Merrill, Asukaga & Finch vs the Rothstein Fund", "Exposed investment fraud became a war fought almost entirely in the Net, plus 12 hours of merc battles on Earth and in LEO against each other's comms. Rothstein ceased to exist; MA&F handed over two dead executives and paid the damages."],
                            ["4th", "2021 – 2025", "Arasaka (for CINO) vs Militech (for OTEC)", "Over the assets of the bankrupt ocean Corp IHAG. See below."],
                        ],
                    },
                },
                { h3: "The 4th Corporate War" },
                {
                    list: [
                        "**The Shadow (Ocean) War**: stock manipulation, sabotage, assassinations.",
                        "**The Hot War**: fast global hit-and-fade strikes by AVs, panzers, ACPA and combat cyborg companies; set-piece battles by mid-2022; exhaustion by the fifth month, but units fought on into 2023.",
                        "**The Sea War**: bioplagues on ports (Hong Kong, Shanghai, Busan, Long Beach; Singapore's navy made attacks there suicidal), war on shipping, autonomous sea mines. World shipping stopped (ghost fleets still drift, scavenged by nomads); OTEC's and CINO's undersea assets destroyed.",
                        "**The Orbital War**: ortillery, from \"crowbars\" to multi-ton lunar rocks (about 5 minutes to arrive), until the **Seven-Hour War**, when the Highriders struck both sides and declared independence.",
                        "**The Net War**: Militech's hits on Arasaka's Netrunners, then the **DataKrash**: Bartmoss's virus, built into the Ihara-Grubb transformations through a backdoor, so in every Net computer. It let AIs and Soulkilled personalities roam free and spawned the **R.A.B.I.D.S.**, self-replicating Bartmoss-like killer AIs. On **5 March 2023** Netwatch's Magnificent Curtis triggered IGTA Dissolution Prime and the Net died.",
                        "**Governments push back**: EuroTheatre and Neo-Soviet armies beat Corp forces outside Paris, Rome, Kyiv, Munich and Helsinki.",
                        "**20 August 2023**: the nuke in Arasaka Towers, Night City. Whether Militech or an Arasaka area-denial device set it off was never settled. Kress nationalised Militech and expelled Arasaka from the US under threat of a strike on Tokyo; other nations followed.",
                    ],
                },
                { p: "Edgerunners are so good at violence because they've fought on the street since birth: wars are paychecks and a source of cutting-edge chrome.", muted: true },
            ],
            source: "Core Rulebook pp. 249–256",
        },
        {
            id: "time-of-the-red",
            title: "The Time of the Red {pill|2045}",
            blocks: [
                { p: "Red skies and greasy crimson \"blood rains\" for about two years after the war, red sunsets for a decade; the name stuck. Some facilities still have decon chambers at the door. By 2045 the weather swings are settling, but the ozone is thin, the haze greasy and the ocean sludgy: most days grey and rainy, sunny days a smoggy over-bright gold, the stars never visible. No unmodified birds in the city (the last died around 2008), though Biotechnica's experimental creatures creep into the outskirts. Street kids grow up fast; the only day-care is a kid gang." },
                {
                    cards: [
                        {
                            title: "The New United States",
                            blocks: [{ p: "No longer a superpower (nor are Europe or the Far East). What's left of the military is organised in **Combined Operations Groups (COGs)** guarding the BosWash corridor; some went rogue as mercs, fiefdoms or raiders. Like the late 1800s: a federal East Coast (New York to Miami), lawless independent territories inland, and an unincorporated West Coast from Seattle to Mexico. President **Elizabeth Kress**, ex-military, elected a year before the war and \"re-elected\" four times regardless of term limits, is what holds it together." }],
                        },
                        {
                            title: "Night City",
                            blocks: [{ p: "Hardest hit: surrounded by Militech and held by Arasaka at the end, still scarred 22 years later. It survives as an independent **city-state** and free-trade zone for the Pacifica Confederation, and the rest of the world's way in that bypasses the US: a cybernetic Casablanca." }],
                        },
                        {
                            title: "The Pacifica Confederation",
                            blocks: [{ p: "Washington, Oregon, Idaho, Northern California and British Columbia in a loose federal union. Hosts leased US bases but runs itself; the COGs at Bremerton and Ft. Lewis/McChord side with the locals; deals with the new Corps strictly on its own terms. Biotechnica has free rein in Washington and Oregon to release engineered plants and animals: be careful in the woods." }],
                        },
                        {
                            title: "The rest of the world",
                            blocks: [{ p: "**Europe**: battered, lost its orbital colonies to the Highriders; stable except Italy, Spain and Greece; governments keep the Corps in check. Great Britain is swamped by US immigration, its streets almost as dangerous as America's. **Neo-Soviet Russia** still can't feed itself; a new breed of aggressive oligarchs. **Middle East**: Meltdown nations mined by outsiders; local groups uniting to resist. **Africa**: Highrider-protected futurist cities untouched by the war; the European Space Council presses Tanzania over the Kilimanjaro mass driver (the Arusha-Moshi Metroplex) {pill|IR5}. **Central and South America**: the OAS rebuilding with Argentina and a newly democratic Brazil, trading with Highriders and nomads. **Asia**: Japan recovering from Arasaka's \"aborted coup\"; China lost Hong Kong to a bioterror attack and is exhausted; the Koreas isolationist, the north shattered among warlords and rare-earth mines; Southeast Asia, the Philippines and Australia isolated and vulnerable. **The American South**: SovOil and Petrochem fight by proxy in Georgia through rebels {pill|IR5}." }],
                        },
                        {
                            title: "Drift Nations and the Deepdown",
                            blocks: [{ p: "Confederations of floating cities in international waters: OTEC's AquaDelphi near Hawaii, Florida's Atlantis, the Offshore Colonies of lashed tankers in the Gulf of Mexico, the Meta nomads' artificial island **MetaKey**, and the pirate drift cities of the Riptide Confederation {pill|IR5}. Hubs of shipping, piracy and nomad trade. **The Deepdown**: hidden undersea domes (krill farms, deep-sea mining) that went dark in the war and now deal with the surface through the Drift Nations." }],
                        },
                        {
                            title: "The Highrider Confederation",
                            blocks: [{ p: "Owns Earth orbit. The L-points hold hundreds of habitats: Crystal Palace (L-1), O'Neill One (L-5), Paradise Station (L-4), Galileo Cylinder (L-3), ESA's test-bed at L-2. Two Luna cities (Tycho, with two mass drivers; Copernicus, one, ~12,000 people) and fledgling Mars colonies. Dominates the ground governments, who keep trying to undermine it." }],
                        },
                    ],
                },
                { h3: "AIs, Netwatch and the Old NET" },
                itemBlock("lore", { filter: (e) => e.category === "AI", cost: false, nameHead: "Kind of AI", textHead: "What it is" }),
                { p: "**Netwatch**: NET police from a US/EuroTheatre treaty (originally a London security firm), funded by governments and Corps. Since the NET died, lifeguards pulling weefle runners out of the Old NET (\"the Dungeon\") before the Black ICE lands. With Alt Cunningham and Transcendental AIs as go-betweens, Magnificent Curtis's team has written software that can fight the Old NET's Black ICE and R.A.B.I.D.S., and hopes to strike a deal to reopen it; the off-books project to contain the NET is known only as **the Black Wall**. In 2045 the free citywide Data Pool is the NET most people know." },
            ],
            source: "Core Rulebook pp. 257–264, 388; Interface RED vol. 5 (Solo of Fortune) pp. 109, 132, 142",
        },
        {
            id: "nc-history",
            title: "Night City's story to 2045 {pill|2045}",
            blocks: [
                { p: "The 2070s telling is in [How Night City got here](#history-now); this is the fuller 2045 one from the Core Rulebook and Night City 2045. Night City 2045 is written in-world as *An Outsider's Guide to Night City*, compiled by independent Medias under editor Trace Santiago (Aldecaldo, Leak News): you can treat it as a book your character can look things up in, and not everything in it is true.", muted: true },
                {
                    steps: [
                        "**1990s: Coronado City.** Richard Night, a Pasadena-born engineer turned developer (Halsey, Ferris and Night; Night Industries), planned a crime-free corporate city. In the **Morro Bay Massacre** boostergangs wiped out the town during the Collapse, and Night bought the ghost town cheap. The **Coronado City Partnership**: Night, **Petrochem** (port, oil terminal, the old power plant), **Merrill, Asukaga & Finch** (financing), **EBM**, and **Arasaka** hired to clear the gangs. The bay became **Del Coronado Bay**; hills were levelled into it as fill (which later liquefied) and the city built as themed neighbourhoods. The Mob (Mafia, Yakuza, Triads, Bratva) invested through shell companies for the construction contracts.",
                        "**20 September 1998**: Night shot dead in his Parkview Tower penthouse, killer never found. The Council renamed the city **Night City**.",
                        "**1998–2009, mob rule**: Mob puppets ran the city; drugs, rackets and gangs (the Blood Razors, Slaughterhouse); thousands of unsolved murders. The Corps stayed in their Beavervilles and Corporate Plaza fortresses.",
                        "**2009–2011, the Mob War**: Arasaka-trained Corp troops with AVs and fan tanks smashed the Mob. The Corps installed a puppet mayor, deputised Corp security citywide and began the mass evictions behind chronic homelessness. By **2013** police, fire and services were restored. Laws were written for the Corps, many gangs were Corp-backed, and edgerunners flourished on deniable gigs.",
                        "**2020, the golden age**: booming, violent, stylish. Neighbourhoods: Japantown, Little China, Little Italy, Northside, Upper Marina, East Marina, Old Downtown, West Hill, Corporate Center, City Center, Bank Block, Med Center, New Harbor (Mallplex arcology, McCartney Stadium), Upper Eastside, Studio City, Charter Hill (Hacienda casino), University District, Lake Park. Suburbs: South Night City (industrial port), Pacifica (Playland by the Sea), Rancho Coronado (the ultimate Beaverville), Heywood (light industry, Biotechnica's Apple Valley), North Oak (the NorCal Military Base) and Westbrook (fortified exec hills, SAM sites). Beyond: the Badlands.",
                        "**2022, the 4th Corporate War**: Night City, a Free State city and Arasaka's North American stronghold, hosted both sides; street-by-street fighting. The US military surrounded the city but never invaded.",
                        "**2023, the Bomb**: a tactical nuke went off at floor 120 of **Arasaka Towers** (Kei Arasaka's bunker apartment, the Soulkiller lab). The towers fell, the centre was rubble, the fill liquefied and flooded downtown, a firestorm followed, and dust turned the sky red. Rumour says Arasaka's own buried thermonuclear device was never found. President **Kress** blamed Arasaka (\"the Big Lie\", say some), nationalised Militech, banned Arasaka from the US and wrote Night City off, offering refugees sanctuary in the NUSA. Who set it off is still argued: Arasaka, Militech, terrorists under Johnny Silverhand, Morgan Blackhand (rumoured to have tipped Kress off, and not seen since), the Aldecaldos, Crystal Palace.",
                        "**2023–2030, survival**: the DataKrash killed the Old NET, AI seeker mines haunted the shipping lanes, and local warlords made fiefdoms until **Miriam Night** (who claimed to be Richard's widow) and **Night Corp** bankrolled the rebuilding. The **2028 charter** created districts run by City Managers sitting as a City Council, deliberately with no mayor. Night Corp brought in the nomads (Aldecaldos first), then Biotechnica, Petrochem, Network 54 and Trauma Team, then others.",
                        "**2030–2040, recovery**: about 2 million homeless, tent cities in North Oak, Westbrook, Pacifica, Heywood and South Night City. Rebuilding led by the Aldecaldos and **StormTech** (container and formocrete housing); wreckage bulldozed into the bay as fill.",
                        "**2040–2045, rebuilding**: megabuildings rise; Night City refuses to rejoin the NUSA. Council infighting, violence and disasters keep interrupting (see the [timeline](#timeline)).",
                    ],
                },
                { p: "**In 2045**: about 3 million people and no census for decades; a third live month to month in two metres of rented space; over half eat Kibble daily. A free port at the south end of the Free State of Northern California, part of the Pacifica Confederation (NorCal, Oregon, Idaho, Washington, British Columbia), but without the Confederation's **face laws** (which make a CEO or regional exec legally responsible for corporate wrongdoing) and with **no income tax**: the city lives on licences, property taxes, corporate contributions and fees. 23 districts (24 with Rancho Coronado) in four regions: the Island, Northside, the Mainland and Southside. 15–22% of citizens own a motor vehicle (the cheap Zonda Metrocar pushes it up); traffic is fierce in Security Code 6+ districts and on major roads, lighter but badly maintained in combat zones and the outskirts. {warn|Mission Kit} Now an international free city under the Arvin Accord, part of neither NorCal nor the NUSA." },
            ],
            source: "Core Rulebook pp. 284–294; Night City 2045 pp. 5, 9–18",
        },
        {
            id: "corps",
            title: "Corporations, 2045 {pill|2045}",
            blocks: [
                { p: "The 2070s megacorps are in [The megacorps](#corps-now). In 2045 the war has ended the age of corporate domination, but the survivors still matter." },
                {
                    cards: [
                        {
                            title: "How Corps work now",
                            blocks: [{ p: "Survivors shrank to regional \"Corpos\" (like 20th-century companies); some split into units sharing a brand (Raven Microcyb, Kiroshi). Still rapacious, but with covert ops squads and bribed officials instead of armies. Edgerunners can now match small Corps, and some start baby Corps. A **Neocorp** is one founded since the war." }],
                        },
                        {
                            title: "The ladder",
                            blocks: [{ p: "Junior executive → Manager → Assistant VP → VP → Executive VP (runs it) → President → the Board and Chairman. Nepotism, backstabbing, blackmail and frame-ups. Nearly every Exec keeps covert operatives (espionage, sabotage, assassination), often recruited young from the dead zones. Rules for Execs: [Exec](/reference/exec)." }],
                        },
                        {
                            title: "Employment contracts",
                            blocks: [{ p: "A year for juniors, up to lifetime for key people. Breaking one means garnished wages, lawsuits, lost licences, sometimes booby traps or assassination. Extraction teams of Solos arrange defections." }],
                        },
                        {
                            title: "The rule of Faces",
                            blocks: [{ p: "To incorporate in the EuroTheatre, China, the Free States or the New US, a Corp names its single largest stockholder as its **Face**, personally liable for its crimes up to prison or death. Corps now bargain with governments; the New US watches closely; Night City (which has no face laws) is bribe-friendly." }],
                        },
                    ],
                },
                { h3: "The major Corps of the Time of the Red" },
                corpsBlock(),
                {
                    cards: [
                        {
                            title: "Other Corps of note",
                            blocks: [{ p: "**Constitution Arms** (very heavy weaponry) · **Dynalar Technologies** (about half the implants in Night City are Dynalar or local knock-offs; recently relaunched its Cyberfinger system) · **GunMart** (cheap, low-quality guns) · **Kendachi Arms** (Japanese monomolecular blades) · **Kiroshi Optics** (still dominates cyberoptics) · **Merrill, Asukaga & Finch** (exclusive investment firm) · **Orbital Air** (building the Morro Rock massdriver) · **Raven Microcybernetics** (once powerful, knocked down by Rocklin) · **Sanroo** · **Tanson Group** (Korea's largest; North American HQ in Night City) · **Thornton Motor Company** (durable groundcars) · **WorldSat CommNet** (still rules A/V communication between cities) · **Zetatech** (software and heavy machinery)." }],
                        },
                        {
                            title: "The Corp Graveyard",
                            tone: "note",
                            blocks: [{ p: "**Adrek Robotics** (Arasaka Soulkilled its best minds; Zhirafa bought its factories) · **Infocomp** (information brokers, ruined by the DataKrash) · **International Electric Corporation** (IEC: baby powder to war machines; destroyed as a rival of both sides) · **Techtronica** (Microwaver maker; died with its CEO; its designs widely copied)." }],
                        },
                        {
                            title: "Hammered Industries {pill|VA-11}",
                            blocks: [{ p: "Neocorp making intoxication chemicals and bar equipment: Vancouver BC HQ; Boise, Salem, Seattle, Stateline; Chief Officer Fernando Ortiz; 420 staff. Born from a Canadian subsidiary cut off in the war, it invented a synthetic alcohol substitute (karmotrine plus four flavour chemicals) with chem techs lifted from Biotechnica (who took shares instead of revenge, rumour says). Nearly every West Coast bar uses its mixers. Ten bars in Vancouver, one in Night City (VA-11 HALL-A in Watson)." }],
                        },
                    ],
                },
            ],
            source: "Core Rulebook pp. 264–282, 303; Night City 2045 pp. 20–21; Tales of the RED: Hope Reborn pp. 75, 97, 151; Interface RED vol. 3 p. 11; VA-11 HALL-A DLC p. 14",
        },
        {
            id: "brands",
            title: "Corporations, brands and names {pill|100 Logos}",
            blocks: [
                { p: "A line on each of the names you'll see on signs, screens and guns in 2045 (the Mission Kit may have moved some on, like Militech). Brand rules for items: [the compendium](/compendium).", muted: true },
                brandsBlock(),
            ],
            source: "100 Logos (DLC, Feb 2025) pp. 2–20; Tales of the RED: Street Stories pp. 175–179 and screamsheets; Tales of the RED: Hope Reborn p. 97; Interface RED vol. 3 pp. 76–77; VA-11 HALL-A DLC pp. 12–14, 19",
        },
        {
            id: "gangs",
            title: "Gangs and factions",
            blocks: [
                { p: "In the Time of the Red the line between gang, organised crime and security firm is fuzzy, and the old categories (booster, dorpher, guardian, poser, prankster, party) no longer fit neatly: many tick several boxes, and what worked on Maelstrom won't work on the Iron Sights. Most rows are 2045 (Core Rulebook, Night City 2045, the Atlas, Gang Guide, Danger Gal Dossier, Interface RED); 2070s rows come from the Mission Kit and are detailed in [The gangs](#gangs-now). Turf links go to [Districts & places](/reference/districts); the syndicates are in [Organised crime](#crime-2045); stat blocks on [NPCs & threats](/reference/npcs)." },
                gangsBlock(),
                { p: "**Gone by 2045** (Core Rulebook): the DJs (scattered), most Brainiacs (R.A.B.I.D.S.), the Metal Warriors (wiped out by Inquisitors), the Wild Things (said killed by Militech, though Night City 2045 has them back). Small edgerunner crews often brand themselves round a theme to attract Corp sponsors (the Lucky Charms).", muted: true },
                { h3: "Others on file, 2045 {pill|DGD}" },
                othersOnFileBlock(),
                { p: "NCPD Precinct #1 and Danger Gal itself are in [Cops and security firms](#security-2045).", muted: true },
            ],
            source: "Core Rulebook pp. 308–309; Night City 2045 pp. 32–45; Night City Atlas pp. 3–15; Night City Gang Guide pp. 2–24; Danger Gal Dossier pp. 9, 15, 27, 33, 39, 57, 67, 91, 95, 99, 105, 113, 121, 131; Interface RED vol. 4 pp. 31–34, 56–64; Tales of the RED: Street Stories pp. 6–7; Tales of the RED: Hope Reborn pp. 21, 26, 34, 44, 50–51, 70, 78, 82, 151–152; Edgerunners Mission Kit, Edgerunner's Handbook pp. 25–28; VA-11 HALL-A DLC p. 3; Con Jobs Part 2 p. 12",
        },
        {
            id: "crime-2045",
            title: "Organised crime, 2045 {pill|NC2045}",
            blocks: [
                { p: "Syndicates don't tag territory. Each is a ready employer or enemy." },
                crimeBlock(),
            ],
            source: "Night City 2045 pp. 45–48; Night City Atlas pp. 14–15",
        },
        {
            id: "security-2045",
            title: "Cops and security firms, 2045",
            blocks: [
                { p: "The NCPD has jurisdiction everywhere, even where Corp cops and deputized gangs patrol, and its jails are the only legal long-term holding in the city: whoever arrests you, you end up in NCPD custody. City Managers may deputize a licensed security provider with full police powers in their district, and security agents of any Corp with a City Council seat have **full police powers on the company's property**. Private cops can hold you **5 days** before handing you over, and many take a \"fine\" instead. {warn|Mission Kit} By the 2070s the NCPD is private: [Law and authorities](#law-now)." },
                {
                    cards: [
                        {
                            title: "The NCPD {pill|2045}",
                            blocks: [{ p: "Homicide, Vice, Burglary and Traffic squads (~5 each). Beat cops: armoured squad car, armour jacket, helmet, smart-chipped **Minami-10** sidearm; heavy weapons mostly for TAC squads. Detectives are good but overworked: rich victims and publicity first, and a private donation moves a file \"to the top of the stack\". Seized goods are sold to fund the budget (and some cops do the same privately). Precincts: #1 in the Glen, #2 in Heywood (Zhirafa patrol drones), #3 in the Watson Development (veterans, Militech-armed)." }],
                        },
                        {
                            title: "Precinct #1 {pill|DGD}",
                            blocks: [{ p: "Over two thousand officers in nine sectors covering the Island: Little Europe, the Hot Zone, most of the Upper Marina, the University District, South Night City, the Glen, and (with much less policing) the Old Combat Zone, Old Japantown and Little China. A huge bunker where the Glen meets the Old Combat Zone and Old Japantown; station houses per sector with cells, armoury, drone rookery and vehicles; only the main house has AVs, copters and TAC armour. Stations near combat zones get poorer gear, but lots of it. Best investigators in town after Danger Gal." }],
                        },
                        {
                            title: "MAX-TAC",
                            tone: "threat",
                            blocks: [{ p: "C-SWAT, the \"Psycho Squad\": private since 2029 under the incorruptible Commander **Max Hammerman**. Contracts for hostage situations, cyberpsychos (anyone heavily chromed and violent), military weapons and terrorists, and bounty hunting; swoops in \"in self-defence\" and then **bills those saved**. **Ends fights whoever started them: drop your weapons when they arrive or they fire on you too.** AV-4s, aerogyros, miniguns, Stinger launchers; chromed to the edge, no mooks. Has arrest powers; remands to the Hall of Justice." }],
                        },
                        {
                            title: "Kinds of security {pill|2045}",
                            blocks: [{ p: "**Security Services** (rent-a-cops; can arrest; the biggest is **Lazarus**). **Corporate Security** (tied to one Corp; usually can't arrest; officially no jails, rumoured secret cells under HQs). **Personal Bodyguards** (licensed and bonded; maximum force only when the client is in immediate danger). **Freelance Police** (Solos a neighbourhood hires to patrol, with arrest powers it grants). Highway **marshals** cover Reclaimed towns without police." }],
                        },
                    ],
                },
                securityBlock(),
                { p: "Lawman Backup and Role rules: [Lawman](/reference/lawman). Security Codes by district: [Districts & places](/reference/districts).", muted: true },
            ],
            source: "Core Rulebook pp. 301–303, 316; Night City 2045 pp. 7, 21–22, 48–51; Night City Atlas p. 2; Danger Gal Dossier p. 79",
        },
        {
            id: "government-2045",
            title: "The City Council, 2045 {pill|NC2045}",
            blocks: [
                { p: "A loose junta of the old city government, edgerunner and nomad factions and the surviving Corps (Biotechnica, Continental Brands, Danger Gal, Militech, Network 54, Petrochem, Rocklin Augmentics, SovOil, Trauma Team, Ziggurat, Zhirafa, and covertly Arasaka). Under the 2028 charter there's **no mayor**: the **City Council** of City Managers passes citywide law and funds big projects, emergency services, utilities and central admin (DMV, Business Licensing, Office of Records). It meets weekly, behind closed doors, at City Hall; the presidency rotates monthly among the City Managers (it can only run meetings, not strike items or silence members). Disputes are often settled with guns. Police, Fire and Emergency are underfunded but heavily armed, paid by a levy on Corps and neighbourhoods. {warn|Mission Kit} In the 2070s Mayor Lucius Rhyne runs the city and the megacorps own the Council." },
                {
                    cards: [
                        {
                            title: "Manager Seats",
                            blocks: [{ p: "A district counts as part of the city while its City Manager pays a yearly fee (any source, as long as collecting it isn't openly illegal); rival bidders, highest bid wins. Managers zone, collect fees, award contracts, license PIs and police, and can **deputize a licensed security provider** as the district's law. Even combat zones have one (who controls nothing). Who holds each seat: [Districts & places](/reference/districts)." }],
                        },
                        {
                            title: "Advisory Seats",
                            blocks: [{ p: "Anyone paying the astronomical yearly fee: a full vote, held by the organisation's top local officer, usually by proxy (Council Representative Proxy is a coveted Corp job). A seat-holder can't also fund another seat directly, but can belong to a group that does: several Advisory Corps are in the **Arroyo Concern**, which funds the Heywood Industrial Zone's Manager Seat." }],
                        },
                    ],
                },
                advisorySeatsBlock(),
                { p: "**Money**: EuroBank is licensed by NorCal to monitor Night City's money stream and print new bills, physical and digital, run by the AI **John Good** (Netrunner 10). Legal and posh: 1st Night City or EuroBank. Small legal banks lend under 50,000eb (Heywood Community in Santo Domingo, Mestnyy in the Port). Payday lenders and loan sharks (Imperial Bank, Old Japantown) aren't legal.", muted: true },
            ],
            source: "Core Rulebook pp. 300–303; Night City 2045 pp. 19–21, 23–24",
        },
        {
            id: "law-2045",
            title: "The law, 2045 {pill|NC2045}",
            blocks: [
                { p: "**2045 background**: still useful where the Mission Kit is silent. Where they disagree, the 2070s is how it is now: [Law and authorities](#law-now).", muted: true },
                {
                    cards: [
                        {
                            title: "Weapons",
                            blocks: [{ p: "Only citizens may carry (visitors with credentials who check in with the NCPD get leeway). Non-automatic handguns, rifles and shotguns: no licence, no registration. **Automatic weapons, sniper rifles, heavy weapons**: licence 500eb a year plus 100eb registration each. **Grenades and explosives**: demolitions licence, 1,000eb a year. Melee weapons: no laws. Businesses can refuse you. (Night City 2045 p.21, which replaces Core p.321's flat full-auto ban; the Mission Kit says nothing on weapon law, so this holds in the 2070s.)" }],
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
                                        "Arrested; no rights read. Fee-only crimes just get a court date. Interrogations before arraignment are often \"enhanced\".",
                                        "Arraignment 3–5 days later. Bail, if any, is high and due then. Anyone arraigned without a SIN gets one on their bill.",
                                        "Trial about a month later before **The Judge** (an AI, Netrunner 10): one hour to three days. No public defenders, no insanity plea, guilty until proven innocent, no appeal.",
                                        "Sentence: a fine; labour in the Hall of Justice (a brain bomb is implanted so you can be hired out as slave labour); state prison (New Alcatraz or floating prison camps: braindance of a victim of a similar crime up to 12 hours a day, plus forced labour); exile, for dangerous high-status criminals (a cortex bomb triggered at key checkpoints); or execution within 48 hours, in the amphitheatre outside the Hall of Justice, tickets sold.",
                                    ],
                                },
                            ],
                        },
                        {
                            title: "Paying it off in lashes",
                            tone: "threat",
                            blocks: [{ p: "Public electro-whipping outside the Hall of Justice: each lash does **3d6 Melee damage** and takes **25eb** off your fine. Linear frame? They may use the heavy whip: **6d6**. Heavy whips only work plugged into the wall, so stealing one is pointless." }],
                        },
                        {
                            title: "Running",
                            tone: "threat",
                            blocks: [{ p: "Trial in absentia always ends in a death sentence, carried out by the City Executioner, who hunts people for a living." }],
                        },
                    ],
                },
                itemBlock("lore", { filter: (e) => e.category === "Crime", cost: false, nameHead: "Crime", textHead: "Usual sentence" }),
                { p: "The Judge often adds years, lashes or fines when the victim was an \"important member of society\".", muted: true },
                { h3: "The Core Rulebook's law {pill|2045}" },
                {
                    list: [
                        "US law since the 1999 martial-law period is the **Uniform Civilian Justice Code**; Night City isn't in the NUSA but bases its laws on it. Enforcement depends on district and income. The Street handles theft itself; Corps hand embezzlers over eventually.",
                        "**Self-defence**: if you had a weapon and they had a weapon, the Street calls it self-defence. Assault a **Nomad** and expect to be dragged behind a vehicle.",
                        "No plea bargains, little probation; **death is the standard sentence for murder** (a 3-month appeal for new evidence); most felonies **5–10 years**.",
                        "Punishments: **personality adjustment** (an implanted aversion with phobic side effects); **electroflogging** (minor crimes usually **three** lashes; **ten kill most people**); **exile** (an implant that hurts inside the city; codes added per city); **prison** (Low Security blocks with trustees; Top Security in near-permanent lockdown with robot sentries); **braindance** (cryotank sensory deprivation 2–3 years at a time; 15+ years breaks anyone); **execution** by the State Executioner (a .44 at point blank; also hunts Death Row escapees).",
                        "Guns under US law, mostly ignored: concealed-carry application, a 4-day background check (refused for a criminal record or mental illness), a **25eb** fee and a serial number laser-etched into the gun and filed with its ballistics. **Federal Weapons Statute (1999)**: a gun with your ID used in a crime makes you liable unless you reported it lost or stolen first. Carrying SMGs or other full-auto weapons: **5–7 years mandatory** (Core p.321). Night City 2045 (2026) is the later book and replaces that for NorCal and Night City: automatic weapons are legal with the licence and registration above (p.21).",
                    ],
                },
            ],
            source: "Night City 2045 pp. 21–23; Core Rulebook pp. 316–321",
        },
        {
            id: "city-2045",
            title: "Papers and zones, 2045 {pill|NC2045}",
            blocks: [
                { p: "**2045 background**: still useful where the Mission Kit is silent ([Night City now](#now)). Multiple citizenships are allowed (a NorCal SIN plus a CIN, or SINs from several states). Babies born in a hospital with a registration office get a SIN automatically, the fee passed to the parents. A SIN card holds your SIN, bio data, criminal record, licences and biometrics (retina, fingerprints, DNA).", muted: true },
                itemBlock("gear", { filter: (e) => e.category === "Papers & licences" || e.id === "id-scanner", sort: (a, b) => paperRank(a) - paperRank(b), nameHead: "Thing", textHead: "How" }),
                { h3: "Zones and Threat Ratings {pill|2045}" },
                { p: "Locals name areas by **zone**; the City Council gives each a **Threat Rating** for the opponents and danger to expect. A region can hold pockets of other ratings, or be shifting between them." },
                {
                    table: {
                        head: ["Zone", "Threat Rating", "What it is", "Where, 2045"],
                        rows: [
                            ["Hot Zone", "Combat", "The nuked old centre: wrecked towers, burned cars, entombed dead, low radiation; the worst gangs, scavengers", "Old Bank Block, Old City Center, Old Corporate Center, Old Medical Center"],
                            ["Rebuilding Urban Center", "Corporate/Moderate", "Survived the bomb; cranes and Zhirafa mechanoids everywhere; floods, chancy power and water; NCART runs when not flooded", "The Glen, Little Europe, NorCal Military Base, Pacifica Playground, Upper Marina, University District, Watson Development (Kabuki)"],
                            ["Executive Zone", "Executive", "Gated, defended enclave for top execs: golf, spas, maglev to work", "Executive Zone"],
                            ["Combat Zone", "Combat", "Gangs rule; no rebuilding; periodic Lawman sweeps", "Old Japantown, Little China, Old Combat Zone, South Night City"],
                            ["Overpacked Suburbs", "Moderate/Combat", "Old Beavervilles buried in tent cities and refugee camps; megabuildings going up", "Heywood (rich north; poor south, Santo Domingo), Heywood Industrial Zone, New Westbrook, Rancho Coronado"],
                            ["Reclaimed Perimeter", "Outskirts", "Abandoned towns resettled by **Reclaimers** with nomad and private security backing", "Atascadero, Avila Beach, Cambria, Los Osos, Paso Robles, Pismo Beach, San Luis Obispo, San Simeon"],
                            ["The Open Road", "Outskirts", "Highways; nomads driving out the gogangs (more Route 66 than Mad Max)", "CA 41, 46, 58, 99, 828; I-5; 101"],
                        ],
                    },
                },
                {
                    table: {
                        head: ["Threat Rating", "Means"],
                        rows: [
                            ["Executive", "Gated, ultra-rich, armed security"],
                            ["Corporate", "Corp-patrolled; safe from the Combat Zone, but danger with a bigger budget"],
                            ["Moderate", "Where people who can't afford Corporate live in relative safety; Combat Zone trouble leaks in"],
                            ["Combat", "People die and nobody cleans up"],
                            ["Outskirts", "Outside the sprawl; your own law; road gangers and nomads"],
                        ],
                    },
                },
                { p: "Street slang for the border: a **One Block** is a neighbourhood next to a Combat Zone, a **Two Block** or **Three Block** two or three blocks away and safer. The line moves.", muted: true },
            ],
            source: "Night City 2045 pp. 14–17; Core Rulebook pp. 295–300; Data Pack p. 2",
        },
        {
            id: "travel-2045",
            title: "Getting here and getting around, 2045 {pill|NC2045}",
            blocks: [
                { p: "The Mission Kit gives no fares or times, so these still stand. {warn|Mission Kit} Now NCART belongs to Night Corp (since 2068) and the taxis are Combat Cab and Delamain.", muted: true },
                { h3: "Getting here" },
                {
                    table: {
                        head: ["Way", "Cost", "Notes"],
                        rows: [
                            ["Nomad caravan", "100–500eb", "From the Aldecaldo and Jodes camps several times a week. 100eb with your own vehicle and supplies, 500eb if they feed and carry you. Cheaper if you work."],
                            ["Jackson Plains Regional Airport", "500eb economy\n1,000eb first class", "To LA, Portland, Seattle, Vancouver. Charters, orbital included, from 5,000eb. (Core: Night City Metro airport, few flights.)"],
                            ["Sky Queen aerozeps", "100eb per stop steerage\n500eb per stop first class", "Milwaukee (to Washington D.C.) and Omaha (Vancouver to Mexico City), monthly, about 30 days round trip."],
                            ["Snake Nation trains", "20eb per stop bench\n50eb per stop sleeper", "About four days end to end."],
                            ["Thelas ferry", "20eb per stop cot\n50eb per stop cabin", "Anchorage to Acapulco, about 10 days. Across the Pacific: a berth, about 500eb."],
                            ["Driving", "—", "Highway 101, Interstate 9, and State Highway 828 east to I-5: about **4 hours to San Francisco, 6 to LA** (bad roads, road gangs). NorCal Marshals patrol, but Raffen Shiv and bandits still hit them."],
                            ["Deltajocks", "—", "Suborbital scramjets for anyone who pays."],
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
                            blocks: [{ p: "Subway, maglev and buses, rerouted daily by floods (get the app); in 2045 city-owned but run by the Dorado family's Reclaimers, with **NCTC** buses on major roads. **1eb a stop** or **20eb a month**; a Lifestyle of Kibble or better includes a free monthly pass. Some cars seal and fill with sleep gas when a gunshot is detected or the driver hits the panic button. (Core: lev trains 1eb per station.) Lines: **Red** (Muren St, Ackerman Ave, Eisenhower St, H10 Station, Francis Drake Ave, Ferris Blvd, Stadium Station, Pigeon Blvd, Kue St, Heywood Docks Station, Industrial Zone Station); **Green** (H10 Station, Kenson St, Raymon St, Charter Hill Station, Woodland Ave, Pheasant St, Industrial Zone Station, 2nd St); **Blue** (Ferris Blvd, Smith St, Fisk St, Gold Beach St, NCU Station, Lake Park Station, King St, Harlem St, City Hall Station); **Orange** (King St, Spivey St, Port Station, Pacific Blvd Station, McBride St, Kovaleski St, Playland by the Sea Station)." }],
                        },
                        {
                            title: "Corporate monorail",
                            blocks: [{ p: "Exec Zone to certain Corp HQs, for well-paid employees (Exec Rank 4+). CIN and biometrics; Lazarus guards it. Can't be bought. Stations: Executive Zone, Charter Hill, Ziggurat, N54, Petrochem/SovOil, Trauma Team, Danger Gal, Continental Brands, Biotechnica, MA&F, Sanroo, Dynalar, Rocklin Augmentics." }],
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
                        {
                            title: "Cargo",
                            blocks: [{ p: "Cargo rail: Port of Night City Yard, Heywood Docks Rail Yard, Union Railroad Station, Pol-Bud Cement Factory, Militech Ballistics Range, the Petrochem/SovOil refineries (the DeadWoods ride guard). Nomads run much of the aerozep cargo traffic, and sea clans the liners and container ships." }],
                        },
                    ],
                },
                {
                    table: {
                        head: ["Taxi", "Where", "Arrives in", "Cost"],
                        rows: [
                            ["Combat Cab and Delamain {warn|Mission Kit}", "The 2070s taxis; Delamain is run by an AI (HQ in Vista del Rey)", "—", "No fares given: use the 2045 fares below (Combat Cabb's for Combat Cab)"],
                            ["Red Cab", "Security Code 6+ districts only; ground and AV", "5 min", "5eb per district (min 10eb)\nby air 20eb per district (min 50eb)\nairport 50eb"],
                            ["Combat Cabb", "Anywhere in the city, combat zones too, and 10 miles out; armed and armoured", "10 min", "20eb per district\n100eb outside the city"],
                            ["Aerocab", "AV only, landing pads in Security Code 5+ districts", "5 min", "50eb per district (min 100eb)\nairport 100eb"],
                            ["Tyger Cab", "Kabuki, Watson, Old Japantown (Tyger Claws)", "10 min", "10eb per district\nKabuki–New Westbrook shuttle 20eb"],
                            ["Pedicab", "Within one district", "20 min (or flag one)", "20eb a trip"],
                            ["Water taxi", "Del Coronado Bay, Morro Canal, San Morro Bay", "10 min", "20eb a trip"],
                        ],
                    },
                },
            ],
            source: "Night City 2045 pp. 17–18, 25–27; Core Rulebook pp. 303, 325; Single Player Mode p. 39",
        },
        {
            id: "services-2045",
            title: "Utilities and services, 2045 {pill|NC2045}",
            blocks: [
                {
                    list: [
                        "**Medical**: the rich at Trauma Team Tower (clients only), Kosmos Hospital or City Medical's private suites; with money, Crisis Medical or Hiroto Miyamoto Memorial; everyone else, a ripperdoc, from top-notch (Savage Docs) to back-alley (Sara Snow of the Samaritan). Core: the two public hospitals (City Medical Center, Crisis Medical Center) are flooded and unreliable, most care comes from shifting clinics of ex-ripperdocs, and there's a big city **cryobody bank** of corpses. {warn|Mission Kit} Now: Trauma Team's Night City Medical Center in Little China, REO Meatwagon for everyone else.",
                        "**Electricity**: PacCon Electric, from the Jackson Plains Solar Farm and hundreds of Badlands wind turbines plus imports. Not enough: blackouts are common. Petrochem and SovOil push trash-burning plants, PacCon a nuclear plant inside the city: endless debate.",
                        "**Water**: Coronado Dam plus desalination plants, sold by companies (Petrochem, Hydrosubsidium) through the Night City Department of Water's pipes, always under repair. The Thelas run the sewage reclamation plant in the Port. Utility workers are always armed, often guarded.",
                        "**Rubbish**: private contracts, Coastal Carting (Petrochem) and SMKP Hauling (SovOil), crews armed. Daily in the Exec Zone, weekly in places like Charter Hill, Kabuki and Little Europe, monthly in the better combat zones; otherwise haul it yourself.",
                        "**Schools**: public ones only in the NorCal Military Base, Old Combat Zone, Reclamation Zone and Santo Domingo; elsewhere private academies or Segotari's **Scholar** home-learning braindance (districts subsidise it, but the paperwork is awful; easier to buy at a Night Market). Night City University, and Watson Community College (Megabuilding H10, opened 2044: cheap job-focused courses).",
                        "**Data Terms** on ~30% of street corners (info, fax-mail, NET input; some rewired to need a pass card). A Data Term counts as thick concrete cover (25 HP). Prices: [Living](/reference/living#comms).",
                        "**Shopping**: Corp chains (Oasis, Hundred Under Haven) are in almost every district. Megamalls died in the war; small specialty stores flourished. Where to shop: [Living](/reference/living#shopping).",
                    ],
                },
            ],
            source: "Night City 2045 pp. 24–25; Core Rulebook pp. 300–301",
        },
        {
            id: "people-2045",
            title: "People to know, 2045 {pill|2045}",
            blocks: [
                { p: "Public reputations only. Who runs each district, and the people behind each place: [Districts & places](/reference/districts). The 2070s names: [Fixers and public figures](#fixers-now).", muted: true },
                peopleBlock(PEOPLE_2045, "2045", NPC_KNOWN),
            ],
            source: "Core Rulebook pp. 304–308; Night City 2045 pp. 20–21; Night City Atlas pp. 3–14; Interface RED vol. 3 p. 26; Tales of the RED: Hope Reborn+ pp. 19, 21; Con Jobs Part 1 p. 5",
        },
        {
            id: "media",
            title: "Media",
            blocks: [
                { p: "Getting your own story out is on [Media](/reference/media#outlets); agents, screamsheet prices and Data Terms on [Living](/reference/living#comms).", muted: true },
                {
                    cards: [
                        {
                            title: "The 2070s {warn|Mission Kit}",
                            blocks: [{ p: "**N54** and **WNS** own broadcast and cable and sell packaged news to almost everyone else: sanitised news, reality dramas, talk shows (current hit *Watson Whore*). Netwatch throttles the CitiNets, so netsites are dry text; the Data Pool is gone. Radio is strong; pirate radio and TV run old shows and rebel propaganda. WNS leans Petrochem; N54 claims neutrality but leans SovOil." }],
                        },
                        {
                            title: "Broadcast, 2045 {pill|2045}",
                            blocks: [{ p: "US networks NCB, WBN and Network 54 (just over half of corporate media in Night City); state TV abroad (BBC, NGK); pirate TV and radio. 3D holographic sets cost up to **10,000eb**. On screen: *Combat Cabb: The Next Generation* (drama at Combat Cabb HQ), *Combat Zone* (battle royale filmed in a walled fake city in New Westbrook: 50 enter, one leaves, the prize a year of real chicken dinners), *Cooking with Kibble*, *Puma Squad!* (Danger Gal cartoon), *Hot Zone Divers* (staged junk-diving with fake nomads), *La Pasión Dorada* (telenovela, big in Heywood), *The Elflines Online! Chronicles*, *Crime and Punishment* (live electro-whippings), the news (N54 or WNS) and the game (Combat Soccer, basketball, baseball, murderball)." }],
                        },
                        {
                            title: "PopMedia and the Garden, 2045",
                            blocks: [{ p: "Independent shows from New Mediacorps, Rockerboys, Idols (reality stars), Independents and Medias, mostly on Ziggurat's **Garden**: everyone gets a free Garden Patch and creators get 10% of the ad revenue. Freelance Medias **livecast** from a cybereye MicroVideo plus a camera drone through Garden Patch networks (\"stables\" like **Boomtown**, or the KLIA Garden Patch Network), and viewers tip with hearts. Network 54 still fields on-the-spot reporters." }],
                        },
                        {
                            title: "Screamsheets, 2045",
                            blocks: [{ p: "**Night City Today News** (most popular; breaking news), **The Augmented Optic** (informal, bloggy), **The Augmented Eye** (second-best-selling, gossip; editor Donovan D. Dawson) {pill|VA-11}. Night City 2045 itself is *An Outsider's Guide to Night City* by Trace Santiago's Leak News." }],
                        },
                    ],
                },
                { h3: "Bylines {pill|IR5}" },
                bylinesBlock(BYLINES, NPC_KNOWN),
            ],
            source: "Core Rulebook pp. 274, 326–327; Edgerunners Mission Kit, Edgerunner's Handbook pp. 30–31; Single Player Mode p. 71; Night City Atlas p. 9; Tales of the RED: Hope Reborn pp. 8–9; Interface RED vol. 5 pp. 85, 87, 95; Nomad Presents Radio p. 3; VA-11 HALL-A DLC pp. 12, 19",
        },
        {
            id: "radio",
            title: "Night City radio",
            blocks: [
                { p: "The 2045 dial. {warn|Mission Kit} At least 14 stations broadcast in the 2070s; the Mission Kit names only **107.3 Morro Rock Radio** (host Maximum Mike). Plus microstations a few blocks wide, and pirate stations, some of which hijack big broadcasters until the mercs arrive." },
                radioBlock(),
                {
                    cards: [
                        {
                            title: "Nomad Presents Radio (88.9)",
                            blocks: [{ p: "Independent, listener-funded talk radio that takes no advertiser money (\"no PR for the Corps\"); founded about 2038 by Bly Harjo; fought off a Toecutters arson attempt. The first NoPR (88.7, Georgia) was founded in the 2030s by Old Radar, an ex-Chicago pirate of the Snake Nation; his volunteers became the multi-nation **Breaker 1-9s**, who found stations and syndicate shows across the continent." }],
                        },
                        {
                            title: "On NoPR",
                            blocks: [{ p: "*Car Chat* (Folk-nation mechanic brothers Snap and Pop answer non-nomads' vehicle questions) · *Curious Crimes* (Whistling Simon's weekly crime story, some say with how-to details) · *Martes con Marta* (early-morning Santo Domingo street news and gossip) · *Meet the Manager* (monthly call-in with Santo Domingo's City Manager) · *Night City Traffic* (after the news, on the hour and half hour, from a network of informants) · *This Nomad Life* (Jeffrey Grail's nomad stories on a weekly theme) · *Thursday Theater Troupe* (late-night performances with the Julliard Performers Guild) · *Watch Your Tongue* (monthly lesson in a Night City language, usually with a local band singing in it)." }],
                        },
                    ],
                },
            ],
            source: "Night City 2045 pp. 25–26; Nomad Presents Radio (DLC, 2025) pp. 2–7; Single Player Mode p. 71; Edgerunners Mission Kit, Edgerunner's Handbook pp. 31, 37",
        },
        {
            id: "culture",
            title: "Culture and urban legends",
            blocks: [
                {
                    cards: [
                        {
                            title: "Borgs {pill|IR3}",
                            blocks: [{ p: "Full body conversions keep together: clubs, support groups, Garden Patches, conventions and FBC shows; they party at the MetalStorm. Much of the public still fears them as cyberpsychos. MAX-TAC fields Militech Enforcer FBCs (the NCPD rarely can afford them); Samson FBCs rebuilt the city after the nuke and keep shrinking the Hot Zone; Copernicuses work the Morro Rock mass driver. {warn|Mission Kit} In the 2070s MaxTac watches full borgs just for existing. Rules: [Cyberware](/reference/cyberware#fbc)." }],
                        },
                        {
                            title: "Elflines Online {pill|Elflines}",
                            blocks: [{ p: "Segotari's braindance MMO, the launch title for its RUSH REVOLUTION headset and Night City's most popular game: elves in guilds (**Elflines**) fighting monster hordes, a corrupting miasma and each other, on Night City's own airgapped server. Spin-offs everywhere: the N54 show *The Elflines Online! Chronicles*, plushies, Continental Brands Sacred Herbs Kibble, Puddleforge's trading card game (tournaments at Neo Galaxy Cards and Comics), cosplay events at Playland by the Sea. Segotari has a Night City headquarters. Playing it: [Living in Night City](/reference/living)." }],
                        },
                        {
                            title: "Sport",
                            blocks: [{ p: "McCartney Field Stadium (Upper Marina, 75,000 seats): the Slammers (baseball), Rangers (football), Heat (basketball) and Death Dealers (Combat Soccer), plus Nuke murderball nights. Stickball settles gang beefs, and roller derby has its Wonderland League: [Living](/reference/living). {warn|Mission Kit} In the 2060s the Nighthawks played football at the EBM Petrochem Stadium, now Dogtown's black market." }],
                        },
                        {
                            title: "The dead",
                            blocks: [{ p: "The new Council banned traditional burial: the Columbarium holds residents' ashes (guarded by the Tombstone Preservers, still standing in North Oak in the 2070s). The elite rest in **Seral Grove**, an underground neon cemetery of metal and holograms, where each body's server replays photos and videos and the top package builds an Agent-like personality of the dead in their voice; space from **10,000eb**." }],
                        },
                        {
                            title: "Edgerunner bars",
                            blocks: [{ p: "Where the Street drinks and plans: **the Afterlife** (Rogue's; drinks named after edgerunners who went out in a blaze of glory, in 2045 and the 2070s), **the Forlorn Hope** (veterans' Solo bar since 2011, no XBDs), **Short Circuit** (Techs and Netrunners), **the Totentanz** (Maelstrom's). Every bar and club, with signature drinks: [Districts & places](/reference/districts)." }],
                        },
                        {
                            title: "Bands",
                            blocks: [{ p: "2045: the Digital Divas (brat-punk, *Burn it Down*), Protocon (electric-punk), Old Town Aliens (Seattle synth-grunge), URBIS (EDM, owns Smash/Cut), the Harrowers (the Sinful Adams' house band); Velvet Lux, Rockerboy and ultra-model. The 2070s: Kerry Eurodyne, Lizzy Wizzy, the Cartesian Duelists, Us Cracks; Johnny Silverhand and Samurai are legend. Chromatic rock is the city's sound." }],
                        },
                    ],
                },
                { h3: "Urban legends {pill|Nightmares}" },
                { p: "Stories Night Citizens tell each other (in-world, episodes of livecaster Tabitha \"TSpooks\" Evanovich's Garden Patch show *Night City Nightmares*). Whether any are true is the GM's call.", muted: true },
                itemBlock("lore", { filter: (e) => e.category === "Urban legend", cost: false, nameHead: "Legend", textHead: "The story" }),
            ],
            source: "Interface RED vol. 3 pp. 92, 97–102; Interface RED vol. 4 pp. 46–50; Elflines Online DLC p. 2; Core Rulebook pp. 310–314; Night City 2045 p. 26; Tales of the RED: Street Stories pp. 164, 179; Tales of the RED: Hope Reborn pp. 9–11; Data Pack pp. 20–25; Night City Nightmares (DLC, 2026) pp. 2–10; VA-11 HALL-A DLC p. 3; Edgerunners Mission Kit, Edgerunner's Handbook pp. 18–23, 31",
        },
        {
            id: "slang",
            title: "Streetslang",
            blocks: [
                { p: "Everyone speaks Streetslang. Core Rulebook terms, 2070s ones tagged {warn|Mission Kit}. \"Handle\" here is the in-world street name.", muted: true },
                itemBlock("lore", { filter: (e) => e.category === "Streetslang", cost: false, nameHead: "Term", textHead: "Meaning" }),
            ],
            source: "Core Rulebook pp. 24–25, 45; Edgerunners Mission Kit, Edgerunner's Handbook pp. 32–33; Data Pack p. 2",
        },
    ],
    sources: [
        "Edgerunners Mission Kit, Edgerunner's Handbook",
        "Core Rulebook v1.25 (and errata)",
        "Night City 2045",
        "Night City Atlas (DLC)",
        "Night City Gang Guide (DLC)",
        "Danger Gal Dossier",
        "Tales of the RED: Street Stories",
        "Tales of the RED: Hope Reborn and Hope Reborn+",
        "Interface RED vol. 3, 4 and 5 (Solo of Fortune 2045)",
        "100 Logos (DLC)",
        "Nomad Presents Radio (DLC)",
        "Night City Nightmares (DLC)",
        "Single Player Mode",
        "Data Pack",
        "Con Jobs (DLC)",
        "Elflines Online (DLC)",
        "VA-11 HALL-A (DLC)",
    ],
};
