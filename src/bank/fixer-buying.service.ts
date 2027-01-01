import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { MoneyRequestStatus, Prisma, Runner } from '@prisma/client';
import { ChatsService } from '../chats/chats.service';
import { PrismaService, type Tx } from '../prisma/prisma.service';
import { type BoughtThrough, type BuyThroughInput, buyThroughInput, type FixerBuyingView, type FixerClientsInput, fixerDeal, noteWith, type PurchaseDealInput, splitPurchase } from '../shared/fixer-buying';
import { eb } from '../shared/money';
import type { ChatMessageView, ChatNoticeView, Me } from '../shared/schemas';
import { atHandle } from '../shared/slug';
import { BankService, toCard } from './bank.service';

const PURCHASE_INCLUDE = { message: { select: { chatId: true, deletedAt: true } }, buyer: true, fixer: true } as const satisfies Prisma.FixerPurchaseInclude;

/**
 * Fixers buying for others with their Operator discount (10%, 20% from Rank 9). A Fixer lists the
 * runners and crews they do it for. One of those asks, from the Spend form, in the direct chat
 * between them; the Fixer says what the discount was and how much of it goes back. Only then does
 * money move, all at once: the price less what's given back out of the buyer's account, and what
 * the Fixer keeps into theirs. The rest is the seller's. A player's own Fixer has no chat with
 * their other runners, so there the player fills in both sides. If the Fixer says no, the buyer
 * pays the full price themselves or calls it off.
 */
@Injectable()
export class FixerBuyingService {
    constructor(
        private readonly bank: BankService,
        private readonly chats: ChatsService,
        private readonly prisma: PrismaService,
    ) {}

    /** Who the runner buys for, if they're a Fixer, and the Fixers who'd buy for them. Their player and admins. */
    async view(user: Me, runnerId: string): Promise<FixerBuyingView> {
        const runner = await this.theirs(user, runnerId);
        const isFixer = fixerDeal(toCard(runner)) !== null;
        const [clients, fixers] = await Promise.all([
            isFixer ? this.prisma.fixerClient.findMany({ where: { fixerId: runnerId }, include: { runner: true, crew: { select: { id: true, slug: true, name: true } } }, orderBy: { createdAt: 'asc' } }) : null,
            this.fixersFor(runner),
        ]);
        return {
            clients: clients && { runners: clients.flatMap((c) => (c.runner ? [toCard(c.runner)] : [])), crews: clients.flatMap((c) => c.crew ?? []) },
            through: fixers
                .map((f) => ({ fixer: toCard(f), deal: fixerDeal(toCard(f))!, own: !!f.ownerId && f.ownerId === runner.ownerId }))
                .sort((a, b) => b.deal - a.deal || a.fixer.handle.localeCompare(b.fixer.handle)),
        };
    }

    /** Everyone a Fixer buys for. Their player's to set, and admins'. */
    async setClients(user: Me, fixerId: string, input: FixerClientsInput): Promise<FixerBuyingView> {
        const fixer = await this.theirs(user, fixerId);
        if (fixerDeal(toCard(fixer)) === null) throw new BadRequestException(`${fixer.handle} isn't a Fixer.`);
        const runnerIds = [...new Set(input.runnerIds)];
        const crewIds = [...new Set(input.crewIds)];
        if (runnerIds.includes(fixerId)) throw new BadRequestException(`${fixer.handle} has their own discount already.`);
        const [runners, crews] = await Promise.all([this.prisma.runner.count({ where: { id: { in: runnerIds } } }), this.prisma.crew.count({ where: { id: { in: crewIds } } })]);
        if (runners !== runnerIds.length || crews !== crewIds.length) throw new BadRequestException("One of those isn't on the board any more. Take it off and save again.");
        await this.prisma.$transaction([
            this.prisma.fixerClient.deleteMany({ where: { fixerId, OR: [{ runnerId: { not: null, notIn: runnerIds } }, { crewId: { not: null, notIn: crewIds } }] } }),
            this.prisma.fixerClient.createMany({ data: [...runnerIds.map((runnerId) => ({ fixerId, runnerId })), ...crewIds.map((crewId) => ({ fixerId, crewId }))], skipDuplicates: true }),
        ]);
        return this.view(user, fixerId);
    }

