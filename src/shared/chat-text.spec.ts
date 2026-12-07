import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { boardLinks, decodeText, encodeText, mentionedIds, mentionToken, oocText, stickerUrl, STICKER_FORMAT } from './chat-text';

const ROOK = '11111111-1111-4111-8111-111111111111';
const HANDS = '22222222-2222-4222-8222-222222222222';
const MR = '33333333-3333-4333-8333-333333333333';
const members = [
    { id: ROOK, handle: 'Rook' },
    { id: HANDS, handle: 'Mr Hands' },
    { id: MR, handle: 'Mr' },
];
const skull = { id: '123456789012345678', name: 'skull', animated: false };
const party = { id: '223456789012345678', name: 'party', animated: true };

describe('encodeText', () => {
    it('turns "@Handle" into a mention, the longest handle first, in any case', () => {
        assert.equal(encodeText('@mr hands, meet @Mr and @rook.', members), `${mentionToken(HANDS)}, meet ${mentionToken(MR)} and ${mentionToken(ROOK)}.`);
    });

    it('turns "@handle" into a mention too', () => {
        assert.equal(encodeText('ask @mr-hands or @rook', [{ id: HANDS, handle: 'Mr Hands', slug: 'mr-hands' }, { id: ROOK, handle: 'Rook', slug: 'rk' }]), `ask ${mentionToken(HANDS)} or ${mentionToken(ROOK)}`);
        assert.equal(encodeText('@rk-2 is someone else', [{ id: ROOK, handle: 'Rook', slug: 'rk' }]), '@rk-2 is someone else');
    });

    it('leaves longer words and email addresses alone', () => {
        assert.equal(encodeText('@Rookie mail me at x@Rook', members), '@Rookie mail me at x@Rook');
    });

    it("turns the server's emoji in, and leaves the rest", () => {
        assert.equal(encodeText(':skull: :PARTY: :nope: at 5:30', [], [skull, party]), `<:skull:${skull.id}> <a:party:${party.id}> :nope: at 5:30`);
        // Already written out
        assert.equal(encodeText(`<:skull:${skull.id}>`, [], [skull]), `<:skull:${skull.id}>`);
    });

    it('comes back as it was typed', () => {
        const stored = encodeText('@Mr Hands :skull:', members, [skull]);
        assert.deepEqual(mentionedIds(stored), [HANDS]);
        assert.equal(decodeText(stored, (id) => members.find((m) => m.id === id)?.handle), '@Mr Hands :skull:');
        assert.equal(decodeText(mentionToken(ROOK), () => undefined), '@someone');
    });
});

describe('boardLinks', () => {
    const base = 'https://deadline.example';
    it("finds runners', fixers', crews' and gigs' pages, once each and only a few", () => {
        const body = `${base}/runners/rook and ${base}/gigs/9c1e0b7a-the-job. also ${base}/runners/rook, ${base}/crews/moxes ${base}/fixers/mr-hands`;
        assert.deepEqual(boardLinks(body, base), ['/runners/rook', '/gigs/9c1e0b7a-the-job', '/crews/moxes']);
    });

    it('skips pages under them, other pages and other sites', () => {
        assert.deepEqual(boardLinks(`${base}/runners/rook/edit ${base}/gigs https://elsewhere.example/runners/rook`, base), []);
    });
});

describe('stickerUrl', () => {
    it('has none for Lottie stickers', () => {
        assert.equal(stickerUrl({ id: '1', format: STICKER_FORMAT.lottie }), null);
        assert.match(stickerUrl({ id: '1', format: STICKER_FORMAT.gif })!, /1\.gif/);
    });
});

describe('oocText', () => {
    it('takes "((like this))" and "/ooc like this" as out of character, and anything else as in character', () => {
        assert.equal(oocText('((brb))'), 'brb');
        assert.equal(oocText('  (( back in 5 ))  '), 'back in 5');
        assert.equal(oocText('/ooc who has the dice?'), 'who has the dice?');
        assert.equal(oocText('/OOC\nline two'), 'line two');
        assert.equal(oocText('(( one )) and (( two ))'), null);
        assert.equal(oocText('/oocish'), null);
        assert.equal(oocText('meet me (at the bar)'), null);
    });
});
