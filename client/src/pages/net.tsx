import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Eb, Loading, Say } from '@/components/common';
import { NetBuilder, NetSharing } from '@/components/net/builder';
import { netTitle } from '@/components/net/net-list';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { api, ownNetKey, useAction, useMyNets, useMyRunners, useOwnNet, useSharedNet } from '@/lib/api';
import type { NetView } from '@shared/net';

const timeAgo = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** The NET Architecture designer on its own: the player's own architectures, and starting a new one. */
export function NetListPage() {
    const navigate = useNavigate();
    const { data: nets } = useMyNets();
    const [name, setName] = useState('');
    const [vehicle, setVehicle] = useState(false);
    const create = useAction(
        () => api<NetView>('/api/net', 'POST', { name, vehicle }),
        'NET Architecture started.',
        (net) => navigate(`/net/${net.id}`),
    );

    return (
        <div className="space-y-5">
            <div>
                <p className="text-xs tracking-widest text-muted-foreground">// NET</p>
                <h1 className="text-2xl text-primary">NET Architectures</h1>
                <p className="text-sm text-muted-foreground">Design them floor by floor: the board prices them, checks them against the rules and lists what to craft. Yours are only yours until you share a view-only link.</p>
            </div>
            <Card className="space-y-3">
                <CardTitle>Start one</CardTitle>
                <form
                    className="flex flex-wrap items-end gap-3"
                    onSubmit={(e) => {
                        e.preventDefault();
                        create.mutate();
                    }}
                >
                    <div className="min-w-48 flex-1">
                        <Label htmlFor="net-name">Name</Label>
                        <Input id="net-name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="e.g. Safehouse, the Kestrel's rig" />
                    </div>
                    <label className="flex cursor-pointer items-center gap-2 pb-2 text-sm">
                        <input type="checkbox" checked={vehicle} onChange={(e) => setVehicle(e.target.checked)} className="size-4 cursor-pointer accent-[var(--color-primary)]" />
                        For a vehicle (floor 0, 6 floors at most)
                    </label>
                    <Button type="submit" disabled={create.isPending}>
                        Start
                    </Button>
                </form>
            </Card>
            {!nets ? (
                <Loading>jacking in...</Loading>
            ) : nets.length ? (
                <div className="grid gap-3 md:grid-cols-2">
                    {nets.map((n) => (
                        <Link key={n.id} to={`/net/${n.id}`} className="cut-frame block space-y-2 p-4 hover:[--frame:var(--color-primary)]">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="font-display text-primary">{netTitle(n)}</span>
                                {n.forVehicle && <Badge variant="muted">Vehicle</Badge>}
                                {n.shareToken && <Badge variant="accent">Shared</Badge>}
                                {n.bought ? <Badge variant="success">Bought</Badge> : !n.valid && <Badge variant="destructive">Fails checks</Badge>}
                            </div>
                            <p className="text-sm text-muted-foreground">
                                {n.floors} floors · <Eb amount={n.total} /> · changed {timeAgo(n.updatedAt)}
                            </p>
                        </Link>
                    ))}
                </div>
            ) : (
                <Say>no NET Architectures yet. Start one above.</Say>
            )}
        </div>
    );
}

/** One of the player's own (admins can look at anyone's). */
export function OwnNetPage() {
    const { netId } = useParams();
    const { data: net, isError } = useOwnNet(netId);
    const runners = useMyRunners().data ?? [];
    if (isError) return <Say>no such NET Architecture.</Say>;
    if (!net) return <Loading>jacking in...</Loading>;
    return (
        <NetBuilder
            net={net}
            place={{
                url: `/api/net/${net.id}`,
                queryKey: ownNetKey(net.id),
                back: { to: '/net', label: 'NET Architectures' },
                badge: net.forVehicle ? 'Vehicle' : 'Yours',
                crafters: runners,
                afterDelete: '/net',
                copyUrl: `/api/net/${net.id}/copy`,
                extra: net.canEdit ? <NetSharing net={net} /> : undefined,
            }}
        />
    );
}

/** A shared link: anyone signed in can look and save a copy. Its owner goes to their own page. */
export function SharedNetPage() {
    const { token } = useParams();
    const navigate = useNavigate();
    const { data: net, isError } = useSharedNet(token);
    const mine = !!net && net.canEdit && !net.crewId;
    useEffect(() => {
        if (mine) navigate(`/net/${net.id}`, { replace: true });
    }, [mine, net?.id, navigate]);

    if (isError) return <Say>that link doesn't work any more. Ask for a new one.</Say>;
    if (!net || mine) return <Loading>jacking in...</Loading>;
    return (
        <NetBuilder
            net={{ ...net, canEdit: false }}
            place={{
                url: '',
                queryKey: ['net-designs', 'shared', token],
                back: { to: '/net', label: 'NET Architectures' },
                badge: net.forVehicle ? 'Vehicle · view only' : 'View only',
                crafters: [],
                afterDelete: '/net',
                copyUrl: `/api/net/shared/${token}/copy`,
            }}
        />
    );
}
