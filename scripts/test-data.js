// Demo data for trying the whole site out. Not for the live site: it has real players now.
// Run it against a local or throwaway database, inside the app's container or from the repo root:
//
//   ssh <server> "docker exec -i -e TEST_DATA=check -e TEST_DATA_OWNER=<discord id> deadline node -" < scripts/test-data.js
//
// TEST_DATA: check (the default, writes nothing), seed, news (only the news stories, for a site
// already seeded), extras (pictures, banking, crew accounts and chats, for a site already seeded) or remove.
// TEST_DATA_OWNER is the admin who plays the three player fixers: they need the Discord fixer
// role to count as fixers.
//
// Every runner, fixer and crew without a picture gets a made-up one (a neon portrait or a crew
// emblem), real ones included, so nothing shows a placeholder.
//
// Every record's ID starts d0d0 (gigs), d0d1 (runners), d0d2 (crews), d0d3 (news), d0d4 (bank
// accounts), d0d5 (chats) or d0d8 (crews' extra accounts, which go with their crews), which is how remove finds them. Other runners get made-up player IDs, so no real person is tied to one or gets DMed.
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
            // Every crew starts with one account, as the app makes them
            await tx.crewAccount.createMany({ data: CREWS.map((c) => ({ crewId: c.id, name: 'Crew fund', primary: true, bills: true })) });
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

// Pictures, banking, chats and crew funds, for a site that already has the runners, crews and gigs above

/** A repeatable random number source, from a string */
function rng(seed) {
    let h = 1779033703 ^ seed.length;
    for (const ch of seed) {
        h = Math.imul(h ^ ch.charCodeAt(0), 3432918353);
        h = (h << 13) | (h >>> 19);
    }
    return () => {
        h = Math.imul(h ^ (h >>> 16), 2246822507);
        h = Math.imul(h ^ (h >>> 13), 3266489909);
        h ^= h >>> 16;
        return (h >>> 0) / 4294967296;
    };
}

/** Each role's colour, roughly: a hue */
const ROLE_HUE = { Solo: 355, Netrunner: 185, Tech: 28, Medtech: 145, Rockerboy: 315, Media: 50, Exec: 220, Lawman: 205, Nomad: 38, Fixer: 275 };

