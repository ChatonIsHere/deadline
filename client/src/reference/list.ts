import type { BookId } from '@shared/compendium/books';

/**
 * The quick reference pages by name, without their content: for the command palette, which is
 * always loaded. The pages themselves load when one is opened. Pages are listed in this order.
 */
export const REFERENCE_GROUPS = ['Rules', 'Roles', 'Kit', 'World', 'Your crew'] as const;
export type ReferenceGroup = (typeof REFERENCE_GROUPS)[number];

export const REFERENCE_LIST = [
    { slug: 'general', title: 'Core rules', group: 'Rules', words: 'everyone basics skill checks skills dv luck social facedowns reputation character creation lifepath streetrat edgerunner complete package street drugs humanity therapy maintenance flash of luck investigation achievements mission kit 2070s carryovers' },
    { slug: 'combat', title: 'Combat', group: 'Rules', words: 'fight initiative turn actions move attack ranged melee brawling martial arts autofire suppressive fire grenades explosives damage armor armour sp ablation cover wounds critical injuries death save stabilization healing hospital trauma team hazards fire falling drowning vehicle combat ramming' },
    { slug: 'house-rules', title: 'House rules', group: 'Rules', words: 'homebrew house rules gm decisions rulings campaign table rules changes' },
    { slug: 'gm', title: 'Running the game', group: 'Rules', words: 'gm referee hooks jobs encounters beat chart capers tarot oracle single player sample architectures morale mass brawl travel' },
    { slug: 'gm-tables', title: 'Random tables', group: 'Rules', words: 'gm roll tables names handles npc mood motivation factions locations housing hotspots safehouses vendit encounters hazards badlands waterfront mook lieutenant mission macguffin twist hooks hook book corpse loot kibble night market favours headlines screamsheet radio venues rumours verbs nouns gunpath datepath d100 d10' },
    { slug: 'rockerboy', title: 'Rockerboy', group: 'Roles', words: 'charismatic impact fans music bands genres crowd mood gigs lifepath starting hustle' },
    { slug: 'solo', title: 'Solo', group: 'Roles', words: 'combat awareness lifepath starting hustle' },
    { slug: 'netrunner', title: 'Netrunner', group: 'Roles', words: 'interface net ice black ice demon programs cyberdeck deck hardware quickhacking neuroport stealth virus security turret emplaced environmental defences lifepath hustle' },
    { slug: 'tech', title: 'Tech', group: 'Roles', words: 'maker upgrade fabrication invention invented upgrades repair thermometer lifepath starting hustle' },
    { slug: 'medtech', title: 'Medtech', group: 'Roles', words: 'medicine surgery pharmaceuticals cryosystem booth lifepath starting hustle' },
    { slug: 'media', title: 'Media', group: 'Roles', words: 'credibility rumors stories lifepath starting hustle' },
    { slug: 'exec', title: 'Exec', group: 'Roles', words: 'teamwork team members loyalty lifepath starting hustle' },
    { slug: 'lawman', title: 'Lawman', group: 'Roles', words: 'backup lifepath starting hustle' },
    { slug: 'fixer', title: 'Fixer', group: 'Roles', words: 'operator haggle night market vendors lifepath starting hustle' },
    { slug: 'nomad', title: 'Nomad', group: 'Roles', words: 'moto motorpool vehicles nomad access vehiclemas lifepath starting hustle' },
    { slug: 'cyberware', title: 'Cyberware', group: 'Kit', words: 'chrome humanity loss maximum humanity cyberpsychosis cyberlimbs cyberarm cyberleg cybereye cyberaudio neuralware chipware neuroport fashionware borgware linear frame fbc full-body conversion bodysculpting bioexotics zoo cyberfingers enhancements ripperdoc' },
    { slug: 'weapons', title: 'Weapons & armour', group: 'Kit', words: 'guns ammunition armor shields exotic attachments grenades rockets explosives acpa power armour named weapons mercenary power smart tech calibre' },
    { slug: 'gear', title: 'Gear', group: 'Kit', words: 'tools outfit starting cyberware agents apps fashion styles going quiet stealth drugs poison combat chemistry drinks karmotrine cyberpets maintenance malfunction salvage mystery box elflines elo elf miasma spellstone spells magic' },
    { slug: 'vehicles', title: 'Vehicles & drones', group: 'Kit', words: 'cars bikes av aerodyne boats drones chases pursuit chase grid positioning ramming upgrades vehiclemas sawtooth punknaught bicycle skates suzumebachi repair taxi ncart' },
    { slug: 'corgo77', title: "Corgo's 77", group: 'Kit', words: "homebrew add-on corgo corgopolis 77 collection 2070s 2077 keywords role tweaks iconic mods attachments magrail", addon: 'corgo77' },
    { slug: 'night-city', title: 'Night City', group: 'World', words: 'setting history timeline corporations corps gangs factions media radio law slang 2045 2070s' },
    { slug: 'districts', title: 'Districts & places', group: 'World', words: 'districts places locations map security code utility code threat rating zones city manager city center heywood pacifica dogtown santo domingo watson kabuki japantown westbrook little europe hot zone combat zone playland afterlife forlorn hope ncart atlas bars clubs shops' },
    { slug: 'npcs', title: 'NPCs & threats', group: 'World', words: 'npc opponents enemies mooks lieutenants mini-boss boss hardened stat blocks goons gonks trauma team night market fixers kernighan gangers gangs security cops ncpd corporate everyday people civilians edgerunners pregens danger gal locals creatures elflines miasmelf traps turrets' },
    { slug: 'living', title: 'Living in Night City', group: 'Your crew', words: 'housing lifestyle rent food improvement points ip safehouse elflines tcg stickball roller derby comms shopping economy hustle playstyle quiz weather' },
    { slug: 'crew', title: 'Crew HQ & downtime', group: 'Your crew', words: 'headquarters improvements morale downtime net architecture' },
] as const satisfies readonly { slug: string; title: string; group: ReferenceGroup; words: string; addon?: BookId }[];

