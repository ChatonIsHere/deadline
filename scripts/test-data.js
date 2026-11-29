// Demo data for trying the whole site out. Not for the live site: it has real players now.
// Run it against a local or throwaway database, inside the app's container or from the repo root:
//
//   ssh <server> "docker exec -i -e TEST_DATA=check -e TEST_DATA_OWNER=<discord id> deadline node -" < scripts/test-data.js
//
// TEST_DATA: check (the default, writes nothing), seed, news (only the news stories, for a site
// already seeded) or remove. TEST_DATA_OWNER is the admin
// who plays the three player fixers: they need the Discord fixer role to count as fixers.
//
// Every record's ID starts d0d0 (gigs), d0d1 (runners), d0d2 (crews) or d0d3 (news), which is how remove finds
// them. Other runners get made-up player IDs, so no real person is tied to one or gets DMed.
// Goes straight to the database, so seeding sends no notifications. Restart the app to post the
// live gigs to the forum straight away; otherwise the six-hourly refresh does it.

const fs = require('node:fs');
const path = require('node:path');
const { PrismaClient } = require('@prisma/client');
const { completeInput, gigDraftInput, gigInput, newsInput, runnerInput } = require('./dist/shared/schemas.js');
const { toSlug } = require('./dist/shared/slug.js');
const { periodAt, previousPeriod, DEFAULT_TZ } = require('./dist/shared/downtime.js');

const prisma = new PrismaClient();
const MODE = process.env.TEST_DATA ?? 'check';
const ME = process.env.TEST_DATA_OWNER;
const DAY = 86_400_000;

const uid = (prefix, n) => `${prefix}${String(n).padStart(4, '0')}-0000-4000-8000-000000000000`;
const fakePlayer = (n) => `90000000000000${String(n).padStart(4, '0')}`;

// Where they live and how. Anyone not listed has nothing set.
const FLAT = { name: 'Shared flat above the noodle bar', dtMonth: 21, dtGig: 8, rent: 2000, humanity: 3 };
const HOMES = {
    cass: { living: 'high-3', lifestyle: 'high' },
    dmitri: { living: 'homeless-vehicle', lifestyle: 'low' },
    pixel: { living: 'custom', customLiving: { name: 'Owned studio, Pirate Radio Row', dtMonth: 21, dtGig: 8, rent: 0, humanity: 3 }, lifestyle: 'middle' },
    brick: { living: 'low-1', lifestyle: 'low', played: true },
    hexa: { living: 'custom', customLiving: FLAT, lifestyle: 'middle' },
    wrench: { living: 'custom', customLiving: FLAT, lifestyle: 'low' },
    sorrel: { living: 'coffin', lifestyle: 'squalid' },
    riot: { living: 'middle-2', lifestyle: 'high' },
    kestrel: { living: 'low-2', lifestyle: 'middle' },
};

