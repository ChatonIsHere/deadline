import { BadRequestException, HttpException, HttpStatus, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { PrefsService } from '../auth/prefs.service';
import { config } from '../config';
import { Window } from '../limits';
import { type DiceAccount, type DiceStatus, type QuinnRoll, quinnExpression } from '../shared/dice';
import { SettingsService } from '../settings/settings.service';

/** How long Dox Box gets to answer */
const TIMEOUT_MS = 8000;
/** Rolls a minute, per player: plenty for a table, and Dox Box sees one address for the whole board */
const ROLLS_PER_MINUTE = 10;
const rolls = new Window(60_000);

export const QUINN_DOWN = "Quinn couldn't roll just now: roll yourself and record it.";

/** A roll as Dox Box's dice service gives it */
interface DoxRoll {
    total: number;
    result: string;
    rolls?: { rolls?: { value: number }[] }[];
    discord?: { status?: string };
}

/** Rolls for a player through Quinn. What DowntimeService needs, so its tests can pass their own. */
export interface DiceRoller {
    roll(userId: string, dice: string, description: string): Promise<QuinnRoll>;
}

/**
 * Roll with Quinn: for players who switch it on, the board rolls through Quinn, the Dox Box dice
 * bot, instead of telling them what to roll. Server to server with the secret Dox Box gave the
 * board (DOXBOX_DEADLINE_SECRET); Dox Box only rolls for someone who has accepted its terms and
 * whose switch the board has told it about, and files the roll under the board's campaign, posted
 * to its Quinn channels, when they're a member. Without the secret it's all hidden.
 */
@Injectable()
export class QuinnService implements DiceRoller {
    private readonly logger = new Logger(QuinnService.name);

    constructor(
        private readonly settings: SettingsService,
        private readonly prefs: PrefsService,
    ) {}

    /** The board has the Dox Box secret */
    available(): boolean {
        return !!config.DOXBOX_DEADLINE_SECRET;
    }

    async status(userId: string): Promise<DiceStatus> {
        const available = this.available();
        return { available, on: available && (await this.prefs.quinnDice(userId)) };
    }

    /** Whether they rolled with Quinn: switched on, on a board that has it */
    async isOn(userId: string): Promise<boolean> {
        return (await this.status(userId)).on;
    }

    /** Their Dox Box side, for the Me page: an account, the terms, the switch and the campaign. */
    async account(userId: string): Promise<DiceAccount> {
        const campaignId = this.settings.quinnCampaignId();
        const q = new URLSearchParams({ discordId: userId, ...(campaignId && { campaignId }) });
        const status = await this.call<Omit<DiceAccount, 'campaign'>>('GET', `/status?${q}`);
        return { ...status, campaign: !!campaignId };
    }

    /** Roll with Quinn on (Dox Box first: it needs their account and the terms) or off. */
    async switch(userId: string, on: boolean): Promise<DiceStatus> {
        if (!this.available()) throw new BadRequestException("Roll with Quinn isn't set up on this board.");
        if (on) await this.call('PUT', '/link', { discordId: userId, on });
        else {
            // Off here whatever Dox Box says: the board stops asking either way
            await this.call('PUT', '/link', { discordId: userId, on }).catch((err: Error) => this.logger.warn(`Couldn't tell Dox Box Roll with Quinn is off for a player: ${err.message}`));
        }
        await this.prefs.setQuinnDice(userId, on);
        return { available: true, on };
    }

    /** Quinn rolls `dice` ("2d6", "1d6/2", "best of 2d6") for them, described for the campaign channel. */
    async roll(userId: string, dice: string, description: string): Promise<QuinnRoll> {
        if (!(await this.isOn(userId))) throw new BadRequestException('Roll with Quinn is off: switch it on on the Me page.');
        if (rolls.hit(userId) >= ROLLS_PER_MINUTE) throw new HttpException('slow down: too many rolls in a minute. try again shortly.', HttpStatus.TOO_MANY_REQUESTS);
        const campaignId = this.settings.quinnCampaignId();
        const r = await this.call<DoxRoll>('POST', '/roll', { discordId: userId, expression: quinnExpression(dice), description: description.slice(0, 200), ...(campaignId && { campaignId }) });
        return { dice, total: r.total, result: r.result, faces: (r.rolls ?? []).flatMap((g) => (g.rolls ?? []).map((d) => d.value)), posted: r.discord?.status === 'POSTED' };
    }

    /** A Dox Box campaign's name and its channels with notifications on, for the admin who links it. */
    async campaign(campaignId: string): Promise<{ name: string; channels: number }> {
        return this.call('GET', `/campaigns/${encodeURIComponent(campaignId)}`);
    }

    private async call<T>(method: 'GET' | 'PUT' | 'POST', path: string, body?: unknown): Promise<T> {
        const secret = config.DOXBOX_DEADLINE_SECRET;
        if (!secret) throw new BadRequestException("Roll with Quinn isn't set up on this board.");
        const res = await fetch(`${config.DOXBOX_API_URL}/internal/deadline${path}`, {
            method,
            headers: { 'X-Internal-Secret': secret, ...(body !== undefined && { 'Content-Type': 'application/json' }) },
            body: body === undefined ? undefined : JSON.stringify(body),
            signal: AbortSignal.timeout(TIMEOUT_MS),
        }).catch((err: Error) => {
            this.logger.warn(`Dox Box unreachable: ${err.message}`);
            return null;
        });
        if (res?.ok) return (await res.json()) as T;
        if (res) this.logger.warn(`Dox Box said ${res.status} for ${method} ${path.split('?')[0].replace(/[0-9a-f-]{36}/, ':id')}`);
        switch (res?.status) {
            case 451:
                throw new BadRequestException('Accept the Dox Box terms first (on the Me page), then try again.');
            case 403:
                throw new BadRequestException('Dox Box has Roll with Quinn switched off for you. Switch it on again on the Me page.');
            case 404:
                throw new BadRequestException('Dox Box has no campaign with that ID.');
            case 400:
                throw new BadRequestException("Quinn couldn't read those dice.");
            default:
                throw new ServiceUnavailableException(QUINN_DOWN);
        }
    }
}
