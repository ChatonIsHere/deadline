import { z } from 'zod';

// Night Markets (Core pp. 337–340). A Fixer of Operator Rank 5+ can set one up once a month.
// Roll 1d6 twice for its two Types of Goods (reroll a repeat), 1d10 for how many types of item
// each has, and d100 that many times on its column (reroll repeats). From Rank 9 a Midnight
// Market inside it has 1d10 + 5 rare items of the GM's choice. The board rolls it all, shown.

export const FIXER_ROLE = 'Fixer';
export const NIGHT_MARKET_RANK = 5;
export const MIDNIGHT_MARKET_RANK = 9;

export const MARKET_GOODS = ['food', 'electronics', 'weapons', 'cyberware', 'clothing', 'survival'] as const;
export type MarketGoods = (typeof MARKET_GOODS)[number];

export const GOODS: Record<MarketGoods, { label: string; notes: string; browse: string }> = {
    food: { label: 'Food and Drugs', notes: 'processed food, fresh vegetables, live animals, sometimes fresh street drugs.', browse: '/compendium/drugs' },
    electronics: { label: 'Personal Electronics', notes: 'gizmos and gadgets; black ICE at the shadier stalls.', browse: '/compendium/gear' },
    weapons: { label: 'Weapons and Armor', notes: 'everything you need to cause some chaos.', browse: '/compendium/weapons' },
    cyberware: { label: 'Cyberware', notes: "any foundational cyberware an option needs is on sale too. not installed at the market: the seller sends you to their ripperdoc for a free installation.", browse: '/compendium/cyberware' },
    clothing: { label: 'Clothing and Fashionware', notes: 'the hottest street fashion. fashionware can be installed at the market.', browse: '/compendium/gear' },
    survival: { label: 'Survival Gear', notes: 'practical gear for the time of the red.', browse: '/compendium/gear' },
};

export const SHELVES: Record<MarketGoods, string[]> = {
    food: [
        "Canned Goods 10eb",
        "Packaged Goods 10eb",
        "Frozen Goods 10eb",
        "Bags of Grain 20eb",
        "Kibble Pack 10eb",
        "Bags of Prepak 20eb",
        "Street Drugs of 20eb or less",
        "Poor Quality Alcohol 10eb",
        "Alcohol 20eb",
        "Excellent Quality Alcohol 100eb",
        "MRE 10eb",
        "Live Chicken 50eb",
        "Live Fish 50eb",
        "Fresh Fruits 50eb",
        "Fresh Vegetables 50eb",
        "Root Vegetables 20eb",
        "Live Pigs 100eb",
        "Exotic Fruits 100eb",
        "Exotic Vegetables 100eb",
        "Street Drugs of exactly 50eb",
    ],
    electronics: [
        "Agent 100eb",
        "Programs or Hardware of 100eb or less",
        "Audio Recorder 100eb",
        "Bug Detector 500eb",
        "Chemical Analyzer 1,000eb",
        "Computer 50eb",
        "Cyberdeck 500eb",
        "Disposable Cell Phone 50eb",
        "Electric Guitar or other instrument 500eb",
        "Programs or Hardware of exactly 500eb",
        "Medscanner 1,000eb",
        "Homing Tracer 500eb",
        "Radio Communicator 100eb",
        "Techscanner 1,000eb",
        "Smart Glasses 500eb",
        "Radar Detector 500eb",
        "Scrambler/Descrambler 500eb",
        "Radio Scanner/Music Player 50eb",
        "Braindance Viewer 1,000eb",
        "Virtuality Goggles 100eb",
    ],
    weapons: [
        "Medium Pistol 50eb",
        "Heavy or Very Heavy Pistol 100eb",
        "SMG 100eb",
        "Heavy SMG 100eb",
        "Shotgun 500eb",
        "Assault Rifle 500eb",
        "Sniper Rifle 500eb",
        "Bows or Crossbow 100eb",
        "Grenade or Rocket Launcher 500eb",
        "Ammunition of 500eb or less",
        "A single Exotic Weapon of the GM's choice",
        "Light Melee Weapon 50eb",
        "Medium Melee Weapon 50eb",
        "Heavy Melee Weapon 100eb",
        "Very Heavy Melee Weapon (100eb here; 500eb in the Appendix)",
        "Armor of 100eb or less",
        "Armor of exactly 500eb",
        "Armor of exactly 1,000eb",
        "Weapon Attachments of 100eb or less",
        "Weapon Attachments of 500eb or more",
    ],
    cyberware: [
        "Cybereye 100eb",
        "Cyberaudio Suite 500eb",
        "Neural Link 500eb",
        "Cyberarm 500eb",
        "Cyberleg 100eb",
        "External Cyberware of exactly 1,000eb",
        "External Cyberware of 500eb or less",
        "Internal Cyberware of exactly 1,000eb",
        "Internal Cyberware of 500eb or less",
        "Cybereye Option of exactly 1,000eb",
        "Cybereye Option of 500eb or less",
        "Cyberaudio Option of exactly 1,000eb",
        "Cyberaudio Option of 500eb or less",
        "Neuralware Option of exactly 1,000eb",
        "Neuralware Option of 500eb or less",
        "Cyberlimb Option of exactly 1,000eb",
        "Cyberlimb Option of 500eb or less",
        "Fashionware of the GM's choice",
        "Borgware of the GM's choice",
        "Any Cyberware of the GM's choice",
    ],
    clothing: [
        "Bag Lady Chic",
        "Gang Colors",
        "Generic Chic",
        "Bohemian",
        "Leisurewear",
        "Nomad Leathers",
        "Asia Pop",
        "Urban Flash",
        "Businesswear",
        "High Fashion",
        "Biomonitor 100eb",
        "Chemskin 100eb",
        "EMP Threading 10eb",
        "Light Tattoo 100eb",
        "Shift Tacts 100eb",
        "Skinwatch 100eb",
        "Techhair 100eb",
        "Generic Chic",
        "Leisurewear",
        "Gang Colors",
    ],
    survival: [
        "Anti-Smog Breathing Mask 20eb",
        "Auto Level Dampening Ear Protectors 1,000eb",
        "Binoculars 50eb",
        "Carryall 20eb",
        "Flashlight 20eb",
        "Duct Tape 20eb",
        "Inflatable Bed & Sleep-bag 20eb",
        "Lock Picking Set 20eb",
        "Handcuffs 50eb",
        "Medtech Bag 100eb",
        "Tent and Camping Equipment 50eb",
        "Rope (60 m/yds) 20eb",
        "Techtool 100eb",
        "Personal CarePak 20eb",
        "Radiation Suit 1,000eb",
        "Road Flare 10eb",
        "Grapple Gun 100eb",
        "Tech Bag 500eb",
        "Shovel or Axe 50eb",
        "Airhypo 50eb",
    ],
};

