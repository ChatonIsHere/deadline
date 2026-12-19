import { Body, Controller, HttpCode, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import { repairInput, type RepairInput } from '../shared/motorpool';
import type { Me } from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { MotorpoolService } from './motorpool.service';

@Controller('api/runners/:runnerId/motorpool/:vehicleId')
@UseGuards(AuthGuard)
export class MotorpoolController {
    constructor(private readonly motorpool: MotorpoolService) {}

    @Post('out')
    @HttpCode(204)
    out(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string, @Param('vehicleId', ParseUUIDPipe) vehicleId: string) {
        return this.motorpool.out(user, runnerId, vehicleId);
    }

    @Post('home')
    @HttpCode(204)
    home(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string, @Param('vehicleId', ParseUUIDPipe) vehicleId: string) {
        return this.motorpool.home(user, runnerId, vehicleId);
    }

    @Post('repair')
    @HttpCode(204)
    repair(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string, @Param('vehicleId', ParseUUIDPipe) vehicleId: string, @Body(new ZodPipe(repairInput)) body: RepairInput) {
        return this.motorpool.repair(user, runnerId, vehicleId, body);
    }
}