const svgDefs = (h, h2) => `
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${h2},55%,16%)"/><stop offset="1" stop-color="hsl(${h},60%,5%)"/></linearGradient>
    <radialGradient id="halo" cx="0.5" cy="0.42" r="0.5"><stop offset="0" stop-color="hsl(${h},95%,55%)" stop-opacity="0.55"/><stop offset="1" stop-color="hsl(${h},95%,55%)" stop-opacity="0"/></radialGradient>
    <radialGradient id="vignette" cx="0.5" cy="0.5" r="0.72"><stop offset="0.6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.7"/></radialGradient>
    <linearGradient id="body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${h},22%,14%)"/><stop offset="1" stop-color="hsl(${h},30%,5%)"/></linearGradient>
    <pattern id="scan" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1.3" fill="#000" opacity="0.28"/></pattern>
    <filter id="glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;

/** A neon city behind someone: buildings with lit windows */
function skyline(r, h2, colours) {
    let out = '';
    for (let x = -10; x < 512; ) {
        const w = 26 + r() * 50;
        const ht = 110 + r() * 230;
        out += `<rect x="${x.toFixed(1)}" y="${(512 - ht).toFixed(1)}" width="${w.toFixed(1)}" height="${ht.toFixed(1)}" fill="hsl(${h2},35%,9%)"/>`;
        for (let wy = 512 - ht + 10; wy < 505; wy += 14) {
            for (let wx = x + 5; wx < x + w - 6; wx += 9) {
                if (r() < 0.16) out += `<rect x="${wx.toFixed(1)}" y="${wy.toFixed(1)}" width="4" height="6" fill="${colours[Math.floor(r() * colours.length)]}" opacity="${(0.35 + r() * 0.55).toFixed(2)}"/>`;
            }
        }
        x += w + 3;
    }
    return out;
}

/** A made-up portrait for a runner: a silhouette in front of the city, with chrome. Square, as an SVG. */
function portrait(seed, role) {
    const r = rng(seed);
    const pick = (a) => a[Math.floor(r() * a.length)];
    const h = ((ROLE_HUE[role] ?? 200) + Math.round((r() - 0.5) * 36) + 360) % 360;
    const h2 = (h + 150 + Math.round(r() * 60)) % 360;
    const neon = `hsl(${h},100%,62%)`;
    const neon2 = `hsl(${h2},100%,64%)`;
    const cx = 256;
    const cy = 214 + r() * 18;
    const rx = 80 + r() * 16;
    const ry = 100 + r() * 14;
    const sw = 165 + r() * 45;
    const chin = cy + ry;
    const shoulders = `M ${cx - sw - 20} 520 C ${cx - sw} ${440 - r() * 30}, ${cx - 90} ${chin + 46}, ${cx} ${chin + 42} C ${cx + 90} ${chin + 46}, ${cx + sw} ${440 - r() * 30}, ${cx + sw + 20} 520 Z`;
    const neck = `M ${cx - 32} ${chin - 30} L ${cx - 36} ${chin + 46} L ${cx + 36} ${chin + 46} L ${cx + 32} ${chin - 30} Z`;
    const hairColour = pick([`hsl(${h2},45%,22%)`, '#15151c', `hsl(${h},60%,30%)`, neon2]);
    const hair = pick(['mohawk', 'cap', 'long', 'hood', 'bald', 'cap']);
    const face = pick(['visor', 'eyes', 'eyes', 'optic']);
    const extra = pick(['lines', 'jaw', 'mask', 'none', 'lines']);

    let back = '';
    let front = '';
    if (hair === 'hood') {
        back += `<path d="M ${cx - rx - 46} ${chin + 70} C ${cx - rx - 70} ${cy - ry - 10}, ${cx + rx + 70} ${cy - ry - 10}, ${cx + rx + 46} ${chin + 70} Z" fill="hsl(${h},18%,9%)" stroke="${neon}" stroke-width="3" stroke-opacity="0.6"/>`;
    }
    if (hair === 'long') {
        back += `<path d="M ${cx - rx - 8} ${cy - 20} C ${cx - rx - 20} ${chin + 20}, ${cx - rx - 10} ${chin + 60}, ${cx - rx + 18} ${chin + 70} L ${cx + rx - 18} ${chin + 70} C ${cx + rx + 10} ${chin + 60}, ${cx + rx + 20} ${chin + 20}, ${cx + rx + 8} ${cy - 20} Z" fill="${hairColour}"/>`;
    }
    if (hair === 'cap' || hair === 'long') {
        front += `<path d="M ${cx - rx - 2} ${cy - 12} C ${cx - rx - 4} ${cy - ry - 26}, ${cx + rx + 4} ${cy - ry - 26}, ${cx + rx + 2} ${cy - 12} C ${cx + rx * 0.5} ${cy - ry * 0.55}, ${cx - rx * 0.5} ${cy - ry * 0.55}, ${cx - rx - 2} ${cy - 12} Z" fill="${hairColour}"/>`;
    }
    if (hair === 'mohawk') {
        const spikes = [];
        for (let i = 0; i <= 6; i++) {
            const t = i / 6;
            const x = cx + Math.cos(Math.PI * (1 - t)) * 14;
            const y = cy - ry + 8 - Math.sin(Math.PI * t) * (ry * 0.9);
            spikes.push(`${(x - 9).toFixed(1)},${(y + 26).toFixed(1)} ${x.toFixed(1)},${(y - 34 - r() * 18).toFixed(1)}`);
        }
        front += `<polygon points="${cx - 16},${cy - ry + 30} ${spikes.join(' ')} ${cx + 16},${cy - ry + 30}" fill="${neon2}" filter="url(#glow)"/>`;
    }
    const eyeY = cy - 6;
    if (face === 'visor') {
        front += `<rect x="${cx - rx + 4}" y="${eyeY - 15}" width="${2 * rx - 8}" height="28" rx="14" fill="${neon}" opacity="0.92" filter="url(#glow)"/>`;
        front += `<rect x="${cx - rx + 14}" y="${eyeY - 9}" width="${2 * rx - 28}" height="5" rx="2.5" fill="#fff" opacity="0.55"/>`;
    } else {
        const dx = rx * 0.4;
        front += `<circle cx="${cx - dx}" cy="${eyeY}" r="7" fill="${neon2}" filter="url(#glow)"/>`;
        front +=
            face === 'optic'
                ? `<circle cx="${cx + dx}" cy="${eyeY}" r="17" fill="none" stroke="${neon}" stroke-width="4" filter="url(#glow)"/><circle cx="${cx + dx}" cy="${eyeY}" r="7" fill="#ff3355" filter="url(#glow)"/>`
                : `<circle cx="${cx + dx}" cy="${eyeY}" r="7" fill="${neon2}" filter="url(#glow)"/>`;
    }
    if (extra === 'lines') {
        const side = r() < 0.5 ? -1 : 1;
        front += `<polyline points="${cx + side * rx * 0.25},${cy + 22} ${cx + side * rx * 0.62},${cy + 34} ${cx + side * rx * 0.62},${cy + 70} ${cx + side * rx * 0.4},${cy + 84}" fill="none" stroke="${neon}" stroke-width="3" stroke-linejoin="round" filter="url(#glow)"/>`;
    } else if (extra === 'jaw') {
        // A chrome chin plate with a slit across it
        front += `<path d="M ${cx - rx * 0.62} ${cy + ry * 0.48} L ${cx + rx * 0.62} ${cy + ry * 0.48} L ${cx + rx * 0.34} ${chin - 3} L ${cx - rx * 0.34} ${chin - 3} Z" fill="hsl(${h},12%,22%)" stroke="${neon2}" stroke-width="2.5" stroke-linejoin="round"/>`;
        front += `<path d="M ${cx - rx * 0.42} ${cy + ry * 0.66} H ${cx + rx * 0.42}" stroke="${neon2}" stroke-width="3" filter="url(#glow)"/>`;
    } else if (extra === 'mask') {
        front += `<rect x="${cx - rx * 0.62}" y="${cy + ry * 0.32}" width="${rx * 1.24}" height="${ry * 0.48}" rx="18" fill="hsl(${h},10%,16%)" stroke="${neon}" stroke-width="3"/>`;
        for (let i = -2; i <= 2; i++) front += `<rect x="${cx + i * 16 - 3}" y="${cy + ry * 0.42}" width="6" height="${ry * 0.26}" rx="3" fill="${neon}" opacity="0.7"/>`;
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
<defs>${svgDefs(h, h2)}</defs>
<rect width="512" height="512" fill="url(#bg)"/>
${skyline(r, h2, [neon, neon2, '#ffd36b'])}
<circle cx="256" cy="230" r="230" fill="url(#halo)"/>
${back}
<path d="${shoulders}" fill="url(#body)"/>
<path d="${neck}" fill="url(#body)"/>
<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#body)"/>
<g fill="none" stroke="${neon}" stroke-width="3" opacity="0.85" filter="url(#glow)"><path d="${shoulders}"/><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/></g>
${front}
<rect width="512" height="512" fill="url(#scan)"/>
<rect width="512" height="512" fill="url(#vignette)"/>
</svg>`;
}