// Runners: three player fixers, three NPC fixers, and thirteen on made-up players
const RUNNERS = [
    { key: 'cass', tagline: 'Read it twice. Sign it once.', handle: 'Cass Okoye', role: 'Fixer', extra: ['Exec'], owner: ME, alias: 'The Notary', office: 'Back room of the Paper Lantern', specialties: 'Contracts, corporate leaks, quiet exits', contact: 'Leave a card with the bartender', bio: 'Used to draft contracts for a living. Now she just makes sure they get **honoured**.' },
    { key: 'dmitri', handle: 'Dmitri Vale', role: 'Fixer', extra: ['Nomad'], owner: ME, office: 'A truck, somewhere on the 101', specialties: 'Smuggling, convoys, border runs', contact: 'Channel 19 after dark', bio: 'No alias, no office, no patience for people who are late.' },
    { key: 'pixel', tagline: 'You are listening to the truth, unfortunately.', handle: 'Pixel Moreau', role: 'Fixer', extra: ['Media'], owner: ME, alias: 'Madame Static', office: 'Studio 4, Pirate Radio Row', specialties: 'Data heists, blackmail, broadcasts', contact: 'Request a song on 88.3', bio: 'If it was recorded, she has a copy.' },
    { key: 'ember', tagline: 'Nobody leaves hungry. Nobody leaves owing nothing.', handle: 'Mother Ember', role: 'Fixer', owner: null, office: 'The Ash Kitchen, Pacifica', specialties: 'Protection work, missing persons', contact: 'Ask for soup', bio: 'Feeds half the block and owns the other half.' },
    { key: 'tin', handle: 'Tin Saint', role: 'Fixer', owner: null, office: 'Chapel of the Open Port', specialties: 'Netrunning, cyberware, salvage', contact: 'Light a candle at the terminal', bio: 'Nobody has seen who is inside the suit.' },
    { key: 'lucky', handle: 'Lucky Okafor', role: 'Fixer', owner: null, office: 'Table nine, the Silver Dollar', specialties: 'Muscle, debts, card games', contact: 'Bring cash', bio: 'Has never lost a bet he told you about.' },
    { key: 'brick', handle: 'Brick Tanaka', role: 'Solo', extra: [], owner: fakePlayer(1), tagline: 'Doors are a suggestion.', bio: 'Ex-Militech breacher. Got **tired of the paperwork** and kept the arm.' },
    { key: 'hexa', handle: 'Hexa', role: 'Netrunner', extra: [], owner: fakePlayer(2), tagline: 'Already in your subnet.', bio: 'Nobody has met her in meatspace twice.\n\n- Owes three data brokers\n- Is owed by nine' },
    { key: 'wrench', handle: 'Wrench Adeyemi', role: 'Tech', extra: [], owner: fakePlayer(3), tagline: 'If it hums, I can fix it.' },
    { key: 'sorrel', handle: 'Doc Sorrel', role: 'Medtech', extra: [], owner: fakePlayer(4), bio: 'Lost her licence in a town that no longer exists.' },
    { key: 'riot', handle: 'Riot Lacroix', role: 'Rockerboy', extra: ['Solo'], owner: fakePlayer(5) },
    { key: 'scoop', handle: 'Scoop Ibarra', role: 'Media', extra: [], owner: fakePlayer(6) },
    { key: 'margaux', handle: 'Margaux Thorne', role: 'Exec', extra: ['Media'], owner: fakePlayer(7) },
    { key: 'reyes', handle: 'Marshal Reyes', role: 'Lawman', extra: [], owner: fakePlayer(8) },
    { key: 'dusty', handle: 'Dusty Ortega', role: 'Nomad', extra: ['Tech'], owner: fakePlayer(9) },
    { key: 'kestrel', handle: 'Kestrel', role: 'Solo', extra: ['Tech', 'Medtech'], owner: fakePlayer(10) },
    { key: 'glitch', handle: 'Glitch Nakamura', role: 'Netrunner', extra: ['Media'], owner: fakePlayer(11) },
    { key: 'harlan', handle: 'Old Harlan', role: 'Solo', extra: [], owner: fakePlayer(12), status: 'retired', goneDays: 12 },
    { key: 'sable', handle: 'Sable Quinn', role: 'Netrunner', extra: [], owner: fakePlayer(13), status: 'dead', goneDays: 4, obituary: 'Jacked in one last time to hold the door open for her crew. **The door held.**\n\n- Owed Lucky 500eb\n- Never paid it' },
].map((r, i) => ({ ...r, ...HOMES[r.key], id: uid('d0d1', i + 1), extra: r.extra ?? [], slug: toSlug(r.handle), fixerSlug: r.alias ? toSlug(r.alias) : null }));
const runner = (key) => RUNNERS.find((r) => r.key === key) ?? fail(`No runner ${key}`);

const CREWS = [
    { key: 'jackals', name: 'Neon Jackals', tagline: 'Loud, fast and mostly sorry.', ranks: ['Founder', 'Enforcer', 'Member'], members: { brick: 'Founder', kestrel: 'Enforcer', hexa: 'Member', riot: 'Member', sable: 'Member' }, allies: ['tin'] },
    { key: 'saints', name: 'Paper Saints', tagline: 'Everything is in the fine print.', ranks: ['Founder', 'Member'], members: { margaux: 'Founder', scoop: 'Member', sorrel: 'Member', kestrel: 'Member' }, allies: ['reyes'] },
    { key: 'riders', name: 'Rust Belt Riders', tagline: '', ranks: ['Boss', 'Road Captain', 'Prospect'], members: { dusty: 'Boss', wrench: 'Road Captain', glitch: 'Prospect', harlan: 'Prospect', kestrel: 'Prospect', riot: 'Prospect' }, allies: [] },
    // With the others, Kestrel is in five crews and Riot in two, to show how a profile copes
    { key: 'choir', name: 'Chrome Choir', tagline: 'Singing through the static.', ranks: ['Cantor', 'Voice'], members: { glitch: 'Cantor', kestrel: 'Voice' }, allies: [] },
    { key: 'shift', name: 'Night Shift', tagline: '', ranks: ['Foreman', 'Hand'], members: { sorrel: 'Foreman', kestrel: 'Hand' }, allies: [] },
].map((c, i) => ({ ...c, id: uid('d0d2', i + 1), slug: toSlug(c.name) }));
const crew = (key) => CREWS.find((c) => c.key === key) ?? fail(`No crew ${key}`);

const open = (n) => Array.from({ length: n }, () => ({}));
const take = (...keys) => keys.map((r) => ({ runner: r }));
const forCrew = (key, ...slots) => slots.map((s) => ({ ...s, crew: key }));

