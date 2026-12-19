import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import { BankService } from '../bank/bank.service';
import type { NotifyService } from '../discord/notify.service';
import type { LiveService } from '../live/live.service';
import type { Me } from '../shared/schemas';
import { emptyDb, prisma } from '../test-db';
import { AddictionsService } from './addictions.service';

const person = (id: string) => ({ id, name: id, avatar: null, isOwner: false, isAdmin: false, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false }) as Me;
const [a, b] = [person('a'), person('b')];
const notify = { send: async (_k: string, users: string[]) => users } as unknown as NotifyService;

describe('AddictionsService', () => {
    beforeEach(() => emptyDb());
    after(() => prisma.$disconnect());

    it("fills in a book drug's secondary effect, and keeps a cure a year for the saves that auto-fail", async () => {
        const addictions = new AddictionsService(prisma, new BankService(prisma, { toUsers: () => {} } as unknown as LiveService, notify));
        const r = await prisma.runner.create({ data: { ownerId: 'a', handle: 'Lacey', slug: 'lacey', role: 'Solo' } });
        await assert.rejects(addictions.list(b, r.id), /Forbidden/);
        let list = await addictions.add(a, r.id, { entry: 'drugs/black-lace', name: 'Black Lace' });
        assert.match(list[0].effect, /REF −2/);
        list = await addictions.cure(a, r.id, list[0].id, { how: 'paid' });
        assert.ok(list[0].autoFailUntil! > Date.now() + 364 * 86_400_000);
        await assert.rejects(addictions.cure(a, r.id, list[0].id, {}), /cured already/);
        assert.equal((await addictions.list(a, r.id, Date.now() + 366 * 86_400_000)).length, 0);
    });
});
