// Every book and DLC the compendium cites. `inPlay`: the campaign uses it, so the compendium shows its
// entries by default (see the campaign notes: Core with the FAQ and errata, the Mission Kit's 2070s
// carryovers, Black Chrome, Interface RED, the free DLCs, Night City 2045, No Place Like Home).

export interface Book {
    title: string;
    /** The tag the quick reference shows: {pill|BC} */
    tag: string;
    inPlay: boolean;
    /** A free R. Talsorian DLC */
    dlc?: boolean;
    /**
     * The table's own add-on (homebrew): hidden everywhere (compendium, quick reference, name
     * suggestions) until an admin turns it on in Settings, then shown like any other book.
     */
    addon?: boolean;
    /** Above the campaign's level: its entries carry a Check with the GM tag (Solo of Fortune's GM WARNING) */
    checkWithGm?: boolean;
}

export const BOOKS = {
    core: { title: 'Core Rulebook', tag: 'Core', inPlay: true },
    errata: { title: 'Core Rulebook Errata v1.25', tag: 'Errata', inPlay: true },
    faq: { title: 'Core Rulebook FAQ v1.3', tag: 'FAQ', inPlay: true },
    rebalance: { title: 'Weapon Rebalance (July 2026 errata)', tag: 'Errata', inPlay: true },
    mk: { title: 'Edgerunners Mission Kit', tag: 'Mission Kit', inPlay: true },
    'mk-enhancements': { title: 'Cyberware Enhancements (Mission Kit DLC)', tag: 'Mission Kit', inPlay: true, dlc: true },
    bc: { title: 'Black Chrome', tag: 'BC', inPlay: true },
    'bc-plus': { title: 'Black Chrome+', tag: 'BC+', inPlay: true, dlc: true },
    'micro-chrome': { title: 'Micro Chrome', tag: 'Micro Chrome', inPlay: true, dlc: true },
    ir1: { title: 'Interface RED vol. 1', tag: 'IR1', inPlay: true },
    ir2: { title: 'Interface RED vol. 2', tag: 'IR2', inPlay: true },
    ir3: { title: 'Interface RED vol. 3', tag: 'IR3', inPlay: true },
    ir4: { title: 'Interface RED vol. 4', tag: 'IR4', inPlay: true },
    ir5: { title: 'Interface RED vol. 5', tag: 'IR5', inPlay: true },
    sof: { title: 'Solo of Fortune 2045 (Interface RED vol. 5)', tag: 'IR5 SoF', inPlay: true, checkWithGm: true },
    nc2045: { title: 'Night City 2045', tag: 'NC2045', inPlay: true },
    dgd: { title: 'Danger Gal Dossier', tag: 'DGD', inPlay: true },
    'dgd-plus': { title: 'Danger Gal Dossier+', tag: 'DGD+', inPlay: true, dlc: true },
    'street-stories': { title: 'Tales of the RED: Street Stories', tag: 'Street Stories', inPlay: true },
    'totr-plus': { title: 'Tales of the RED+', tag: 'ToTR+', inPlay: true, dlc: true },
    'hope-reborn': { title: 'Tales of the RED: Hope Reborn', tag: 'Hope Reborn', inPlay: true },
    'hope-reborn-plus': { title: 'Hope Reborn+', tag: 'Hope Reborn+', inPlay: true, dlc: true },
    spm: { title: 'Single Player Mode', tag: 'SPM', inPlay: false },
    'spm-plus': { title: 'Single Player Mode+', tag: 'SPM+', inPlay: true, dlc: true },
    'data-pack': { title: 'Data Pack', tag: 'Data Pack', inPlay: true },
    'old-guns': { title: 'Old Guns Never Die', tag: 'Old Guns', inPlay: true, dlc: true },
    cyberchairs: { title: 'Cyberchairs', tag: 'Cyberchairs', inPlay: true, dlc: true },
    elflines: { title: 'Elflines Online', tag: 'Elflines', inPlay: true, dlc: true },
    'elflines-ep1': { title: 'Elflines Online Expansion Pack 1', tag: 'Elflines', inPlay: true, dlc: true },
    'magic-returns': { title: 'Elflines Online: Magic Returns', tag: 'Elflines', inPlay: true, dlc: true },
    nmi: { title: 'Night Market Index', tag: 'NMI', inPlay: true, dlc: true },
    sawtooth: { title: 'The Sawtooth', tag: 'Sawtooth', inPlay: true, dlc: true },
    'mixing-drinks': { title: 'Mixing Drinks, Changing Lives (VA-11 HALL-A)', tag: 'VA-11', inPlay: true, dlc: true },
    'hot-pursuit': { title: 'Hot Pursuit', tag: 'Hot Pursuit', inPlay: true, dlc: true },
    nplh: { title: 'No Place Like Home', tag: 'NPLH', inPlay: true, dlc: true },
    cutiemas: { title: 'The 12 Days of Cutiemas', tag: 'Cutiemas', inPlay: true, dlc: true },
    'going-quiet': { title: 'Going Quiet', tag: 'Going Quiet', inPlay: true, dlc: true },
    vehiclemas: { title: 'The 12 Days of Vehiclemas', tag: 'Vehiclemas', inPlay: true, dlc: true },
    'invented-tech': { title: 'Invented Tech Upgrades', tag: 'Invented Tech', inPlay: true, dlc: true },
    'everyday-items': { title: 'Everyday Items', tag: 'Everyday Items', inPlay: true, dlc: true },
    'single-shot': { title: 'Single Shot Pack', tag: 'Single Shot', inPlay: true, dlc: true },
    'hardened-mooks': { title: 'Hardened Mooks', tag: 'Hardened Mooks', inPlay: true, dlc: true },
    'hardened-lieutenants': { title: 'Hardened Lieutenants', tag: 'Hardened Lts', inPlay: true, dlc: true },
    atlas: { title: 'Night City Atlas', tag: 'Atlas', inPlay: true, dlc: true },
    'rockerboy-index': { title: 'Rockerboy Index', tag: 'Rockerboy Index', inPlay: true, dlc: true },
    segotari: { title: 'Segotari Power', tag: 'Segotari', inPlay: true, dlc: true },
    'everyday-people': { title: 'Everyday People', tag: 'Everyday People', inPlay: true, dlc: true },
    'gang-guide': { title: 'Night City Gang Guide', tag: 'Gang Guide', inPlay: true, dlc: true },
    'red-chrome-cargo': { title: 'Red Chrome Cargo', tag: 'Red Chrome Cargo', inPlay: true, dlc: true },
    'gen-con': { title: 'So You Missed Gen Con', tag: 'Gen Con', inPlay: true, dlc: true },
    'seeing-double': { title: 'Seeing Double', tag: 'Seeing Double', inPlay: true, dlc: true },
    'hook-book': { title: 'Night City Hook Book', tag: 'Hook Book', inPlay: true, dlc: true },
    'con-jobs': { title: 'Con Jobs', tag: 'Con Jobs', inPlay: true, dlc: true },
    nightmares: { title: 'Night City Nightmares', tag: 'Nightmares', inPlay: true, dlc: true },
    weather: { title: 'Night City Weather', tag: 'Weather', inPlay: true, dlc: true },
    tarot: { title: 'Night City Tarot', tag: 'Tarot', inPlay: true, dlc: true },
    'listen-up': { title: 'Listen Up (JonJonTheWise, Rob Mulligan)', tag: 'Listen Up', inPlay: true, dlc: true },
    logos: { title: '100 Logos', tag: '100 Logos', inPlay: true, dlc: true },
    radio: { title: 'Nomad Presents Radio', tag: 'Radio', inPlay: true, dlc: true },
    'fast-furriest': { title: 'Fast and Furriest', tag: 'Fast and Furriest', inPlay: true, dlc: true },
    'karaoke-night': { title: 'Karaoke Night (Mission Kit)', tag: 'Mission Kit', inPlay: true, dlc: true },
    jumpstart: { title: 'Jumpstart Kit', tag: 'Jumpstart', inPlay: false },
    'easy-mode': { title: 'Easy Mode', tag: 'Easy Mode', inPlay: false, dlc: true },
    'dfd-pregens': { title: 'Pregens: DFD Characters (Jumpstart rules)', tag: 'DFD pregens', inPlay: false, dlc: true },
    'hsg-pregens': { title: 'Pregens: HSG Characters (Jumpstart rules)', tag: 'HSG pregens', inPlay: false, dlc: true },
    // The table's own rules, on the House rules reference page: always in play, no page numbers
    house: { title: 'House rules', tag: 'House rule', inPlay: true },
    // Entries players made and an admin approved (homebrew.ts): from the board, not a book
    homebrew: { title: 'Homebrew', tag: 'Homebrew', inPlay: true },
    // The table's add-ons (homebrew): off until an admin turns them on in Settings
    corgo77: { title: "Corgo's 77 Collection V3 (Corgopolis, homebrew)", tag: 'Corgo 77', inPlay: true, addon: true },
} as const satisfies Record<string, Book>;

export type BookId = keyof typeof BOOKS;

/** The add-on books, which an admin turns on and off */
export const ADDONS = (Object.keys(BOOKS) as BookId[]).filter((id) => (BOOKS[id] as Book).addon);

/** The add-on books that are off, given the ones turned on: everything from only these is hidden */
export const hiddenAddons = (enabled: readonly string[]): ReadonlySet<BookId> => new Set(ADDONS.filter((id) => !enabled.includes(id)));
