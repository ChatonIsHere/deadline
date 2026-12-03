import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import {
    adjustInput,
    type AdjustInput,
    bankHistoryQuery,
    type BankHistoryQuery,
    bankInviteInput,
    bankMoveInput,
    type BankMoveInput,
    bankSendInput,
    type BankSendInput,
    billsInput,
    goalInput,
    holderInput,
    type Me,
    openAccountInput,
    type OpenAccountInput,
    paySplitsInput,
    type PaySplitsInput,
    renameAccountInput,
    spendInput,
    type SpendInput,
} from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { BankService } from './bank.service';
import { MoneyService } from './money.service';

const runnerId = z.uuid();
const renameInput = renameAccountInput.extend({ runnerId });
const adjustFor = adjustInput.extend({ runnerId });

/** Runners' bank accounts (see BankService). Each change answers with the runner's bank page as it is now. */
@Controller('api/bank')
@UseGuards(AuthGuard)
export class BankController {
    constructor(
        private readonly bank: BankService,
        private readonly money: MoneyService,
    ) {}

    /** The player's runners' open accounts, for pickers. */
    @Get('choices')
    choices(@CurrentUser() user: Me) {
        return this.bank.choices(user);
    }

    @Get('runners/:runnerId')
    forRunner(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) id: string) {
        return this.bank.forRunner(user, id);
    }

    /** A page of the runner's money, narrowed down (see BankService.history). */
    @Get('runners/:runnerId/history')
    history(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) id: string, @Query(new ZodPipe(bankHistoryQuery)) query: BankHistoryQuery) {
        return this.bank.history(user, id, query);
    }

    /** Between the runner's accounts, or in and out of a crew fund they're a founder of. */
    @Post('runners/:runnerId/move')
    move(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) id: string, @Body(new ZodPipe(bankMoveInput)) body: BankMoveInput) {
        return this.money.move(user, id, body);
    }

    /** To another runner, a fixer or a crew. */
    @Post('runners/:runnerId/send')
    send(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) id: string, @Body(new ZodPipe(bankSendInput)) body: BankSendInput) {
        return this.money.send(user, id, body);
    }

    /** Where the runner's gig pay goes besides their primary account. */
    @Post('runners/:runnerId/splits')
    splits(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) id: string, @Body(new ZodPipe(paySplitsInput.omit({ runnerId: true }))) body: Omit<PaySplitsInput, 'runnerId'>) {
        return this.bank.setSplits(user, { runnerId: id, splits: body.splits });
    }

    /** Admins: money sent to an NPC fixer. */
    @Get('fixers/:runnerId/takings')
    takings(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) id: string) {
        return this.bank.takings(user, id);
    }

    @Post('accounts')
    open(@CurrentUser() user: Me, @Body(new ZodPipe(openAccountInput)) body: OpenAccountInput) {
        return this.bank.open(user, body);
    }

    @Patch('accounts/:id')
    rename(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(renameInput)) body: { name: string; runnerId: string }) {
        return this.bank.rename(user, id, body.name, body.runnerId);
    }

    @Post('accounts/:id/primary')
    primary(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(holderInput)) body: { runnerId: string }) {
        return this.bank.setPrimary(user, id, body.runnerId);
    }

    /** The runner's living costs come out of it (or, off, out of their primary). */
    @Post('accounts/:id/bills')
    bills(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(billsInput)) body: { runnerId: string; on: boolean }) {
        return this.bank.setBills(user, id, body.runnerId, body.on);
    }

    @Post('accounts/:id/goal')
    goal(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(goalInput)) body: { runnerId: string; goal: number | null }) {
        return this.bank.setGoal(user, id, body.runnerId, body.goal);
    }

    @Post('accounts/:id/leave')
    leave(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(holderInput)) body: { runnerId: string }) {
        return this.bank.leave(user, id, body.runnerId);
    }

    /** A holder takes another runner off the account. */
    @Post('accounts/:id/remove')
    remove(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(bankInviteInput)) body: { asRunnerId: string; runnerId: string }) {
        return this.bank.remove(user, id, body.asRunnerId, body.runnerId);
    }

    @Post('accounts/:id/close')
    close(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(holderInput)) body: { runnerId: string }) {
        return this.bank.close(user, id, body.runnerId);
    }

    @Post('accounts/:id/invite')
    invite(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(bankInviteInput)) body: { asRunnerId: string; runnerId: string }) {
        return this.bank.invite(user, id, body.asRunnerId, body.runnerId);
    }

    @Post('accounts/:id/uninvite')
    uninvite(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(bankInviteInput)) body: { asRunnerId: string; runnerId: string }) {
        return this.bank.uninvite(user, id, body.asRunnerId, body.runnerId);
    }

    @Post('accounts/:id/accept')
    accept(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(holderInput)) body: { runnerId: string }) {
        return this.bank.answer(user, id, body.runnerId, true);
    }

    @Post('accounts/:id/decline')
    decline(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(holderInput)) body: { runnerId: string }) {
        return this.bank.answer(user, id, body.runnerId, false);
    }

    @Post('accounts/:id/spend')
    spend(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(spendInput)) body: SpendInput) {
        return this.bank.spend(user, id, body);
    }

    /** Admins: corrections. */
    @Post('accounts/:id/adjust')
    adjust(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(adjustFor)) body: AdjustInput & { runnerId: string }) {
        return this.bank.adjust(user, id, body, body.runnerId);
    }
}
