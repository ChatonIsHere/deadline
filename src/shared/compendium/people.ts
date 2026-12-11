import type { BookId } from './books';
import type { Person, Source } from './types';

// People of Night City without a stat block. Descriptions in our own words. Public reputations only.
// The first line is the summary; someone known in both eras gets a "**2070s**:" and a "**2045**:" line after it.
// People with a stat block are NPCs instead (Woodchipper, Mister Kernaghan, Rex Royale, The Gentleman,
// Fiona Hayes, Jumpshot, Adam Smasher).

const src = (book: BookId, page?: string): Source => (page ? { book, page } : { book });
const core = (page: string) => src('core', page);
const nc = (page: string) => src('nc2045', page);
const mk = (page: string) => src('mk', page);

const person = (id: string, name: string, category: string, role: string, text: string, sources: Source[], aka?: string[]): Person => ({
    kind: 'people',
    id,
    name,
    category,
    role,
    text,
    sources,
    ...(aka ? { aka } : {}),
});

// People to know, 2045 (Core Rulebook pp. 304–308, Night City 2045)
const PEOPLE_2045: Person[] = [
    person('bes-isis', 'Bes Isis', 'Media', 'Media', 'Freelance journalist who breaks rules for a scoop; chrome leg and half a chrome chest, from faking an injury for a story. Once played in Samurai.', [core('304')]),
    person('billy-joe-brentwood', 'Billy Joe Brentwood', 'Exec', 'Exec', "Petrochem's Night City chief and Council proxy: affable, backslapping front, ruthless underneath; critics end up in the harbour. Estate in the Executive Zone, next to his rival Jami \"Sharkeater\" Tealov of SovOil.", [core('306'), nc('20'), nc('234')], ['William Joseph Brentwood', 'William Joseph "Billy Joe" Brentwood']),
    person('blacklist', 'Blacklist', 'Tech', 'Tech', 'Ex-Biotechnica chemist and cyber-engineer: custom chrome for boosters, viruses for Corps, chemical analysis for police; now designs Biotechnica replacement fauna.', [core('304')]),
    person('brick-coleman', 'Brick Coleman', 'Edgerunner', 'Edgerunner', 'Leads Edgerunners Inc and, as its leader, is City Manager of the Old Combat Zone: he bought it a Council seat in 2042.', [nc('48'), nc('14'), src('atlas', '9')]),
    person('david-ling-po', 'David Ling Po', 'Exec', 'Exec', 'Born in Hong Kong, Stanford graduate, a model businessman and pillar of the community: City Manager of Little China, import/export from the top floor of his business, patron of the Gold Dragons, funds the Ling Po Public Library. Also head of the **Weng Fang Tong** (gambling, loan sharks, sex work), with Little China boosters on his payroll and one-eyed hirelings whose camera eyes report to him.', [core('304'), nc('47'), nc('96')]),
    person('dillon-murphy', 'Dillon Murphy', 'Solo', 'Solo', '"White Knight of Night City": soft-spoken Irish Solo with a fast .44 who protects women and children, often unpaid; near Father Kevin\'s church in Little Europe, and his students guard New Westbrook\'s Soup Truck.', [core('306–307'), nc('63'), nc('219')]),
    person('edward-michaels', 'Dr. Edward Michaels', 'Exec', 'Exec', 'Dean of Night City University and its City Manager (the University District); honest; deals with edgerunners to defend NCU; Rocklin cyberlegs.', [core('304'), nc('104')], ['Edward Michaels']),
    person('wu-chii-lee', 'Dr. Wu Chii Lee', 'Medtech', 'Medtech', 'Elderly healer, priest, herbalist and fortune-teller in Watson; info hub for the Asian communities. Plays the simple Cantonese-speaking herbalist until shown respect.', [core('306')], ['Wu Chii Lee', 'Dr. Lee']),
    person('eran-malour', 'Eran Malour', 'Tech', 'Tech', "Retired armourer and Marine veteran: custom guns (Johnny Silverhand's handguns). Still tinkers in his Executive Zone mansion's workshop.", [core('307'), nc('234')]),
    person('father-kevin', 'Father Kevin', 'Solo', 'Solo', 'Ex-Solo priest of **Holy Angels Church** in Little Europe, in his seventies: sanctuary and mediation if you hand over your weapons.', [core('307'), nc('59'), nc('63')]),
    person('fireman', 'Fireman', 'Fixer', 'Fixer', 'The best-known arms dealer, ex-SouthAm War cyber-soldier; security systems for legit businesses; info broker; Afterlife regular.', [core('304–305')]),
    person('fox', 'Fox', 'Solo', 'Solo', "Hornet's masked bodyguard, all in black; quiet killer; rumoured to train young Solos.", [core('307')]),
    person('franklin-mbolu', "Franklin M'bolu", 'Tech', 'Tech', 'Orbital Air, building the Morro Rock massdriver; rumoured black-market leaks.', [core('305')], ['Franklin Mbolu']),
    person('garven-haakensen', 'Garven Haakensen', 'Fixer', 'Fixer', 'Ex-Assistant Mayor, "Councilman": everyone\'s contact, the Council\'s favour broker; self-appointed City Manager of South Night City, from Haakensen Tower.', [core('305'), nc('138')], ['Councilman']),
    person('green-thumb', 'Green Thumb', 'Solo', 'Solo', 'Borg ex-Militech vet protecting the rooftop gardeners\' coalition from gangs and Continental Brands.', [core('307')]),
    person('hornet', 'Hornet', 'Fixer', 'Fixer', 'Ex-forger who made chem weapons for Arasaka in the war: cybertech, biotech, drugs; sponsors the Iron Sights; bodyguard Fox.', [core('305'), nc('128')]),
    person('kenshiro-saeba', 'Kenshiro Saeba', 'Lawman', 'Lawman', 'PI in Little Europe, "the Night Hunter": takes cases even Danger Gal won\'t. Once rescued Yasume Kanzaki from a rival mob boss.', [core('307'), nc('63')], ['The Night Hunter']),
    person('the-knife', '"The Knife"', 'Solo', 'Solo', 'Yakuza assassin and master of disguise, maybe several people. Contact: message "Katana" to a ZChat account a few Fixers know.', [core('307')], ['The Knife']),
    person(
        'lucius-rhyne',
        'Lucius Rhyne',
        'Public figure',
        'Rockerboy',
        'Watson community organiser turned Mayor of Night City.',
        [core('305'), nc('14'), nc('186'), src('atlas', '10'), mk('4'), mk('16–17')],
    ),
    person('max-hammerman', 'Max Hammerman', 'Lawman', 'Lawman', 'Commander and CEO of MAX-TAC, which he reformed after the war; holds the security firms\' Advisory Seat. The word "Lawman" comes from his post-war task force.', [nc('49'), nc('143'), nc('20'), core('25')]),
    person('michiko-sanderson', 'Michiko Sanderson', 'Exec', 'Exec', "CEO and Face of Danger Gal and its Council seat-holder; Kei Arasaka's daughter (née Arasaka).", [nc('63'), nc('20')], ['Michiko Arasaka']),
    person('nostradamus', 'Nostradamus', 'Media', 'Media', "Recluse info broker: the city's biggest real-book collection plus a mainframe in an invite-only warehouse; hires Netrunners.", [core('305'), nc('144')]),
    person('the-other-dr-bob', 'The Other Dr. Bob', 'Medtech', 'Medtech', "Booster cyber-surgeon who hates posergangs; often confused with Trauma Team's Dr. Bob Jones.", [core('305')]),
    {
        ...person('phoenix-redwyne', 'Phoenix Redwyne', 'Medtech', 'Medtech', 'Ex-Trauma Team; her community-funded clinic **From the Ashes** (Old Combat Zone, an old BuildMart depot) is neutral ground and treats anyone; everyone owes her, and she asks favours rather than money.', [core('305–306'), nc('169'), src('con-jobs', '10')]),
        errata: 'Core p. 305–306 calls the clinic From the Embers, in a converted garage; Night City 2045 (later) has it as From the Ashes in the Old Combat Zone.',
    },
    person('queen-morosha', 'Queen Morosha', 'Solo', 'Solo', '"Queen of Solos": a public-facing outfit of killers and bodyguards.', [core('306')]),
    person('recluse', 'Recluse', 'Netrunner', 'Netrunner', 'Top Netrunner in the old Kaifu Corner mall, Old Japantown; meets only in her Architecture, as a giant brown recluse spider.', [core('307–308'), nc('131')]),
    person(
        'rogue',
        'Rogue Amendiares',
        'Fixer',
        'Solo',
        'Legendary Solo who runs **the Afterlife**, the edgerunner bar, in both eras.',
        [core('306'), nc('68'), mk('27')],
        ['Rogue'],
    ),
];

