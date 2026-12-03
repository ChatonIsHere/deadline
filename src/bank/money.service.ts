import { BadRequestException, Injectable } from '@nestjs/common';
import { ChatsService } from '../chats/chats.service';
import { HqService } from '../crews/hq.service';
import { PrismaService } from '../prisma/prisma.service';
import type { BankMoveInput, BankSendInput, Me, RunnerBankView } from '../shared/schemas';
import { BankService } from './bank.service';

/**
 * Money moving from a runner's bank page. Between their own accounts, into an account of a crew
 * they're in, or out of one (founders), and between a crew's accounts (founders); sent to
 * another runner or a fixer as a money message in the direct chat between them (as if sent from
 * the chat, so both sides keep it there); sent to a crew into its primary account.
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
        if (from.kind === 'account' && to.kind === 'account') await this.bank.move(user, runnerId, from.id, to.id, amount, note);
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
        else {
            const chat = await this.chats.create(user, { asRunnerId: runnerId, recipientIds: [to.id], name: null });
            await this.chats.send(user, chat.id, { asRunnerId: runnerId, body: '', imageIds: [], stickerIds: [], cards: [], transfer: { amount, note, fromAccountId: accountId } });
        }
        return this.bank.forRunner(user, runnerId);
    }

    private async crewOf(crewAccountId: string): Promise<string> {
        const account = await this.prisma.crewAccount.findFirst({ where: { id: crewAccountId, closedAt: null }, select: { crewId: true } });
        if (!account) throw new BadRequestException('No such crew account.');
        return account.crewId;
    }
}
