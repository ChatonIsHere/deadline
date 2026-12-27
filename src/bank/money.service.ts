import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ChatsService } from '../chats/chats.service';
import { HqService } from '../crews/hq.service';
import { stringList } from '../prisma/json';
import { PrismaService, type Tx } from '../prisma/prisma.service';
import { canManageCrew } from '../shared/permissions';
import type { BankMoveInput, BankRequestInput, BankSendInput, ChatMessageView, Me, PayRequestInput, RunnerBankView } from '../shared/schemas';
import { BankService } from './bank.service';

/**
 * Money moving from a runner's bank page. Between their own accounts, into an account of a crew
 * they're in, or out of one (founders), and between a crew's accounts (founders); sent to
 * another runner or a fixer as a money message in the direct chat between them (as if sent from
 * the chat, so both sides keep it there), or to another of the player's runners straight into its primary; sent to a crew into its primary account.
 */
@Injectable()
export class MoneyService {
    constructor(
        private readonly bank: BankService,
        private readonly hq: HqService,
        private readonly chats: ChatsService,
        private readonly prisma: PrismaService,
    ) {}

    async move(user: Me, runnerId: string, { from, to, amount, note }: BankMoveInput): Promise<RunnerBankView> {
        if (from.kind === 'rent' || to.kind === 'rent') {
            // Their own money in the rent account of the place they live in, in from one of their accounts or back out to one
            const other = from.kind === 'rent' ? to : from;
            if (other.kind !== 'account') throw new BadRequestException('Rent money moves between the rent account and your own accounts.');
            if (to.kind === 'rent') await this.bank.payRent(user, runnerId, { accountId: from.id, amount }, note);
            else await this.bank.takeRent(user, runnerId, to.id, amount, note);
            return this.bank.forRunner(user, runnerId);
        }
        if (from.kind === 'share') throw new BadRequestException("Money only goes into a rent share. Founders take it out in the crew's HQ.");
        if (from.kind === 'contribute') throw new BadRequestException('Money only goes to a crew as a whole. Take it out of one of its accounts.');
        if (to.kind === 'contribute') {
            // A member contributing to the crew as a whole: its income split divides it
            if (from.kind !== 'account') throw new BadRequestException('Contribute from one of your own accounts.');
            if (!(await this.prisma.crewMember.findUnique({ where: { crewId_runnerId: { crewId: to.id, runnerId } } }))) throw new BadRequestException("Contribute to a crew your runner is in. To pay another crew, send it money.");
            await this.hq.payIn(user, to.id, { runnerId, accountId: from.id, amount, note });
        } else if (to.kind === 'share') {
            if (from.kind !== 'account') throw new BadRequestException('Pay into a rent share from one of your own accounts.');
            await this.hq.payIn(user, await this.crewOf(to.id), { runnerId, accountId: from.id, amount, note, crewAccountId: to.id, share: true });
        } else if (from.kind === 'account' && to.kind === 'account') await this.bank.move(user, runnerId, from.id, to.id, amount, note);
        else if (from.kind === 'account') await this.hq.payIn(user, await this.crewOf(to.id), { runnerId, accountId: from.id, amount, note, crewAccountId: to.id });
        else if (to.kind === 'account') await this.hq.payOut(user, from.id, { runnerId, accountId: to.id, amount, note });
        else {
            const crewId = await this.crewOf(from.id);
            if ((await this.crewOf(to.id)) !== crewId) throw new BadRequestException("Money moves between one crew's accounts, not from one crew to another.");
            await this.hq.moveBetween(user, crewId, { from: from.id, to: to.id, amount, note });
        }
        return this.bank.forRunner(user, runnerId);
    }

    async send(user: Me, runnerId: string, { accountId, to, amount, note }: BankSendInput): Promise<RunnerBankView> {
        if (to.kind === 'crew') await this.hq.payIn(user, to.id, { runnerId, accountId, amount, note });
        else if ((await this.prisma.runner.findUnique({ where: { id: to.id }, select: { ownerId: true } }))?.ownerId === user.id && to.id !== runnerId) {
            // Another of the player's own runners: straight into its primary, as there's no chat between them
            await this.bank.sendOwn(user, runnerId, accountId, to.id, amount, note);
        } else {
            const chat = await this.chats.create(user, { asRunnerId: runnerId, recipientIds: [to.id], name: null });
            await this.chats.send(user, chat.id, { asRunnerId: runnerId, body: '', imageIds: [], stickerIds: [], cards: [], transfer: { amount, note, fromAccountId: accountId } });
        }
        return this.bank.forRunner(user, runnerId);
    }