// The 2070s (Edgerunners Mission Kit, Edgerunner's Handbook)
const PEOPLE_2070S: Person[] = [
    person('dakota-smith', 'Dakota Smith', 'Fixer', 'Fixer', 'The Mad Coyote: works from a garage in the Badlands, not technically Night City. Nomad-related gigs; most visiting packs pay their respects.', [mk('27')], ['Mad Coyote']),
    person('muamar-reyes', 'Muamar "El Capitán" Reyes', 'Fixer', 'Fixer', 'All sorts of gigs, specialty cars: puts bounties on specific makes and models and resells them through his **Autofixer** business.', [mk('27')], ['El Capitán', 'Muamar Reyes']),
    person('padre', 'Sebastian "Padre" Ibarra', 'Fixer', 'Fixer', 'Genuine ex-priest; his gigs seem part of a chess game to keep some balance in Heywood.', [mk('27')], ['Padre', 'Sebastian Ibarra']),
    person('wakako-okada', 'Wakako Okada', 'Fixer', 'Fixer', '"The Lady of Westbrook": works from a pachinko parlour on Jig-Jig Street, Japantown. Respected or feared; every kind of gig.', [mk('27')], ['Lady of Westbrook']),
    person('kurt-hansen', 'Colonel Kurt Hansen', 'Public figure', 'Warlord', 'NUSA colonel who ignored the withdrawal order and holds Dogtown with his BARGHEST militia.', [mk('19'), mk('25')], ['Kurt Hansen']),
    person('jack-mausser', 'Jack Mausser', 'Edgerunner', 'Club owner', 'Ex-edgerunner, owns the 7th Hell nightclub Downtown.', [mk('18')]),
    person('mama-welles', '"Mamá" Welles', 'Public figure', 'Bar owner', "Owns El Coyote Cojo, the Valentinos' bar in the Glen.", [mk('18')], ['Mama Welles']),
    person('johnny-silverhand', 'Johnny Silverhand', 'Rockerboy', 'Rockerboy', 'The legendary rocker who fronted Samurai (Red Dirt was an early venue). His 2013 Night City concert became a riot; Arasaka blames the 2023 nuke on terrorists he led.', [mk('5'), mk('16'), mk('20')]),
    person('kerry-eurodyne', 'Kerry Eurodyne', 'Rockerboy', 'Rockerboy', 'Ex-Samurai rock star: lives at Villa Eurodyne in North Oak (security bots, no human guards) and shops at Time Machine.', [mk('18'), mk('23')]),
    person('lizzy-wizzy', 'Lizzy Wizzy', 'Rockerboy', 'Rockerboy', 'Star who headlines at Riot, the Little China club.', [mk('22')]),
    person('rearview', 'Rearview', 'Edgerunner', 'Street racer', 'One of Night City\'s racing greats; gets young racers their first paid gigs.', [mk('37')]),
    person('jeremy-taylor', 'Jeremy Taylor', 'Edgerunner', 'Street racer', "One of Night City's racing greats.", [mk('37')]),
    person('maximum-mike', 'Maximum Mike', 'Media', 'Radio host', 'Veteran edgerunner and the voice of the Edgerunner\'s Handbook; on 107.3 Morro Rock Radio: classic tunes and deep thoughts.', [mk('1'), mk('31'), mk('33')]),
    person('morgan-blackhand', 'Morgan Blackhand', 'Solo', 'Solo', 'Legendary Solo; rumour ties him to the 2023 nuke.', [mk('1'), mk('16')]),
    person('boa-boa-weyland', '"Boa Boa" Weyland', 'Solo', 'Edgerunner', 'Edgerunner legend.', [mk('1')], ['Boa Boa', 'Weyland']),
    person('david-martinez', 'David Martinez', 'Solo', 'Solo', 'Edgerunner who rose fast in 2075; a 2076 blast in the Corporate Center is rumoured to have been his last stand.', [mk('1'), mk('6'), mk('35')]),
];

