import { type GigView, isLive, OLD_GIGS_PAGE } from '@shared/schemas';
import { useState } from 'react';
import { liveKey, Loading, Say } from '@/components/common';
import { CardPages } from '@/components/card-pages';
import { GigCard } from '@/components/gig-card';
import { Button } from '@/components/ui/button';
import { PageTabs } from '@/components/ui/tabs';
import { useGigs, useUser } from '@/lib/api';
import { useOlderGigs, withOlder } from '@/lib/old-gigs';
import { useNewMarkers } from '@/lib/seen';

const isDone = (g: GigView) => g.status === 'completed' || g.status === 'cancelled';

/**
 * Drafts and pending gigs only reach people who can see them: admins (not in player view), and
 * fixers for their own. So those tabs only show for them, when there's something in them. Signed up
 * shows once you're on a gig.
 */
const TABS: { key: string; label: string; filter: (gig: GigView, me: string) => boolean }[] = [
    { key: 'live', label: 'Live', filter: (g) => isLive(g.status) },
    // Live gigs one of your runners is on, or waiting for a place on
    { key: 'mine', label: 'Signed up', filter: (g, me) => isLive(g.status) && [...g.slots.map((s) => s.runner), ...g.reserves].some((r) => r?.ownerId === me) },
    { key: 'drafts', label: 'Drafts', filter: (g) => g.status === 'draft' },
    { key: 'pending', label: 'Pending', filter: (g) => g.status === 'pending' || g.status === 'rejected' },
    { key: 'old', label: 'Old gigs', filter: isDone },
];

export function Board() {
    const me = useUser();
    const { data: gigs, isPending } = useGigs();
    const fresh = useNewMarkers(me.id, 'gigs', gigs?.filter((g) => isLive(g.status)).map((g) => g.id));
    // The list has only the newest finished gigs; older ones load a page at a time from the Old gigs tab
    const done = gigs?.filter(isDone) ?? [];
    const [showOlder, setShowOlder] = useState(false);
    const older = useOlderGigs(done.at(-1)?.id, showOlder);
    if (isPending) return <Loading>pulling records...</Loading>;

    // A full first page means there may be older ones
    const moreOld = showOlder ? older.more : done.length >= OLD_GIGS_PAGE;
    const all = withOlder(gigs, older.gigs);

    return (
        <PageTabs
            empty={
                <div data-tour="gig">
                    <Say>nothing on the wire.</Say>
                </div>
            }
            tabs={TABS.map((t) => {
                const list = all.filter((g) => t.filter(g, me.id));
                const cards = <CardPages id={`gigs-${t.key}`} items={list} className="card-rows sm:[--cols:2] lg:[--cols:3] 3xl:[--cols:5]" card={(g) => <GigCard key={liveKey(g.id, g)} gig={g} isNew={fresh.has(g.id)} />} />;
                return {
                    key: t.key,
                    label: t.label,
                    count: list.length,
                    content:
                        t.key === 'old' && moreOld ? (
                            <div className="space-y-4">
                                {cards}
                                <div className="flex justify-end">
                                    <Button variant="outline" disabled={older.loading} onClick={() => (showOlder ? void older.next() : setShowOlder(true))}>
                                        {older.loading ? 'Pulling older gigs...' : 'Older gigs'}
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            cards
                        ),
                };
            })}
        />
    );
}
