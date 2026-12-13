import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { cardParts, discordText, mentionBeing, mentionLabel, mentionLink, mentionsIn, prose, shownText, storedText } from './mentions';

const rook = mentionLink('Rook', '/runners/1');
const vale = mentionLink('Rook Vale', '/fixers/2');

describe('mentions', () => {
    it('read as names, and go back to what they were picked as', () => {
        const text = `ask ${vale}, not ${rook}.`;
        assert.equal(shownText(text), 'ask @Rook Vale, not @Rook.');
        assert.equal(storedText(shownText(text), mentionsIn(text)), text);
        // A longer word isn't the mention
        assert.equal(storedText('@Rooks and @Rook', mentionsIn(rook)), `@Rooks and ${rook}`);
        assert.equal(storedText('mail a@b.c', new Map()), 'mail a@b.c');
    });

    it("leave markdown's own characters out of their label", () => {
        assert.equal(mentionLabel('The [Big] *One* (2)'), 'The Big One 2');
        assert.equal(mentionLabel('x'.repeat(80)).length, 60);
    });

    it('show as cards on a line of their own', () => {
        assert.deepEqual(cardParts(`the job:\n${rook}\n\nbring ${vale}`), [{ text: 'the job:' }, { label: 'Rook', path: '/runners/1' }, { text: `bring ${vale}` }]);
        assert.deepEqual(cardParts('plain\n\ntext'), [{ text: 'plain\n\ntext' }]);
    });

    it('are being typed from an @ that starts a word', () => {
        assert.deepEqual(mentionBeing('ask @roo'), { start: 4, query: 'roo' });
        assert.deepEqual(mentionBeing('@'), { start: 0, query: '' });
        assert.equal(mentionBeing('a@roo'), null);
        assert.equal(mentionBeing('@roo\nnext'), null);
    });

    it('link to the board in Discord where they fit, and are never cut through', () => {
        assert.equal(discordText(rook, 'https://b.org', 100), '[@Rook](https://b.org/runners/1)');
        assert.equal(discordText(`see ${rook}`, 'https://b.org', 20), 'see @Rook');
        assert.equal(discordText(`see ${rook}`, 'https://b.org', 6), 'see @…');
        assert.equal(discordText('R&amp;D, under &lt;5 &amp;lt;', 'https://b.org', 100), 'R&D, under <5 &lt;');
    });

    it('count as their names towards a limit', () => {
        assert.equal(prose(5).safeParse(rook).success, true);
        assert.equal(prose(4).safeParse(rook).success, false);
    });
});
