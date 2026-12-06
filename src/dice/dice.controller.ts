import { Body, Controller, Get, Post, Put, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import type { DiceAccount, DiceStatus, QuinnRoll } from '../shared/dice';
import { type DiceRollInput, diceRollInput, diceSwitchInput, type Me } from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { QuinnService } from './quinn.service';

/** Roll with Quinn: whether it's on for them, switching it, and rolls from the reference pages. */
@Controller('api/dice')
@UseGuards(AuthGuard)
export class DiceController {
    constructor(private readonly quinn: QuinnService) {}

    @Get()
    status(@CurrentUser() user: Me): Promise<DiceStatus> {
        return this.quinn.status(user.id);
    }

    /** Their Dox Box side, for the Me page. Null when Dox Box can't say right now. */
    @Get('account')
    async account(@CurrentUser() user: Me): Promise<DiceAccount | null> {
        if (!this.quinn.available()) return null;
        return this.quinn.account(user.id).catch(() => null);
    }

    @Put()
    switch(@CurrentUser() user: Me, @Body(new ZodPipe(diceSwitchInput)) { on }: { on: boolean }): Promise<DiceStatus> {
        return this.quinn.switch(user.id, on);
    }

    /** A roll from a reference page. Nothing is recorded on the board; Quinn posts it to the campaign. */
    @Post('roll')
    roll(@CurrentUser() user: Me, @Body(new ZodPipe(diceRollInput)) { dice, description }: DiceRollInput): Promise<QuinnRoll> {
        return this.quinn.roll(user.id, dice, description ? `${description}: ${dice}` : dice);
    }
}