/** The add-on book a whole page belongs to (`addon` above), if any: it's gone while that's off */
export const pageAddon = (slug: string): BookId | undefined => (REFERENCE_LIST.find((l) => l.slug === slug) as { addon?: BookId } | undefined)?.addon;

export type ReferenceSlug = (typeof REFERENCE_LIST)[number]['slug'];

export const referenceUrl = (page?: { slug: string }) => (page ? `/reference/${page.slug}` : '/reference');

/** The compendium's tables by name, for the palette (the data itself loads with the page). Kept in step with KINDS in @shared/compendium. */
export const COMPENDIUM_LIST = [
    { kind: 'weapons', title: 'Weapons', words: 'guns pistols rifles shotguns melee blades bows exotic' },
    { kind: 'ammo', title: 'Ammunition', words: 'rounds shells arrows grenades rockets' },
    { kind: 'attachments', title: 'Attachments', words: 'scopes magazines underbarrel' },
    { kind: 'armor', title: 'Armour & shields', words: 'armor kevlar metalgear helmet shield sp' },
    { kind: 'cyberware', title: 'Cyberware', words: 'chrome humanity borgware cyberarm cybereye neuralware' },
    { kind: 'gear', title: 'Gear', words: 'tools electronics fashion apps pets' },
    { kind: 'drugs', title: 'Drugs & drinks', words: 'pharmaceuticals street drugs poisons drinks' },
    { kind: 'vehicles', title: 'Vehicles', words: 'cars bikes boats av' },
    { kind: 'drones', title: 'Drones', words: 'remotes robots' },
    { kind: 'vehicle-upgrades', title: 'Vehicle upgrades', words: 'nomad upgrades' },
    { kind: 'programs', title: 'Programs & Black ICE', words: 'netrunning booster defender attacker ice' },
    { kind: 'hardware', title: 'Cyberdecks & hardware', words: 'deck netrunning' },
    { kind: 'npcs', title: 'NPCs', words: 'stat blocks mooks lieutenants bosses enemies' },
    { kind: 'people', title: 'People', words: 'who fixers public figures media celebrities names' },
    { kind: 'quickhacks', title: 'Quickhacks', words: 'mission kit 2070s neuroport hacks vehicle' },
    { kind: 'net-architectures', title: 'NET Architectures', words: 'netrunning floors ice architecture adventures' },
    { kind: 'factions', title: 'Factions', words: 'gangs corps corporations brands logos security cops police crime nomads families' },
    { kind: 'places', title: 'Places', words: 'districts locations bars clubs clinics shops landmarks map where' },
    { kind: 'housing', title: 'Housing', words: 'homes living rent apartments conapts safehouses lodgings' },
    { kind: 'music', title: 'Music & radio', words: 'bands artists genres songs radio stations rockerboy' },
    { kind: 'lore', title: 'Slang & lore', words: 'streetslang words glossary urban legends crimes law sentences' },
    { kind: 'spells', title: 'Elflines spells', words: 'elflines online magic game spells' },
    { kind: 'skills', title: 'Skills', words: 'skill list stat basic' },
    { kind: 'martial-arts', title: 'Martial Arts', words: 'forms moves karate judo aikido taekwondo kung fu boxing' },
    { kind: 'critical-injuries', title: 'Critical Injuries', words: 'crits wounds injury head body quick fix treatment' },
] as const;
