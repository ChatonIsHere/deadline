import { z } from 'zod';
import { type ChatMessageView, MAX_BANK_AMOUNT, MAX_BANK_NOTE, type RunnerBankView, type RunnerCard } from './schemas';

/** A Fixer's Operator deal on buying and selling: 10%, 20% from Rank 9 (no rank set counts as 1). Null for anyone else. */
export function fixerDeal(runner: Pick<RunnerCard, 'roles' | 'ranks'>): number | null {
    if (!runner.roles.includes('Fixer')) return null;
    return (runner.ranks.Fixer ?? 1) >= 9 ? 20 : 10;
}

/** What a percentage takes off a price, in whole eb */
export const discountOff = (amount: number, percent: number) => Math.floor((amount * percent) / 100);

/** Something bought through a Fixer: what the discount came to, and who has it. The seller gets the price less the discount, and the Fixer what they don't give back. */
export function splitPurchase(amount: number, discount: number, back: number) {
    const off = discountOff(amount, discount);
    return { off, back, kept: off - back, seller: amount - off, pays: amount - back };
}

/** A note with something after it, the note cut short with "…" so what's after always fits */
export const noteWith = (note: string, after: string) => (note.length + after.length <= MAX_BANK_NOTE ? `${note}${after}` : `${note.slice(0, MAX_BANK_NOTE - after.length - 1)}…${after}`);

/** Takes what a Fixer's discount added off the end of a note, for suggesting what was bought again */
export const withoutDeal = (note: string) => note.replace(/ \((?:Fixer [−-]\d+%|through .+)\)$/, '');

/** Runners and crews on one Fixer's list */
export const MAX_CLIENTS = 50;

const id = z.uuid();
/** Everyone the Fixer buys for, as it should be now */
export const fixerClientsInput = z.object({ runnerIds: z.array(id).max(MAX_CLIENTS), crewIds: z.array(id).max(MAX_CLIENTS) });
export type FixerClientsInput = z.infer<typeof fixerClientsInput>;

/** The Fixer's side: their discount in percent, and how much of it (eb) goes back to the buyer */
export const purchaseDealInput = z.object({ discount: z.number().int().min(0).max(99), back: z.number().int().min(0).max(MAX_BANK_AMOUNT) });
export type PurchaseDealInput = z.infer<typeof purchaseDealInput>;

/** Buying through a Fixer, at the full price. `deal` when the Fixer is the player's own too: there's nobody to ask. */
export const buyThroughInput = z.object({
    asRunnerId: id,
    fixerId: id,
    amount: z.number().int().min(1).max(MAX_BANK_AMOUNT),
    note: z.string().trim().min(1).max(MAX_BANK_NOTE),
    deal: purchaseDealInput.nullable().default(null),
});
export type BuyThroughInput = z.input<typeof buyThroughInput>;

/** For one runner: who they buy for (Fixers), and the Fixers who'd buy for them */
export interface FixerBuyingView {
    clients: { runners: RunnerCard[]; crews: { id: string; slug: string; name: string }[] } | null;
    /** `own`: the same player's, so they're not asked in a chat */
    through: { fixer: RunnerCard; deal: number; own: boolean }[];
}

/** The chat it was asked in, or (the player's own Fixer) the bank page after it's bought */
export interface BoughtThrough {
    message: ChatMessageView | null;
    bank: RunnerBankView;
}
