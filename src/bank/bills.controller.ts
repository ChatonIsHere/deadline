import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import type { Me } from '../shared/schemas';
import { BillsService } from './bills.service';

/** Everyone's bills for a month, for admins (see BillsService). */
@Controller('api/bills')
@UseGuards(AuthGuard)
export class BillsController {
    constructor(private readonly bills: BillsService) {}

    @Get()
    view(@CurrentUser() user: Me, @Query('month') month?: string) {
        return this.bills.view(user, month || undefined);
    }
}
