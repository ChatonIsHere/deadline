import { SERVER_ROOM_BUDGET } from '@shared/hq';
import { canSeeInventory } from '@shared/permissions';
import { useParams } from 'react-router';
import { Loading, Say } from '@/components/common';
import { NetBuilder } from '@/components/net/builder';
import { netKey, useCrew, useCrewHq, useNet, useUser } from '@/lib/api';

/**
 * A crew's NET Architecture, kept with the crew: whoever sets up its inventory and the crew's
 * Netrunners build it, and the crew's players can look (and copy it into their own).
 */
export function CrewNetPage() {
    const { id, netId } = useParams();
    const me = useUser();
    const { data: crew, isError: noCrew } = useCrew(id);
    const inside = !!crew && canSeeInventory(me, crew);
    const { data: net, isError } = useNet(inside ? crew.id : undefined, netId);
    const { data: hq } = useCrewHq(crew?.id ?? '', inside);

    if (noCrew || isError) return <Say>no such NET Architecture.</Say>;
    if (!crew) return <Loading>pulling records...</Loading>;
    if (!inside) return <Say>only the crew can see its NET Architectures.</Say>;
    if (!net) return <Loading>pulling records...</Loading>;

    const serverRoom = hq?.improvements.some((i) => i.key === 'server-room');
    return (
        <NetBuilder
            net={net}
            place={{
                url: `/api/crews/${crew.id}/net/${net.id}`,
                queryKey: netKey(crew.id, net.id),
                back: { to: `/crews/${crew.slug}/net`, label: `${crew.name} HQ · NET` },
                badge: net.kind === 'vehicle' ? `Vehicle: ${net.vehicle?.nickname || net.vehicle?.name}` : 'HQ',
                crafters: crew.members.filter((m) => m.status === 'active'),
                budget: net.kind === 'hq' && serverRoom ? SERVER_ROOM_BUDGET : null,
                afterDelete: `/crews/${crew.slug}/net`,
                copyUrl: `/api/net/${net.id}/copy`,
                crew: true,
                byline: crew.name,
            }}
        />
    );
}
