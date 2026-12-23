import { Navigate, useParams } from 'react-router';
import { Loading, Say } from '@/components/common';
import { NOMAD_ROLE } from '@shared/motorpool';
import { Garage } from '@/components/garage';
import { hasPrivatePages, RunnerPage } from '@/components/runner-tabs';
import { useRunner } from '@/lib/api';

/** A runner's own vehicles, wherever they're parked. Only their player and admins. */
export function RunnerGaragePage() {
    const { id } = useParams();
    const { data: runner, isError } = useRunner(id);

    if (isError) return <Say>no such runner.</Say>;
    if (!runner) return <Loading>pulling records...</Loading>;
    if (!hasPrivatePages(runner)) return <Navigate to={`/runners/${runner.slug}`} replace />;

    return (
        <RunnerPage runner={runner} label="VEHICLES">
            <Garage key={runner.id} owner={{ kind: 'runners', id: runner.id }} takers={runner.crews.map((c) => ({ kind: 'crews' as const, id: c.id, name: c.name }))} nomad={runner.role === NOMAD_ROLE || runner.extraRoles.includes(NOMAD_ROLE)} />
        </RunnerPage>
    );
}