const GIGS = [
    // Live: one of each objective combination
    { name: 'Courier Run', fixer: 'ember', location: 'Kabuki', pay: 800, brief: 'Take a sealed case across town. Do **not** open it.', primary: ['Deliver the case to the drop'], slots: [...take('brick', 'scoop'), ...open(2)] },
    { name: 'Two Birds', fixer: 'tin', location: 'Little China', pay: 2500, brief: 'Three things need doing on the same night.', primary: ['Cut the building power', 'Copy the server core', 'Get out before the shift change'], objectives: [{ text: 'Leave no alarms on record', bonus: 500 }], slots: [...take('hexa'), ...open(3)] },
    { name: 'Bounty Board', fixer: 'cass', location: 'Watson', pay: 1200, brief: 'A gang has been taxing the wrong street. Thin them out.', primary: ['Drive the gang off Kennedy Street'], objectives: [{ text: 'For each lieutenant brought in alive', bonus: 300, each: true }], slots: open(4) },
    { name: 'Dead Drop', fixer: 'dmitri', location: 'Badlands', pay: 3000, brief: 'Every kind of bonus on one job. Read the small print.', primary: ['Recover the shipment'], objectives: [{ text: 'Bring back the driver', bonus: 750 }, { text: 'For each crate undamaged', bonus: 100, each: true }, { text: 'The real reason this shipment matters', bonus: 2000, hidden: true }, { text: 'Tell nobody who hired you' }], slots: [...take('dusty', 'wrench'), ...open(2)] },
    { name: 'Turf Talks', fixer: 'pixel', location: 'Japantown', pay: 4000, brief: 'Slots held for two crews, and one for anyone.', primary: ['Keep the meeting from turning into a war'], objectives: [{ text: 'Record the whole thing', bonus: 1000 }], slots: [...forCrew('jackals', ...take('brick', 'kestrel')), ...forCrew('saints', ...take('margaux'), ...open(1)), ...open(1)] },
    { name: 'Standing Room Only', typedFixer: 'A voice on the phone', location: 'City Center', pay: 1500, brief: 'A full crew with people waiting. Pull someone out to watch a reserve move up.', primary: ['Crash the gala'], slots: take('riot', 'sorrel', 'glitch'), reserves: ['reyes', 'kestrel'] },
    { name: 'Lockdown', fixer: 'lucky', location: 'Pacifica', pay: 5000, status: 'closed', sessionDays: 9, brief: 'Sign-ups locked and a session booked, so the hidden objective shows.', primary: ['Clear the arcade', 'Hold it until morning'], objectives: [{ text: 'Find out who sold the keys', bonus: 1500, hidden: true }], slots: take('brick', 'hexa', 'sorrel') },

    { name: 'Even Split', fixer: 'ember', location: 'Kabuki', pay: 605, splitPay: true, brief: 'One pot, six runners. Complete it to see who gets the odd eddies.', primary: ['Move the crates before sunrise'], slots: take('wrench', 'sorrel', 'riot', 'scoop', 'reyes', 'dusty') },
    { name: 'Big Score', fixer: 'tin', location: 'Westbrook', pay: 8000, splitPay: true, brief: 'Overall pay, and a bonus that goes in the pot too.', primary: ['Empty the vault'], objectives: [{ text: 'Nobody gets flatlined', bonus: 2000 }], slots: [...take('kestrel'), ...open(3)] },

    // Still being written
    { name: 'Harbour Job', fixer: 'cass', location: 'Watson', pay: 2200, status: 'draft', brief: 'Finished and ready. Send it in to see it reach the admins.', primary: ['Take the harbour master for a walk'], slots: open(4) },
    { name: 'Untitled Thing In Pacifica', typedFixer: '', location: '', pay: 0, status: 'draft', brief: '', primary: [], slots: [] },

    // Waiting on an admin
    { name: 'Favour For A Friend', fixer: 'pixel', location: 'Westbrook', pay: 900, status: 'pending', brief: 'Waiting on sign-off. Approve it to see it go live.', primary: ['Lose the paperwork'], slots: open(2) },
    { name: 'Absolutely Not', fixer: 'cass', location: 'Heywood', pay: 200, status: 'rejected', brief: 'An admin already said no.', primary: ['Rob the clinic'], slots: open(2) },

    // Finished
    {
        name: 'Silver Dollar Shakedown', fixer: 'lucky', location: 'Santo Domingo', pay: 2000, status: 'completed', daysAgo: 21, brief: 'Collect what the casino owes.', primary: ['Collect the debt'], objectives: [{ text: 'Keep it quiet', bonus: 500 }, { text: 'For each ledger recovered', bonus: 200, each: true }],
        slots: take('brick', 'sable', 'scoop', 'kestrel'),
        done: { summary: 'Went **loud** in the end, but the money came back.\n\n- Two ledgers recovered\n- One casino slightly on fire', eb: 2400, ip: 6, hqIp: 2, text: 'A favour from the pit boss', extras: [{ runner: 'sable', eb: 300, ip: 2, hqIp: 1, text: 'Kept the casino master key' }, { runner: 'scoop', ip: 1, text: 'Exclusive footage' }], ratings: [{ runner: 'brick', stars: 5, comment: 'Paid on the night.' }, { runner: 'sable', stars: 4, comment: null }, { runner: 'scoop', stars: 3, comment: 'Left out the part about the fire.' }] },
    },
    {
        name: 'Quiet Word', fixer: 'cass', location: 'Corpo Plaza', pay: 1500, status: 'completed', daysAgo: 14, brief: 'Persuade a witness to reconsider.', primary: ['Change the testimony'],
        slots: forCrew('saints', ...take('margaux', 'sorrel')),
        done: { summary: 'Nobody raised their voice.', eb: 1500, ip: 3, extras: [], ratings: [{ runner: 'margaux', stars: 5, comment: 'Professional.' }, { runner: 'sorrel', stars: 5, comment: null }] },
    },
    {
        name: 'Soup Run', fixer: 'ember', location: 'Pacifica', pay: 600, status: 'completed', daysAgo: 7, brief: 'Get the supplies through.', primary: ['Deliver the supplies'],
        slots: take('dusty', 'wrench'),
        done: { summary: null, eb: 600, text: 'Free soup for life', extras: [{ runner: 'wrench', eb: 100 }], ratings: [{ runner: 'dusty', stars: 4, comment: null }] },
    },
    { name: 'Called Off', fixer: 'tin', location: 'Northside', pay: 1000, status: 'cancelled', daysAgo: 3, brief: 'The client went quiet.', primary: ['Crack the vault'], slots: take('hexa') },
].map((g, i) => ({ ...g, id: uid('d0d0', i + 1), status: g.status ?? 'open', objectives: g.objectives ?? [], reserves: g.reserves ?? [], daysAgo: g.daysAgo ?? 0 }));

