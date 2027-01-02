import type { EstateInput } from '@shared/schemas';
import { canBeLost, type EstateLine, type EstateView, isFiles, KIND_NAMES, runnerOnly } from '@shared/will';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { AdminTabs } from '@/components/admin-tabs';
import { ConfirmButton, Eb, Loading, Say } from '@/components/common';
import { Markdown } from '@/components/markdown';
import { PageFrame } from '@/components/page-nav';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Select, type SelectOption } from '@/components/ui/select';
import { heirFrom, heirKey, useHeirs } from '@/components/will';
import { api, useAction, useUser } from '@/lib/api';
import { formatDay, useTimeZone } from '@/lib/time';
import { useWills } from '@/lib/wills';

/** Admins: what everyone who's died left, to go through before it's handed out. */
export function WillsPage() {
    const me = useUser();
    const { data } = useWills(me.isAdmin);
    if (!me.isAdmin) return <Say>admins only.</Say>;
    return (
        <PageFrame nav={<AdminTabs />}>
            {!data ? <Loading>pulling records...</Loading> : !data.length ? <Say>nobody's things are waiting.</Say> : data.map((e) => <Estate key={e.runner.id} estate={e} />)}
        </PageFrame>
    );
}

const keyOf = (l: EstateLine) => `${l.kind}:${l.id}`;
/** What the picker says: keep, lost, or an heir's key */
const choiceOf = (l: EstateLine) => (l.do === 'give' ? heirKey(l.to) : l.do);

function Estate({ estate: e }: { estate: EstateView }) {
    const tz = useTimeZone();
    const heirs = useHeirs(e.runner.id);
    const [said, setSaid] = useState<Record<string, string>>({});
    const choice = (l: EstateLine) => said[keyOf(l)] ?? choiceOf(l);
    const queryClient = useQueryClient();
    const handOut = useAction(
        () =>
            api(`/api/bank/wills/${e.runner.id}`, 'POST', {
                money: e.money,
                lines: e.lines.map((l) => {
                    const c = choice(l);
                    return c === 'keep' || c === 'lost' ? { kind: l.kind, id: l.id, do: c } : { kind: l.kind, id: l.id, do: 'give', to: heirFrom(c) };
                }),
            } satisfies EstateInput).catch((err: unknown) => {
                // Most likely it's changed since: show it as it is now
                void queryClient.invalidateQueries({ queryKey: ['runners', 'wills'] });
                throw err;
            }),
        'handed out.',
        undefined,
        { invalidate: [['runners', 'wills']] },
    );
    const lost = e.lines.filter((l) => choice(l) === 'lost').length;
    const given = e.lines.filter((l) => !['keep', 'lost'].includes(choice(l))).length;

    const optionsFor = (l: EstateLine): SelectOption[] => {
        const options = [{ value: 'keep', label: `Stays with ${e.runner.handle}` }, ...(canBeLost(l.kind) ? [{ value: 'lost', label: isFiles(l.kind) ? 'Deleted' : 'Lost or destroyed' }] : []), ...heirs.runners.filter((o) => o.hint !== 'retired'), ...(runnerOnly(l.kind) ? [] : heirs.crews)];
        // A crew account the will picked
        const picked = l.to && heirKey(l.to);
        return !picked || options.some((o) => o.value === picked) ? options : [...options, { value: picked, label: l.to!.kind === 'crew' ? `${l.to!.crew.name}${l.to!.account ? ` · ${l.to!.account.name}` : ''}` : l.to!.runner.handle, hint: l.to!.kind }];
    };
    /** Going to someone else of the same player's */
    const samePlayer = (key: string) => {
        const own = heirs.owners.get(key);
        return !!own && own === e.runner.ownerId;
    };

    return (
        <Card className="space-y-4">
            <CardTitle help="where each thing goes as the will has it, or to their crew. change any of them: someone else, lost with them, or left where it is. to lose only some of what's in a container, take it out of their inventory first. nothing moves until you hand it out, and then it all goes at once.">{e.runner.handle}'s estate</CardTitle>
            <p className="text-xs text-muted-foreground">waiting since {formatDay(e.waitingAt, tz)}</p>
            {e.note && <Markdown text={e.note} />}
            <ul>
                {e.lines.map((l) => (
                    <li key={keyOf(l)} className="grid items-center gap-x-4 gap-y-2 border-t border-border py-3 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                        <div className="min-w-0 text-sm">
                            <p className="flex flex-wrap items-center gap-2">
                                <span className="min-w-0 break-words text-primary">{l.name}</span>
                                {/* A sum paid in full is its own name */}
                                {l.amount !== null && l.name !== `${l.amount.toLocaleString('en-GB')}eb` && <Eb amount={l.amount} />}
                                {l.written && <Badge variant="muted">In the will</Badge>}
                                {samePlayer(choice(l)) && <Badge variant="accent">Same player</Badge>}
                            </p>
                            <p className="text-xs break-words text-muted-foreground">{[KIND_NAMES[l.kind], l.detail].filter(Boolean).join(' · ')}</p>
                            {l.why && <p className="text-xs text-muted-foreground">{l.why}</p>}
                        </div>
                        <Select value={choice(l)} onChange={(v) => setSaid((now) => ({ ...now, [keyOf(l)]: v }))} options={optionsFor(l)} aria-label={`${l.name}: where it goes`} />
                    </li>
                ))}
            </ul>
            <div className="flex flex-wrap justify-end gap-2">
                <Button asChild variant="outline">
                    <Link to={`/runners/${e.runner.slug}/inventory`}>Open inventory</Link>
                </Button>
                <ConfirmButton variant="default" label="Hand it out" title={`Hand out what ${e.runner.handle} left?`} description={`${given} of ${e.lines.length} go to someone${lost ? `, and ${lost} ${lost === 1 ? 'is' : 'are'} gone for good` : ''}. It can't be undone, even if they're brought back.`} disabled={handOut.isPending} onConfirm={() => handOut.mutate()} />
            </div>
        </Card>
    );
}