// Bylines (Interface RED vol. 5 p. 85): Medias for screamsheet stories
const BYLINES: Person[] = [
    person('angie-wu', 'Angie Wu 2.0', 'Media', 'Media', 'Night City people and history; hosts *Rebuilding Night City* on the KLIA Garden Patch Network.', [src('ir5', '85'), src('ir5', '36'), src('ir3', '76'), src('radio', '2')]),
    person('gf-bits', 'G.F. Bits', 'Media', 'Media', 'Cyberware news.', [src('ir5', '85')]),
    person('jackie-mcgee', 'Jackie McGee', 'Media', 'Media', 'The corporate beat.', [src('ir5', '85'), nc('185')]),
    person('je-munroe', 'J.E. Munroe', 'Media', 'Media', 'Public-interest stories; freelance.', [src('ir5', '85'), nc('127')]),
    person('jericho-hunt', 'Jericho Hunt', 'Media', 'Media', 'Anything that pays for dinner; secretly subversive.', [src('ir5', '85'), src('ir3', '26'), nc('302')]),
    person('kelly-oddmeyer', 'Kelly Oddmeyer', 'Media', 'Media', 'Music and entertainment.', [src('ir5', '85')]),
    person('lana-smithee', 'Lana Smithee', 'Media', 'Media', 'A generic byline Augmented Optic writers share.', [src('ir5', '85')]),
    person('lindsey-tabor', 'Lindsey Tabor', 'Media', 'Media', 'Education and Night City University.', [src('ir5', '85')]),
    person('miller-marcus', 'Miller Marcus', 'Media', 'Media', "Technology; his Garden Patch put the 911 system's accuracy nearer 70% than Ziggurat's 97%.", [src('ir5', '85'), nc('23')]),
    person('thompson', 'Thompson', 'Media', 'Media', 'Pseudonym for journalists who want anonymity on a dangerous story.', [src('ir5', '85'), core('304')]),
    person('ziggy-front-page', 'Ziggy "Front" Page', 'Media', 'Media', 'All-round journalist and a star of Night City Today News (broke the truth of the 2041 Badlands Incident).', [src('ir5', '85'), nc('14'), nc('53')], ['Ziggy Page']),
];