// Night City Today. Each story gets a picture from assets/pool, stored like an upload. Newest last.
const NEWS = [
    {
        pool: '07.webp', hoursAgo: 26, headline: 'The Blackhand cannon is gone!', section: 'local', desk: 'Crime & Security', byline: 'Janelle Cross',
        subheadline: 'Legendary Malorian Arms assault cannon stolen from high-class casino vault in precision heist',
        tagline: 'No casualties. | Minimal alerts. | And a weapon tied to Morgan Blackhand.',
        body: "In a heist that has shocked even the city's most secure establishments, the legendary Malorian Arms Assault Cannon, the signature weapon of Solo icon Morgan Blackhand, has been stolen from a high-class casino vault in the early hours of this morning.\n\nThe brazen but precise operation reportedly left no casualties, triggered only minor security alerts, and has left corporate security experts stunned.\n\nAuthorities confirm the weapon was **secured behind multiple layers of biometric authentication and reinforced vaults**. Yet, somehow, the thieves bypassed the system, removed the cannon, and vanished without a trace.",
        imageCaption: 'The Malorian Arms Assault Cannon, stolen from a Night City casino vault.',
        slogan: 'Stay informed. Stay armed. Stay alive.',
        boxes: [
            { style: 'alert', title: 'A heist without a trace', body: 'No shots were fired. No one was harmed. And yet, a weapon of unmatched historical significance has vanished.' },
            { style: 'quote', title: 'Casino management', body: 'We can confirm an unauthorised removal of an item from a secured private collection. Our guests and staff were never in danger.' },
            { style: 'box', title: 'A legendary piece of history', body: "The cannon is more than a weapon. It is a symbol of Morgan Blackhand's legacy, a piece of Solo history." },
            { style: 'box', title: 'NCPD investigation underway', body: 'Authorities are particularly interested in:\n\n- Suspicious activity at the casino\n- Unusual vehicle movements\n- Black-market attempts to acquire historic weapons' },
        ],
    },
    {
        pool: '12.webp', hoursAgo: 20, headline: 'Ripperdoc clinics report record demand', section: 'tech', desk: 'Chrome & Cyberware', byline: 'Ziggy Page',
        subheadline: 'Waiting lists stretch to weeks as a cheap new optic floods the street market',
        body: "Clinics from Watson to Heywood say they have never been busier. The rush follows a wave of knock-off Kiroshi optics, sold for a fraction of the real thing.\n\n\"Half my chair time is fixing other people's mistakes,\" one Little China ripperdoc told Night City Today.",
        imageCaption: 'A queue outside a Kabuki clinic at 3am.',
        boxes: [{ style: 'box', title: 'Know your chrome', body: '- Ask for the serial\n- Check the firmware\n- If the price is too good, it is' }],
    },
    {
        pool: null, hoursAgo: 9, headline: 'Acid rain warning for the weekend', section: 'weather', desk: 'Weather', byline: 'Night City Today Staff',
        subheadline: 'Residents told to keep filters on and stay off the elevated walkways',
        body: 'A low pressure system off the coast will bring heavy, acidic rain from Friday night. Pacifica and the Badlands edge will see the worst of it.\n\nCity services advise covering vehicles and checking respirator seals.',
    },
    {
        pool: '15.webp', hoursAgo: 5, headline: 'Cyberpsycho on the loose!', section: 'local', desk: 'Night City Security', byline: 'Janelle Cross', breaking: true,
        subheadline: 'MAX-TAC response ends in bloodshed as suspect escapes into Night City',
        body: 'A citywide manhunt is underway after a cyberpsycho managed to escape MAX-TAC custody following a violent incident at a corporate villa late last night.\n\nAccording to NCPD sources, the incident began when a detective alerted authorities that a cyberpsycho was attempting to kill a prominent corporate executive at his private residence in the Corporate District.\n\nAuthorities are urging citizens to remain vigilant and report any sightings of the suspect, who is considered armed, extremely dangerous, and unpredictable.',
        imageCaption: 'Cyberpsycho, at large.',
        boxes: [
            { style: 'box', title: 'Suspect description', body: 'Male, mid-20s, **athletic build**. Last seen wearing advanced armored gear. Notable cyberware includes facial implants.' },
            { style: 'alert', title: 'If you see this individual', body: 'Do not approach. Contact NCPD immediately.' },
        ],
    },
    {
        pool: '05.webp', hoursAgo: 1, headline: 'Night City goes dark!', section: 'local', desk: 'Public Safety', byline: 'Janelle Cross', breaking: true,
        subheadline: 'Citywide blackout sparks panic as mysterious red gas mask hijacks public displays',
        body: "Residents across Night City were plunged into darkness last night after an unexplained power failure shut down streetlights, illuminated advertisements, building displays, and sections of the city's public infrastructure.\n\nFor approximately 47 seconds, the city went dark.\n\nThen something appeared.\n\nNo corporate branding. No advertising. No emergency instructions. Just the mask.",
        imageCaption: 'The mysterious red gas mask appeared on public displays across Night City. Photo: NC Today News / Citizen Submission',
        slogan: 'Stay informed. Stay safe. Stay connected.',
        boxes: [
            { style: 'quote', title: 'Broadcast message (transcribed)', body: "The corps have taken advantage of us for far too long. It's time the people got a chance to fight back. You have until Thursday to prepare." },
            { style: 'alert', title: 'Corporate sabotage or something worse?', body: 'Representatives from several power providers have denied responsibility.\n\n*Coincidence?* Probably. This is Night City, after all.' },
            { style: 'box', title: 'The mask continues to spread', body: 'One anonymous source described the event as "less like someone hacking the city and more like someone proving they already owned it."' },
            { style: 'box', title: 'Who is behind the mask?', body: 'At the time of publication, no individual or organisation has claimed responsibility.', pool: '03.webp' },
        ],
    },
    // A draft, which only admins see
    {
        pool: '10.webp', hoursAgo: null, headline: "Which Rockerboy was seen leaving Lizzie's with a Militech exec?", section: 'gossip', desk: 'After Dark', byline: 'Ziggy Page',
        subheadline: 'Our sources say it was more than a business meeting',
        body: 'Still checking this one.',
    },
].map((n, i) => ({ tagline: '', imageCaption: '', slogan: '', breaking: false, boxes: [], ...n, id: uid('d0d3', i + 1) }));

