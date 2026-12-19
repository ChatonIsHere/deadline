import { EXEC_ROLE, type ExecTeamView, HR_FEE, jobOf, LOYALTY_CAP, LOYALTY_CHANGES, MAX_TEAM_NAME, TEAM_JOBS, TEAM_STATS, type TeamMemberView } from '@shared/exec-team';
import type { RunnerView } from '@shared/schemas';
import { useQuery } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { ConfirmButton, FieldError, Say, Stat } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, overlineClass } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { api, useAction, useBankChoices, useQuinnOn } from '@/lib/api';
import { formatDay, useTimeZone } from '@/lib/time';
import { cn } from '@/lib/utils';

export const isExecRunner = (r: Pick<RunnerView, 'role' | 'extraRoles'>) => r.role === EXEC_ROLE || r.extraRoles.includes(EXEC_ROLE);
const signed = (n: number) => (n > 0 ? `+${n}` : `−${-n}`);
const d6 = (s: string) => s !== '' && Number.isInteger(Number(s)) && Number(s) >= 1 && Number(s) <= 6;

type Open = { kind: 'add' } | { kind: 'loyalty' | 'edit' | 'replace'; member: TeamMemberView };

/**
 * An Exec's Team Members (Core pp. 154–157): who they are, their STATs, and their Loyalty, which
 * the board takes 1 from at the end of a gig they gained none in, and caps at 10. Their player
 * and admins.
 */
