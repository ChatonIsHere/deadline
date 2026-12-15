import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ALL_ENTRIES, type Entry, findEntry } from '../shared/compendium';
import { compendiumCard, discordRef, entryKey, findEntries, pickEntry, suggestionName } from './compendium-card';

const BOARD = 'https://board';
const total = (card: ReturnType<typeof compendiumCard>) => {
    const e = card.embeds[0].data;
    return (e.title?.length ?? 0) + (e.description?.length ?? 0) + (e.author?.name.length ?? 0) + (e.footer?.text.length ?? 0) + (e.fields ?? []).reduce((n, f) => n + f.name.length + f.value.length, 0);
};

describe('findEntries', () => {
    it('lists nothing under three letters', () => {
        assert.deepEqual(findEntries(ALL_ENTRIES, 'he'), []);
    });

    it('puts the name that starts with it first', () => {
        const [first] = findEntries(ALL_ENTRIES, 'heavy pistol');
        assert.equal(first.name.toLowerCase(), 'heavy pistol');
    });

    it('finds a word inside a name', () => {
        assert.ok(findEntries(ALL_ENTRIES, 'monowire').some((e) => /monowire/i.test(e.name)));
    });

    it('gives Discord no more than 25', () => {
        assert.equal(findEntries(ALL_ENTRIES, 'the').length, 25);
    });
});

describe('pickEntry', () => {
    it('takes a suggestion by its kind and id', () => {
        const e = ALL_ENTRIES[10];
        assert.equal(pickEntry(ALL_ENTRIES, entryKey(e)), e);
    });

    it('takes a name typed and sent without picking', () => {
        assert.equal(pickEntry(ALL_ENTRIES, 'Heavy Pistol')?.name, 'Heavy Pistol');
    });

    it('finds nothing for nonsense', () => {
        assert.equal(pickEntry(ALL_ENTRIES, 'zzqxj'), undefined);
    });
});

describe('suggestionName', () => {
    it('fits in Discord’s 100 characters', () => {
        assert.ok(ALL_ENTRIES.every((e) => suggestionName(e).length <= 100 && entryKey(e).length <= 100));
    });
});

describe('discordRef', () => {
    it('links the site, keeps rolls and bold, and drops tag markup', () => {
        assert.equal(discordRef('**Hit** for `3d6`, see [Autofire](/reference/combat#autofire). {warn|Exotic}', BOARD), '**Hit** for `3d6`, see [Autofire](https://board/reference/combat#autofire). Exotic');
    });
});

describe('compendiumCard', () => {
    it('shows a weapon’s facts, cost, source and a link to it', () => {
        const pistol = findEntry('weapons', 'heavy-pistol')!;
        const card = compendiumCard(pistol, BOARD, 'attachment://a.webp');
        const embed = card.embeds[0].data;
        assert.equal(embed.title, pistol.name);
        assert.equal(embed.url, 'https://board/compendium/weapons/heavy-pistol');
        assert.ok(embed.fields?.some((f) => f.name === 'DMG'));
        assert.ok(embed.fields?.some((f) => f.name === 'Cost'));
        assert.match(embed.footer!.text, /Core Rulebook/);
        assert.deepEqual(embed.image, { url: 'attachment://a.webp' });
    });

    it('puts an NPC’s picture beside the text, with their STATs', () => {
        const npc = ALL_ENTRIES.find((e) => e.kind === 'npcs')!;
        const embed = compendiumCard(npc, BOARD, 'attachment://a.webp').embeds[0].data;
        assert.deepEqual(embed.thumbnail, { url: 'attachment://a.webp' });
        assert.equal(embed.image, undefined);
        assert.ok(embed.fields?.some((f) => f.name === 'STATs'));
    });

    it('says who made a player’s entry', () => {
        const made = { ...findEntry('gear', ALL_ENTRIES.find((e) => e.kind === 'gear')!.id)!, sources: [{ book: 'homebrew' }] } as Entry;
        assert.match(compendiumCard(made, BOARD, null, 'Sho').embeds[0].data.footer!.text, /by Sho$/);
    });

    it('fits every entry within Discord’s limits', () => {
        for (const e of ALL_ENTRIES) {
            const card = compendiumCard(e, BOARD, null);
            const embed = card.embeds[0].data;
            assert.ok(total(card) <= 6000, `${entryKey(e)} is ${total(card)} long`);
            assert.ok((embed.fields?.length ?? 0) <= 25, entryKey(e));
            assert.ok((embed.fields ?? []).every((f) => f.value.length > 0 && f.value.length <= 1024 && f.name.length <= 256), entryKey(e));
            assert.ok((embed.description?.length ?? 0) <= 4096, entryKey(e));
        }
    });
});

describe('compendiumCard parts', () => {
    it('shows a part once, in full', () => {
        const net = ALL_ENTRIES.find((e) => e.kind === 'net-architectures')!;
        const names = compendiumCard(net, BOARD, null).embeds[0].data.fields!.map((f) => f.name);
        assert.equal(names.filter((n) => n === 'Floors').length, 1);
    });
});