    /** Asks a Fixer to buy something, in the chat with them. Through the player's own Fixer it's bought there and then. Admins can ask for any runner. */
    async ask(user: Me, accountId: string, raw: BuyThroughInput): Promise<BoughtThrough> {
        const { asRunnerId, fixerId, amount, note, deal } = buyThroughInput.parse(raw);
        const buyer = await this.prisma.runner.findUnique({ where: { id: asRunnerId } });
        if (!buyer || (!user.isAdmin && buyer.ownerId !== user.id)) throw new NotFoundException('No such runner.');
        if (buyer.status !== 'active') throw new BadRequestException(`${buyer.handle} is ${buyer.status}.`);
        await this.bank.payingFrom(user, buyer.id, accountId);
        const fixer = (await this.fixersFor(buyer)).find((f) => f.id === fixerId);
        if (!fixer) throw new BadRequestException("That Fixer doesn't buy for them any more.");
        let message: ChatMessageView | null = null;
        if (fixer.ownerId && fixer.ownerId === buyer.ownerId) {
            if (!deal) throw new BadRequestException('Say what the discount is, and how much of it goes back.');
            const into = await this.prisma.$transaction((tx) => this.settle(tx, user, { buyer, fixer, accountId, amount, note }, deal));
            await this.bank.tellHolders([accountId, ...(into ? [into] : [])]);
        } else {
            const chat = await this.chats.create(user, { asRunnerId: buyer.id, recipientIds: [fixer.id], name: null }, { anyone: true });
            message = await this.chats.send(user, chat.id, { asRunnerId: buyer.id, body: '', imageIds: [], stickerIds: [], purchase: { fixerId: fixer.id, accountId, amount, note } });
        }
        return { message, bank: await this.bank.forRunner(user, buyer.id) };
    }

    /** The Fixer buys it: their discount, and how much of it goes back. Once, and it says so in the chat. */
    async buy(user: Me, purchaseId: string, deal: PurchaseDealInput): Promise<ChatMessageView | null> {
        const p = await this.open(purchaseId);
        this.checkFixer(user, p.fixer);
        if (p.fixer.status !== 'active') throw new BadRequestException(`${p.fixer.handle} is ${p.fixer.status}.`);
        if (fixerDeal(toCard(p.fixer)) === null) throw new BadRequestException(`${p.fixer.handle} isn't a Fixer now.`);
        if (p.buyer.status !== 'active') throw new BadRequestException(`${p.buyer.handle} is ${p.buyer.status}.`);
        const { accountId } = p;
        if (!accountId) throw new BadRequestException(`${p.buyer.handle}'s account is gone. They can ask again from another.`);
        const split = splitPurchase(p.amount, deal.discount, deal.back);
        let into: string | null = null;
        // The money, the answer and the word in the chat: all of it or none
        const within = async (tx: Tx) => {
            await this.answer(tx, p.id, user, 'paid', { discount: deal.discount, back: split.back, kept: split.kept });
            into = await this.settle(tx, user, { ...p, accountId }, deal);
        };
        const notice: ChatNoticeView = {
            icon: '🤝',
            title: `Bought for ${p.buyer.handle}`,
            lines: [p.note],
            fields: [
                { name: `${p.buyer.handle} paid`, value: eb(split.pays) },
                { name: 'Off the price', value: eb(split.back) },
                { name: `${p.fixer.handle} kept`, value: eb(split.kept) },
            ],
            tone: 'green',
            link: null,
        };
        await this.chats.send(user, p.message.chatId, { asRunnerId: p.fixerId, body: '', imageIds: [], stickerIds: [], notice }, { within });
        await this.bank.tellHolders([accountId, ...(into ? [into] : [])]);
        return this.chats.messageChanged(p.chatMessageId);
    }

    /** The Fixer said no, so the buyer pays the full price out of the account they picked. */
    async pay(user: Me, purchaseId: string): Promise<ChatMessageView | null> {
        const p = await this.open(purchaseId, ['declined']);
        this.checkBuyer(user, p.buyer);
        if (p.buyer.status !== 'active') throw new BadRequestException(`${p.buyer.handle} is ${p.buyer.status}.`);
        const { accountId } = p;
        if (!accountId) throw new BadRequestException('The account it was coming out of is gone. Cancel this, and spend from another.');
        await this.bank.payingFrom(user, p.buyerId, accountId);
        await this.prisma.$transaction(async (tx) => {
            await this.answer(tx, p.id, user, 'paid', {}, 'declined');
            await this.bank.debit(tx, accountId, p.amount, { kind: 'spend', note: p.note, runnerId: p.buyerId, byName: atHandle(p.buyer), byUserId: user.id });
        });
        await this.bank.tellHolders([accountId]);
        return this.chats.messageChanged(p.chatMessageId);
    }

