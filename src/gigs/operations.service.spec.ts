import { emptyDb, prisma } from '../test-db';
import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import { PrefsService } from '../auth/prefs.service';
import { BankService } from '../bank/bank.service';
import { gigMessage } from '../discord/gig-embed';
import type { GigPostService, Note } from '../discord/gig-post.service';
import type { MembersService } from '../discord/members.service';
import { NotifyService } from '../discord/notify.service';
import type { LibraryService } from '../library/library.service';
import { DowntimeService } from '../runners/downtime.service';
import type { SettingsService } from '../settings/settings.service';
import { type GigInput, type GigView, type Me, payRange, type TeamInput } from '../shared/schemas';
import { DebriefService, type Payout } from './debrief.service';
import { GigsService } from './gigs.service';
import { OperationsService } from './operations.service';

const person = (id: string, roles: Partial<Me> = {}): Me => ({ id, name: id, avatar: null, isOwner: false, isAdmin: false, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false, ...roles });
const admin = person('admin', { isAdmin: true, isEdgerunner: false });
const people = [admin, person('fixer', { isFixer: true }), person('a'), person('b'), person('c')];
const [, fixer, a, b, c] = people;
const members = {
    me: async (id: string) => people.find((p) => p.id === id) ?? null,
    member: (id: string) => ({ id, name: id, avatar: null }),
    isEdgerunner: () => true,
    isFixerRunner: (r: { role: string }) => r.role === 'Fixer',
    admins: () => ['admin'],
    dm: async () => [],
} as unknown as MembersService;

let maxSignups = 0;
let threads: string[] = [];
let notes: string[] = [];
let payouts: Payout[] = [];
let asked: string[] = [];
let reminded: [string, string][] = [];
const posts = {
    sync: async (gig: GigView, _post: unknown, note?: Note) => {
        threads.push(gig.name);
        if (typeof note === 'function') for (const m of note(gig, () => '')) notes.push(m.embeds.map((e) => `${e.title} ${e.description}`).join());
        else if (note) notes.push(note.text);
        return { threadId: `thread-${gig.id}`, overflowIds: [] };
    },
    syncFollowers: async () => {},
    newGigMessage: async () => ({}),
    askToConfirm: async (gig: GigView, thread: string, ids: string[]) => asked.push(...ids.map((u) => `${gig.name} ${thread} ${u}`)),
    remind: async (gig: GigView, thread: string) => reminded.push([gig.name, thread]),
    notifyDropped: async () => {},
    sendPayouts: async (_gig: unknown, list: Payout[]) => payouts.push(...list),
} as unknown as GigPostService;
const settings = { get: () => ({ guildId: '1', reminderHours: 8, confirmHours: 48, maxSignups }) } as unknown as SettingsService;
const library = { exists: async () => true, pick: async () => null, refreshUsage: async () => {} } as unknown as LibraryService;
const settle = () => new Promise((resolve) => setTimeout(resolve, 80));
const H = 3_600_000;

const gigInput = (patch: Partial<GigInput> = {}): GigInput => ({
    name: 'Arasaka',
    fixerName: 'Rogue',
    fixerRunnerId: null,
    location: 'Watson',
    type: null,
    brief: 'Get in.',
    primaryObjective: ['Take the tower'],
    pay: 1000,
    splitPay: false,
    imageId: null,
    objectives: [{ text: 'No alarms', bonus: 100, each: false, hidden: false }],
    slots: [{ crewId: null, count: 2 }],
    ...patch,
});
const teamInput = (patch: Partial<TeamInput> = {}): TeamInput => ({ name: 'Bravo', brief: 'Roof.', pay: 200, objectives: [], slots: [{ crewId: null, count: 1 }], ...patch });
const rules = { conditions: [], minIp: null, needRoles: [], inviteOnly: false, allBonus: null, hideDebriefs: false };
const nothing = { summary: null, eb: null, ip: null, text: null, runners: [], crews: [] };
const end = { summary: 'All done.', eb: 1000, ip: null, text: null, teamIds: [] as string[], fixerCut: null };

