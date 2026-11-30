import { SERVER_ROOM_BUDGET } from '@shared/hq';
import { analyse, type NetCrafter, type NetDesign, type NetSettings, type NetView } from '@shared/net';
import { canDesignNet, canSeeInventory } from '@shared/permissions';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { ConfirmButton, Loading, Say } from '@/components/common';
import { NetDiagram } from '@/components/net/diagram';
import { NetEditor } from '@/components/net/editor';
import { eb, netTitle } from '@/components/net/net-list';
import { NetCosts, NetCrafting, NetRules, NetSummaryCard } from '@/components/net/report';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api, netKey, useAction, useCrew, useCrewHq, useNet, useUser } from '@/lib/api';
import { useUnsavedChanges } from '@/lib/unsaved';

interface Draft {
    name: string;
    design: NetDesign;
    settings: NetSettings;
    crafter: NetCrafter;
}

const draftOf = (net: NetView): Draft => ({ name: net.name, design: net.design, settings: net.settings, crafter: net.crafter });

/**
 * A crew's NET Architecture: build it floor by floor (whoever keeps the hideout and the crew's
 * Netrunners), see it laid out like the book's, and what it costs and takes to craft. The crew's
 * players can look.
 */
export function CrewNetPage() {
    const { id, netId } = useParams();
    const me = useUser();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { data: crew, isError: noCrew } = useCrew(id);
    const inside = !!crew && canSeeInventory(me, crew);
    const { data: net, isError } = useNet(inside ? crew.id : undefined, netId);
    const { data: hq } = useCrewHq(crew?.id ?? '', inside);
    const [base, setBase] = useState<NetView | null>(null);
    const [draft, setDraft] = useState<Draft | null>(null);
    const dirty = !!base && !!draft && JSON.stringify(draft) !== JSON.stringify(draftOf(base));
    useUnsavedChanges(dirty);

    // Take what's saved, unless there are changes here: then a newer save waits until these are dealt with
    useEffect(() => {
        if (net && (!base || !dirty)) {
            setBase(net);
            setDraft(draftOf(net));
        }
    }, [net?.updatedAt, net?.id]);

    const save = useMutation({
        mutationFn: () => api<NetView>(`/api/crews/${crew!.id}/net/${netId}`, 'PUT', { ...draft, updatedAt: base!.updatedAt }),
        onSuccess: (saved) => {
            queryClient.setQueryData(netKey(crew!.id, saved.id), saved);
            void queryClient.invalidateQueries({ queryKey: ['crews', crew!.id, 'net'], exact: true });
            setBase(saved);
            setDraft(draftOf(saved));
            toast.success('design saved.');
        },
        onError: (err) => toast.error(err.message),
    });
    const markBought = useAction(() => api(`/api/crews/${crew!.id}/net/${netId}/bought`, 'POST'), 'marked bought.');
    const clearBought = useAction(() => api(`/api/crews/${crew!.id}/net/${netId}/bought`, 'DELETE'), 'no longer marked bought.');
    const remove = useAction(() => api(`/api/crews/${crew!.id}/net/${netId}`, 'DELETE'), 'NET Architecture deleted.', () => navigate(`/crews/${crew!.slug}/hq`));

    const report = useMemo(() => (draft && net ? analyse(draft.design, draft.settings, { vehicle: net.kind === 'vehicle', bought: net.boughtDesign }) : null), [draft, net]);

    if (noCrew || isError) return <Say>no such NET Architecture.</Say>;
    if (!crew) return <Loading>scanning...</Loading>;
    if (!inside) return <Say>only the crew can see its NET Architectures.</Say>;
    if (!net || !draft || !base || !report) return <Loading>jacking in...</Loading>;

    const canEdit = canDesignNet(me, crew);
    const set = (patch: Partial<Draft>) => setDraft({ ...draft, ...patch });
    const budget = net.kind === 'hq' && hq?.improvements.some((i) => i.key === 'server-room') ? SERVER_ROOM_BUDGET : null;
    const stale = net.updatedAt !== base.updatedAt;
    const vehicle = net.kind === 'vehicle';

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-end gap-3">
                <div className="min-w-0 flex-1">
                    <Link to={`/crews/${crew.slug}/hq`} className="text-xs tracking-widest text-muted-foreground hover:underline">
                        // {crew.name} HQ · NET
                    </Link>
                    {canEdit ? (
                        <Input value={draft.name} maxLength={80} onChange={(e) => set({ name: e.target.value })} placeholder={netTitle({ ...net, name: '' })} aria-label="Name" className="mt-1 max-w-lg font-display text-lg" />
                    ) : (
                        <h1 className="text-2xl text-primary">{netTitle(net)}</h1>
                    )}
                </div>
                <Badge variant="muted">{vehicle ? `Vehicle: ${net.vehicle?.nickname || net.vehicle?.name}` : 'HQ'}</Badge>
                {net.bought && <Badge variant="success">Bought</Badge>}
            </div>

            {canEdit && (
                <div className="flex flex-wrap items-center gap-2">
                    <Button disabled={!dirty || save.isPending} onClick={() => save.mutate()}>
                        Save
                    </Button>
                    {dirty && (
                        <Button variant="ghost" onClick={() => setDraft(draftOf(base))}>
                            Discard changes
                        </Button>
                    )}
                    <span className="flex-1" />
                    <ConfirmButton
                        variant="default"
                        label={net.bought ? 'Mark additions bought' : 'Mark bought'}
                        title={net.bought ? 'Mark what was added as bought?' : `Mark it bought for ${eb(report.total)}?`}
                        description={
                            net.bought
                                ? `Records ${eb(report.sinceBought ?? 0)} of new floors and items as bought, and posts it in the crew chat. The board doesn't move the eddies: take them off whoever paid.`
                                : `Records it as bought: ${eb(report.purchase)} to buy and ${eb(report.materials)} in materials. It's posted in the crew chat. The board doesn't move the eddies: take them off whoever paid.`
                        }
                        onConfirm={() => markBought.mutate()}
                        disabled={dirty || report.issues.length > 0 || (!!net.bought && !report.sinceBought)}
                    />
                    {net.bought && (
                        <ConfirmButton size="sm" label="Not bought" title="Forget it was bought?" description="For a mistaken mark: what was bought is forgotten, so everything is priced as new again." onConfirm={() => clearBought.mutate()} />
                    )}
                    <ConfirmButton size="sm" label="Delete" title={`Delete ${netTitle(net)}?`} description="The whole design goes. It can't be undone." onConfirm={() => remove.mutate()} />
                </div>
            )}
            {canEdit && dirty && report.issues.length === 0 && <p className="text-xs text-muted-foreground">Save before marking it bought.</p>}
            {stale && dirty && (
                <div role="alert" className="cut flex flex-wrap items-center gap-3 bg-destructive px-4 py-2 text-sm text-destructive-foreground [--cut:8px]">
                    Someone else saved this design while you worked. Saving yours will be refused.
                    <Button size="sm" variant="outline" className="text-foreground" onClick={() => {
                            setBase(net);
                            setDraft(draftOf(net));
                        }}>
                        Take theirs
                    </Button>
                </div>
            )}

            <NetSummaryCard report={report} budget={budget} bought={net.bought} />

            <Tabs defaultValue="design">
                <TabsList>
                    <TabsTrigger value="design">Design</TabsTrigger>
                    <TabsTrigger value="costs">Costs and crafting</TabsTrigger>
                    <TabsTrigger value="rules">House rules</TabsTrigger>
                </TabsList>
                <TabsContent value="design">
                    <div className={canEdit ? 'grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]' : undefined}>
                        {canEdit && (
                            <Card>
                                <CardTitle help="floors run down from the entry. side branches split off the main branch from floor 3, and the main branch goes deepest.">Build</CardTitle>
                                <NetEditor design={draft.design} settings={draft.settings} vehicle={vehicle} issues={report.issues} onChange={(design) => set({ design })} />
                            </Card>
                        )}
                        <Card className="xl:sticky xl:top-4">
                            <CardTitle>Layout</CardTitle>
                            <NetDiagram design={draft.design} issues={report.issues} />
                        </Card>
                    </div>
                </TabsContent>
                <TabsContent value="costs" className="space-y-5">
                    <NetCrafting report={report} crafter={draft.crafter} settings={draft.settings} crew={crew} canEdit={canEdit} onChange={(crafter) => set({ crafter })} />
                    <NetCosts report={report} />
                </TabsContent>
                <TabsContent value="rules">
                    <NetRules settings={draft.settings} canEdit={canEdit} onChange={(settings) => set({ settings })} />
                </TabsContent>
            </Tabs>
        </div>
    );
}