/** Which of a column's twenty rows a d100 lands on: 01–05 is the first */
export const shelfOf = (d100: number) => Math.min(19, Math.floor((d100 - 1) / 5));
/** An item's price, where its row gives one */
export function priceOf(text: string): number | null {
    const m = /([\d,]+)eb$/.exec(text);
    return m ? Number(m[1].replace(/,/g, '')) : null;
}

/** A month's Night Market, rolled: its two goods, their items, and a Midnight Market's count */
export interface MarketRolls {
    goods: { goods: MarketGoods; d6: number; d10: number; items: { d100: number; text: string }[] }[];
    midnight: number | null;
}

/** Rolls one with `die(sides)`, rerolling repeats as the book says */
export function rollMarket(die: (sides: number) => number, midnight: boolean): MarketRolls {
    const goods: MarketRolls['goods'] = [];
    while (goods.length < 2) {
        const d6 = die(6);
        const g = MARKET_GOODS[d6 - 1];
        if (goods.some((x) => x.goods === g)) continue;
        const d10 = die(10);
        const items: { d100: number; text: string }[] = [];
        const seen = new Set<number>();
        while (items.length < d10) {
            const d100 = die(100);
            const shelf = shelfOf(d100);
            // Clothing repeats a few styles on its column: a repeat is a repeat of the item
            const text = SHELVES[g][shelf];
            if (seen.has(shelf) || items.some((i) => i.text === text)) continue;
            seen.add(shelf);
            items.push({ d100, text });
        }
        goods.push({ goods: g, d6, d10, items: items.sort((a, b) => a.d100 - b.d100) });
    }
    return { goods, midnight: midnight ? die(10) + 5 : null };
}

export const nightMarketInput = z.object({
    name: z.string().trim().max(80).default(''),
    where: z.string().trim().max(200).default(''),
});
export type NightMarketInput = z.input<typeof nightMarketInput>;

export const nightMarketEdit = nightMarketInput.extend({
    /** The Midnight Market's rare items, the GM's choice: one a line */
    midnightItems: z.string().trim().max(2000).default(''),
    note: z.string().trim().max(1000).default(''),
});
export type NightMarketEdit = z.input<typeof nightMarketEdit>;

export interface NightMarketView {
    id: string;
    month: string;
    name: string;
    where: string;
    rolls: MarketRolls;
    midnightItems: string;
    note: string;
    /** Posted in the Fixer's crews' chats */
    posted: boolean;
    at: number;
}

export interface NightMarketsView {
    rank: number;
    /** This month's, if set up */
    current: NightMarketView | null;
    past: NightMarketView[];
    canSetUp: boolean;
    month: string;
}
