/**
 * The quick reference pages by name, without their content: for the command palette, which is
 * always loaded. The pages themselves load when one is opened. Same order as REFERENCE_PAGES.
 */
export const REFERENCE_LIST = [
    { slug: 'general', title: 'General', words: 'everyone combat skills guns melee grenades vehicles social' },
    { slug: 'rockerboy', title: 'Rockerboy', words: 'charismatic impact fans' },
    { slug: 'solo', title: 'Solo', words: 'combat awareness' },
    { slug: 'netrunner', title: 'Netrunner', words: 'interface net ice programs quickhacking' },
    { slug: 'tech', title: 'Tech', words: 'maker upgrade fabrication invention repair' },
    { slug: 'medtech', title: 'Medtech', words: 'medicine surgery pharmaceuticals cryosystem' },
    { slug: 'media', title: 'Media', words: 'credibility rumors stories' },
    { slug: 'exec', title: 'Exec', words: 'teamwork team members loyalty' },
    { slug: 'lawman', title: 'Lawman', words: 'backup' },
    { slug: 'fixer', title: 'Fixer', words: 'operator haggle night market' },
    { slug: 'nomad', title: 'Nomad', words: 'moto motorpool vehicles' },
];

export const referenceUrl = (page?: { slug: string }) => (page ? `/reference/${page.slug}` : '/reference');
