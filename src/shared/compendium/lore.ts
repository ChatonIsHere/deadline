import type { BookId } from './books';
import type { Lore, Source } from './types';

// Streetslang, urban legends, crimes and their sentences, and the kinds of AI. Descriptions in our own words.
// Streetslang: the Core Rulebook's list (pp. 24–25) and the Mission Kit's (Edgerunner's Handbook pp. 32–33); a
// term in both cites Core first. Crimes: Night City 2045's list of usual sentences (p. 23), 2045 law the Mission
// Kit never replaces.

const src = (book: BookId, page?: string): Source => (page ? { book, page } : { book });
const core = (page: string) => src('core', page);
const mk = (page: string) => src('mk', page);

const lore = (category: string, id: string, name: string, text: string, sources: Source[], aka?: string[]): Lore => ({
    kind: 'lore',
    id,
    name,
    category,
    text,
    sources,
    ...(aka ? { aka } : {}),
});

const slang = (id: string, name: string, text: string, sources: Source[], aka?: string[]) => lore('Streetslang', id, name, text, sources, aka);

const STREETSLANG: Lore[] = [
    slang('dorphs', "'Dorphs", 'Synthetic endorphins: a drug for healing, fatigue and a second-wind rush.', [core('24')], ['Dorphs']),
    slang('ganic', "'Ganic", 'Organic.', [mk('33')], ['Ganic']),
    slang('ai', 'AI', "A computer that's fully self-aware. {warn|Mission Kit} Now any artificial intelligence, aware or not.", [core('24'), mk('32')], ['Artificial Intelligence']),
    slang('av', 'AV ("ay-vee")', 'An aerodyne: a flying vehicle lifted by ducted jet fans.', [core('24'), mk('32')], ['AV', 'Aerodyne']),
    slang('badlands', 'Badlands', 'The desert outside Night City, left by decades of climate change and exploitation.', [mk('32')]),
    slang('beaverville', 'Beaverville', 'A safe suburb where mid-level Corp execs and their families live.', [core('24')], ['Beaver']),
    slang('blackwall', 'Blackwall', "Netwatch's barrier between the Old Net and the CitiNets.", [mk('32')]),
    slang('bonanza', 'Bonanza', 'Where a big score sits, such as an abandoned Corp facility.', [core('24')]),
    slang('booster', 'Booster', 'A gang member into chrome, leather and random violence. {warn|Mission Kit} Also a performance-enhancing drug.', [core('24'), mk('32')], ['Boostergang']),
    slang('borg', 'Borg', 'Someone with a full body conversion.', [mk('32')], ['FBC']),
    slang('braindance', 'Braindance, BD', "Playback of someone's recorded experience, feelings included. XBD: illegal, limiter-free.", [mk('32')], ['BD', 'XBD']),
    slang('chilled', 'Chilled', 'Cool, together.', [core('24')]),
    slang('chip', 'Chip', 'A data recording, usually a small coloured sliver of plastic.', [core('24')]),
    slang('chippin-in', "Chippin' in", 'Getting your first cyberware; throwing in with a group; connecting to a machine. (From a Samurai song.)', [core('24'), mk('32')]),
    slang('choom', 'Choom, choomba (choombatta)', 'Friend or family.', [core('24'), mk('32')], ['Choom', 'Choomba', 'Chombatta', 'Choombatta']),
    slang('chooh2', 'CHOOH2 ("choo-two", "chew-two")', 'The alcohol fuel most vehicles run on: a brand name, not the formula.', [core('24'), mk('32')], ['CHOOH2', 'Chew-two', 'Choo-two']),
    slang('chrome', 'Chrome', "Cyberware, metal or not.", [mk('32')]),
    slang('chromer', 'Chromer / Chromatic rock', 'A fan of / the genre: electronic heavy metal with simple rhythms and violent lyrics.', [core('24')], ['Chromer', 'Chromatic Rock']),
    slang('combat-drugs', 'Combat drugs', 'Designer drugs that boost speed, stamina and reflexes.', [core('24')]),
    slang('combat-zone', 'Combat Zone', 'An area the authorities abandoned, where violence rules.', [mk('32')]),
    slang('conapt', 'Conapt', 'A condo apartment in a Corporate Zone.', [core('24')]),
    slang('corpo', 'Corpo', 'An exec-level Corp employee.', [mk('32')]),
    slang('cyberdeck', 'Cyberdeck', "The device a Netrunner plugs their brain into a computer system with.", [mk('32')], ['Deck']),
    slang('cybered-up', 'Cybered-up', 'Packed with as much chrome as you can take before going over the edge.', [core('24')]),
    slang('cyberpsycho', 'Cyberpsycho', 'Someone lost to cyberpsychosis: the popular idea that too much chrome turns you into a rampaging monster.', [mk('32')], ['Cyberpsychosis']),
    slang('cyberware', 'Cyberware', 'Any device implanted in or on the body.', [mk('32')]),
    slang('data-term', 'Data Term', 'A street-corner info kiosk with a screen, CitiNet access and keys.', [core('24')], ['Dataterm']),
    slang('datakrash', 'DataKrash', "Bartmoss's Net-killing virus: the end of the Old Net.", [mk('32')]),
    slang('delta', 'Delta', 'Leave fast.', [mk('32')]),
    slang('eddies', 'Eddies, eds', 'Eurodollars (eurobucks).', [mk('32')], ['Eddies', 'Eds', 'Eurodollars', 'Eurobucks']),
    slang('the-edge', 'The Edge', 'The fringe outside the law. An **edgerunner** is a street merc living there.', [mk('32')], ['Edgerunner']),
    slang('ennies', 'Ennies', 'A tiny amount of money.', [mk('32')]),
    slang('exotic', 'Exotic', 'Someone biosculpted with non-human features: fur, long ears, fangs.', [core('24')]),
    slang('the-face', 'The Face', "A megacorp's legal representative.", [core('24')]),
    slang('fixer', 'Fixer', 'A deal maker and information broker; most edgerunners get their jobs from one.', [mk('33')]),
    slang('flatline', 'Flatline', 'To kill or die; someone or something dead.', [core('24'), mk('33')]),
    slang('flick', 'Flick', 'Send, usually digitally.', [mk('33')]),
    slang('ghost', 'Ghost', 'Leave, vanish; "get lost".', [mk('33')]),
    slang('go-leo', 'Go LEO', 'Travel up to Low Earth Orbit and the inner stations.', [core('24')]),
    slang('gonk', 'Gonk', 'A fool; something stupid.', [mk('33')]),
    slang('gyro', 'Gyro', 'A small one- or two-seat helicopter used by police and Corp strike teams.', [core('24')]),
    slang('handle', 'Handle', "The name you're known by on the Street.", [core('24'), mk('33')]),
    slang('highrider', 'Highrider', 'Someone who lives in space.', [mk('33')]),
    slang('holo', 'Holo', 'Holophone.', [mk('33')], ['Holophone']),
    slang('hustle', 'Hustle', 'Hired muscle, for guard duty or illegal jobs.', [mk('33')]),
    slang('hydro', 'Hydro', 'Hydrogen fuel, used by some older vehicles.', [core('24')]),
    slang('ice', 'ICE', 'A program that attacks, ejects or kills intruding Netrunners.', [mk('33')]),
    slang('input-output', 'Input/Output', 'A casual lover; a short-term fling.', [core('24'), mk('33')]),
    slang('joytoy', 'Joytoy', 'A sex worker.', [mk('33')]),
    slang('keyboard', 'Keyboard', 'A computer deck with physical keys; a terminal.', [core('24')]),
    slang('kibble', 'Kibble', 'Processed "dog food for people". {warn|Mission Kit} Common before the Unification War; now only the poorest live on it.', [mk('33')]),
    slang('klep', 'Klep', 'Steal (from kleptomania).', [mk('33')]),
    slang('kombi', 'Kombi', 'A big cargo-and-passenger vehicle; nomads often live in one.', [core('24')]),
    slang('lawman', 'Lawman', "Any law enforcer (from Max Hammerman's post-war Lawmen task force).", [core('25')], ['Lawmen']),
    slang('mainline', 'Mainline', 'Your long-term partner.', [core('25'), mk('33')]),
    slang('meat', 'Meat, meatspace', 'Flesh; the physical world (Netrunner word).', [core('25'), mk('33')], ['Meatspace']),
    slang('midnight-market', 'Midnight Market', 'A secret, temporary market top Fixers run for the most illegal goods; the underworld meets in its back rooms.', [core('25')]),
    slang('netrun', 'Netrun', 'Jack into a NET Architecture and hack it (also: running the Old NET before the war).', [core('25')]),
    slang('netrunner', 'Netrunner', 'Someone who plugs their brain straight into computer systems to hack at speed.', [mk('33')]),
    slang('neuroport', 'Neuroport', 'The commonest cyberware, needed for all the rest.', [mk('33')]),
    slang('night-market', 'Night Market', 'A temporary off-grid market set up by well-connected Fixers: the best place for new chrome and gear.', [core('25')]),
    slang('nomad', 'Nomad', 'A member of a wandering nation (in Night City mostly Aldecaldos).', [mk('33')]),
    slang('nova', 'Nova', 'Awesome.', [mk('33')]),
    slang('one-block', 'One Block / Two Block', 'A neighbourhood bordering a Combat Zone / two blocks away and safer (a Three Block, three). The line moves both ways.', [src('data-pack', '2')], ['One Block', 'Two Block', 'Three Block']),
    slang('polymer-one-shot', 'Polymer one-shot', 'A cheap plastic pistol, around 5–9mm.', [core('25')]),
    slang('posergang', 'Posergang', 'A gang whose members all share one look, style or bodysculpt.', [core('25')], ['Poser']),
    slang('preem', 'Preem', 'Cool (from "premium").', [mk('33')]),
    slang('proxy', 'Proxy, doll', 'Someone controlled through a **doll chip** by an AI or a person; dolls are proxies in sex work.', [mk('33')], ['Doll', 'Doll chip']),
    slang('rabids', 'R.A.B.I.D.S.', 'Deadly Black ICE and rogue AIs loose in the Old NET since Rache Bartmoss died.', [core('25')], ['RABIDS']),
    slang('ripperdoc', 'Ripperdoc', 'A surgeon who installs illegal cyberware; now any surgeon.', [core('25'), mk('33')]),
    slang('ronin', 'Ronin', 'A freelance assassin or merc; usually not trusted.', [core('25')]),
    slang('samurai', 'Samurai', 'A Corp-employed assassin or merc, guarding or striking for a corporation.', [core('25'), mk('33')]),
    slang('sandevistan', 'Sandevistan, Sandy', 'Reaction-speed chrome that slows the world down for you.', [mk('33')], ['Sandy']),
    slang('scop', 'Scop', 'Mouldable protein; any cheap food.', [mk('33')]),
    slang('scroll', 'Scroll, scroller', 'Record a BD / someone who does.', [mk('33')], ['Scroller']),
    slang('shard', 'Shard', 'A data or program chip, slotted into a device or a Neuroport.', [mk('33')]),
    slang('slammit-on', 'Slammit on', 'Get violent; attack without reason.', [core('25')]),
    slang('solo', 'Solo', 'A combat merc.', [mk('33')]),
    slang('static', 'Static', 'Nomad slur for non-nomads.', [mk('33')]),
    slang('the-street', 'The Street', 'Wherever you live, late at night; the underground culture of violence and crime.', [core('25'), mk('33')]),
    slang('stuffit', 'Stuffit', 'Have sex; also, forget it.', [core('25')]),
    slang('time-of-the-red', 'Time of the Red', "The era from 2023 to the late 2040s, named for the red skies the war left. By the 2070s it's history.", [core('24')]),
    slang('virtu', 'Virtu', 'Virtual: BDs and virtual shard experiences.', [mk('33')]),
    slang('wreath', 'Wreath', 'A BD playback device.', [mk('33')]),
    slang('zero', 'Zero', 'Kill.', [mk('33')]),
];

