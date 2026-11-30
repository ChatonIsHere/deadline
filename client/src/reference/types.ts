/**
 * Quick reference content. Text takes a little inline markup: `a roll`, **bold**, *emphasis*,
 * [a link](#section-id) (or to another page: [text](/reference/general#combat)) and {tone|a tag}, where tone is ice (danger), good, warn or pill (plain).
 */
export type RefText = string;

export type RefTable = {
    head: RefText[];
    rows: RefText[][];
    /** Columns of numbers, centred */
    num?: number[];
};

export type RefCard = {
    title: RefText;
    /** threat: something to watch for; ok: something on your side; note: a tip */
    tone?: 'threat' | 'ok' | 'note';
    blocks: RefBlock[];
};

export type RefBlock =
    | { p: RefText; muted?: boolean }
    | { h3: RefText }
    | { table: RefTable }
    | { cards: RefCard[] }
    | { steps: RefText[] }
    | { list: RefText[]; ordered?: boolean }
    | { callout: RefText; tone?: 'ice' };

export type RefSection = {
    id: string;
    title: RefText;
    /** Where it's from in the books */
    source?: string;
    blocks: RefBlock[];
};

export type RefPage = {
    /** Its URL: /reference/<slug> */
    slug: string;
    title: string;
    eyebrow: string;
    blurb: string;
    sections: RefSection[];
    sources: string[];
};