/** A story as the editor would send it, for checking against the form's rules. */
const newsForm = (n) => ({
    headline: n.headline, subheadline: n.subheadline ?? '', tagline: n.tagline, section: n.section, desk: n.desk, byline: n.byline, body: n.body,
    imageId: null, imageCaption: n.imageCaption, slogan: n.slogan, breaking: n.breaking, published: n.hoursAgo !== null,
    boxes: n.boxes.map((b) => ({ style: b.style, title: b.title, body: b.body, imageId: null })),
});

function fail(message) {
    throw new Error(message);
}

/** Runs everything past the rules the web forms use. */
function validate() {
    for (const r of RUNNERS) {
        runnerInput.parse({ handle: r.handle, tagline: r.tagline ?? null, living: r.living ?? null, lifestyle: r.lifestyle ?? null, customLiving: r.customLiving ?? null, role: r.role, extraRoles: r.extra, imageId: null, fixerAlias: r.alias ?? null, officeLocation: r.office ?? null, specialties: r.specialties ?? null, contact: r.contact ?? null, bio: r.bio ?? null });
    }
    for (const g of GIGS) {
        const counts = new Map();
        for (const s of g.slots) counts.set(s.crew ?? null, (counts.get(s.crew ?? null) ?? 0) + 1);
        (g.status === 'draft' ? gigDraftInput : gigInput).parse({
            name: g.name,
            fixerName: g.typedFixer ?? '',
            fixerRunnerId: g.fixer ? runner(g.fixer).id : null,
            location: g.location,
            type: null,
            brief: g.brief,
            primaryObjective: g.primary,
            pay: g.pay,
            splitPay: !!g.splitPay,
            imageId: null,
            objectives: g.objectives.map((o) => ({ text: o.text, bonus: o.bonus ?? null, each: !!o.each, hidden: !!o.hidden })),
            slots: [...counts].map(([key, count]) => ({ crewId: key ? crew(key).id : null, count })),
        });
        if (g.done) {
            for (const x of g.done.extras) if (!g.slots.some((s) => s.runner === x.runner)) fail(`${g.name}: ${x.runner} isn't on it`);
            for (const x of g.done.ratings) if (!g.slots.some((s) => s.runner === x.runner)) fail(`${g.name}: ${x.runner} isn't on it`);
            completeInput.parse({ summary: g.done.summary, eb: g.done.eb ?? null, ip: g.done.ip ?? null, hqIp: g.done.hqIp ?? null, text: g.done.text ?? null, runners: g.done.extras.map((x) => ({ runnerId: runner(x.runner).id, eb: x.eb ?? null, ip: x.ip ?? null, hqIp: x.hqIp ?? null, text: x.text ?? null })) });
        }
        for (const s of [...g.slots.filter((x) => x.crew && x.runner)]) {
            if (!(s.runner in crew(s.crew).members)) fail(`${g.name}: ${s.runner} isn't in ${s.crew}`);
        }
        const everyone = [...g.slots.flatMap((s) => (s.runner ? [s.runner] : [])), ...g.reserves];
        if (new Set(everyone).size !== everyone.length) fail(`${g.name}: someone is on it twice`);
    }
    for (const n of NEWS) newsInput.parse(newsForm(n));
}