describe('Operations', () => {
    let gigs: GigsService;
    let debrief: DebriefService;
    let ops: OperationsService;
    let bank: BankService;
    let ids: Record<string, string>;

    const runner = async (ownerId: string, handle: string, data: object = {}) => {
        ids[handle] = (await prisma.runner.create({ data: { ownerId, handle, slug: handle.toLowerCase(), role: 'Solo', ...data } })).id;
        return ids[handle];
    };
    const balance = async (handle: string) => (await prisma.bankEntry.aggregate({ where: { account: { holders: { some: { runnerId: ids[handle] } } } }, _sum: { amount: true } }))._sum.amount ?? 0;
    /** An Operation with Alpha (two slots) and Bravo (one), posted. */
    const operation = async (patch: Partial<GigInput> = {}) => {
        const gig = await gigs.create(admin, gigInput(patch));
        await ops.upgrade(admin, gig.id);
        const view = await ops.addTeam(admin, gig.id, teamInput());
        const [alpha, bravo] = view.operation!.teams;
        return { id: gig.id, alpha: alpha.id, bravo: bravo.id };
    };

    beforeEach(async () => {
        await settle();
        await emptyDb();
        const prefs = new PrefsService(prisma);
        const notify = new NotifyService(prefs, members, prisma);
        bank = new BankService(prisma, { toUsers: () => {} } as never, notify);
        gigs = new GigsService(prisma, members, posts, settings, library, prefs, notify);
        debrief = new DebriefService(prisma, gigs, posts, notify, new DowntimeService(prisma, notify, { get: () => '' } as never, {} as never, bank), { get: () => '' } as never, bank);
        ops = new OperationsService(prisma, gigs, debrief, posts, library, bank);
        ids = {};
        for (const p of ['a', 'b', 'c']) {
            await runner(p, p.toUpperCase());
            await bank.open(admin, { runnerId: ids[p.toUpperCase()], name: 'Main', opening: 0 });
        }
        await settle();
        maxSignups = 0;
        [threads, notes, payouts, asked, reminded] = [[], [], [], [], []];
    });
    after(async () => {
        await settle();
        await prisma.$disconnect();
    });

    it('turns a gig into one, with everyone on it, its session and objectives as the first team, and back', async () => {
        const gig = await gigs.create(admin, gigInput());
        await gigs.join('a', gig.id);
        const at = Date.now() + 50 * H;
        await gigs.setSession(admin, gig.id, at);
        const up = await ops.upgrade(admin, gig.id);
        const [alpha] = up.operation!.teams;
        assert.equal(up.operation!.teams.length, 1);
        assert.equal(alpha.name, 'Arasaka: Alpha');
        assert.deepEqual([alpha.slots.length, alpha.slots.filter((s) => s.runner).length, alpha.objectives.length, alpha.sessionAt], [2, 1, 1, at]);
        assert.deepEqual([up.sessionAt, up.objectives.length, up.slots.length], [null, 0, 2]);
        assert.equal(await prisma.gigSlot.count({ where: { gigId: gig.id } }), 0);
        await assert.rejects(ops.upgrade(admin, gig.id), /already/);

        await ops.updateTeam(admin, alpha.id, teamInput({ name: 'Alpha', brief: 'The roof.', pay: 50, objectives: [], slots: [{ crewId: null, count: 2 }] }));
        const down = await ops.downgrade(admin, gig.id);
        assert.equal(down.operation, null);
        assert.deepEqual([down.pay, down.sessionAt, down.slots.length, down.brief], [1050, at, 2, 'Get in.\n\nThe roof.']);
        assert.equal(await prisma.gig.count(), 1);
    });

    it('only goes back with one team, and nothing that would be lost', async () => {
        const { id, bravo } = await operation();
        await assert.rejects(ops.downgrade(admin, id), /one team/);
        await ops.removeTeam(admin, bravo);
        await ops.addIntel(admin, id, { title: 'Map', text: '', imageId: null, teamId: null });
        await assert.rejects(ops.downgrade(admin, id), /intel/);
    });

    it('lists the Operation once, never its teams by themselves', async () => {
        const { id } = await operation();
        assert.deepEqual((await gigs.list(a)).map((g) => g.id), [id]);
        assert.deepEqual((await gigs.live()).map((g) => g.id), [id]);
        assert.equal(await gigs.countOpen(), 1);
    });

    it('lets players pick a team: one of their runners on each, and no runner on two', async () => {
        const { id, alpha, bravo } = await operation();
        await assert.rejects(gigs.join('a', id), /which team/);
        await gigs.join('a', alpha);
        await assert.rejects(gigs.join('a', bravo), /another team/);
        await assert.rejects(gigs.assign(admin, bravo, ids.A), /another team/);
        await runner('a', 'A2');
        await assert.rejects(gigs.join('a', alpha, ids.A2), /already/);
        await gigs.join('a', bravo, ids.A2);
        // Bravo's one slot has gone: its own reserves
        await gigs.join('b', bravo);
        const view = await gigs.view(id, a);
        assert.equal(view.operation!.teams[1].reserves[0].handle, 'B');
        assert.equal(view.slots.filter((s) => s.runner).length, 2);
    });

    it('counts as one live gig', async () => {
        maxSignups = 1;
        const { alpha, bravo } = await operation();
        await gigs.join('a', alpha);
        await runner('a', 'A2');
        await gigs.join('a', bravo, ids.A2);
        assert.deepEqual(await gigs.mySignups('a'), { used: 1, max: 1 });
        const other = await gigs.create(admin, gigInput({ name: 'Other' }));
        await assert.rejects(gigs.join('a', other.id, ids.A));
    });

    it('keeps players out by IP, role or invite, and never an admin', async () => {
        const { id, alpha, bravo } = await operation();
        await ops.settings(admin, id, { ...rules, minIp: 100 });
        await assert.rejects(gigs.join('a', alpha), /isn't tracked/);
        await prisma.runner.update({ where: { id: ids.A }, data: { ip: 20, ipEarned: 50 } });
        await assert.rejects(gigs.join('a', alpha), /A has 50/);
        await ops.settings(admin, id, { ...rules, needRoles: ['Netrunner', 'Tech'] });
        await assert.rejects(gigs.join('a', alpha), /Netrunner or Tech/);
        await ops.settings(admin, id, { ...rules, inviteOnly: true });
        await assert.rejects(gigs.join('a', alpha), /invite only/);
        await gigs.assign(admin, bravo, ids.A);
        assert.equal((await gigs.view(bravo)).slots[0].runner?.handle, 'A');
    });

    it("schedules each team by itself, and puts its news on the Operation's post", async () => {
        const { id, alpha, bravo } = await operation();
        await gigs.join('a', alpha);
        await gigs.join('b', bravo);
        await settle();
        threads = [];
        await gigs.setSession(admin, alpha, Date.now() + 50 * H);
        await settle();
        assert.deepEqual(asked, [`Arasaka: Alpha thread-${id} a`]);
        assert.ok(notes.at(-1)!.startsWith('**Alpha**: '));
        assert.deepEqual([...new Set(threads)], ['Arasaka']);
        assert.equal((await gigs.view(bravo)).sessionAt, null);
        await assert.rejects(gigs.setSession(admin, id, Date.now() + H), /own session/);
        // The button on the post finds their team
        await gigs.confirm('a', id);
        assert.equal((await gigs.view(alpha)).slots[0].state, 'confirmed');
        await prisma.gigSlot.updateMany({ data: { confirmedAt: new Date(0) } });
        await gigs.tick(Date.now() + 49.8 * H);
        await settle();
        assert.deepEqual(reminded, [['Arasaka: Alpha', `thread-${id}`]]);
        await gigs.leave('b', id);
        assert.equal((await gigs.view(bravo)).slots[0].runner, null);
    });

    it("gives IP and crew IP as a team finishes, and holds its money until they all have", async () => {
        await prisma.runner.updateMany({ data: { ip: 0, ipEarned: 0 } });
        const { id, alpha, bravo } = await operation();
        await gigs.join('a', alpha);
        await gigs.join('b', alpha);
        await gigs.join('c', bravo);
        const done = await debrief.complete(admin, alpha, { ...nothing, eb: 100, ip: 60, runners: [{ runnerId: ids.A, eb: 25, ip: null, text: null }] });
        await settle();
        assert.equal(done.team!.payHeld, true);
        assert.equal((await prisma.runner.findUniqueOrThrow({ where: { id: ids.A } })).ip, 60);
        assert.deepEqual([await balance('A'), await balance('B')], [0, 0]);
        assert.deepEqual(payouts.map((p) => [p.handle, p.eb, p.held]).sort(), [['A', 125, true], ['B', 100, true]]);

        await assert.rejects(ops.finish(admin, id, { ...end, teamIds: [alpha] }), /Bravo isn't done/);
        await assert.rejects(gigs.setStatus(admin, id, 'cancelled'), /already played/);
        // Let go early, with the team still going
        await debrief.complete(admin, bravo, { ...nothing, eb: 200, payNow: true, failed: true });
        assert.equal(await balance('C'), 200);
        assert.equal((await gigs.view(bravo)).team!.failed, true);

        await settle();
        payouts = [];
        const over = await ops.finish(admin, id, { ...end, ip: 10, teamIds: [alpha] });
        await settle();
        assert.equal(over.status, 'completed');
        // Bravo failed, so it's left out of the main objective, and isn't paid its own twice
        assert.deepEqual([await balance('A'), await balance('B'), await balance('C')], [1125, 1100, 200]);
        assert.equal((await prisma.runner.findUniqueOrThrow({ where: { id: ids.B } })).ip, 70);
        assert.equal((await prisma.runner.findUniqueOrThrow({ where: { id: ids.C } })).ip, 0);
        assert.deepEqual(payouts.map((p) => [p.handle, p.eb]).sort(), [['A', 1125], ['B', 1100]]);
        await assert.rejects(ops.finish(admin, id, { ...end, teamIds: [alpha] }), /Only a live/);
    });

    it('pays a team early, once', async () => {
        const { alpha } = await operation();
        await gigs.join('a', alpha);
        await debrief.complete(admin, alpha, { ...nothing, eb: 100 });
        const both = await Promise.allSettled([ops.release(admin, alpha), ops.release(admin, alpha)]);
        assert.deepEqual(both.map((r) => r.status).sort(), ['fulfilled', 'rejected']);
        assert.equal(await balance('A'), 100);
    });

    it('splits one pot between every team, and gives a fixer their cut of it all', async () => {
        await runner('fixer', 'Rogue', { role: 'Fixer' });
        await bank.open(admin, { runnerId: ids.Rogue, name: 'Main', opening: 0 });
        const { id, alpha, bravo } = await operation({ fixerRunnerId: ids.Rogue, splitPay: true, pay: 1000 });
        await gigs.join('a', alpha);
        await gigs.join('b', alpha);
        await gigs.join('c', bravo);
        await debrief.complete(admin, alpha, { ...nothing, eb: 100 });
        await debrief.complete(admin, bravo, { ...nothing, eb: 200 });
        const view = await ops.finish(admin, id, { ...end, teamIds: [alpha, bravo], fixerCut: 10 });
        assert.deepEqual([await balance('A'), await balance('B'), await balance('C')], [384, 383, 533]);
        assert.deepEqual(view.fixerCut, { percent: 10, eb: 130 });
        assert.equal(await balance('Rogue'), 130);
    });

    it('pays someone who died after their team played', async () => {
        const { id, alpha, bravo } = await operation();
        await gigs.join('a', alpha);
        await debrief.complete(admin, alpha, { ...nothing, eb: 100 });
        await prisma.runner.update({ where: { id: ids.A }, data: { status: 'dead' } });
        await gigs.dropRunner(ids.A);
        await gigs.setStatus(admin, bravo, 'cancelled');
        await ops.finish(admin, id, { ...end, teamIds: [alpha] });
        assert.equal(await balance('A'), 1100);
    });

    it('takes its teams with it when it locks, opens and is called off', async () => {
        const { id, alpha, bravo } = await operation();
        await gigs.join('a', alpha);
        const states = async () => (await gigs.view(id)).operation!.teams.map((t) => t.status);
        await gigs.setStatus(admin, id, 'closed');
        assert.deepEqual(await states(), ['closed', 'closed']);
        await assert.rejects(gigs.setStatus(admin, bravo, 'open'), /whole Operation/);
        await gigs.setStatus(admin, id, 'open');
        await gigs.setStatus(admin, bravo, 'cancelled');
        assert.deepEqual(await states(), ['open', 'cancelled']);
        await gigs.setStatus(admin, id, 'cancelled');
        assert.deepEqual(await states(), ['cancelled', 'cancelled']);
    });

    it("keeps a finished team's debrief to itself until it's shown", async () => {
        const { id, alpha, bravo } = await operation();
        await ops.settings(admin, id, { ...rules, hideDebriefs: true });
        await gigs.join('a', alpha);
        await gigs.join('b', bravo);
        await debrief.complete(admin, alpha, { ...nothing, summary: 'The vault was empty.', eb: 100, runners: [{ runnerId: ids.A, eb: 5, ip: null, text: 'a secret' }] });
        await settle();
        assert.ok(!notes.join().includes('vault'));
        const seenBy = async (who?: Me) => (await gigs.view(id, who)).operation!.teams[0];
        for (const who of [b, c, undefined]) {
            const team = await seenBy(who);
            assert.deepEqual([team.summary, team.crewRewards, team.runnerRewards.length, team.team!.sealed], [null, null, 0, true]);
            assert.ok(!JSON.stringify(await gigs.view(alpha, who)).includes('a secret'));
        }
        assert.equal((await seenBy(a)).summary, 'The vault was empty.');
        assert.equal((await seenBy(admin)).summary, 'The vault was empty.');
        await ops.reveal(admin, id);
        await settle();
        assert.equal((await seenBy(b)).summary, 'The vault was empty.');
        assert.ok(notes.at(-1)!.includes('The vault was empty.'));
    });

    it('shows intel to the runners it is for', async () => {
        const { id, alpha, bravo } = await operation();
        await gigs.join('a', alpha);
        await gigs.join('b', bravo);
        await ops.addIntel(admin, id, { title: 'Map', text: 'Floors.', imageId: null, teamId: null });
        await ops.addIntel(admin, id, { title: 'Door code', text: '1234', imageId: null, teamId: bravo });
        const seen = async (who?: Me) => (await gigs.view(id, who)).operation!.intel.map((i) => i.title);
        assert.deepEqual([await seen(a), await seen(b), await seen(c), await seen(), await seen(admin)], [['Map'], ['Map', 'Door code'], [], [], ['Map', 'Door code']]);
        await assert.rejects(ops.addIntel(a, id, { title: 'x', text: '', imageId: null, teamId: null }));
        const other = await gigs.create(admin, gigInput({ name: 'Other' }));
        await assert.rejects(ops.addIntel(admin, id, { title: 'x', text: '', imageId: null, teamId: other.id }), /isn't on this/);
    });

    it('goes from draft to posted with its teams, when each has slots', async () => {
        const draft = await gigs.createDraft(fixer, { ...gigInput(), slots: [] });
        await runner('fixer', 'Rogue', { role: 'Fixer' });
        await ops.upgrade(fixer, draft.id);
        await assert.rejects(gigs.send(fixer, draft.id), /Alpha has no slots/);
        const [alpha] = (await gigs.view(draft.id, fixer)).operation!.teams;
        await ops.updateTeam(fixer, alpha.id, teamInput({ name: 'Alpha' }));
        assert.equal((await gigs.send(fixer, draft.id)).operation!.teams[0].status, 'pending');
        const live = await gigs.approve(admin, draft.id, true);
        assert.deepEqual([live.status, live.operation!.teams[0].status, live.operation!.teams[0].fixerName], ['open', 'open', 'Rogue']);
        // Once it's posted it's the admins' to change
        await assert.rejects(ops.addTeam(fixer, draft.id, teamInput()));
        await gigs.update(admin, draft.id, gigInput({ name: 'Militech', location: 'Heywood', fixerRunnerId: ids.Rogue }));
        const team = await gigs.view(alpha.id);
        assert.deepEqual([team.name, team.location, team.slots.length], ['Militech: Alpha', 'Heywood', 1]);
    });

    it('only lets go of an empty team, and keeps names apart', async () => {
        const { id, bravo } = await operation();
        await gigs.join('a', bravo);
        await assert.rejects(ops.removeTeam(admin, bravo), /everyone off/);
        await assert.rejects(ops.addTeam(admin, id, teamInput({ name: 'bravo' })), /already/);
        for (const team of [bravo]) for (const go of [gigs.delete(admin, team), gigs.update(admin, team, gigInput())]) await assert.rejects(go, /from its Operation/);
    });

    it('fits the Discord post, and prices it from the teams', async () => {
        const { id } = await operation();
        let view = await ops.settings(admin, id, { ...rules, conditions: ['No comms'], allBonus: 500, minIp: 100 });
        assert.deepEqual(payRange(view), { min: 1000, max: 1700, open: false });
        for (const name of ['C', 'D', 'E', 'F', 'G', 'H']) view = await ops.addTeam(admin, id, teamInput({ name, brief: 'x'.repeat(2000), slots: [{ crewId: null, count: 20 }] }));
        await assert.rejects(ops.addTeam(admin, id, teamInput({ name: 'I' })), /8 teams/);
        const { first } = gigMessage(view, () => '', 'https://x.test');
        assert.ok(first.components.length <= 5 && first.components.every((r) => r.components.length <= 5));
        const text = JSON.stringify(first.embeds);
        for (const said of ['No comms', '100 IP earned', 'Hazard pay']) assert.ok(text.includes(said), said);
    });
});
