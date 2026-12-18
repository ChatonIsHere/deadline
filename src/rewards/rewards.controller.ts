import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import { claimInput, type ClaimInput, grantInput, type GrantInput } from '../shared/rewards';
import type { Me } from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { CouponsService } from './coupons.service';
import { RewardsService } from './rewards.service';

const openInput = z.object({ open: z.boolean() });

/** Grants (admins giving IP, eddies, DT and HQ IP by hand) and the news's coupons. */
@Controller('api/rewards')
@UseGuards(AuthGuard)
export class RewardsController {
    constructor(
        private readonly rewards: RewardsService,
        private readonly coupons: CouponsService,
    ) {}

    @Get('grants')
    grants(@CurrentUser() user: Me) {
        return this.rewards.grants(user);
    }

    @Post('grants')
    grant(@CurrentUser() user: Me, @Body(new ZodPipe(grantInput)) body: GrantInput) {
        return this.rewards.grant(user, body);
    }

    @Get('coupons')
    allCoupons(@CurrentUser() user: Me) {
        return this.coupons.all(user);
    }

    @Post('coupons/:id/claim')
    claim(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(claimInput)) body: ClaimInput) {
        return this.coupons.claim(user, id, body);
    }

    @Post('coupons/:id/open')
    @HttpCode(204)
    setOpen(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(openInput)) body: { open: boolean }) {
        return this.coupons.setOpen(user, id, body.open);
    }
}
