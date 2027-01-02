import { type GigView, isLive } from '@shared/schemas';
import { slotCount } from '@shared/slots';
import { GigStamp, Icon, LinkCard, NewTag, Pay, StatusBadge } from '@/components/common';
import { DangerTag } from '@/components/gig-danger';
import { OperationStrip } from '@/components/operation';
import { StaggeredImage } from '@/components/staggered-image';
import { overlineClass } from '@/components/ui/card';
import { useFormatSession } from '@/lib/time';
import { mediumUrl } from '@/lib/api';
import { cn } from '@/lib/utils';

/** `isNew`: this device hasn't shown it yet (lib/seen.ts). */
export function GigCard({ gig, isNew }: { gig: GigView; isNew?: boolean }) {
    const formatSession = useFormatSession();
    // A pip per slot, unless there's no telling how many that will be, or it's every team's
    const pips = !gig.operation && !gig.slots.some((s) => s.unlimited);
    // An Operation's next: the first of its teams still to play
    const next = (gig.operation?.teams ?? []).flatMap((t) => (isLive(t.status) && t.sessionAt ? [t.sessionAt] : []));
    const sessionAt = gig.sessionAt ?? (next.length ? Math.min(...next) : null);
    // The picture runs to the card's edge, and the card's corner is cut to match the picture's
    // frame: 72 + 2 x 4 margin at 1280 wide, so 6.25% of the card's width (cqw of the wrapper)
    return (
        <div className="@container" data-tour="gig">
            <LinkCard to={`/gigs/${gig.ref}`} seed={gig} className={cn('relative', gig.operation && '[--frame-w:4px]', gig.imageId && '[--cut:6.25cqw]')}>
                <GigStamp status={gig.status} className="top-1/3 right-4 -rotate-12 text-xl" />
                {gig.imageId && <StaggeredImage src={mediumUrl(gig.imageId)} className="-mx-4 -mt-4 mb-3 aspect-video w-[calc(100%+2rem)] max-w-none object-cover" />}
                {gig.operation && <OperationStrip teams={gig.operation.teams.length} className={cn('-mx-4 mb-3', gig.imageId ? '-mt-3' : '-mt-4')} />}
                <div className="mb-2 flex items-center gap-2">
                    <StatusBadge status={gig.status} />
                    {isNew && <NewTag />}
                    {gig.type && <span className={overlineClass}>{gig.type}</span>}
                    <DangerTag danger={gig.danger} />
                </div>
                <h3 className="mb-2 text-lg leading-tight wrap-anywhere">{gig.name}</h3>
                <p className="mb-4 flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
                    {/* Only a draft can have these blank */}
                    {gig.fixerName && (
                        <span className="flex items-center gap-1">
                            <Icon name="fixer" /> {gig.fixerName}
                        </span>
                    )}
                    {gig.location && (
                        <span className="flex items-center gap-1">
                            <Icon name="location" /> {gig.location}
                        </span>
                    )}
                    {sessionAt && <span className="text-accent">{formatSession(sessionAt)}</span>}
                    {gig.scheduled && <span className="text-accent">posts {formatSession(gig.scheduled.at)}</span>}
                </p>
                <div className="flex items-center justify-between gap-4">
                    <Pay gig={gig} compact />
                    <span className="flex items-center gap-2 text-xs text-muted-foreground">
                        {pips && (
                            <span className="flex gap-0.5">
                                {gig.slots.map((s) => (
                                    <span key={s.id} className={cn('h-3 w-1.5', s.runner ? 'bg-primary' : 'bg-border')} />
                                ))}
                            </span>
                        )}
                        {slotCount(gig.slots)}
                    </span>
                </div>
            </LinkCard>
        </div>
    );
}