// Others named with no stat block
const OTHERS: Person[] = [
    person('richard-night', 'Richard Night', 'Public figure', 'Founder', "Engineer and developer who planned Coronado City; shot dead in his penthouse on 20 September 1998, killer never found. The city took his name.", [mk('15'), nc('10')]),
    person('miriam-night', 'Miriam Night', 'Public figure', 'Exec', "Richard Night's widow (by her own claim): turned his foundation into Night Corp, which bankrolled the rebuilding after the war.", [mk('24'), nc('12')]),
    person('saburo-arasaka', 'Saburo Arasaka', 'Exec', 'Exec', 'CEO of Arasaka since 1960, still in charge over a century later.', [mk('23')]),
    person('elizabeth-kress', 'Elizabeth Kress', 'Public figure', 'President', 'US President through the war and the Time of the Red: martial law, nationalised Militech, wrote Night City off; stepped down after three decades.', [mk('3'), mk('5'), mk('6')], ['President Kress']),
    person('rosalind-myers', 'Rosalind Myers', 'Public figure', 'President', 'Ex-CEO of Militech, NUSA President from 2065; her Unification War ended at Night City in 2070.', [mk('4'), mk('6')]),
    person('jacinda-hidalgo', 'Jacinda Hidalgo', 'Exec', 'Exec', 'Transhumanist CEO and chief designer of Rocklin Augmentics; the Neuroport was her idea.', [mk('8')]),
    person('rache-bartmoss', 'Rache Bartmoss', 'Netrunner', 'Netrunner', 'The greatest netrunner of them all; his dead-man switch, the DataKrash, killed the Old Net when he was killed, and released the R.A.B.I.D.S.', [mk('5'), mk('12')], ['Bartmoss']),
    person('alt-cunningham', 'Alt Cunningham', 'Netrunner', 'Netrunner', 'Programmer who wrote Soulkiller, kidnapped by Arasaka to weaponise it; now a digital ghost said to keep "ghost towns" in the Old NET and to broker between Netwatch and the Transcendental AIs.', [mk('5'), core('263–264')], ['Altiera Cunningham']),
    person('bly-harjo', 'Bly Harjo', 'Media', 'Media', 'Founder, general manager and news anchor of Nomad Presents Radio (88.9).', [src('radio', '2')]),
    person('tspooks', 'Tabitha "TSpooks" Evanovich', 'Media', 'Media', 'Livecaster whose Garden Patch show *Night City Nightmares* retells the city\'s urban legends.', [src('nightmares', '2')], ['TSpooks', 'Tabitha Evanovich']),
];

/** Lines for the people known in both eras */
const ERAS: Record<string, { y2070s: string; y2045: string }> = {
    'lucius-rhyne': {
        y2070s: 'Mayor since the Arvin Accord: as a councilman he called in Arasaka against the NUSA in 2070 and was elected by acclaim.',
        y2045: 'Community organiser and idealist speaker: led the 2044 Watson strike that forced an election, won the Watson Development\'s City Manager seat; his weekly radio talks are the city\'s most-heard politics.',
    },
    rogue: {
        y2070s: '"Queen of the Fixers", owns the Afterlife. Decades ago one of the city\'s best Solos; mostly retired, assembles elite teams for wealthy clients.',
        y2045: "Runs **the Afterlife** in the Upper Marina; Santiago's ex-partner; go-between for Solos; a member of the Willows.",
    },
};

const withEras = (p: Person): Person => {
    const e = ERAS[p.id];
    return e ? { ...p, text: `${p.text}\n**2070s**: ${e.y2070s}\n**2045**: ${e.y2045}` } : p;
};

export const PEOPLE: Person[] = [...PEOPLE_2045, ...PEOPLE_2070S, ...BYLINES, ...OTHERS].map(withEras);