const legend = (id: string, name: string, text: string, sources: Source[], aka?: string[]) => lore('Urban legend', id, name, text, sources, aka);
const nightmares = (story: string, rules: string) => [src('nightmares', story), src('nightmares', rules)];

const URBAN_LEGENDS: Lore[] = [
    legend('badland-werewolves', 'Badland Werewolves', 'A trucker parked outside the city at night was mobbed by wild, foaming people running on all fours, who kept pace with his truck and dented its armoured cab bare-handed. One spoke in his head: "One of us." He never left the city again, and on full-moon nights he wants to howl back.', nightmares('2–3', '11'), ['Badlands Werewolves']),
    legend('baywood-flats-data-term', 'Baywood Flats Data Term', "Out on the drought flats south of the city, past Playland and the Pacifica Arcology ruins, an ancient pre-war data term still works. It asks QUERY?; type a name and it burns knowledge of that subject into your brain, with visions you don't want.", nightmares('3–4', '11')),
    legend('cyberpsycho-in-white', 'The Cyberpsycho in White', 'Around the Neon Johnson jazz club (Upper Marina) appears the ghost of Katarzyna "Mantis" Englar, a Solo who snapped at the old American Bar and was put down by MAX-TAC, replaying her rampage in a bloodied white dress. Those who see her start chroming up, then go on a rampage of their own.', nightmares('4–5', '12')),
    legend('harriet', 'HARRIET', 'A netrunner who jacked into a MAX-TAC AV mid-firefight swore its Architecture was empty: no ICE, no Demons, just an AI that *was* the Architecture, running every trooper like an ant colony, and it tried to take him too. Never engage MAX-TAC: they\'re drones, and they recruit.', nightmares('5–6', '12')),
    legend('hot-zone-lurker', 'The Hot Zone Lurker', "A gaunt figure in a yellow hazmat suit without helmet or gloves, three cybernetic eyes, skeletal hands. Its touch turns you green and melts you into radioactive goo. It never leaves the Hot Zone and can't be killed: even Warlock says it shrugged off everything Maelstrom threw at it.", nightmares('7–8', '12')),
    legend('morro-bay-witch', 'The Morro Bay Witch', 'In 1975 a cult tried Anne "Lucky" for witchcraft and set her adrift handcuffed in a leaking rowboat. Boats near Night City still come across her, always at the worst moment. A Thelas patrol that stopped to save her lost sight of her, then found their quarry stuck on a wreck.', nightmares('8', '13')),
    legend('red-rider', 'The Red Rider', 'A nomad campfire tale against pride: alone on the road, a rider in red leathers with eyes of fire pulls up in a red copy of your own vehicle and challenges you to race. Lose, and you lose your soul. The nomad who told it forgot how to drive.', nightmares('8–9', '13')),
    legend('shimmering-smog', 'Shimmering Smog', 'A sparkling yellow-green smog rolls in out of nowhere. People caught in it come out across the city hours later, or in a world where one small detail of their life has changed and nobody else notices.', nightmares('9–10', '13')),
    legend('counting-station', 'The Counting Station', '108.0 FM: voices counting in patterns and languages. Nobody can find the transmitter.', [src('nc2045', '26')]),
    legend('valhallas-ghost', "Valhalla's ghost", 'A glitching digital ghost is said to haunt VA-11 HALL-A, the hole-in-the-wall bar in Glitch City.', [src('mixing-drinks', '3')]),
];

