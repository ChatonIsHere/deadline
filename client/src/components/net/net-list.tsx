import type { NetSummary } from '@shared/net';
import { canDesignNet } from '@shared/permissions';
import type { CrewHqView, CrewView } from '@shared/schemas';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Eb, Say } from '@/components/common';
import { NetDiagram } from '@/components/net/diagram';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { api, useAction, useCrewNets, useUser } from '@/lib/api';
import { cn } from '@/lib/utils';

export const eb = (n: number) => `${n.toLocaleString('en-GB')}eb`;

/** What an architecture is for: its name, or the HQ's or the vehicle's. */
export const netTitle = (n: Pick<NetSummary, 'name' | 'kind' | 'vehicle'>) => n.name || (n.kind === 'hq' ? "The HQ's NET Architecture" : `${n.vehicle?.nickname || n.vehicle?.name || 'Vehicle'}'s NET Architecture`);

export const netUrl = (crew: Pick<CrewView, 'slug'>, id: string) => `/crews/${crew.slug}/net/${id}`;

/** Starts a NET Architecture and opens it. */
function useCreateNet(crew: CrewView) {
    const navigate = useNavigate();
    return useAction(
        (input: { kind: 'hq' | 'vehicle'; vehicleId?: string }) => api<{ id: string }>(`/api/crews/${crew.id}/net`, 'POST', input),
        'NET Architecture started.',
        (net) => navigate(netUrl(crew, net.id)),
    );
}

/** The crew's NET Architectures, on the HQ page's NET tab: the HQ's and its vehicles'. */
export function NetList({ crew, hq }: { crew: CrewView; hq: CrewHqView }) {
    const me = useUser();
    const { data: nets } = useCrewNets(crew.id);
    const create = useCreateNet(crew);
    const [vehicleId, setVehicleId] = useState('');
    const canDesign = canDesignNet(me, crew);
    if (!nets) return null;
    const hasHq = nets.some((n) => n.kind === 'hq');
    const free = hq.vehicles.filter((v) => !nets.some((n) => n.vehicle?.id === v.id));

    return (
        <div className="space-y-5">
            {nets.length ? (
                <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
                    {nets.map((n) => (
                        // One with side branches takes the whole width
                        <Card key={n.id} className={cn('space-y-3', n.design.branches.length > 1 && 'md:col-span-2')}>
                            <CardTitle
                                className="text-sm"
                                actions={
                                    <Button asChild size="sm" variant="outline">
                                        <Link to={netUrl(crew, n.id)} aria-label={`Open ${netTitle(n)}`}>
                                            Open
                                        </Link>
                                    </Button>
                                }
                            >
                                {netTitle(n)}
                            </CardTitle>
                            <div className="flex flex-wrap items-center gap-2">
                                <Badge variant="muted">{n.kind === 'hq' ? 'HQ' : 'Vehicle'}</Badge>
                                {n.bought ? <Badge variant="success">Bought</Badge> : <Badge variant={n.valid ? 'accent' : 'destructive'}>{n.valid ? 'Passes' : 'Fails checks'}</Badge>}
                            </div>
                            <p className="text-sm text-muted-foreground">
                                {n.floors} floors · <Eb amount={n.total} />
                                {n.bought && ` · bought by ${n.bought.by ?? 'someone'}`}
                            </p>
                            <NetDiagram design={n.design} />
                        </Card>
                    ))}
                </div>
            ) : (
                <Say>no NET Architectures yet.</Say>
            )}
            {canDesign && (
                <Card className="space-y-3">
                    <CardTitle help="design a NET Architecture floor by floor. the board prices it, checks it against the rules and lists what to craft.">Start one</CardTitle>
                    <div className="flex flex-wrap items-center justify-end gap-2">
                        {free.length > 0 && (
                            <>
                                <Select
                                    aria-label="Which vehicle"
                                    value={vehicleId}
                                    onChange={setVehicleId}
                                    placeholder="A vehicle..."
                                    className="w-56"
                                    options={free.map((v) => ({ value: v.id, label: v.nickname || v.name, hint: v.nickname ? v.name : undefined }))}
                                />
                                <Button size="sm" variant="outline" disabled={!vehicleId || create.isPending} onClick={() => create.mutate({ kind: 'vehicle', vehicleId })}>
                                    For the vehicle
                                </Button>
                            </>
                        )}
                        {!hasHq && (
                            <Button size="sm" disabled={create.isPending} onClick={() => create.mutate({ kind: 'hq' })}>
                                For the HQ
                            </Button>
                        )}
                        {hasHq && !free.length && <p className="mr-auto text-sm text-muted-foreground">The HQ and every vehicle have one.</p>}
                    </div>
                </Card>
            )}
        </div>
    );
}

/** On the Server Room card: the HQ's architecture against the 20,000eb budget, or a way to start it. */
export function ServerRoomNet({ crew, budget }: { crew: CrewView; budget: number }) {
    const me = useUser();
    const { data: nets } = useCrewNets(crew.id);
    const create = useCreateNet(crew);
    const net = nets?.find((n) => n.kind === 'hq');
    if (!nets) return null;
    if (!net)
        return canDesignNet(me, crew) ? (
            <Button size="sm" disabled={create.isPending} onClick={() => create.mutate({ kind: 'hq' })}>
                Design the HQ's NET Architecture
            </Button>
        ) : (
            <p className="text-xs text-muted-foreground">No NET Architecture designed yet.</p>
        );
    // What it came to, and a button to it
    const open = (
        <Button asChild variant="outline" size="sm">
            <Link to={netUrl(crew, net.id)}>Open</Link>
        </Button>
    );
    if (net.bought?.budget != null)
        return (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <p className="min-w-0 flex-1 text-sm">
                    <span className="font-display text-primary">{netTitle(net)}</span>: set up with <Eb amount={net.bought.budget} /> of <Eb amount={budget} />. Changes since are the crew's to pay.
                </p>
                {open}
            </div>
        );
    const left = budget - net.total;
    return (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <p className="min-w-0 flex-1 text-sm">
                <span className="font-display text-primary">{netTitle(net)}</span>: <Eb amount={net.total} /> of <Eb amount={budget} />,{' '}
                <span className={left < 0 ? 'text-destructive' : 'text-muted-foreground'}>{left < 0 ? `${eb(-left)} over` : `${eb(left)} left`}</span>
            </p>
            {open}
        </div>
    );
}
