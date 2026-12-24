import { analyse, buyEverything, changesBetween, NET_HOUSE, type NetCrafter, type NetDesign, type NetView } from '@shared/net';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, Copy, ImageDown, Link2 } from 'lucide-react';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { ConfirmButton, ConfirmDialog, Eb, Help } from '@/components/common';
import { NetDiagram } from '@/components/net/diagram';
import { NetEditor } from '@/components/net/editor';
import { canCopyImage, copyNetImage, drawNet, saveNetImage } from '@/components/net/export-image';
import { netTitle } from '@/components/net/net-list';
import { type Crafter, NetChanges, NetCosts, NetCrafting, NetSummaryCard } from '@/components/net/report';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { MoreMenu } from '@/components/ui/menu';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api, useAction, useUser } from '@/lib/api';
import { useUnsavedChanges } from '@/lib/unsaved';
import { eb } from '@shared/money';

interface Draft {
    name: string;
    design: NetDesign;
    crafter: NetCrafter;
}

const draftOf = (net: NetView): Draft => ({ name: net.name, design: net.design, crafter: net.crafter });

export interface NetPlace {
    /** The API address of this architecture */
    url: string;
    /** Its query key, to update after a save */
    queryKey: unknown[];
    /** Where "back" goes, and what it says */
    back: { to: string; label: string };
    /** What it is, on a badge */
    badge: string;
    /** Who can be picked to craft */
    crafters: Crafter[];
    /** The Server Room's budget, for a crew HQ's */
    budget?: number | null;
    /** Where to go once it's deleted */
    afterDelete: string;
    /** Where copying it into the player's own posts to, if they can */
    copyUrl?: string;
    /** Marking bought posts in the crew chat */
    crew?: boolean;
    /** More above the summary: sharing */
    extra?: ReactNode;
    /** Whose it is, on the exported picture */
    byline?: string;
}

/**
 * The NET Architecture designer: build it floor by floor (if they can change it), see it laid out
 * like the book's, and what it costs and takes to craft. Used for a player's own, a crew's and a
 * shared link's (view only).
 */