const GLYPHS = {
    bolt: (c) => `<path d="M 282 136 L 196 276 L 250 276 L 226 380 L 318 228 L 262 228 Z" fill="${c}"/>`,
    eye: (c) => `<path d="M 150 256 Q 256 160 362 256 Q 256 352 150 256 Z" fill="none" stroke="${c}" stroke-width="12"/><circle cx="256" cy="256" r="36" fill="${c}"/>`,
    crosshair: (c) => `<circle cx="256" cy="256" r="74" fill="none" stroke="${c}" stroke-width="12"/><path d="M 256 150 V 210 M 256 302 V 362 M 150 256 H 210 M 302 256 H 362" stroke="${c}" stroke-width="12"/>`,
    star: (c) => `<polygon points="256,150 281,224 360,224 296,270 320,346 256,300 192,346 216,270 152,224 231,224" fill="${c}"/>`,
    crown: (c) => `<path d="M 168 330 L 168 206 L 214 258 L 256 184 L 298 258 L 344 206 L 344 330 Z" fill="${c}"/>`,
    fangs: (c) => `<path d="M 196 176 L 230 344 L 252 176 Z M 260 176 L 282 344 L 316 176 Z" fill="${c}"/>`,
    wave: (c) => `<path d="M 150 230 q 26 -36 53 0 t 53 0 t 53 0 t 53 0 M 150 290 q 26 -36 53 0 t 53 0 t 53 0 t 53 0" fill="none" stroke="${c}" stroke-width="13" stroke-linecap="round"/>`,
};
const SHAPES = {
    hexagon: 'M 256 60 L 426 158 L 426 354 L 256 452 L 86 354 L 86 158 Z',
    shield: 'M 256 58 L 420 112 L 404 300 C 390 380 320 428 256 456 C 192 428 122 380 108 300 L 92 112 Z',
    diamond: 'M 256 50 L 462 256 L 256 462 L 50 256 Z',
    circle: 'M 256 64 A 192 192 0 1 1 255.9 64 Z',
};