/** Handles, aliases or crew names the real data already uses. */
async function clashes() {
    const links = RUNNERS.flatMap((r) => [r.slug, ...(r.fixerSlug ? [r.fixerSlug] : [])]);
    const runners = await prisma.runner.findMany({ where: { NOT: { id: { in: RUNNERS.map((r) => r.id) } }, OR: [{ slug: { in: links } }, { fixerSlug: { in: links } }] }, select: { handle: true } });
    const crews = await prisma.crew.findMany({ where: { NOT: { id: { in: CREWS.map((c) => c.id) } }, OR: [{ slug: { in: CREWS.map((c) => c.slug) } }, { name: { in: CREWS.map((c) => c.name) } }] }, select: { name: true } });
    return [...runners.map((r) => r.handle), ...crews.map((c) => c.name)];
}

/** The picture the app would pick for a location, varied by `n`: its region, its district, then the general pool. */
async function picture(location, n) {
    const region = await prisma.region.findFirst({ where: { name: location } });
    const district = region?.district ? await prisma.region.findFirst({ where: { name: region.district } }) : null;
    for (const regionId of [region?.id, district?.id, null]) {
        if (regionId === undefined) continue;
        const ids = await prisma.image.findMany({ where: { inLibrary: true, regionId }, select: { id: true }, orderBy: { id: 'asc' } });
        if (ids.length) return ids[n % ids.length].id;
    }
    return null;
}

