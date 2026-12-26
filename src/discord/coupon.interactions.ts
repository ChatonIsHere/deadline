import { ForbiddenException, Injectable } from '@nestjs/common';
import { ActionRowBuilder, ButtonInteraction, MessageFlags, StringSelectMenuBuilder, type StringSelectMenuInteraction } from 'discord.js';
import { Button, type ButtonContext, ComponentParam, Context, SelectedStrings, StringSelect, type StringSelectContext } from 'necord';
import { CouponsService } from '../rewards/coupons.service';
import { lineEmbed, lineMessage } from './colours';
import { explain } from './gig.interactions';
import { MembersService } from './members.service';
import { canLogIn } from '../shared/permissions';
import { voice } from './voice';

/** The Claim buttons on a story's post (news-post.service.ts). What someone got is only shown to them. */
@Injectable()
export class CouponInteractions {
    constructor(
        private readonly coupons: CouponsService,
        private readonly members: MembersService,
    ) {}

    /** Claims it, or asks which runner or crew it's for when they have several. */
    @Button('coupon/claim/:id')
    async claim(@Context() [interaction]: ButtonContext, @ComponentParam('id') id: string) {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        await this.answer(interaction, async () => {
            const user = await this.user(interaction);
            const { scope, options } = await this.coupons.options(user, id);
            if (options.length <= 1) return lineMessage(voice.couponClaimed((await this.coupons.claim(user, id, pick(scope, options[0]?.id))).got));
            const menu = new StringSelectMenuBuilder()
                .setCustomId(`coupon/pick/${scope}/${id}`)
                .setPlaceholder(scope === 'crew' ? 'Pick a crew' : 'Pick a runner')
                .addOptions(options.slice(0, 25).map((o) => ({ label: o.name.slice(0, 100), value: o.id })));
            return { embeds: [lineEmbed(voice.couponPick(scope === 'crew' ? 'crew' : 'runner'))], components: [new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu)] };
        });
    }

    /** The runner or crew picked from that menu. */
    @StringSelect('coupon/pick/:scope/:id')
    async pick(@Context() [interaction]: StringSelectContext, @ComponentParam('scope') scope: string, @ComponentParam('id') id: string, @SelectedStrings() [picked]: string[]) {
        await interaction.deferUpdate();
        await this.answer(interaction, async () => lineMessage(voice.couponClaimed((await this.coupons.claim(await this.user(interaction), id, pick(scope, picked))).got)));
    }

    private async answer(interaction: ButtonInteraction | StringSelectMenuInteraction, action: () => Promise<Parameters<ButtonInteraction['editReply']>[0] & object>) {
        const reply = await action().catch((err) => lineMessage(explain(err)));
        await interaction.editReply({ components: [], ...(reply as object) });
    }

    private async user(interaction: ButtonInteraction | StringSelectMenuInteraction) {
        const user = await this.members.me(interaction.user.id);
        if (!user || !canLogIn(user)) throw new ForbiddenException('You need a role on the server to claim it.');
        return user;
    }
}

const pick = (scope: string, id: string | undefined) => ({ runnerId: scope === 'player' ? (id ?? null) : null, crewId: scope === 'crew' ? (id ?? null) : null });
