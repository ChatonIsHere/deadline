import { emptyDb, prisma } from '../test-db';
import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import { LIVING } from '../shared/downtime';
import { HQ_LISTINGS } from '../shared/hq';
import { bedroomsIn, DEFAULT_TEMPLATES, type PropertyTemplateInput, propertyTemplateInput, roomsFor, spacesIn } from '../shared/properties';
import type { Me } from '../shared/schemas';
import { PropertiesService } from './properties.service';

const person = (id: string, isAdmin = false) => ({ id, name: id, avatar: null, isOwner: false, isAdmin, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false }) as Me;
const admin = person('admin', true);
const a = person('a');

const bedroom = { name: 'Bedroom', count: 1, purposes: ['bedroom'], beds: 1 };
const input = (patch: object = {}): PropertyTemplateInput =>
    propertyTemplateInput.parse({ name: 'Houseboat', takers: 'both', open: false, listed: true, rent: 900, price: null, dtMonth: 14, dtGig: 5, humanity: 0, rooms: [bedroom], parking: [], ...patch });

describe('the default properties', () => {
    it('are all valid, one for every place with rent on the living table and every HQ listing', () => {
        for (const [key, t] of DEFAULT_TEMPLATES) assert.deepEqual(propertyTemplateInput.parse(t), t, key);
        assert.deepEqual([...DEFAULT_TEMPLATES.keys()], [...LIVING.filter((l) => l.rent > 0), ...HQ_LISTINGS].map((p) => p.key));
    });

    it('have the rent, price, bedrooms and parking the board uses now', () => {
        for (const l of LIVING.filter((p) => p.rent > 0)) {
            const t = DEFAULT_TEMPLATES.get(l.key)!;
            assert.deepEqual([t.rent, t.price, bedroomsIn(t.rooms), spacesIn(t.parking)], [l.rent, l.price, l.occupants, l.parking], l.key);
        }
        for (const h of HQ_LISTINGS) {
            const t = DEFAULT_TEMPLATES.get(h.key)!;
            // The Penthouse's helipad is on top of its five spaces
            const helipad = h.key === 'luxury-penthouse' ? 1 : 0;
            assert.deepEqual([t.rent, t.price, bedroomsIn(t.rooms), spacesIn(t.parking), t.open], [h.rent, h.price, h.beds, h.parking! + helipad, !!h.open], h.key);
        }
    });

    it('leaves places with no bedrooms to crews', () => {
        const none = [...DEFAULT_TEMPLATES].filter(([, t]) => !bedroomsIn(t.rooms));
        assert.deepEqual(none.map(([key]) => key), ['industrial-unit', 'abandoned-motel', 'abandoned-factory']);
        assert.ok(none.every(([, t]) => t.takers === 'crews'));
        assert.throws(() => input({ rooms: [] }), /Only crews can take a place with no bedrooms/);
        assert.equal(input({ rooms: [], takers: 'crews' }).takers, 'crews');
    });

    it("has one room for the Penthouse's medbay and workshop", () => {
        const { rooms } = DEFAULT_TEMPLATES.get('luxury-penthouse')!;
        assert.deepEqual([roomsFor(rooms, 'medbay').map((r) => r.name), roomsFor(rooms, 'workshop').map((r) => r.name)], [['Medbay/workshop'], ['Medbay/workshop']]);
    });
});

describe('PropertiesService', () => {
    let properties: PropertiesService;

    beforeEach(async () => {
        await emptyDb();
        properties = new PropertiesService(prisma);
    });

    after(() => prisma.$disconnect());

    it("adds the board's own once, and leaves them as admins changed them", async () => {
        await properties.addDefaults();
        const [cube] = await properties.list(admin);
        assert.deepEqual([cube.name, cube.builtIn, cube.changed], ['Cube hotel room', true, false]);
        const { id, builtIn: _b, changed: _c, ...fields } = cube;
        assert.equal((await properties.update(admin, id, { ...fields, rent: 600, listed: false })).changed, true);
        await properties.addDefaults();
        const all = await properties.list(admin);
        assert.deepEqual([all.length, all[0].rent, all.filter((t) => t.changed).length], [DEFAULT_TEMPLATES.size, 600, 1]);
        // Back as it came, still unlisted; and never deleted
        const back = await properties.reset(admin, id);
        assert.deepEqual([back.rent, back.changed, back.listed], [500, false, false]);
        await assert.rejects(properties.remove(admin, id), /can't be deleted/);
    });

    it('is for admins to make, change, order and delete', async () => {
        await assert.rejects(properties.list(a), /Forbidden/);
        await assert.rejects(properties.create(a, input()), /Forbidden/);
        const boat = await properties.create(admin, input());
        const barge = await properties.create(admin, input({ name: 'Barge', rent: null, price: 40_000 }));
        await properties.reorder(admin, [barge.id, boat.id]);
        assert.deepEqual((await properties.list(admin)).map((t) => t.name), ['Barge', 'Houseboat']);
        await assert.rejects(properties.update(a, boat.id, input()), /Forbidden/);
        await assert.rejects(properties.reset(admin, boat.id), /Only the board's own/);
        await assert.rejects(properties.remove(a, boat.id), /Forbidden/);
        await properties.remove(admin, boat.id);
        assert.deepEqual((await properties.list(admin)).map((t) => t.name), ['Barge']);
    });

    it('wants a cost, and beds in bedrooms alone', () => {
        assert.throws(() => input({ rent: null }), /a rent, a price or both/);
        assert.throws(() => input({ rooms: [{ ...bedroom, beds: 0 }] }), /A bedroom sleeps at least one/);
        assert.throws(() => input({ rooms: [bedroom, { name: 'Kitchen', count: 1, purposes: ['kitchen'], beds: 1 }] }), /A bedroom sleeps at least one/);
    });
});
