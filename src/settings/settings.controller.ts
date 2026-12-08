import { BadRequestException, Body, Controller, ForbiddenException, Get, Param, Put, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import { BotProfileService } from '../discord/bot-profile.service';
import { GigPostService } from '../discord/gig-post.service';
import { MembersService } from '../discord/members.service';
import { config } from '../config';
import { addonsInput, type AddonsView, botProfileInput, type BotProfileInput, discountInput, type DiscountInput, type DiscountsView, giphyKeyInput, type Me, quinnCampaignInput, type Settings, settingsInput, type SettingsView } from '../shared/schemas';
import type { QuinnSettingsView } from '../shared/dice';
import { QuinnService } from '../dice/quinn.service';
import { GifsService } from '../chats/gifs.service';
import { ZodPipe } from '../zod.pipe';
import { DiscountsService } from './discounts.service';
import { SettingsService } from './settings.service';

@Controller('api/settings')
@UseGuards(AuthGuard)
export class SettingsController {
    constructor(
        private readonly settings: SettingsService,
        private readonly members: MembersService,
        private readonly posts: GigPostService,
        private readonly botProfiles: BotProfileService,
        private readonly discounts: DiscountsService,
        private readonly gifs: GifsService,
        private readonly quinn: QuinnService,
    ) {}

    /** Roll with Quinn: whether the board has the Dox Box secret, and the campaign rolls are filed under. */
    @Get('quinn')
    async quinnView(@CurrentUser() user: Me): Promise<QuinnSettingsView> {
        if (!user.isAdmin) throw new ForbiddenException();
        const campaignId = this.settings.quinnCampaignId();
        const available = this.quinn.available();
        return { available, campaignId, campaign: available && campaignId ? await this.quinn.campaign(campaignId).catch(() => null) : null };
    }

    /** Sets the Dox Box campaign (checked with Dox Box first), or with null clears it. */
    @Put('quinn')
    async setQuinn(@CurrentUser() user: Me, @Body(new ZodPipe(quinnCampaignInput)) { campaignId }: { campaignId: string | null }): Promise<QuinnSettingsView> {
        if (!user.isAdmin) throw new ForbiddenException();
        const campaign = campaignId ? await this.quinn.campaign(campaignId) : null;
        await this.settings.setQuinnCampaign(user, campaignId);
        return { available: this.quinn.available(), campaignId, campaign };
    }

    /** Whether the GIF keyboard has a GIPHY key. The key itself is never sent back. */
    @Get('gifs')
    gifsView(@CurrentUser() user: Me): { configured: boolean } {
        if (!user.isAdmin) throw new ForbiddenException();
        return { configured: this.gifs.ready() };
    }

    /** Sets the GIPHY key (checked with GIPHY first), or with null removes it. */
    @Put('gifs')
    async setGifs(@CurrentUser() user: Me, @Body(new ZodPipe(giphyKeyInput)) body: { key: string | null }): Promise<{ configured: boolean }> {
        if (!user.isAdmin) throw new ForbiddenException();
        const key = body.key || null;
        if (key && !(await this.gifs.check(key))) throw new BadRequestException("GIPHY didn't accept that key.");
        await this.settings.setGiphyKey(user, key);
        return { configured: !!key };
    }

    /** The add-on books (the table's homebrew) turned on. Everyone's pages need it, to show or hide them. */
    @Get('addons')
    addonsView(): AddonsView {
        return { enabled: this.settings.addons() };
    }

    @Put('addons')
    async setAddons(@CurrentUser() user: Me, @Body(new ZodPipe(addonsInput)) body: AddonsView): Promise<AddonsView> {
        await this.settings.setAddons(user, body.enabled);
        return this.addonsView();
    }

    /** Discounts on living costs: everyone's, and players' and crews' own. */
    @Get('discounts')
    discountsView(@CurrentUser() user: Me): Promise<DiscountsView> {
        return this.discounts.view(user);
    }

    @Put('discounts')
    setDiscount(@CurrentUser() user: Me, @Body(new ZodPipe(discountInput)) input: DiscountInput): Promise<DiscountsView> {
        return this.discounts.set(user, input);
    }

    @Get()
    async get(@CurrentUser() user: Me): Promise<SettingsView> {
        if (!user.isAdmin) throw new ForbiddenException();
        const current = this.settings.get();
        const guilds = this.settings.guilds().filter((g) => user.isOwner || g.id === current.guildId);
        return {
            settings: current,
            defaultMaxSignups: config.MAX_SIGNUPS,
            guilds,
            options: current.guildId ? await this.settings.options(current.guildId).catch(() => null) : null,
            inviteUrl: this.settings.inviteUrl(),
        };
    }

    /** The bot's Discord banner and About me. */
    @Get('bot-profile')
    botProfile(@CurrentUser() user: Me) {
        if (!user.isAdmin) throw new ForbiddenException();
        return this.botProfiles.get();
    }

    @Put('bot-profile')
    setBotProfile(@CurrentUser() user: Me, @Body(new ZodPipe(botProfileInput)) body: BotProfileInput) {
        return this.botProfiles.set(user, body);
    }

    /** Forums and roles of another server, while the owner is picking one. */
    @Get('guilds/:id')
    options(@CurrentUser() user: Me, @Param('id') id: string) {
        if (!user.isOwner && !(user.isAdmin && id === this.settings.get().guildId)) throw new ForbiddenException();
        return this.settings.options(id);
    }

    @Put()
    async save(@CurrentUser() user: Me, @Body(new ZodPipe(settingsInput)) body: Settings): Promise<SettingsView> {
        const before = this.settings.get().guildId;
        await this.settings.save(user, body);
        // Only a new server needs its members fetched again
        if (body.guildId !== before) await this.members.load();
        try {
            await this.posts.setupForum();
        } catch (err) {
            throw new BadRequestException(`Saved, but the forum tags couldn't be added. Give the bot Manage Channels there. (${err})`);
        }
        return this.get(user);
    }
}
