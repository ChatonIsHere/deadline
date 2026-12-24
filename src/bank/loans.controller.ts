import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import {
    depositRefundInput,
    type DepositRefundInput,
    planAcceptInput,
    type PlanAcceptInput,
    planCallOffInput,
    type PlanCallOffInput,
    planOfferInput,
    type PlanOfferInput,
    loanActInput,
    type LoanActInput,
    loanAcceptInput,
    type LoanAcceptInput,
    loanCounterInput,
    type LoanCounterInput,
    loanPoolSave,
    type LoanPoolSave,
    loanRepayInput,
    type LoanRepayInput,
    loanTowardsInput,
    type LoanTowardsInput,
    loanRequestInput,
    type LoanRequestInput,
    type Me,
} from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { LoansService } from './loans.service';

/** Loans between runners (see LoansService). Changes answer with nothing; the bank page refreshes live. */
@Controller('api')
@UseGuards(AuthGuard)
export class LoansController {
    constructor(private readonly loans: LoansService) {}

    /** The runner's loans, either side, and the accounts they could borrow from. */
    @Get('bank/runners/:runnerId/loans')
    forRunner(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) id: string) {
        return this.loans.forRunner(user, id);
    }

    /** Sets an account lending on these terms, or (pool null) stops it. */
    @Put('bank/accounts/:id/pool')
    @HttpCode(204)
    setPool(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(loanPoolSave)) body: LoanPoolSave) {
        return this.loans.setPool(user, id, body.runnerId, body.pool);
    }

    /** Says whether it went through without asking ('active') or waits for an answer ('requested'). */
    @Post('loans')
    request(@CurrentUser() user: Me, @Body(new ZodPipe(loanRequestInput)) body: LoanRequestInput) {
        return this.loans.request(user, body);
    }

    @Post('loans/:id/approve')
    @HttpCode(204)
    approve(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(loanActInput)) body: LoanActInput) {
        return this.loans.approve(user, id, body.runnerId);
    }

    @Post('loans/:id/counter')
    @HttpCode(204)
    counter(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(loanCounterInput)) body: LoanCounterInput) {
        return this.loans.counter(user, id, body);
    }

    @Post('loans/:id/accept')
    @HttpCode(204)
    accept(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(loanAcceptInput)) body: LoanAcceptInput) {
        return this.loans.accept(user, id, body);
    }

    @Post('loans/:id/decline')
    @HttpCode(204)
    decline(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(loanActInput)) body: LoanActInput) {
        return this.loans.decline(user, id, body.runnerId);
    }

    @Post('loans/:id/repay')
    @HttpCode(204)
    repay(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(loanRepayInput)) body: LoanRepayInput) {
        return this.loans.repay(user, id, body);
    }

    /** The lender counts money the borrower sent in a chat as a payment on it. */
    @Post('loans/:id/towards')
    @HttpCode(204)
    towards(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(loanTowardsInput)) body: LoanTowardsInput) {
        return this.loans.towards(user, id, body);
    }

    @Post('loans/:id/forgive')
    @HttpCode(204)
    forgive(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(loanActInput)) body: LoanActInput) {
        return this.loans.forgive(user, id, body.runnerId);
    }

    /** A seller offers a buyer a payment plan. */
    @Post('plans')
    @HttpCode(204)
    offerPlan(@CurrentUser() user: Me, @Body(new ZodPipe(planOfferInput)) body: PlanOfferInput) {
        return this.loans.offerPlan(user, body);
    }

    /** The buyer agrees to a plan offered (no to one: decline). */
    @Post('loans/:id/take')
    @HttpCode(204)
    acceptPlan(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(planAcceptInput)) body: PlanAcceptInput) {
        return this.loans.acceptPlan(user, id, body);
    }

    @Post('loans/:id/deliver')
    @HttpCode(204)
    deliver(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(loanActInput)) body: LoanActInput) {
        return this.loans.deliver(user, id, body.runnerId);
    }

    @Post('loans/:id/call-off')
    @HttpCode(204)
    callOff(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(planCallOffInput)) body: PlanCallOffInput) {
        return this.loans.callOff(user, id, body);
    }

    @Post('loans/:id/deposit')
    @HttpCode(204)
    refundDeposit(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(depositRefundInput)) body: DepositRefundInput) {
        return this.loans.refundDeposit(user, id, body);
    }
}
