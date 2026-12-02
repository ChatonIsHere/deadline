import { Injectable, Logger } from '@nestjs/common';
import type { APIEmbed } from 'discord.js';
import { config } from '../config';
import { GigsService } from '../gigs/gigs.service';
import { RunnersService } from '../runners/runners.service';
import { framedFile } from '../shared/images';
import { isUnposted } from '../shared/permissions';
import type { ChatCardRef, Me } from '../shared/schemas';
import { StorageService } from '../storage/storage.service';
import { gigCard, runnerCard } from './cards';
import { EmojiService } from './emoji.service';

/** Looks at cards as anyone on the server would: nothing private, no unposted gigs. */
const PUBLIC: Me = { id: '', name: '', avatar: null, isOwner: false, isAdmin: false, isFixer: false, isEdgerunner: false, timezone: null, needsSetup: false };

/**
 * The /gig, /runner and /fixer cards as plain embeds, for cards attached to chat messages. Built
 * when the message is posted or edited, from what the gig or runner is now. The webhook can't
 * send buttons, so the card's title links to its page.
 */
@Injectable()
export class CardEmbeds {
    private readonly logger = new Logger(CardEmbeds.name);

    constructor(
        private readonly gigs: GigsService,
        private readonly runners: RunnersService,
        private readonly emoji: EmojiService,
        private readonly storage: StorageService,
    ) {}

    async embeds(cards: ChatCardRef[]): Promise<APIEmbed[]> {
        const out: APIEmbed[] = [];
        for (const card of cards) {
            const embed = await this.embed(card).catch((err) => {
                this.logger.warn(`No card for ${card.kind} ${card.id}: ${err}`);
                return null;
            });
            if (embed) out.push(embed);
        }
        return out;
    }

    private async embed(card: ChatCardRef): Promise<APIEmbed | null> {
        if (card.kind === 'gig') {
            const gig = await this.gigs.view(card.id);
            if (isUnposted(gig.status)) return null;
            return gigCard(gig, this.emoji.get, config.PUBLIC_URL, this.picture(gig.imageId)).embeds[0].toJSON();
        }
        const runner = await this.runners.get(PUBLIC, card.id);
        return runnerCard(runner, card.kind, this.emoji.get, config.PUBLIC_URL, this.picture(runner.imageId)).embeds[0].toJSON();
    }

    private picture(imageId: string | null) {
        return imageId ? this.storage.url(framedFile(imageId)) : null;
    }
}