    /** The Fixer saying no, or the buyer calling it off: before it's answered, or after a no. */
    async close(user: Me, purchaseId: string, what: 'decline' | 'cancel'): Promise<ChatMessageView | null> {
        const p = await this.open(purchaseId, what === 'decline' ? ['open'] : ['open', 'declined']);
        if (what === 'decline') {
            this.checkFixer(user, p.fixer);
            // The buyer has something to do about a no, so it's said in the chat
            const notice: ChatNoticeView = { icon: '🤝', title: `${p.fixer.handle} declined`, lines: [p.note, `${p.buyer.handle} can pay the full ${eb(p.amount)} or cancel it.`], fields: [], tone: 'cyan', link: null };
            await this.chats.send(user, p.message.chatId, { asRunnerId: p.fixerId, body: '', imageIds: [], stickerIds: [], notice }, { within: (tx) => this.answer(tx, p.id, user, 'declined') });
        } else {
            this.checkBuyer(user, p.buyer);
            await this.answer(this.prisma, p.id, user, 'cancelled', {}, p.status);
        }
        return this.chats.messageChanged(p.chatMessageId);
    }

    /** Moves the money for a purchase. The account the Fixer's part went into, if they bank and kept any. */
    private async settle(tx: Tx, user: Me, p: { buyer: Runner; fixer: Runner; accountId: string; amount: number; note: string }, { discount, back }: PurchaseDealInput): Promise<string | null> {
        const { off, kept, pays } = splitPurchase(p.amount, discount, back);
        if (back > off) throw new BadRequestException(`${discount}% of ${eb(p.amount)} is ${eb(off)}. That's the most that can go back.`);
        await this.bank.lockAccount(tx, p.accountId);
        // The buyer may have left the account since they asked
        if (!(await tx.bankHolder.findUnique({ where: { accountId_runnerId: { accountId: p.accountId, runnerId: p.buyer.id } } }))) throw new BadRequestException(`${p.buyer.handle} doesn't hold that account any more. They can ask again from another.`);
        // Without what's in it: that's the buyer's business, not the Fixer's
        if ((await this.bank.balance(p.accountId, tx)) < pays) throw new BadRequestException(`${p.buyer.handle}'s account doesn't have the ${eb(pays)} for it.`);
        await this.bank.debit(tx, p.accountId, pays, { kind: 'spend', note: noteWith(p.note, ` (through ${p.fixer.handle}${back ? `, ${eb(back)} off` : ''})`), runnerId: p.buyer.id, byName: atHandle(p.buyer), byUserId: user.id });
        const into = await this.bank.depositPrimary(tx, p.fixer.id, kept, { kind: 'income', note: noteWith(`Paid for work: ${p.note}`, ` (bought for ${p.buyer.handle})`), runnerId: p.fixer.id, byName: atHandle(p.fixer), byUserId: user.id });
        return into?.id ?? null;
    }

    /** One answer: whoever gives it first. `from`: where it stood when they gave it. */
    private async answer(db: Tx | PrismaService, id: string, user: Me, status: 'paid' | 'declined' | 'cancelled', deal: { discount?: number; back?: number; kept?: number } = {}, from: MoneyRequestStatus = 'open') {
        const { count } = await db.fixerPurchase.updateMany({ where: { id, status: from }, data: { status, decidedAt: new Date(), decidedBy: user.id, ...deal } });
        if (!count) throw new BadRequestException('Someone answered it first.');
    }

    private async open(id: string, allowed: MoneyRequestStatus[] = ['open']) {
        const p = await this.prisma.fixerPurchase.findUnique({ where: { id }, include: PURCHASE_INCLUDE });
        if (!p || p.message.deletedAt) throw new NotFoundException('No such request.');
        if (!allowed.includes(p.status)) throw new BadRequestException(p.status === 'open' ? `${p.fixer.handle} hasn't answered yet.` : `That request is ${{ paid: 'done', declined: 'declined', cancelled: 'cancelled' }[p.status]} already.`);
        return p;
    }

    private checkBuyer(user: Me, buyer: Runner) {
        if (!user.isAdmin && buyer.ownerId !== user.id) throw new ForbiddenException(`Only ${buyer.handle}'s player does that.`);
    }

    /** The Fixer's player answers. Admins do for NPC fixers. */
    private checkFixer(user: Me, fixer: Runner) {
        if (fixer.ownerId ? fixer.ownerId !== user.id : !user.isAdmin) throw new ForbiddenException(`Only ${fixer.handle}'s player answers it.`);
    }

    /** Active Fixers with this runner on their list, by name or through a crew they're in now. */
    private async fixersFor(runner: Runner): Promise<Runner[]> {
        const fixers = await this.prisma.runner.findMany({
            where: { id: { not: runner.id }, status: 'active', buysFor: { some: { OR: [{ runnerId: runner.id }, { crew: { members: { some: { runnerId: runner.id } } } }] } } },
        });
        return fixers.filter((f) => fixerDeal(toCard(f)) !== null);
    }

    private async theirs(user: Me, runnerId: string): Promise<Runner> {
        const runner = await this.prisma.runner.findUnique({ where: { id: runnerId } });
        if (!runner || (!user.isAdmin && runner.ownerId !== user.id)) throw new NotFoundException('No such runner.');
        return runner;
    }
}
