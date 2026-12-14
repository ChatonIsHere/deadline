import type { FileOwner } from '@shared/files';
import type { InventoryLogEntry, InventoryLogView } from '@shared/inventory';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Loading, Say } from '@/components/common';
import { inventoryKey, inventoryUrl } from '@/components/inventory-items';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { api } from '@/lib/api';
import { clock, formatDay, useTimeZone } from '@/lib/time';
import { cn } from '@/lib/utils';

const many = (n: number) => n.toLocaleString('en-GB');
const holding = (n: number) => (n ? `, with ${n === 1 ? 'one thing' : `${many(n)} things`} in it` : '');

/** What happened, under what it happened to: "stored in Shelf". */
function told({ action, container, quantity, was, other }: InventoryLogEntry): string {
    switch (action) {
        case 'stored':
            return `stored in ${container}`;
        case 'took':
            return `taken out of ${container}`;
        case 'out':
            return `moved from ${container}${other && ` to ${other}`}`;
        case 'in':
            return `moved to ${container}${other && ` from ${other}`}`;
        case 'changed':
            return `was ${was}, in ${container}`;
        case 'added':
            return other ? `came with ${other}${holding(quantity)}` : 'container added';
        case 'removed':
            return `container removed${holding(quantity)}`;
        case 'left':
            return `went with ${other}${holding(quantity)}`;
    }
}

const SIGNS: Partial<Record<InventoryLogEntry['action'], { sign: string; tone: string }>> = {
    stored: { sign: '+', tone: 'text-success' },
    in: { sign: '+', tone: 'text-success' },
    took: { sign: '−', tone: 'text-destructive' },
    out: { sign: '−', tone: 'text-destructive' },
    changed: { sign: '', tone: 'text-primary' },
};

/**
 * Who stored, took and moved what, newest first: one container's, or everything's the one looking
 * can see into (InventoryService.history).
 */
export function InventoryHistory({ owner, container, open, onOpenChange }: { owner: FileOwner; container?: { id: string; name: string }; open: boolean; onOpenChange: (open: boolean) => void }) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent aria-describedby={undefined} className="max-w-2xl">
                <DialogTitle help={`who stored, took and moved what, newest first.${container || owner.kind === 'runners' ? '' : ' you see it for the containers you can see into.'}`}>{container ? `History: ${container.name}` : 'Inventory history'}</DialogTitle>
                <div className="mt-4">{open && <Lines owner={owner} container={container?.id} />}</div>
            </DialogContent>
        </Dialog>
    );
}

function Lines({ owner, container }: { owner: FileOwner; container?: string }) {
    const tz = useTimeZone();
    const { data, isError, error, hasNextPage, fetchNextPage, isFetchingNextPage } = useInfiniteQuery({
        queryKey: [...inventoryKey(owner), 'history', container ?? 'all'],
        queryFn: ({ pageParam }) => api<InventoryLogView>(`${inventoryUrl(owner)}/history?${new URLSearchParams({ ...(container && { container }), ...(pageParam && { after: pageParam }) })}`),
        initialPageParam: '',
        getNextPageParam: (last) => (last.more ? last.entries.at(-1)!.id : undefined),
        retry: false,
    });
    if (isError) return <Say>{error.message}</Say>;
    if (!data) return <Loading>going back over it...</Loading>;
    const entries = data.pages.flatMap((p) => p.entries);
    if (!entries.length) return <Say>nothing yet.</Say>;
    return (
        <div className="space-y-4">
            <ul className="divide-y divide-border">
                {entries.map((e) => {
                    const n = SIGNS[e.action];
                    return (
                        <li key={e.id} className="flex items-start gap-3 py-2">
                            <span className={cn('w-12 shrink-0 text-right font-display tabular-nums', n?.tone)}>{n && `${n.sign}${many(e.quantity)}`}</span>
                            <div className="min-w-0 flex-1">
                                <p className="break-words">{e.item || e.container}</p>
                                <p className="text-sm break-words text-muted-foreground">{told(e)}</p>
                                <p className="text-xs text-muted-foreground">
                                    {e.by} · {formatDay(e.at, tz)} {clock(e.at, tz)}
                                </p>
                            </div>
                        </li>
                    );
                })}
            </ul>
            {hasNextPage && (
                <div className="flex justify-end">
                    <Button size="sm" variant="outline" disabled={isFetchingNextPage} onClick={() => void fetchNextPage()}>
                        Show more
                    </Button>
                </div>
            )}
        </div>
    );
}
