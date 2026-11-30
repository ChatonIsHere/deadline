/**
 * The quick reference pages by name, without their content: for the command palette, which is
 * always loaded. The pages themselves load when one is opened. Pages are listed in this order.
 */
export const REFERENCE_GROUPS = ['Rules', 'Roles', 'Kit', 'Your crew'] as const;
export type ReferenceGroup = (typeof REFERENCE_GROUPS)[number];

export const REFERENCE_LIST = [
    { slug: 'general', title: 'General', group: 'Rules', words: 'everyone combat skills guns melee grenades vehicles social' },
    { slug: 'rockerboy', title: 'Rockerboy', group: 'Roles', words: 'charismatic impact fans' },
    { slug: 'solo', title: 'Solo', group: 'Roles', words: 'combat awareness' },
    { slug: 'netrunner', title: 'Netrunner', group: 'Roles', words: 'interface net ice programs quickhacking' },
    { slug: 'tech', title: 'Tech', group: 'Roles', words: 'maker upgrade fabrication invention repair' },
    { slug: 'medtech', title: 'Medtech', group: 'Roles', words: 'medicine surgery pharmaceuticals cryosystem' },
    { slug: 'media', title: 'Media', group: 'Roles', words: 'credibility rumors stories' },
    { slug: 'exec', title: 'Exec', group: 'Roles', words: 'teamwork team members loyalty' },
    { slug: 'lawman', title: 'Lawman', group: 'Roles', words: 'backup' },
    { slug: 'fixer', title: 'Fixer', group: 'Roles', words: 'operator haggle night market' },
    { slug: 'nomad', title: 'Nomad', group: 'Roles', words: 'moto motorpool vehicles' },
    { slug: 'cyberware', title: 'Cyberware', group: 'Kit', words: 'chrome humanity loss cyberlimbs borgware' },
    { slug: 'weapons', title: 'Weapons & armour', group: 'Kit', words: 'guns ammunition armor shields exotic' },
    { slug: 'gear', title: 'Gear', group: 'Kit', words: 'tools fashion agents drugs pets' },
    { slug: 'vehicles', title: 'Vehicles & drones', group: 'Kit', words: 'cars bikes drones chases upgrades' },
    { slug: 'living', title: 'Living in Night City', group: 'Your crew', words: 'housing lifestyle improvement points night city' },
    { slug: 'crew', title: 'Crew HQ & downtime', group: 'Your crew', words: 'headquarters improvements morale downtime net architecture' },
] as const satisfies readonly { slug: string; title: string; group: ReferenceGroup; words: string }[];

export type ReferenceSlug = (typeof REFERENCE_LIST)[number]['slug'];

export const referenceUrl = (page?: { slug: string }) => (page ? `/reference/${page.slug}` : '/reference');