export function NetBuilder({ net, place }: { net: NetView; place: NetPlace }) {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [base, setBase] = useState<NetView>(net);
    const [draft, setDraft] = useState<Draft>(() => draftOf(net));
    const dirty = JSON.stringify(draft) !== JSON.stringify(draftOf(base));

    // Take a newer save, unless there are changes here: then it waits until these are dealt with
    useEffect(() => {
        if (!dirty) {
            setBase(net);
            setDraft(draftOf(net));
        }
    }, [net.updatedAt, net.id]);

    const save = useMutation({
        mutationFn: () => api<NetView>(place.url, 'PUT', { ...draft, updatedAt: base.updatedAt }),
        onSuccess: (saved) => {
            queryClient.setQueryData(place.queryKey, saved);
            setBase(saved);
            setDraft(draftOf(saved));
            toast.success('design saved.');
        },
        onError: (err) => toast.error(err.message),
    });
    const markBought = useAction(() => api(`${place.url}/bought`, 'POST'), 'marked bought.');
    const clearBought = useAction(() => api(`${place.url}/bought`, 'DELETE'), 'no longer marked bought.');
    const remove = useAction(() => api(place.url, 'DELETE'), 'NET Architecture deleted.', () => navigate(place.afterDelete));
    const copy = useAction(
        () => api<NetView>(place.copyUrl!, 'POST'),
        'copied into your NET Architectures.',
        (made) => navigate(`/net/${made.id}`),
    );

    // Not part of the design: what an admin says is already made, whatever's being changed here
    const me = useUser();
    const markCrafted = useAction(
        (input: { keys: string[]; crafted: boolean }) => api<NetView>(`${place.url}/crafted`, 'PUT', input),
        (saved) => (queryClient.setQueryData(place.queryKey, saved), 'crafting updated.'),
    );

    const [showChanges, setShowChanges] = useState(false);
    const [confirming, setConfirming] = useState<'unbought' | 'delete' | null>(null);
    // A crew HQ's first setup comes out of the Server Room's budget, bought, not crafted; after that, costs are as normal
    const setup = !!place.budget && !net.bought;
    const report = useMemo(() => analyse(draft.design, NET_HOUSE, { vehicle: net.forVehicle, bought: net.boughtDesign, buyOnly: setup, crafted: net.crafted }), [draft, net.forVehicle, net.boughtDesign, setup, net.crafted]);
    const canEdit = net.canEdit;
    const set = (patch: Partial<Draft>) => setDraft({ ...draft, ...patch });
    const stale = net.updatedAt !== base.updatedAt;
    const chat = place.crew ? ' It is posted in the crew chat.' : '';
    // What the unsaved changes do: line by line against what's saved, with their cost
    const saved = useMemo(() => analyse(base.design, NET_HOUSE, { vehicle: net.forVehicle, bought: net.boughtDesign, buyOnly: setup, crafted: net.crafted }), [base, net.forVehicle, net.boughtDesign, setup, net.crafted]);
    const changes = useMemo(() => {
        if (!dirty) return null;
        const notes = [
            ...(draft.name !== base.name ? [`Renamed "${draft.name || netTitle({ ...net, name: '' })}"`] : []),
            ...(draft.crafter.runnerId !== base.crafter.runnerId ? ['Crafter changed'] : []),
        ];
        return { lines: changesBetween(saved, report), notes, before: saved };
    }, [dirty, draft, base, saved, report, net]);
    const budget = place.budget ?? 0;
    // What the changes come to, on the Save button; the list itself in a dialog and in the leave prompt
    const changeList = changes && <NetChanges lines={changes.lines} notes={changes.notes} before={changes.before} after={report} />;
    useUnsavedChanges(dirty, changeList);
    const delta = report.total - saved.total;
    const covered = Math.min(report.total, budget);
    const title = draft.name || netTitle(net);
    const picture = () => drawNet(draft.design, report, { title, byline: place.byline ?? (net.ownerName ? `by ${net.ownerName}` : '') });
    const fail = (err: unknown) => toast.error(err instanceof Error ? err.message : "Couldn't make the picture.");

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-end gap-3">
                <div className="min-w-0 flex-1">
                    <Button asChild variant="ghost" size="sm" className="-ml-3">
                        <Link to={place.back.to}>
                            <ChevronLeft /> {place.back.label}
                        </Link>
                    </Button>
                    {canEdit ? (
                        <Input value={draft.name} maxLength={80} onChange={(e) => set({ name: e.target.value })} placeholder={netTitle({ ...net, name: '' })} aria-label="Name" className="mt-1 max-w-lg font-display text-lg" />
                    ) : (
                        <h1 className="text-2xl text-primary">{netTitle(net)}</h1>
                    )}
                    {!canEdit && net.ownerName && <p className="text-sm text-muted-foreground">by {net.ownerName}</p>}
                </div>
                <Badge variant="muted">{place.badge}</Badge>
                {net.bought && <Badge variant="success">Bought</Badge>}
            </div>

            <div className="flex flex-wrap items-center gap-2">
                {canEdit && (
                    <>
                        <Button disabled={!dirty || save.isPending} onClick={() => save.mutate()}>
                            Save{dirty && delta !== 0 && <span className="tabular-nums opacity-80"> · {delta > 0 ? '+' : '−'}<Eb amount={Math.abs(delta)} /></span>}
                        </Button>
                        <Button variant="ghost" size="sm" disabled={!dirty} onClick={() => setShowChanges(true)}>
                            What changed
                        </Button>
                        <Button variant="ghost" size="sm" disabled={!dirty} onClick={() => setDraft(draftOf(base))}>
                            Discard
                        </Button>
                        <Dialog open={showChanges && dirty} onOpenChange={setShowChanges}>
                            <DialogContent className="max-w-2xl">
                                <DialogTitle>What changed</DialogTitle>
                                <DialogDescription>Since it was last saved. Nothing is kept until you press Save.</DialogDescription>
                                <div className="mt-4 max-h-[60vh] overflow-y-auto">{changeList}</div>
                            </DialogContent>
                        </Dialog>
                    </>
                )}
                <span className="flex-1" />
                <Button variant="outline" size="sm" title="Save the layout as a picture (PNG)" onClick={() => void picture().then((c) => saveNetImage(c, title)).catch(fail)}>
                    <ImageDown className="size-3.5" /> Save image
                </Button>
                {canCopyImage() && (
                    <Button variant="ghost" size="sm" title="Copy the layout as a picture, to paste into Discord" onClick={() => void copyNetImage(picture()).then(() => toast.success('picture copied.')).catch(fail)}>
                        Copy image
                    </Button>
                )}
                {place.copyUrl && (
                    <Button variant="outline" size="sm" disabled={dirty || copy.isPending} title={dirty ? 'Save first: the copy is of what is saved.' : undefined} onClick={() => copy.mutate()}>
                        <Copy className="size-3.5" /> Save a copy to mine
                    </Button>
                )}
                {canEdit && (
                    <>
                        {/* Now and then, and they lose something: under More, each asking first */}
                        <MoreMenu
                            items={[
                                net.bought && { key: 'unbought', label: 'Not bought', hint: 'for a mistaken mark', danger: true, onSelect: () => setConfirming('unbought') },
                                { key: 'delete', label: 'Delete', danger: true, onSelect: () => setConfirming('delete') },
                            ]}
                        />
                        <ConfirmDialog
                            open={confirming === 'unbought'}
                            onOpenChange={(open) => setConfirming(open ? 'unbought' : null)}
                            title="Forget it was bought?"
                            description="For a mistaken mark: what was bought is forgotten, so everything is priced as new again."
                            onConfirm={() => clearBought.mutate()}
                        />
                        <ConfirmDialog
                            open={confirming === 'delete'}
                            onOpenChange={(open) => setConfirming(open ? 'delete' : null)}
                            title={`Delete ${netTitle(net)}?`}
                            description="The whole design goes, and any link to it stops working. It can't be undone."
                            onConfirm={() => remove.mutate()}
                        />
                        {/* Yellow is Save's: this one records what's done */}
                        <ConfirmButton
                            variant="accent"
                            size="sm"
                            label={setup ? 'Finish initial setup' : net.bought ? 'Mark additions bought' : 'Mark bought'}
                            title={setup ? "Finish the HQ's initial setup?" : net.bought ? 'Mark what was added as bought?' : `Mark it bought for ${eb(report.total)}?`}
                            description={
                                setup
                                    ? `The Server Room's ${eb(budget)} budget covers ${eb(covered)}${report.total > budget ? `, and the crew pays the other ${eb(report.total - budget)}` : `; the ${eb(budget - report.total)} left over is lost`}. After this, changes are priced as normal.${chat}`
                                    : net.bought
                                      ? `Records ${eb(report.sinceBought ?? 0)} of new floors and items as bought.${chat}`
                                      : `Records it as bought: ${eb(report.purchase)} to buy and ${eb(report.materials)} in materials.${chat}`
                            }
                            onConfirm={() => markBought.mutate()}
                            disabled={dirty || report.issues.length > 0 || (!!net.bought && !report.sinceBought)}
                        />
                    </>
                )}
            </div>
            {canEdit && dirty && report.issues.length === 0 && <p className="text-xs text-muted-foreground">Save before marking it bought.</p>}
            {stale && dirty && (
                <div role="alert" className="cut flex flex-wrap items-center gap-3 bg-destructive px-4 py-2 text-sm text-destructive-foreground [--cut:8px]">
                    Someone else saved this design while you worked. Saving yours will be refused.
                    <Button
                        size="sm"
                        variant="outline"
                        className="text-foreground"
                        onClick={() => {
                            setBase(net);
                            setDraft(draftOf(net));
                        }}
                    >
                        Take theirs
                    </Button>
                </div>
            )}
            {place.extra}

            {canEdit && setup && report.lines.some((l) => l.how === 'craft') && (
                <div role="alert" className="cut flex flex-wrap items-center gap-3 bg-destructive px-4 py-2 text-sm text-destructive-foreground [--cut:8px]">
                    The initial setup is bought with the Server Room's budget, so nothing can be crafted.
                    <Button size="sm" variant="outline" className="text-foreground" onClick={() => set({ design: buyEverything(draft.design) })}>
                        Buy everything instead
                    </Button>
                </div>
            )}
            <NetSummaryCard report={report} budget={setup ? budget : null} bought={net.bought} />

            <Tabs defaultValue="design">
                <TabsList>
                    <TabsTrigger value="design">Design</TabsTrigger>
                    <TabsTrigger value="costs">Costs and crafting</TabsTrigger>
                </TabsList>
                <TabsContent value="design">
                    <div className={canEdit ? 'grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]' : undefined}>
                        {canEdit && (
                            <Card>
                                <CardTitle help="floors run down from the entry. side branches split off the main branch from floor 3, and the main branch goes deepest.">Build</CardTitle>
                                <NetEditor design={draft.design} settings={NET_HOUSE} vehicle={net.forVehicle} issues={report.issues} buyOnly={setup} onChange={(design) => set({ design })} />
                            </Card>
                        )}
                        <Card className="xl:sticky xl:top-4">
                            <CardTitle>Layout</CardTitle>
                            <NetDiagram design={draft.design} issues={report.issues} />
                        </Card>
                    </div>
                </TabsContent>
                <TabsContent value="costs" className="space-y-5">
                    <NetCrafting report={report} crafter={draft.crafter} crafterName={net.crafterName} runners={place.crafters} canEdit={canEdit} buyOnly={setup} onChange={(crafter) => set({ crafter })} mark={me.isAdmin && place.url && !setup ? { blocked: dirty || markCrafted.isPending, unsaved: dirty, run: markCrafted.mutate } : undefined} />
                    <NetCosts report={report} />
                </TabsContent>
            </Tabs>
        </div>
    );
}