async function seed() {
    const previous = previousPeriod(periodAt(Date.now(), DEFAULT_TZ));
    const pictures = new Map();
    for (const [i, g] of GIGS.entries()) pictures.set(g.id, g.location ? await picture(g.location, i) : null);
    const now = Date.now();

    await prisma.$transaction(
        async (tx) => {
            await tx.runner.createMany({
                data: RUNNERS.map((r) => ({
                    id: r.id, ownerId: r.owner, handle: r.handle, slug: r.slug, role: r.role, extraRoles: r.extra, tagline: r.tagline ?? null,
                    living: r.living ?? null, lifestyle: r.lifestyle ?? null, customLiving: r.customLiving ?? undefined,
                    // Paid up to last month, so the next month start pays them
                    downtimeGrantedFor: r.living || r.lifestyle ? previous : null, lastGigMonth: r.played ? previous : null,
                    fixerAlias: r.alias ?? null, fixerSlug: r.fixerSlug,
                    // Earlier in the list is older, for who gets the odd eddies from a split pot
                    createdAt: new Date(now - (RUNNERS.length - RUNNERS.indexOf(r)) * DAY),
                    officeLocation: r.office ?? null, specialties: r.specialties ?? null, contact: r.contact ?? null, bio: r.bio ?? null,
                    status: r.status ?? 'active', retiredAt: r.goneDays ? new Date(now - r.goneDays * DAY) : null, obituary: r.obituary ?? null,
                })),
            });
            // Some spending this month, so a profile has a log to show
            const month = periodAt(now, DEFAULT_TZ);
            await tx.downtimeEntry.create({ data: { runnerId: runner('hexa').id, month, amount: 3, kind: 'gig', note: 'An earlier job' } });
            await tx.downtimeEntry.create({ data: { runnerId: runner('hexa').id, month, amount: -2, kind: 'spend', note: 'Patched the deck', createdBy: runner('hexa').owner } });
            await tx.crew.createMany({ data: CREWS.map((c) => ({ id: c.id, name: c.name, slug: c.slug, tagline: c.tagline, ownerId: runner(Object.keys(c.members)[0]).owner, ranks: c.ranks })) });
            await tx.crewMember.createMany({ data: CREWS.flatMap((c) => Object.entries(c.members).map(([r, rank]) => ({ crewId: c.id, runnerId: runner(r).id, rank }))) });
            await tx.crewAlly.createMany({ data: CREWS.flatMap((c) => c.allies.map((r) => ({ crewId: c.id, runnerId: runner(r).id }))) });

            for (const [i, g] of GIGS.entries()) {
                const fixer = g.fixer ? runner(g.fixer) : null;
                const sessionAt = g.sessionDays ? new Date(now + g.sessionDays * DAY) : g.done ? new Date(now - g.daysAgo * DAY) : null;
                await tx.gig.create({
                    data: {
                        id: g.id, name: g.name, fixerName: g.typedFixer ?? fixer.alias ?? fixer.handle, fixerRunnerId: fixer?.id ?? null, fixerId: fixer?.owner ?? null,
                        location: g.location, brief: g.brief, primaryObjective: g.primary, pay: g.pay, splitPay: !!g.splitPay, imageId: pictures.get(g.id), status: g.status, createdBy: ME, sessionAt,
                        summary: g.done?.summary ?? null, rewardEb: g.done?.eb ?? null, rewardIp: g.done?.ip ?? null, rewardHqIp: g.done?.hqIp ?? null, rewardText: g.done?.text ?? null,
                        // Newest first on the board, in the order they're listed here
                        createdAt: new Date(now - g.daysAgo * DAY - i * 60_000),
                    },
                });
                await tx.gigObjective.createMany({ data: g.objectives.map((o, position) => ({ gigId: g.id, text: o.text, bonus: o.bonus ?? null, each: !!o.each, hidden: !!o.hidden, position })) });
                await tx.gigSlot.createMany({
                    data: g.slots.map((s, position) => ({
                        gigId: g.id, position, crewId: s.crew ? crew(s.crew).id : null, userId: s.runner ? runner(s.runner).owner : null, runnerId: s.runner ? runner(s.runner).id : null,
                        state: s.runner && sessionAt ? 'confirmed' : 'interested',
                    })),
                });
                await tx.gigReserve.createMany({ data: g.reserves.map((r, n) => ({ gigId: g.id, userId: runner(r).owner, runnerId: runner(r).id, joinedAt: new Date(now - (g.reserves.length - n) * 60_000) })) });
                if (g.done) {
                    await tx.gigReward.createMany({ data: g.done.extras.map((x) => ({ gigId: g.id, runnerId: runner(x.runner).id, eb: x.eb ?? null, ip: x.ip ?? null, hqIp: x.hqIp ?? null, text: x.text ?? null })) });
                    await tx.fixerRating.createMany({ data: g.done.ratings.map((x) => ({ gigId: g.id, userId: runner(x.runner).owner, stars: x.stars, comment: x.comment, ratedAt: new Date(now - g.daysAgo * DAY + 3_600_000) })) });
                }
            }
        },
        { timeout: 60_000 },
    );
}

/**
 * The news stories, with their pictures stored the way the app stores uploads (S3, or the local
 * folder). Needs the build (dist/) for that, as in the app's container.
 */
async function seedNews() {
    if (await prisma.newsArticle.count({ where: { id: { in: NEWS.map((n) => n.id) } } })) {
        console.log('The news stories are there already.');
        return;
    }
    const { LibraryService } = require('./dist/library/library.service.js');
    const { StorageService } = require('./dist/storage/storage.service.js');
    const library = new LibraryService(prisma, new StorageService());
    const store = async (file) => (file ? library.add(fs.readFileSync(path.join('assets', 'pool', file)), { regionId: null, inLibrary: false, createdBy: ME, kind: 'art' }) : null);

    const pictures = [];
    for (const n of NEWS) {
        const imageId = await store(n.pool);
        const boxes = [];
        for (const [position, b] of n.boxes.entries()) boxes.push({ position, style: b.style, title: b.title, body: b.body, imageId: await store(b.pool) });
        pictures.push(imageId, ...boxes.map((b) => b.imageId));
        const { headline, subheadline, tagline, section, desk, byline, body, imageCaption, slogan, breaking } = n;
        await prisma.newsArticle.create({
            data: {
                id: n.id, headline, subheadline: subheadline ?? '', tagline, section, desk, byline, body, imageId, imageCaption, slogan, breaking,
                publishedAt: n.hoursAgo === null ? null : new Date(Date.now() - n.hoursAgo * 3_600_000), createdBy: ME,
                boxes: { create: boxes },
            },
        });
    }
    // In use now, so cleanup keeps them
    await prisma.image.updateMany({ where: { id: { in: pictures.filter(Boolean) } }, data: { unusedSince: null } });
    console.log(`Seeded ${NEWS.length} news stories.`);
}

