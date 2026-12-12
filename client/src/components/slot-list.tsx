import type { GigView, RunnerCard } from '@shared/schemas';
import { groupSlots } from '@shared/slots';
import { X } from 'lucide-react';
import { ConfirmButton, Icon, liveKey } from '@/components/common';
import { RoleTag, RunnerChip } from '@/components/runner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { overlineClass } from '@/components/ui/card';
import { useFormatSession } from '@/lib/time';
import { cn } from '@/lib/utils';

/** Who's on the gig, grouped by crew, then the reserves, each with their role on the right. Pass the remove handlers to show admin buttons. */
export function SlotList({
    gig,
    onKick,
    onUnreserve,
    onOpenCrew,
}: {
    gig: GigView;
    onKick?: (slotId: string) => void;
    onUnreserve?: (userId: string) => void;
    /** Lets anyone take a crew's reserved slots. */
    onOpenCrew?: (crewId: string) => void;
}) {
    const formatSession = useFormatSession();
    // Pushed right, ahead of any remove button. Unknown runners have no role.
    const role = (r: RunnerCard) => (r.role ? <RoleTag role={r.role} rank={r.ranks?.[r.role]} small className="ml-auto" /> : <span className="ml-auto" />);
    const remove = (onClick: () => void) => (
        <Button variant="ghost" size="icon" className="shrink-0" title="Remove" aria-label="Remove" onClick={onClick}>
            <X className="size-4" />
        </Button>
    );

    return (
        <div className="space-y-4">
            {groupSlots(gig.slots).map((group) => (
                <div key={group.crew?.id ?? 'any'}>
                    <div className="mb-1 flex items-center gap-2">
                        <p className={overlineClass}>{group.crew ? group.crew.name : 'Freelance'}</p>
                        {group.crew && onOpenCrew && (
                            <ConfirmButton
                                variant="outline"
                                size="sm"
                                className="ml-auto"
                                label="Open to anyone"
                                title={`Open ${group.crew.name}'s slots to anyone?`}
                                description="Their open slots stop being held for the crew: any runner can take them. Runners already in a slot keep it."
                                onConfirm={() => onOpenCrew(group.crew!.id)}
                            />
                        )}
                    </div>
                    <ul className="space-y-1">
                        {group.slots.map((slot) => (
                            <li key={liveKey(slot.id, slot)} className="live-in flex min-h-8 items-center gap-2">
                                <Icon name={slot.runner ? 'slot_filled' : 'slot_open'} />
                                {slot.runner ? <RunnerChip runner={slot.runner} /> : <span className="text-muted-foreground">open{slot.unlimited && ', no limit'}</span>}
                                {slot.runner && gig.sessionAt && slot.state !== 'confirmed' && (
                                    <Badge variant="muted" title={slot.confirmBy ? `Dropped if not confirmed by ${formatSession(slot.confirmBy)}` : undefined}>
                                        {slot.state}
                                        {slot.confirmBy && ` · by ${formatSession(slot.confirmBy)}`}
                                    </Badge>
                                )}
                                {slot.runner && role(slot.runner)}
                                {slot.runner && onKick && remove(() => onKick(slot.id))}
                            </li>
                        ))}
                    </ul>
                </div>
            ))}

            {gig.reserves.length > 0 && (
                <div>
                    <p className={cn('mb-1', overlineClass)}>Reserves</p>
                    <ol className="space-y-1">
                        {gig.reserves.map((r, i) => (
                            <li key={liveKey(r.ownerId ?? r.id, r)} className="live-in flex min-h-8 items-center gap-2">
                                <span className="w-4 text-xs text-muted-foreground">{i + 1}.</span>
                                <RunnerChip runner={r} />
                                {role(r)}
                                {onUnreserve && r.ownerId && remove(() => onUnreserve(r.ownerId!))}
                            </li>
                        ))}
                    </ol>
                </div>
            )}
        </div>
    );
}
