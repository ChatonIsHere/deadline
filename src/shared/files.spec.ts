import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { cleanFields, copyName, FILE_KEYS, FILE_TYPES, fileName, fileNodes, hasOnboardAgent, holdsPicture, MAX_FILE_LINE, MAX_FILE_NAME, sideOf } from './files';
import { blankDesign } from './net';

describe('crew files', () => {
    it("every kind has its own extension, and no two fields share a key", () => {
        assert.equal(new Set(FILE_KEYS.map((k) => FILE_TYPES[k].ext)).size, FILE_KEYS.length);
        for (const k of FILE_KEYS) assert.equal(new Set(FILE_TYPES[k].fields.map((f) => f.key)).size, FILE_TYPES[k].fields.length, k);
    });

    it('names files with their extension, folders without', () => {
        assert.equal(fileName({ name: 'payroll', type: 'credentials' }), 'payroll.key');
        assert.equal(fileName({ name: 'Arasaka', type: 'folder' }), 'Arasaka');
    });

    it('names a copy so it still fits', () => {
        assert.equal(copyName('plan'), 'plan copy');
        assert.equal(copyName('x'.repeat(MAX_FILE_NAME)).length, MAX_FILE_NAME);
    });

    it("keeps a kind's own fields, trimmed, and nothing else", () => {
        assert.deepEqual(cleanFields('memo', { text: ' hi ', junk: 'x' }), { text: 'hi' });
        assert.deepEqual(cleanFields('credentials', { opens: '', login: 'm.okafor' }), { login: 'm.okafor' });
        assert.throws(() => cleanFields('credentials', { login: 'x'.repeat(MAX_FILE_LINE + 1) }), /Login: 200 characters at most/);
    });

    it('holds the thing itself or a description, not both', () => {
        assert.deepEqual(cleanFields('recording', { who: 'Dex', text: 'hello', description: '' }), { who: 'Dex', text: 'hello' });
        assert.deepEqual(cleanFields('recording', { who: 'Dex', text: 'hello', description: 'a call' }), { who: 'Dex', description: 'a call' });
        assert.deepEqual([sideOf('document', {}), sideOf('document', { description: 'x' }), sideOf('memo', {})], ['content', 'description', null]);
        // A blueprint's picture goes, its notes stay
        assert.deepEqual([holdsPicture('blueprint', { text: 'notes' }), holdsPicture('blueprint', { description: 'x' }), holdsPicture('contact', {}), holdsPicture('memo', {})], [true, false, true, false]);
        assert.deepEqual(cleanFields('blueprint', { text: 'two guards', description: 'a vault' }), { text: 'two guards', description: 'a vault' });
    });

    it('knows a Communications Center as it can be written', () => {
        assert.deepEqual([['Communications Center'], ['Communications Center (Scrambled)'], ['communication centre'], ['Onboard Machine Gun'], []].map(hasOnboardAgent), [true, true, true, false, false]);
    });

    it("finds a design's File nodes, by name or by floor", () => {
        const design = blankDesign(false);
        design.branches[0].floors[0].items = [{ id: 'n1', kind: 'node', name: 'Doors', dv: 6 }, { id: 'f1', kind: 'file', name: 'Loot', dv: 8 }];
        design.branches[0].floors[2].items = [{ id: 'f2', kind: 'file', name: '', dv: 10 }];
        assert.deepEqual(fileNodes(design), [
            { nodeId: 'f1', name: 'Loot', floor: 1, dv: 8 },
            { nodeId: 'f2', name: 'File, floor 3', floor: 3, dv: 10 },
        ]);
    });
});
