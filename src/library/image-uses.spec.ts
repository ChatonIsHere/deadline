import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Prisma } from '@prisma/client';
import { IMAGE_USES } from './image-uses';

describe('IMAGE_USES', () => {
    it('lists everything in the schema that has a picture, or cleanup would delete one in use', () => {
        const uses = Prisma.dmmf.datamodel.models.find((m) => m.name === 'Image')!.fields.filter((f) => f.kind === 'object' && f.isList);
        assert.ok(uses.length > 0);
        assert.deepEqual(Object.keys(IMAGE_USES).sort(), uses.map((f) => f.name).sort());
    });
});