    /**
     * Asking for money from the bank page: of a runner or fixer, as a request in the direct chat
     * between them (as if asked there), or of one of the runner's crews, in its chat.
     */
    async request(user: Me, runnerId: string, { to, amount, note }: BankRequestInput): Promise<ChatMessageView> {
        let chatId: string;
        if (to.kind === 'crew') {
            const chat = await this.prisma.chat.findUnique({ where: { crewId: to.id }, select: { id: true } });
            if (!chat) throw new NotFoundException('No such crew chat.');
            chatId = chat.id;
        } else chatId = (await this.chats.create(user, { asRunnerId: runnerId, recipientIds: [to.id], name: null })).id;
        return this.chats.send(user, chatId, { asRunnerId: runnerId, body: '', imageIds: [], stickerIds: [], cards: [], request: { amount, note } });
    }

    /**
     * Paying money asked for: the character asked sends it in the same chat, from one of their
     * accounts (an NPC fixer's comes from nowhere); a crew's founder pays it out of one of the
     * crew's accounts into the asker's primary. Once: whoever pays first.
     */
    async payRequest(user: Me, requestId: string, input: PayRequestInput): Promise<ChatMessageView | null> {
        const r = await this.openRequest(requestId);
        await this.checkPayer(user, r);
        // Marked paid in the transaction that moves the money: both happen or neither does
        const paid = async (tx: Tx) => {
            const { count } = await tx.moneyRequest.updateMany({ where: { id: r.id, status: 'open' }, data: { status: 'paid', decidedAt: new Date(), decidedBy: user.id } });
            if (!count) throw new BadRequestException('Someone answered it first.');
        };
        if (r.to) await this.chats.send(user, r.message.chatId, { asRunnerId: r.to.id, body: '', imageIds: [], stickerIds: [], transfer: { amount: r.amount, note: r.note, fromAccountId: input.accountId } }, { within: paid });
        else await this.hq.withdraw(user, r.crewId!, { amount: r.amount, note: r.note.slice(0, 120), toRunnerId: r.fromRunnerId, crewAccountId: input.crewAccountId }, undefined, paid);
        return this.chats.messageChanged(r.chatMessageId);
    }

    /** No to money asked for (whoever was asked: the character's player, or a founder of the crew), or the asker taking it back. */
    async answerRequest(user: Me, requestId: string, answer: 'decline' | 'cancel'): Promise<ChatMessageView | null> {
        const r = await this.openRequest(requestId);
        if (answer === 'cancel' && !user.isAdmin && r.from.ownerId !== user.id) throw new ForbiddenException(`Only ${r.from.handle}'s player takes it back.`);
        if (answer === 'decline') await this.checkPayer(user, r);
        const { count } = await this.prisma.moneyRequest.updateMany({ where: { id: r.id, status: 'open' }, data: { status: answer === 'decline' ? 'declined' : 'cancelled', decidedAt: new Date(), decidedBy: user.id } });
        if (!count) throw new BadRequestException('Someone answered it first.');
        return this.chats.messageChanged(r.chatMessageId);
    }

    private async openRequest(id: string) {
        const r = await this.prisma.moneyRequest.findUnique({ where: { id }, include: { message: { select: { chatId: true } }, from: true, to: true } });
        if (!r) throw new NotFoundException('No such request.');
        if (r.status !== 'open') throw new BadRequestException(`That request is ${r.status === 'cancelled' ? 'taken back' : r.status} already.`);
        return r;
    }

    /** Whoever was asked: the character's player (admins for NPC fixers and anyone), or one of the crew's founders. */
    private async checkPayer(user: Me, r: Awaited<ReturnType<MoneyService['openRequest']>>) {
        if (r.to) {
            if (!user.isAdmin && r.to.ownerId !== user.id) throw new ForbiddenException(`Only ${r.to.handle}'s player answers it.`);
            return;
        }
        const crew = await this.prisma.crew.findUnique({ where: { id: r.crewId! }, include: { members: { include: { runner: { select: { ownerId: true } } } } } });
        if (!crew) throw new NotFoundException('No such crew.');
        if (!canManageCrew(user, { ranks: stringList(crew.ranks), members: crew.members.map((m) => ({ rank: m.rank, ownerId: m.runner.ownerId })) })) throw new ForbiddenException(`Only ${crew.name}'s founders pay out of its accounts.`);
    }

    private async crewOf(crewAccountId: string): Promise<string> {
        const account = await this.prisma.crewAccount.findFirst({ where: { id: crewAccountId, closedAt: null }, select: { crewId: true } });
        if (!account) throw new BadRequestException('No such crew account.');
        return account.crewId;
    }
}
