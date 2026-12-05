import { Injectable, Logger } from '@nestjs/common';
import type { APIEmbed } from 'discord.js';
import { config } from '../config';
import { GigsService } from '../gigs/gigs.service';
import { LinkPreviewService } from '../link-preview/link-preview.service';
import { RunnersService } from '../runners/runners.service';
import { framedFile } from '../shared/images';
import { isUnposted } from '../shared/permissions';
import { cardPath, type ChatCardRef, type Me } from '../shared/schemas';
import { StorageService } from '../storage/storage.service';
import { gigCard } from './cards';
import { SITE } from './colours';
import { EmojiService } from './emoji.service';

/** Looks at cards as anyone on the server would: nothing private, no unposted gigs. */
const PUBLIC: Me = { id: '', name: '', avatar: null, isOwner: false, isAdmin: false, isFixer: false, isEdgerunner: false, timezone: null, needsSetup: false };

/**
 * Cards attached to chat messages, as plain embeds. Built when the message is posted or edited,
 * from what the gig or runner is now. A gig gets its /gig card; a runner or fixer gets what the
 * web's card in the message shows (its picture, name and a line or two), not the whole profile.
 * The webhook can't send buttons, and an embed can't be clicked as a whole, so the title links
 * to the page.
 */
@Injectable()
export class CardEmbeds {
    private readonly logger = new Logger(CardEmbeds.name);

    constructor(
        private readonly gigs: GigsService,
        private readonly runners: RunnersService,
        private readonly emoji: EmojiService,
        private readonly storage: StorageService,
        private readonly previews: LinkPreviewService,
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
        if (card.kind === 'news') {
            const shown = await this.previews.card(cardPath(card));
            if (!shown) return null;
            return {
                color: SITE.red,
                author: { name: '// NIGHT CITY TODAY' },
                title: shown.title,
                url: `${config.PUBLIC_URL}${cardPath(card)}`,
                description: shown.description.split('\n').slice(1).join('\n') || undefined,
                ...(shown.image ? { image: { url: shown.image } } : {}),
            };
        }
        const runner = await this.runners.get(PUBLIC, card.id);
        const shown = await this.previews.card(cardPath(card));
        if (!shown) return null;
        const fixer = card.kind === 'fixer' && runner.isFixer;
        return {
            color: runner.status === 'dead' ? SITE.red : runner.status === 'retired' ? SITE.grey : fixer ? SITE.cyan : SITE.yellow,
            author: { name: `// ${fixer ? 'FIXER' : 'RUNNER'}` },
            title: shown.title,
            url: fixer ? `${config.PUBLIC_URL}/fixers/${runner.fixerSlug}` : `${config.PUBLIC_URL}/runners/${runner.slug}`,
            description: shown.description || undefined,
            ...(shown.image ? { thumbnail: { url: shown.image } } : {}),
        };
    }

    private picture(imageId: string | null) {
        return imageId ? this.storage.url(framedFile(imageId)) : null;
    }
}