/** Calls Discord as the bot. A thread that's already gone is fine. */
async function discord(method, path, body) {
    const res = await fetch(`https://discord.com/api/v10${path}`, { method, headers: { Authorization: `Bot ${process.env.DISCORD_TOKEN}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    if (!res.ok && res.status !== 404) console.log(`Discord said ${res.status} to ${method} ${path}`);
    return res.ok && res.status !== 204 ? res.json() : null;
}

/** Everything the seed made, the forum posts of its gigs, and the fixer tags they added. */
async function remove() {
    const gigs = await prisma.$queryRaw`SELECT id::text AS id, thread_id AS "threadId" FROM gigs WHERE id::text LIKE 'd0d0%'`;
    const runners = (await prisma.$queryRaw`SELECT id::text AS id FROM runners WHERE id::text LIKE 'd0d1%'`).map((r) => r.id);
    const crews = (await prisma.$queryRaw`SELECT id::text AS id FROM crews WHERE id::text LIKE 'd0d2%'`).map((c) => c.id);
    const news = await prisma.newsArticle.findMany({ where: { id: { in: NEWS.map((n) => n.id) } }, select: { id: true, imageId: true, boxes: { select: { imageId: true } } } });

    for (const { threadId } of gigs) {
        if (!threadId) continue;
        await discord('DELETE', `/channels/${threadId}`);
        await new Promise((resolve) => setTimeout(resolve, 500));
    }
    const forumId = (await prisma.settings.findUnique({ where: { id: 1 } }))?.forumId;
    if (forumId) {
        // Same as fixerTag in gig-post.service.ts
        const testTags = new Set([...RUNNERS.map((r) => r.alias ?? r.handle), ...GIGS.flatMap((g) => g.typedFixer ?? [])].map((name) => `Fixer: ${name}`.slice(0, 20).trim()));
        const forum = await discord('GET', `/channels/${forumId}`);
        const kept = forum?.available_tags?.filter((t) => !testTags.has(t.name));
        if (kept && kept.length !== forum.available_tags.length) await discord('PATCH', `/channels/${forumId}`, { available_tags: kept });
    }

    await prisma.$transaction(async (tx) => {
        // Test runners someone put on a real gig leave its slots empty rather than half filled
        await tx.gigSlot.updateMany({ where: { runnerId: { in: runners }, gigId: { notIn: gigs.map((g) => g.id) } }, data: { userId: null, runnerId: null, state: 'interested', askedAt: null, nudged: false } });
        await tx.gig.deleteMany({ where: { id: { in: gigs.map((g) => g.id) } } });
        await tx.crew.deleteMany({ where: { id: { in: crews } } });
        await tx.runner.deleteMany({ where: { id: { in: runners } } });
        await tx.newsArticle.deleteMany({ where: { id: { in: news.map((n) => n.id) } } });
        // Their pictures go with the daily cleanup, 30 days on
        const pictures = news.flatMap((n) => [n.imageId, ...n.boxes.map((b) => b.imageId)]).filter(Boolean);
        await tx.image.updateMany({ where: { id: { in: pictures } }, data: { unusedSince: new Date() } });
    });
    console.log(`Removed ${gigs.length} gigs, ${runners.length} runners, ${crews.length} crews, ${news.length} news stories.`);
}

async function summary() {
    const [runners, crews, gigs, news] = await Promise.all([prisma.runner.count(), prisma.crew.count(), prisma.gig.count(), prisma.newsArticle.count()]);
    console.log(`Now on the site: ${runners} runners, ${crews} crews, ${gigs} gigs, ${news} news stories.`);
}

(async () => {
    validate();
    console.log(`Valid: ${RUNNERS.length} runners, ${CREWS.length} crews, ${GIGS.length} gigs, ${NEWS.length} news stories.`);
    if (MODE === 'remove') {
        await remove();
    } else if (MODE === 'news') {
        if (!/^\d+$/.test(ME ?? '')) fail('Set TEST_DATA_OWNER to the Discord ID of an admin.');
        await seedNews();
    } else {
        if (!/^\d+$/.test(ME ?? '')) fail('Set TEST_DATA_OWNER to the Discord ID of an admin with the fixer role.');
        const taken = await clashes();
        if (taken.length) fail(`Already in use: ${taken.join(', ')}`);
        if (MODE === 'seed') {
            await seed();
            await seedNews();
            console.log('Seeded.');
        }
    }
    await summary();
    await prisma.$disconnect();
})().catch(async (err) => {
    console.error(`FAILED: ${err.message}`);
    await prisma.$disconnect();
    process.exit(1);
});
