import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import {
    adjustInput,
    type AdjustInput,
    bankHistoryQuery,
    type BankHistoryQuery,
    bankInviteInput,
    bankMoveInput,
    bankRolesInput,
    type BankRolesInput,
    type BankMoveInput,
    bankSendInput,
    type BankSendInput,
    bankRequestInput,
    type BankRequestInput,
    payRequestInput,
    type PayRequestInput,
    goalInput,
    holderInput,
    type Me,
    moneySeriesQuery,
    type MoneySeriesQuery,
    openAccountInput,
    type OpenAccountInput,
    paySplitsInput,
    renameAccountInput,
    payRentInput,
    type PayRentInput,
    rentAccountInput,
    type RentAccountInput,
    spendInput,
    incomeInput,
    type IncomeInput,
    type SpendInput,
    estateInput,
    type EstateInput,
    willInput,
    type WillInput,
} from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { BankService } from './bank.service';
import { type BuyThroughInput, buyThroughInput, type FixerClientsInput, fixerClientsInput, type PurchaseDealInput, purchaseDealInput } from '../shared/fixer-buying';
import { FixerBuyingService } from './fixer-buying.service';
import { MoneyService } from './money.service';
import { WillService } from './will.service';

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
        private readonly will: WillService,
        private readonly buying: FixerBuyingService,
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

    /** The runner's will, with what it would share out now. */
    @Get('runners/:runnerId/will')
    getWill(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) id: string) {
        return this.will.view(user, id);
    }

    /** Writes the runner's will, in place of what it said. */
    @Put('runners/:runnerId/will')
    setWill(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) id: string, @Body(new ZodPipe(willInput)) body: WillInput) {
        return this.will.set(user, id, body);
    }

    /** What the runner could leave to someone, for writing their will. */
    @Get('runners/:runnerId/will/belongings')
    belongings(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) id: string) {
        return this.will.belongings(user, id);
    }

    /** Admins: everyone who's died whose things are waiting to be handed out. */
    @Get('wills')
    wills(@CurrentUser() user: Me) {
        return this.will.waiting(user);
    }

    /** An admin says where everything goes, and it goes. */
    @Post('wills/:runnerId')
    handOut(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) id: string, @Body(new ZodPipe(estateInput)) body: EstateInput) {
        return this.will.settle(user, id, body);
    }

    /** An admin hands out what a dead runner still has: it waits like it did when they died. */
    @Post('wills/:runnerId/again')
    handOutAgain(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) id: string) {
        return this.will.again(user, id);
    }

    /** A page of the runner's money, narrowed down (see BankService.history). */
    @Get('runners/:runnerId/history')
    history(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) id: string, @Query(new ZodPipe(bankHistoryQuery)) query: BankHistoryQuery) {
        return this.bank.history(user, id, query);
    }

    /** The runner's money at the end of each day of a range, for its chart (see BankService.runnerSeries). */
    @Get('runners/:runnerId/series')
    series(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) id: string, @Query(new ZodPipe(moneySeriesQuery)) query: MoneySeriesQuery) {
        return this.bank.runnerSeries(user, id, query);
    }

    /** A crew's, for whoever sees inside its HQ. */
    @Get('crews/:crewId/series')
    crewSeries(@CurrentUser() user: Me, @Param('crewId', ParseUUIDPipe) id: string, @Query(new ZodPipe(moneySeriesQuery)) query: MoneySeriesQuery) {
        return this.bank.crewSeries(user, id, query);
    }

    /** Between the runner's accounts, or in and out of a crew fund they're a founder of. */
    @Post('runners/:runnerId/move')
    move(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) id: string, @Body(new ZodPipe(bankMoveInput)) body: BankMoveInput) {
        return this.money.move(user, id, body);
    }

    /** The rent account of the runner's own home: opening it, its name, closing it. */
    @Post('runners/:runnerId/rent')
    openRent(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) id: string, @Body(new ZodPipe(rentAccountInput)) body: RentAccountInput) {
        return this.bank.openRent(user, id, body);
    }

    @Patch('runners/:runnerId/rent')
    renameRent(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) id: string, @Body(new ZodPipe(renameAccountInput)) body: { name: string }) {
        return this.bank.renameRent(user, id, body.name);
    }

    @Delete('runners/:runnerId/rent')
    closeRent(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) id: string) {
        return this.bank.closeRent(user, id);
    }

    /** Into the rent account of where the runner lives. */
    @Post('runners/:runnerId/rent/pay')
    payRent(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) id: string, @Body(new ZodPipe(payRentInput)) body: PayRentInput) {
        return this.bank.payRent(user, id, body);
    }

    /** To another runner, a fixer or a crew. */
    @Post('runners/:runnerId/send')
    send(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) id: string, @Body(new ZodPipe(bankSendInput)) body: BankSendInput) {
        return this.money.send(user, id, body);
    }

    /** Asking a runner, a fixer or one of the runner's crews for money: a request in the chat with them. */
    @Post('runners/:runnerId/request')
    request(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) id: string, @Body(new ZodPipe(bankRequestInput)) body: BankRequestInput) {
        return this.money.request(user, id, body);
    }

    /** Paying money asked for in a chat. */
    @Post('requests/:id/pay')
    payRequest(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(payRequestInput)) body: PayRequestInput) {
        return this.money.payRequest(user, id, body);
    }

    /** Turning down money asked of you. */
    @Post('requests/:id/decline')
    declineRequest(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.money.answerRequest(user, id, 'decline');
    }

    /** Taking back money you asked for. */
    @Post('requests/:id/cancel')
    cancelRequest(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.money.answerRequest(user, id, 'cancel');
    }

    /** Which account is primary and which pays the bills, from the bottom of Manage accounts. */
    @Put('runners/:runnerId/roles')
    roles(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) id: string, @Body(new ZodPipe(bankRolesInput)) body: BankRolesInput) {
        return this.bank.setRoles(user, id, body);
    }

    /** Where the runner's gig pay goes besides their primary account. */
    @Post('runners/:runnerId/splits')
    splits(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) id: string, @Body(new ZodPipe(paySplitsInput)) body: z.output<typeof paySplitsInput>) {
        return this.bank.setSplits(user, { runnerId: id, ...body });
    }

    /** Admins: money sent to an NPC fixer. */
    @Get('fixers/:runnerId/takings')
    takings(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) id: string) {
        return this.bank.takings(user, id);
    }

    @Get('runners/:runnerId/buying')
    fixerBuying(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) id: string) {
        return this.buying.view(user, id);
    }

    /** Everyone a Fixer buys for. */
    @Put('runners/:runnerId/clients')
    setClients(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) id: string, @Body(new ZodPipe(fixerClientsInput)) body: FixerClientsInput) {
        return this.buying.setClients(user, id, body);
    }

    /** Asking a Fixer to buy something, paid from this account. */
    @Post('accounts/:id/buy-through')
    buyThrough(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(buyThroughInput)) body: BuyThroughInput) {
        return this.buying.ask(user, id, body);
    }

    /** The Fixer buys it, with their discount and how much of it goes back. */
    @Post('purchases/:id/buy')
    buyFor(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(purchaseDealInput)) body: PurchaseDealInput) {
        return this.buying.buy(user, id, body);
    }

    /** After the Fixer said no: the full price, out of the buyer's own account. */
    @Post('purchases/:id/pay')
    payPurchase(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.buying.pay(user, id);
    }

    @Post('purchases/:id/decline')
    declinePurchase(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.buying.close(user, id, 'decline');
    }

    @Post('purchases/:id/cancel')
    cancelPurchase(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.buying.close(user, id, 'cancel');
    }

    @Post('accounts')
    open(@CurrentUser() user: Me, @Body(new ZodPipe(openAccountInput)) body: OpenAccountInput) {
        return this.bank.open(user, body);
    }

    @Patch('accounts/:id')
    rename(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(renameInput)) body: { name: string; runnerId: string }) {
        return this.bank.rename(user, id, body.name, body.runnerId);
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
    @Post('accounts/:id/income')
    income(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(incomeInput)) body: IncomeInput) {
        return this.bank.income(user, id, body);
    }

    @Post('accounts/:id/adjust')
    adjust(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(adjustFor)) body: AdjustInput & { runnerId: string }) {
        return this.bank.adjust(user, id, body, body.runnerId);
    }
}