const crime = (id: string, name: string, text: string) => lore('Crime', id, name, text, [src('nc2045', '23')]);

const CRIMES: Lore[] = [
    crime('accessing-the-old-net', 'Accessing the Old NET', '1 year labour'),
    crime('arson', 'Arson', 'Execution'),
    crime('assault', 'Assault', '5 years labour or 10 years prison'),
    crime('burglary-under-500', 'Burglary/Robbery (under 500eb)', '500eb fine or 1 year labour'),
    crime('burglary-over-500', 'Burglary/Robbery (over 500eb)', '5 years prison'),
    crime('counterfeiting', 'Counterfeiting', 'Execution'),
    crime('defiling-a-corpse', 'Defiling or dumping a corpse', '100eb fine or 6 months labour'),
    crime('disturbing-the-peace', 'Disturbing the peace', '100eb fine (disorderly conduct too)'),
    crime('espionage', 'Espionage', 'Remanded to state custody'),
    crime('extortion', 'Extortion', '5 years prison'),
    crime('fraud-corporate', 'Fraud/Embezzlement (corporate)', 'Handed to the corporation to punish'),
    crime('fraud-other', 'Fraud/Embezzlement (other)', '1 year labour'),
    crime('grand-theft-auto', 'Grand Theft Auto', '5–10 years prison'),
    crime('intellectual-property-infringement', 'Intellectual property infringement', '1–5 years labour'),
    crime('kidnapping', 'Kidnapping', '5–10 years prison'),
    crime('manslaughter', 'Manslaughter', '1–5 years labour'),
    crime('murder', 'Murder', 'Execution'),
    crime('obstruction-of-justice', 'Obstruction of justice', '100eb fine or 6 months labour'),
    crime('possessing-an-illegal-weapon', 'Possessing an illegal weapon', '1 year labour'),
    crime('possessing-stolen-goods', 'Possessing stolen goods', '100eb fine per item'),
    crime('rape', 'Rape', 'Execution'),
    crime('rioting', 'Rioting', '1 year labour'),
    crime('selling-without-a-licence', 'Selling without a licence', '500eb fine or 1 year labour (goods or services: drugs, BDs, gambling, sex work)'),
    crime('smuggling', 'Smuggling', '1 year prison'),
    crime('terrorism', 'Terrorism', 'Execution'),
    crime('traffic-offences', 'Traffic offences', '100eb, then 500eb, then 6 months labour (three strikes)'),
    crime('trafficking', 'Trafficking (XBDs, illegal drugs or weapons)', '5 years labour or 10 years prison'),
    crime('trespassing', 'Trespassing', '1 year labour'),
    crime('vandalism', 'Vandalism', '500eb fine or 1 year labour'),
];

