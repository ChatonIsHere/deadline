import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import {
    loanActInput,
    type LoanActInput,
    loanCounterInput,
    type LoanCounterInput,
    loanPoolSave,
    type LoanPoolSave,
    loanRepayInput,
    type LoanRepayInput,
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
    accept(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(loanActInput)) body: LoanActInput) {
        return this.loans.accept(user, id, body.runnerId);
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

    @Post('loans/:id/forgive')
    @HttpCode(204)
    forgive(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(loanActInput)) body: LoanActInput) {
        return this.loans.forgive(user, id, body.runnerId);
    }
}
