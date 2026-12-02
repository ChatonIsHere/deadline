import { BadRequestException, Injectable } from '@nestjs/common';
import { ChatsService } from '../chats/chats.service';
import { HqService } from '../crews/hq.service';
import type { BankMoveInput, BankSendInput, Me, RunnerBankView } from '../shared/schemas';
import { BankService } from './bank.service';

/**
 * Money moving from a runner's bank page. Between their own accounts, or in and out of the
 * fund of a crew they're a founder of; sent to another runner or a fixer as a money message in
 * the direct chat between them (as if sent from the chat, so both sides keep it there); sent to
 * a crew into its fund.
 */
@Injectable()
export class MoneyService {
    constructor(
        private readonly bank: BankService,
        private readonly hq: HqService,
        private readonly chats: ChatsService,
    ) {}

    async move(user: Me, runnerId: string, { from, to, amount, note }: BankMoveInput): Promise<RunnerBankView> {
        if (from.kind === 'account' && to.kind === 'account') await this.bank.move(user, runnerId, from.id, to.id, amount, note);
        else if (from.kind === 'account' && to.kind === 'crew') await this.hq.payIn(user, to.id, { runnerId, accountId: from.id, amount, note });
        else if (from.kind === 'crew' && to.kind === 'account') await this.hq.payOut(user, from.id, { runnerId, accountId: to.id, amount, note });
        else throw new BadRequestException('Money moves between two accounts, or an account and a crew fund.');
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
}