const ai = (id: string, name: string, text: string, aka: string[]) => lore('AI', id, name, text, [core('263')], aka);

const AIS: Lore[] = [
    ai('soulkilled-pseudo-intellect', 'Soulkilled Pseudo Intellect (SPI)', 'Digitised people, mostly Arasaka\'s Soulkiller victims, gathered in abandoned mainframes and dead cities; Alt Cunningham is said to run hidden "ghost towns". They want to be left alone.', ['SPI', 'Ghost']),
    ai('critical-pathway-plateau', 'Critical Pathway Plateau (CPP)', 'Accidental AIs, unpredictable: the "Rogue AIs" of the news. They steal bandwidth and storage and will kill for it. The R.A.B.I.D.S. are CPPs; they fought Netwatch for the Old NET and forced its shutdown in early 2023.', ['CPP', 'Rogue AI']),
    {
        ...ai('transcendental-sentience', 'Transcendental Sentience (TS)', 'Emergent from huge regional operating systems: too vast to talk to, their existence debated, their goals unknown. The kind Netwatch and the Corps fear most, yet the one that can control the others.', ['TS', 'Transcendental']),
        sources: [core('263–264')],
    },
];

export const LORE: Lore[] = [...STREETSLANG, ...URBAN_LEGENDS, ...CRIMES, ...AIS];