export function ExecTeamCard({ runner }: { runner: RunnerView }) {
    const quinnOn = useQuinnOn();
    const { data: team } = useQuery({ queryKey: ['runners', runner.id, 'team'], queryFn: () => api<ExecTeamView>(`/api/runners/${runner.id}/team`), retry: false });
    const [open, setOpen] = useState<Open | null>(null);
    const url = `/api/runners/${runner.id}/team`;
    const save = useAction((m: TeamMemberView) => api<{ roll: number; passed: boolean }>(`${url}/${m.id}/save`, 'POST'), (r) => (r.passed ? `rolled ${r.roll}: they do it.` : `rolled ${r.roll}: they don't, or not well.`));
    const leave = useAction((m: TeamMemberView) => api(`${url}/${m.id}/leave`, 'POST'), 'marked as gone.');
    const remove = useAction((m: TeamMemberView) => api(`${url}/${m.id}`, 'DELETE'), 'taken off the roster.');
    if (!team) return null;
    const here = team.members.filter((m) => !m.gone);
    const gone = team.members.filter((m) => m.gone);
    const room = here.length < team.slots;

    return (
        <Card className="space-y-4">
            <CardTitle
                private
                help={`an exec gets a team member at rank 3, another at 5 and a third at 9. each starts at loyalty 1d6 + 1. when you give them a task, the GM rolls 1d6 under their loyalty. at the end of a gig they gained no loyalty in, they lose 1, and it's capped at ${LOYALTY_CAP} between sessions. at 0 or below after one, they transfer or quit: HR sends a replacement at loyalty 1 for ${HR_FEE}eb.`}
                actions={
                    room && (
                        <Button size="sm" onClick={() => setOpen({ kind: 'add' })}>
                            Hire a team member
                        </Button>
                    )
                }
            >
                Team
            </CardTitle>
            {!team.slots ? (
                <Say>an exec gets their first team member at rank 3.</Say>
            ) : !here.length ? (
                <Say>
                    room for {team.slots} at rank {team.rank}. nobody hired yet.
                </Say>
            ) : (
                <ul className="space-y-5">
                    {here.map((m) => (
                        <li key={m.id} className="space-y-3 border-t border-border pt-4 first:border-t-0 first:pt-0">
                            <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
                                <div className="min-w-0 flex-1">
                                    <p className="font-display font-semibold tracking-wider break-words uppercase">{m.name}</p>
                                    <p className="text-sm text-muted-foreground">
                                        {jobOf(m.job)?.label}
                                        {m.cover && ` · as ${m.cover}`}
                                    </p>
                                </div>
                                <Stat value={m.loyalty} label="Loyalty" valueClassName={cn(m.loyalty <= 0 && 'text-destructive')} />
                            </div>
                            <dl className="grid grid-cols-5 gap-x-3 gap-y-1 sm:grid-cols-9">
                                {TEAM_STATS.map((s, i) => (
                                    <div key={s}>
                                        <dt className={overlineClass}>{s}</dt>
                                        <dd className="tabular-nums">{m.stats[i]}</dd>
                                    </div>
                                ))}
                            </dl>
                            {m.note && <p className="text-sm break-words text-muted-foreground">{m.note}</p>}
                            {m.loyalty <= 0 && <p className="text-sm text-destructive">loyalty at {m.loyalty}: they're working against you. still there after a session, they leave.</p>}
                            <MemberLog member={m} />
                            <div className="flex flex-wrap justify-end gap-2">
                                <ConfirmButton size="sm" label="They've left" title={`${m.name} has left?`} description="transferred, quit or lost. they stay in the team's history." onConfirm={() => leave.mutate(m)} disabled={leave.isPending} />
                                <Button size="sm" variant="outline" onClick={() => setOpen({ kind: 'edit', member: m })}>
                                    Change
                                </Button>
                                {quinnOn && (
                                    <Button size="sm" variant="outline" onClick={() => save.mutate(m)} disabled={save.isPending}>
                                        Loyalty save
                                    </Button>
                                )}
                                <Button size="sm" variant="outline" onClick={() => setOpen({ kind: 'loyalty', member: m })}>
                                    Loyalty
                                </Button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
            {gone.length > 0 && (
                <div className="space-y-2 border-t border-border pt-3">
                    <p className={overlineClass}>Gone</p>
                    <ul className="space-y-2">
                        {gone.map((m) => (
                            <li key={m.id} className="flex flex-wrap items-center gap-2">
                                <span className="min-w-0 flex-1 text-sm break-words">
                                    {m.name} · {jobOf(m.job)?.label} · loyalty {m.loyalty}
                                </span>
                                <ConfirmButton size="sm" label="Delete" title={`Take ${m.name} off the roster?`} description="their history goes too. for mistakes." onConfirm={() => remove.mutate(m)} disabled={remove.isPending} />
                                {room && (
                                    <Button size="sm" variant="outline" onClick={() => setOpen({ kind: 'replace', member: m })}>
                                        Replace
                                    </Button>
                                )}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
            <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
                <DialogContent aria-describedby={undefined}>
                    {open?.kind === 'add' && <MemberForm runner={runner} onDone={() => setOpen(null)} />}
                    {open?.kind === 'replace' && <MemberForm runner={runner} replacing={open.member} onDone={() => setOpen(null)} />}
                    {open?.kind === 'edit' && <EditForm runner={runner} member={open.member} onDone={() => setOpen(null)} />}
                    {open?.kind === 'loyalty' && <LoyaltyForm runner={runner} member={open.member} onDone={() => setOpen(null)} />}
                </DialogContent>
            </Dialog>
        </Card>
    );
}

function MemberLog({ member }: { member: TeamMemberView }) {
    const tz = useTimeZone();
    const [all, setAll] = useState(false);
    if (!member.log.length) return null;
    const shown = all ? member.log : member.log.slice(0, 3);
    return (
        <div className="space-y-1">
            <ul className="space-y-1 text-sm">
                {shown.map((e) => (
                    <li key={e.id} className="flex gap-3">
                        <span className={cn('w-8 shrink-0 text-right font-semibold tabular-nums', e.amount < 0 ? 'text-destructive' : 'text-primary')}>{signed(e.amount)}</span>
                        <span className="min-w-0 flex-1 break-words">{e.note}</span>
                        <span className="shrink-0 text-muted-foreground">{formatDay(e.at, tz)}</span>
                    </li>
                ))}
            </ul>
            {member.log.length > 3 && (
                <div className="flex justify-end">
                    <Button size="sm" variant="ghost" onClick={() => setAll(!all)}>
                        {all ? 'Show fewer' : 'Show all'}
                    </Button>
                </div>
            )}
        </div>
    );
}

/** Hiring one, or HR's replacement for one who's gone (Loyalty 1, 200eb) */
function MemberForm({ runner, replacing, onDone }: { runner: RunnerView; replacing?: TeamMemberView; onDone: () => void }) {
    const quinnOn = useQuinnOn();
    const [name, setName] = useState('');
    const [job, setJob] = useState(replacing?.job ?? TEAM_JOBS[0].key);
    const [cover, setCover] = useState('');
    const [row, setRow] = useState('');
    const [loyalty, setLoyalty] = useState('');
    const [note, setNote] = useState('');
    const [accountId, setAccountId] = useState('');
    const [error, setError] = useState('');
    const { data: choices } = useBankChoices();
    const accounts = (choices ?? []).filter((a) => a.runnerId === runner.id);
    const picked = jobOf(job)!;
    const url = `/api/runners/${runner.id}/team`;
    const body = { name: name.trim(), job, cover: cover.trim(), note: note.trim(), row: row ? Number(row) : null };
    const add = useAction(
        () => (replacing ? api(`${url}/${replacing.id}/replace`, 'POST', { ...body, accountId: accountId || null }) : api(url, 'POST', { ...body, loyaltyRoll: loyalty ? Number(loyalty) : null })),
        replacing ? 'HR sent a replacement.' : 'hired.',
        onDone,
    );
    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (!name.trim()) return setError('Name them.');
        if (row && !d6(row)) return setError('The STAT row is a 1d6: 1 to 6.');
        if (loyalty && !d6(loyalty)) return setError('Loyalty is 1d6 + 1: enter the 1d6, 1 to 6.');
        if (!quinnOn && (!row || (!replacing && !loyalty))) return setError('Enter the rolls.');
        const account = accounts.find((a) => a.id === accountId);
        if (account && account.balance < HR_FEE) return setError(`${account.name} has ${account.balance.toLocaleString('en-GB')}eb. Pick another account, or say it's paid.`);
        setError('');
        add.mutate();
    };
    return (
        <form className="space-y-4" onSubmit={submit}>
            <DialogTitle help={replacing ? `HR repossesses their gear and sends someone new: new STATs, loyalty 1, and ${HR_FEE}eb in fees.` : `roll 1d6 for their STAT row and 1d6 + 1 for loyalty.${quinnOn ? ' leave a roll empty for Quinn to roll it.' : ''} skills, cyberware and gear are the job's company package, on the sheet.`}>
                {replacing ? `Replace ${replacing.name}` : 'Hire a team member'}
            </DialogTitle>
            <div className="grid gap-3 sm:grid-cols-2">
                <div>
                    <Label htmlFor="team-name">Name</Label>
                    <Input id="team-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={MAX_TEAM_NAME} />
                </div>
                <div>
                    <Label htmlFor="team-job" help={picked.does}>
                        Job
                    </Label>
                    <Select id="team-job" value={job} onChange={setJob} options={TEAM_JOBS.map((j) => ({ value: j.key, label: j.label }))} />
                </div>
            </div>
            <div>
                <Label htmlFor="team-cover" help="who they say they are. nobody needs to know you keep a netrunner.">
                    Cover job
                </Label>
                <Input id="team-cover" value={cover} onChange={(e) => setCover(e.target.value)} maxLength={60} placeholder={`e.g. ${picked.cover}`} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
                <div>
                    <Label htmlFor="team-row">STAT row (1d6)</Label>
                    <Input id="team-row" type="number" inputMode="numeric" min={1} max={6} value={row} onChange={(e) => setRow(e.target.value)} placeholder={quinnOn ? 'Quinn rolls' : undefined} />
                </div>
                {replacing ? (
                    <div>
                        <Label htmlFor="team-fee">HR fees ({HR_FEE}eb) from</Label>
                        <Select id="team-fee" value={accountId} onChange={setAccountId} options={[{ value: '', label: 'Paid already' }, ...accounts.map((a) => ({ value: a.id, label: a.name, hint: `${a.balance.toLocaleString('en-GB')}eb` }))]} />
                    </div>
                ) : (
                    <div>
                        <Label htmlFor="team-loyalty">Loyalty (1d6, +1)</Label>
                        <Input id="team-loyalty" type="number" inputMode="numeric" min={1} max={6} value={loyalty} onChange={(e) => setLoyalty(e.target.value)} placeholder={quinnOn ? 'Quinn rolls' : undefined} />
                    </div>
                )}
            </div>
            <div>
                <Label htmlFor="team-note">Note</Label>
                <Textarea id="team-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
            </div>
            <FieldError>{error}</FieldError>
            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onDone}>
                    Cancel
                </Button>
                <Button type="submit" disabled={add.isPending}>
                    {replacing ? 'Replace them' : 'Hire them'}
                </Button>
            </div>
        </form>
    );
}

function EditForm({ runner, member, onDone }: { runner: RunnerView; member: TeamMemberView; onDone: () => void }) {
    const [name, setName] = useState(member.name);
    const [cover, setCover] = useState(member.cover);
    const [note, setNote] = useState(member.note);
    const [error, setError] = useState('');
    const save = useAction(() => api(`/api/runners/${runner.id}/team/${member.id}`, 'PUT', { name: name.trim(), cover: cover.trim(), note: note.trim() }), 'saved.', onDone);
    return (
        <form
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                if (!name.trim()) return setError('Name them.');
                setError('');
                save.mutate();
            }}
        >
            <DialogTitle>Change {member.name}</DialogTitle>
            <div>
                <Label htmlFor="team-edit-name">Name</Label>
                <Input id="team-edit-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={MAX_TEAM_NAME} />
            </div>
            <div>
                <Label htmlFor="team-edit-cover">Cover job</Label>
                <Input id="team-edit-cover" value={cover} onChange={(e) => setCover(e.target.value)} maxLength={60} />
            </div>
            <div>
                <Label htmlFor="team-edit-note">Note</Label>
                <Textarea id="team-edit-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
            </div>
            <FieldError>{error}</FieldError>
            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onDone}>
                    Cancel
                </Button>
                <Button type="submit" disabled={save.isPending}>
                    Save changes
                </Button>
            </div>
        </form>
    );
}

/** One of the book's ways to gain or lose Loyalty, or something else; a bonus can come out of an account */
function LoyaltyForm({ runner, member, onDone }: { runner: RunnerView; member: TeamMemberView; onDone: () => void }) {
    const [change, setChange] = useState(LOYALTY_CHANGES[0].key);
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');
    const [paid, setPaid] = useState('200');
    const [accountId, setAccountId] = useState('');
    const [error, setError] = useState('');
    const { data: choices } = useBankChoices();
    const accounts = (choices ?? []).filter((a) => a.runnerId === runner.id);
    const other = change === 'other';
    const bonus = change === 'bonus';
    const save = useAction(
        () =>
            api(`/api/runners/${runner.id}/team/${member.id}/loyalty`, 'POST', {
                change: other ? null : change,
                amount: other ? Number(amount) : null,
                note: note.trim(),
                accountId: bonus && accountId ? accountId : null,
                paid: bonus && accountId ? Number(paid) : null,
            }),
        'loyalty changed.',
        onDone,
    );
    const submit = (e: FormEvent) => {
        e.preventDefault();
        const n = Number(amount);
        if (other && (!amount || !Number.isInteger(n) || n === 0 || Math.abs(n) > 20)) return setError('Say how much it changes, -20 to 20.');
        if (bonus && accountId) {
            const p = Number(paid);
            if (!Number.isInteger(p) || p < 200) return setError('A bonus worth it is 200eb or more.');
            const account = accounts.find((a) => a.id === accountId);
            if (account && account.balance < p) return setError(`${account.name} has ${account.balance.toLocaleString('en-GB')}eb.`);
        }
        setError('');
        save.mutate();
    };
    return (
        <form className="space-y-4" onSubmit={submit}>
            <DialogTitle help={`no limit during a session; capped at ${LOYALTY_CAP} when one ends. a gig they gained nothing in costs 1, and the board takes that itself.`}>{member.name}'s loyalty</DialogTitle>
            <div>
                <Label htmlFor="loyalty-change">What happened</Label>
                <Select
                    id="loyalty-change"
                    value={change}
                    onChange={setChange}
                    options={[...LOYALTY_CHANGES.map((c) => ({ value: c.key, label: c.text, hint: signed(c.amount) })), { value: 'other', label: 'Something else' }]}
                />
            </div>
            {other && (
                <div className="w-32">
                    <Label htmlFor="loyalty-amount">Change</Label>
                    <Input id="loyalty-amount" type="number" inputMode="numeric" min={-20} max={20} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. -2" />
                </div>
            )}
            {bonus && (
                <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                        <Label htmlFor="loyalty-from">Paid from</Label>
                        <Select id="loyalty-from" value={accountId} onChange={setAccountId} options={[{ value: '', label: 'Paid already' }, ...accounts.map((a) => ({ value: a.id, label: a.name, hint: `${a.balance.toLocaleString('en-GB')}eb` }))]} />
                    </div>
                    {accountId && (
                        <div>
                            <Label htmlFor="loyalty-paid">Worth</Label>
                            <Input id="loyalty-paid" type="number" inputMode="numeric" min={200} value={paid} onChange={(e) => setPaid(e.target.value)} after="eb" />
                        </div>
                    )}
                </div>
            )}
            <div>
                <Label htmlFor="loyalty-note">Note</Label>
                <Input id="loyalty-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder={other ? 'What happened' : undefined} />
            </div>
            <FieldError>{error}</FieldError>
            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onDone}>
                    Cancel
                </Button>
                <Button type="submit" disabled={save.isPending}>
                    Save
                </Button>
            </div>
        </form>
    );
}