/** A made-up emblem for a crew: a badge with a sign on it. Square, as an SVG. */
function emblem(seed, glyph) {
    const r = rng(seed);
    const pick = (a) => a[Math.floor(r() * a.length)];
    const h = Math.floor(r() * 360);
    const h2 = (h + 120 + Math.floor(r() * 120)) % 360;
    const neon = `hsl(${h},100%,60%)`;
    const neon2 = `hsl(${h2},100%,64%)`;
    const shape = SHAPES[pick(Object.keys(SHAPES))];
    return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
<defs>${svgDefs(h, h2)}
  <pattern id="stripes" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="22" fill="hsl(${h},60%,30%)" opacity="0.35"/></pattern>
</defs>
<rect width="512" height="512" fill="url(#bg)"/>
<rect width="512" height="512" fill="url(#stripes)"/>
<circle cx="256" cy="256" r="250" fill="url(#halo)"/>
<path d="${shape}" fill="hsl(${h},35%,8%)" stroke="${neon}" stroke-width="12" filter="url(#glow)"/>
<path d="${shape}" fill="none" stroke="${neon2}" stroke-width="3" transform="translate(256 256) scale(0.84) translate(-256 -256)" opacity="0.8"/>
<g filter="url(#glow)">${GLYPHS[glyph ?? pick(Object.keys(GLYPHS))](neon2)}</g>
<rect width="512" height="512" fill="url(#scan)"/>
<rect width="512" height="512" fill="url(#vignette)"/>
</svg>`;
}

const CREW_GLYPH = { jackals: 'fangs', saints: 'eye', riders: 'wave', choir: 'star', shift: 'crosshair' };

/** Every runner, fixer and crew on the site without a picture gets a made-up one, stored like an upload. */
async function seedPictures() {
    const sharp = require('sharp');
    const { LibraryService } = require('./dist/library/library.service.js');
    const { StorageService } = require('./dist/storage/storage.service.js');
    const library = new LibraryService(prisma, new StorageService());
    const store = async (svg) => {
        const id = await library.add(await sharp(Buffer.from(svg)).png().toBuffer(), { regionId: null, inLibrary: false, createdBy: ME, kind: 'avatar' });
        // In use from the start, so cleanup keeps it
        await prisma.image.update({ where: { id }, data: { unusedSince: null } });
        return id;
    };
    const runners = await prisma.runner.findMany({ where: { imageId: null }, select: { id: true, role: true } });
    for (const r of runners) await prisma.runner.update({ where: { id: r.id }, data: { imageId: await store(portrait(r.id, r.role)) } });
    const crews = await prisma.crew.findMany({ where: { imageId: null }, select: { id: true } });
    for (const c of crews) {
        const key = CREWS.find((x) => x.id === c.id)?.key;
        await prisma.crew.update({ where: { id: c.id }, data: { imageId: await store(emblem(c.id, CREW_GLYPH[key])) } });
    }
    console.log(`Pictures for ${runners.length} runners and ${crews.length} crews.`);
}

// Banking: accounts for most of the runners, money moving between them, crew funds, and a month someone can't pay.
// A runner's primary account is the first one listed with them as its first holder.

const ACCOUNTS = [
    { key: 'cassMain', name: 'Main', holders: ['cass'], opening: 12000, daysAgo: 30 },
    { key: 'cassPetty', name: 'Petty cash', holders: ['cass'], opening: 1500, daysAgo: 29 },
    { key: 'pixelMain', name: 'Studio', holders: ['pixel'], opening: 8000, daysAgo: 28 },
    { key: 'brickMain', name: 'Main', holders: ['brick'], opening: 3000, daysAgo: 30 },
    { key: 'float', name: 'Jackals float', holders: ['brick', 'kestrel'], opening: 0, daysAgo: 26 },
    { key: 'hexaMain', name: 'Main', holders: ['hexa'], opening: 600, daysAgo: 30 },
    { key: 'hexaStash', name: 'Stash', holders: ['hexa'], opening: 0, daysAgo: 22 },
    { key: 'kestrelMain', name: 'Main', holders: ['kestrel'], opening: 2500, daysAgo: 27 },
    { key: 'margauxMain', name: 'Main', holders: ['margaux'], opening: 25000, daysAgo: 30 },
    { key: 'margauxOff', name: 'Offshore', holders: ['margaux'], opening: 60000, daysAgo: 30 },
    { key: 'scoopMain', name: 'Main', holders: ['scoop'], opening: 900, daysAgo: 25 },
    { key: 'sorrelMain', name: 'Clinic', holders: ['sorrel'], opening: 1800, daysAgo: 24 },
    { key: 'wrenchMain', name: 'Main', holders: ['wrench'], opening: 1200, daysAgo: 23 },
    { key: 'dustyMain', name: 'Main', holders: ['dusty'], opening: 2200, daysAgo: 21 },
    { key: 'riotMain', name: 'Main', holders: ['riot'], opening: 4000, daysAgo: 20 },
    { key: 'sableMain', name: 'Main', holders: ['sable'], opening: 300, daysAgo: 30, closedDaysAgo: 4 },
].map((a, i) => ({ ...a, id: uid('d0d4', i + 1) }));
const account = (key) => ACCOUNTS.find((a) => a.key === key) ?? fail(`No account ${key}`);
const primaryOf = (runnerKey) => ACCOUNTS.find((a) => !a.closedDaysAgo && a.holders[0] === runnerKey) ?? null;

// What each account did, oldest first: [days ago, kind, amount, note]. Gig pay matches the finished gigs.
const ENTRIES = {
    cassMain: [[24, 'spend', -1200, 'Bribe, harbour customs'], [12, 'spend', -450, 'Burner agents (x3)'], [2, 'spend', -80, 'Synthcoffee for the office']],
    cassPetty: [[15, 'spend', -200, 'Tip for the bartender']],
    pixelMain: [[18, 'spend', -3000, 'Broadcast transmitter parts'], [6, 'spend', -500, 'Data shard (encrypted)']],
    brickMain: [[21, 'gig', 2400, 'Silver Dollar Shakedown'], [19, 'spend', -500, 'Smart ammo (x50)'], [11, 'spend', -1000, 'Bulletproof shield'], [8, 'spend', -100, 'Armor jack repair'], [1, 'spend', -50, 'Street food']],
    float: [[25, 'admin', 1000, 'Starting float from the last job']],
    hexaMain: [[18, 'spend', -100, 'Cyberdeck patch'], [9, 'spend', -50, 'Agent update']],
    kestrelMain: [[21, 'gig', 2400, 'Silver Dollar Shakedown'], [13, 'spend', -500, 'Med kit refill']],
    margauxMain: [[14, 'gig', 1500, 'Quiet Word'], [10, 'spend', -5000, 'Corporate suit (tailored)'], [3, 'spend', -2000, 'Dinner at the Clouds']],
    scoopMain: [[21, 'gig', 2400, 'Silver Dollar Shakedown'], [16, 'spend', -600, 'Scrambler'], [4, 'spend', -100, 'Press pass forgery']],
    sorrelMain: [[14, 'gig', 1500, 'Quiet Word'], [12, 'spend', -1000, 'Surgical tools']],
    wrenchMain: [[7, 'gig', 700, 'Soup Run'], [5, 'spend', -300, 'Tech bag restock']],
    dustyMain: [[7, 'gig', 600, 'Soup Run'], [6, 'spend', -400, 'Fuel and spare tyres']],
    riotMain: [[17, 'spend', -1000, 'Guitar repair (smart strings)'], [9, 'spend', -250, 'Bar tab, the Atlantis']],
    sableMain: [[21, 'gig', 2700, 'Silver Dollar Shakedown'], [10, 'spend', -2000, 'Black ICE breaker'], [5, 'spend', -1000, 'One last run']],
};

// Money between a runner's own accounts: [days ago, from, to, amount, reference]
const MOVES = [
    [20, 'hexaMain', 'hexaStash', 200, 'Rainy day'],
    [9, 'margauxMain', 'margauxOff', 3000, ''],
    [13, 'cassMain', 'cassPetty', 500, 'Bar float'],
    [18, 'brickMain', 'float', 400, 'Ammo money'],
];

// Crew funds: [days ago, crew, runner, amount (minus: out to them), note, their account]
const FUNDS = [
    [20, 'jackals', 'brick', 500, null, 'brickMain'],
    [19, 'jackals', 'kestrel', 300, null, 'kestrelMain'],
    [12, 'jackals', 'brick', -250, 'Ammo restock', 'brickMain'],
    [15, 'saints', 'margaux', 5000, 'Operating budget', 'margauxMain'],
    [8, 'saints', 'scoop', 150, null, 'scoopMain'],
    [6, 'riders', 'dusty', 400, 'Fuel kitty', 'dustyMain'],
];

// Crews' accounts besides the one each starts with (ids d0d8), and money moved into them from it: [days ago, amount, note]
const CREW_ACCOUNTS = [
    { crew: 'jackals', name: 'Safehouse rent', goal: 3000, bills: true, moves: [[10, 150, 'Rent pot']] },
    { crew: 'jackals', name: 'War chest', goal: 20000, moves: [[9, 50, 'Seed money']] },
    { crew: 'saints', name: 'Payroll', goal: 8000, moves: [[7, 2500, 'This month']] },
].map((a, i) => ({ ...a, id: uid('d0d8', i + 1) }));

// What some accounts are saving up to
const GOALS = { cassPetty: 5000, float: 10000, hexaStash: 2600, margauxOff: 100000, riotMain: 6000 };
// Accounts some runners pay their living costs from instead of their primary
const BILLS = ['hexaStash'];
// Shares of gig pay: [runner, account key or crew account index (CREW_ACCOUNTS), percent]
const SPLITS = [
    ['brick', 'float', 20],
    ['kestrel', 1, 10],
    ['hexa', 'hexaStash', 40],
];

// Direct and group chats. Messages: [hours ago, from, body, { money: [amount, note, sender's account key or null], cards: [[kind, key]] }]
const CHATS = [
    {
        kind: 'direct',
        members: ['cass', 'brick'],
        messages: [
            [70, 'cass', 'Got a job that needs a door taken off its hinges. Interested?', { cards: [['gig', 'Bounty Board']] }],
            [69, 'brick', 'Doors are my whole thing. How much up front?'],
            [68, 'cass', '', { money: [600, 'Advance, Bounty Board', 'cassMain'] }],
            [68, 'cass', 'Half now. Do not make me regret it.'],
            [67, 'brick', 'Received. Kennedy Street by tonight.'],
            [3, 'cass', 'Heard it went loud. The client is still happy. The rest is on its way once the debrief is in.'],
        ],
    },
    {
        kind: 'direct',
        members: ['brick', 'hexa'],
        messages: [
            [50, 'brick', "Your cut from the casino. Don't spend it all on deck upgrades.", { money: [400, 'Your cut, Silver Dollar', 'brickMain'] }],
            [49, 'hexa', 'Spending it all on deck upgrades.'],
            [20, 'hexa', 'This one any good? Tin Saint is asking around.', { cards: [['gig', 'Two Birds'], ['fixer', 'tin']] }],
            [19, 'brick', "If Tin is paying, it's good. If Tin is smiling, run."],
        ],
    },
    {
        kind: 'direct',
        members: ['margaux', 'scoop'],
        messages: [
            [40, 'margaux', 'I need the footage from the gala, unedited, by Friday.'],
            [39, 'scoop', 'Unedited costs extra.'],
            [38, 'margaux', 'Then consider this extra.', { money: [1500, 'Footage, City Center gala', 'margauxMain'] }],
            [12, 'scoop', 'Found someone who was there. Might be useful to you.', { cards: [['runner', 'reyes']] }],
        ],
    },
    {
        kind: 'direct',
        members: ['dmitri', 'dusty'],
        messages: [
            [30, 'dmitri', 'Convoy leaves the 101 at midnight. You driving or not?'],
            [29, 'dusty', 'Driving. Bringing Wrench, the truck still pulls left.'],
            [28, 'dmitri', 'Fuel money. Bring receipts this time.', { money: [300, 'Fuel, midnight convoy', null] }],
        ],
    },
    {
        kind: 'direct',
        members: ['sorrel', 'kestrel'],
        messages: [
            [26, 'kestrel', 'Patched me up after the casino. Owe you.', { money: [250, 'Stitches and painkillers', 'kestrelMain'] }],
            [25, 'sorrel', 'Next time get shot somewhere easier to reach.'],
        ],
    },
    {
        kind: 'group',
        name: 'Pacifica arcade',
        members: ['brick', 'hexa', 'kestrel', 'riot'],
        messages: [
            [16, 'kestrel', 'Lockdown is booked. Who is bringing what?', { cards: [['gig', 'Lockdown']] }],
            [15, 'riot', 'Bringing the noise. Literally, the amp is in the van.'],
            [15, 'hexa', "I'll be in the building's net before you're through the door."],
            [14, 'brick', "I'll bring the door."],
            [2, 'kestrel', 'Session moved up a day, check the board.'],
        ],
    },
].map((c, i) => ({ ...c, id: uid('d0d5', i + 1) }));

/** The accounts, what they did, money moved, crew fund entries, chats with money in them, and one month someone owes. */
/** A crew's primary account, made if it has none (crews seeded before crews had accounts). */
async function crewFund(tx, crewId) {
    return (
        (await tx.crewAccount.findFirst({ where: { crewId, primary: true, closedAt: null } })) ??
        (await tx.crewAccount.create({ data: { crewId, name: 'Crew fund', primary: true, bills: !(await tx.crewAccount.count({ where: { crewId, bills: true } })) } }))
    );
}

/** Crews' other accounts, goals, bills accounts and gig pay shares. Safe to run again: what's there stays. */
async function seedPlans() {
    const now = Date.now();
    const at = (days) => new Date(now - days * DAY);
    await prisma.$transaction(async (tx) => {
        for (const a of CREW_ACCOUNTS) {
            const c = crew(a.crew);
            if (!(await tx.crew.findUnique({ where: { id: c.id } })) || (await tx.crewAccount.findUnique({ where: { id: a.id } }))) continue;
            const fund = await crewFund(tx, c.id);
            if (a.bills) await tx.crewAccount.updateMany({ where: { crewId: c.id, bills: true }, data: { bills: false } });
            await tx.crewAccount.create({ data: { id: a.id, crewId: c.id, name: a.name, goal: a.goal ?? null, bills: !!a.bills, createdAt: at(12) } });
            for (const [days, amount, note] of a.moves) {
                const by = { byName: 'Test data', byUserId: ME, createdAt: at(days) };
                await tx.crewFundEntry.create({ data: { crewId: c.id, accountId: fund.id, amount: -amount, note: `To ${a.name}: ${note}`, ...by } });
                await tx.crewFundEntry.create({ data: { crewId: c.id, accountId: a.id, amount, note: `From ${fund.name}: ${note}`, ...by } });
            }
        }
        const live = async (key) => (await tx.bankAccount.findUnique({ where: { id: account(key).id } }))?.closedAt === null;
        for (const [key, goal] of Object.entries(GOALS)) if (await live(key)) await tx.bankAccount.update({ where: { id: account(key).id }, data: { goal } });
        for (const key of BILLS) {
            if (!(await live(key))) continue;
            const runnerId = runner(account(key).holders[0]).id;
            await tx.bankHolder.updateMany({ where: { runnerId, bills: true }, data: { bills: false } });
            await tx.bankHolder.update({ where: { accountId_runnerId: { accountId: account(key).id, runnerId } }, data: { bills: true } });
        }
        for (const [key, to, percent] of SPLITS) {
            const runnerId = runner(key).id;
            if (!(await tx.runner.findUnique({ where: { id: runnerId } }))) continue;
            const where = typeof to === 'number' ? { crewAccountId: CREW_ACCOUNTS[to].id } : { accountId: account(to).id };
            if (typeof to === 'number' ? !(await tx.crewAccount.findUnique({ where: { id: CREW_ACCOUNTS[to].id } })) : !(await live(to))) continue;
            if (!(await tx.paySplit.findFirst({ where: { runnerId, ...where } }))) await tx.paySplit.create({ data: { runnerId, percent, ...where } });
        }
    });
    console.log(`Crew accounts, goals, bills accounts and gig pay shares are in.`);
}

async function seedBanking() {
    if (await prisma.bankAccount.findUnique({ where: { id: ACCOUNTS[0].id } })) {
        console.log('The banking is there already.');
        return;
    }
    const now = Date.now();
    const at = (days) => new Date(now - days * DAY);
    const hoursAgo = (hours) => new Date(now - hours * 3_600_000);
    const who = (key) => ({ runnerId: runner(key).id, byName: runner(key).handle, byUserId: runner(key).owner ?? ME });
    const gigId = (name) => GIGS.find((g) => g.name === name)?.id ?? fail(`No gig ${name}`);
    const cardRef = ([kind, key]) => ({ kind, id: kind === 'gig' ? gigId(key) : runner(key).id });

    await prisma.$transaction(
        async (tx) => {
            for (const a of ACCOUNTS) {
                await tx.bankAccount.create({ data: { id: a.id, name: a.name, createdAt: at(a.daysAgo), closedAt: a.closedDaysAgo ? at(a.closedDaysAgo) : null } });
                for (const key of a.holders) await tx.bankHolder.create({ data: { accountId: a.id, runnerId: runner(key).id, primary: primaryOf(key) === a, addedAt: at(a.daysAgo) } });
                if (a.opening) await tx.bankEntry.create({ data: { accountId: a.id, amount: a.opening, kind: 'opening', ...who(a.holders[0]), createdAt: at(a.daysAgo) } });
            }
            for (const [key, list] of Object.entries(ENTRIES)) {
                const a = account(key);
                for (const [days, kind, amount, note] of list) {
                    const by = kind === 'admin' ? { byName: 'Admin', byUserId: ME } : kind === 'gig' ? {} : who(a.holders[0]);
                    await tx.bankEntry.create({ data: { accountId: a.id, amount, kind, note, ...by, gigId: kind === 'gig' ? gigId(note) : null, createdAt: at(days) } });
                }
            }
            for (const [days, from, to, amount, ref] of MOVES) {
                const [f, t] = [account(from), account(to)];
                const by = who(f.holders[0]);
                const tail = ref ? `: ${ref}` : '';
                await tx.bankEntry.create({ data: { accountId: f.id, amount: -amount, kind: 'transferOut', note: `To ${t.name}${tail}`, ...by, createdAt: at(days) } });
                await tx.bankEntry.create({ data: { accountId: t.id, amount, kind: 'transferIn', note: `From ${f.name}${tail}`, ...by, createdAt: at(days) } });
            }
            for (const [days, key, r, amount, note, acct] of FUNDS) {
                const c = crew(key);
                const tail = note ? `: ${note}` : '';
                const fund = await crewFund(tx, c.id);
                await tx.crewFundEntry.create({ data: { crewId: c.id, accountId: fund.id, amount, note: amount < 0 ? `${note} (to ${runner(r).handle})` : note, ...who(r), createdAt: at(days) } });
                await tx.bankEntry.create({
                    data: {
                        accountId: account(acct).id, amount: -amount, kind: amount > 0 ? 'crewDonation' : 'crewWithdrawal',
                        note: amount > 0 ? `Into ${c.name}'s ${fund.name}${tail}` : `From ${c.name}'s ${fund.name}${tail}`, ...who(r), crewId: c.id, createdAt: at(days),
                    },
                });
            }

            let m = 0;
            let t = 0;
            for (const c of CHATS) {
                const ids = c.members.map((k) => runner(k).id);
                // Someone already started this pair's direct chat on the site: leave theirs be
                if (c.kind === 'direct' && (await tx.chat.findUnique({ where: { directKey: [...ids].sort().join(':') } }))) {
                    m += c.messages.length;
                    continue;
                }
                const started = hoursAgo(c.messages[0][0] + 1);
                await tx.chat.create({
                    data: {
                        id: c.id, kind: c.kind, name: c.name ?? null, directKey: c.kind === 'direct' ? [...ids].sort().join(':') : null,
                        createdAt: started, lastMessageAt: hoursAgo(Math.min(...c.messages.map(([hours]) => hours))),
                        members: { create: ids.map((runnerId) => ({ runnerId, joinedAt: started })) },
                    },
                });
                for (const [hours, from, body, extra = {}] of c.messages) {
                    const id = uid('d0d6', ++m);
                    // Messages an hour apart keep their order
                    const createdAt = new Date(hoursAgo(hours).getTime() + m * 1000);
                    const sender = runner(from);
                    await tx.chatMessage.create({ data: { id, chatId: c.id, runnerId: sender.id, sentBy: sender.owner ?? ME, body, cards: (extra.cards ?? []).map(cardRef), createdAt } });
                    if (!extra.money) continue;
                    const [amount, note, fromKey] = extra.money;
                    const toKey = c.members.find((k) => k !== from);
                    const to = runner(toKey);
                    const fromAccount = fromKey ? account(fromKey) : null;
                    const toAccount = primaryOf(toKey);
                    const transferId = uid('d0d7', ++t);
                    await tx.bankTransfer.create({ data: { id: transferId, fromRunnerId: sender.id, toRunnerId: to.id, amount, note, fromAccountId: fromAccount?.id ?? null, toAccountId: toAccount?.id ?? null, chatMessageId: id, byUserId: sender.owner ?? ME, createdAt } });
                    const by = { runnerId: sender.id, byName: sender.handle, byUserId: sender.owner ?? ME, transferId };
                    if (fromAccount) await tx.bankEntry.create({ data: { accountId: fromAccount.id, amount: -amount, kind: 'transferOut', note: `To ${to.handle}: ${note}`, ...by, createdAt } });
                    if (toAccount) await tx.bankEntry.create({ data: { accountId: toAccount.id, amount, kind: 'transferIn', note: `From ${sender.handle}: ${note}`, ...by, createdAt } });
                }
            }

            // Nobody's account goes below nothing, and the closed one is empty
            for (const a of ACCOUNTS) {
                const sum = (await tx.bankEntry.aggregate({ where: { accountId: a.id }, _sum: { amount: true } }))._sum.amount ?? 0;
                if (sum < 0) fail(`${a.name} (${a.holders.join(', ')}) ends on ${sum}eb`);
                if (a.closedDaysAgo && sum !== 0) fail(`${a.name} (${a.holders.join(', ')}) is closed with ${sum}eb in it`);
            }

            // Hexa's month start couldn't come out of her account, so this month is due on her bank page
            const monthly = await tx.downtimeEntry.findFirst({ where: { runnerId: runner('hexa').id, kind: 'monthly', month: periodAt(now, DEFAULT_TZ) } });
            if (monthly?.rent) await tx.downtimeEntry.update({ where: { id: monthly.id }, data: { billed: true, paidAccountId: null, paidAt: null } });
        },
        { timeout: 120_000 },
    );
    console.log(`Seeded ${ACCOUNTS.length} bank accounts, ${CHATS.length} chats and ${FUNDS.length} crew fund entries.`);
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
    const portraits = [
        ...(await prisma.runner.findMany({ where: { id: { in: runners } }, select: { imageId: true } })),
        ...(await prisma.crew.findMany({ where: { id: { in: crews } }, select: { imageId: true } })),
    ].map((x) => x.imageId);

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
        await tx.chat.deleteMany({ where: { id: { in: CHATS.map((c) => c.id) } } });
        await tx.bankAccount.deleteMany({ where: { id: { in: ACCOUNTS.map((a) => a.id) } } });
        // Their pictures go with the daily cleanup, 30 days on
        const pictures = [...news.flatMap((n) => [n.imageId, ...n.boxes.map((b) => b.imageId)]), ...portraits].filter(Boolean);
        await tx.image.updateMany({ where: { id: { in: pictures } }, data: { unusedSince: new Date() } });
    });
    console.log(`Removed ${gigs.length} gigs, ${runners.length} runners, ${crews.length} crews, ${news.length} news stories.`);
}

async function summary() {
    const [runners, crews, gigs, news, accounts, chats] = await Promise.all([prisma.runner.count(), prisma.crew.count(), prisma.gig.count(), prisma.newsArticle.count(), prisma.bankAccount.count(), prisma.chat.count()]);
    console.log(`Now on the site: ${runners} runners, ${crews} crews, ${gigs} gigs, ${news} news stories, ${accounts} bank accounts, ${chats} chats.`);
}

(async () => {
    validate();
    console.log(`Valid: ${RUNNERS.length} runners, ${CREWS.length} crews, ${GIGS.length} gigs, ${NEWS.length} news stories.`);
    if (MODE === 'remove') {
        await remove();
    } else if (MODE === 'news') {
        if (!/^\d+$/.test(ME ?? '')) fail('Set TEST_DATA_OWNER to the Discord ID of an admin.');
        await seedNews();
    } else if (MODE === 'extras') {
        if (!/^\d+$/.test(ME ?? '')) fail('Set TEST_DATA_OWNER to the Discord ID of an admin.');
        await seedPictures();
        await seedBanking();
        await seedPlans();
    } else {
        if (!/^\d+$/.test(ME ?? '')) fail('Set TEST_DATA_OWNER to the Discord ID of an admin with the fixer role.');
        const taken = await clashes();
        if (taken.length) fail(`Already in use: ${taken.join(', ')}`);
        if (MODE === 'seed') {
            await seed();
            await seedNews();
            await seedPictures();
            await seedBanking();
            await seedPlans();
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
