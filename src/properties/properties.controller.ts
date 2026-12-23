import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import { type InstallCosts, installCostsInput, propertyOrderInput, type PropertyTemplateInput, propertyTemplateInput } from '../shared/properties';
import type { Me } from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { PropertiesService } from './properties.service';

/** Admins' property templates */
@Controller('api/properties/templates')
@UseGuards(AuthGuard)
export class PropertiesController {
    constructor(private readonly properties: PropertiesService) {}

    @Get()
    list(@CurrentUser() user: Me) {
        return this.properties.list(user);
    }

    @Post()
    create(@CurrentUser() user: Me, @Body(new ZodPipe(propertyTemplateInput)) body: PropertyTemplateInput) {
        return this.properties.create(user, body);
    }

    /** What installing a bedroom of each class costs */
    @Get('install-costs')
    installCosts() {
        return this.properties.installCosts();
    }

    @Put('install-costs')
    setInstallCosts(@CurrentUser() user: Me, @Body(new ZodPipe(installCostsInput)) body: InstallCosts) {
        return this.properties.setInstallCosts(user, body);
    }

    @Put('order')
    reorder(@CurrentUser() user: Me, @Body(new ZodPipe(propertyOrderInput)) body: { ids: string[] }) {
        return this.properties.reorder(user, body.ids);
    }

    @Put(':id')
    update(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(propertyTemplateInput)) body: PropertyTemplateInput) {
        return this.properties.update(user, id, body);
    }

    /** One of the board's own, back as it came */
    @Post(':id/reset')
    reset(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.properties.reset(user, id);
    }

    @Delete(':id')
    @HttpCode(204)
    remove(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.properties.remove(user, id);
    }
}