/** For a player's own: a view-only link anyone signed in can open, or none. */
export function NetSharing({ net }: { net: NetView }) {
    const link = net.shareToken ? `${location.origin}/net/shared/${net.shareToken}` : null;
    const share = useAction(() => api(`/api/net/${net.id}/share`, 'POST'), net.shareToken ? 'new link made: the old one stopped working.' : 'view-only link made.');
    const unshare = useAction(() => api(`/api/net/${net.id}/share`, 'DELETE'), 'link turned off.');
    return (
        <Card className="flex flex-wrap items-center gap-2">
            <Link2 className="size-4 shrink-0 text-accent" />
            {link ? (
                <>
                    <Input readOnly value={link} onFocus={(e) => e.target.select()} aria-label="View-only link" className="min-w-0 flex-1 text-sm" />
                    <Button size="sm" variant="outline" onClick={() => void navigator.clipboard.writeText(link).then(() => toast.success('link copied.'))}>
                        Copy link
                    </Button>
                    <ConfirmButton size="sm" label="New link" title="Make a new link?" description="The old link stops working. Anyone who still needs to look will need the new one." onConfirm={() => share.mutate()} />
                    <ConfirmButton size="sm" label="Stop sharing" title="Stop sharing it?" description="The link stops working. You can share it again later with a new link." onConfirm={() => unshare.mutate()} />
                </>
            ) : (
                <>
                    <p className="flex flex-1 items-center gap-2 text-sm text-muted-foreground">
                        Only you can see this.
                        <Help>a view-only link lets anyone signed in to the board look at it and save a copy.</Help>
                    </p>
                    <Button size="sm" variant="outline" disabled={share.isPending} onClick={() => share.mutate()}>
                        Share view-only
                    </Button>
                </>
            )}
        </Card>
    );
}
