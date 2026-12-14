import { Navigate, useParams } from 'react-router';
import { Loading, Say } from '@/components/common';
import { Inventory } from '@/components/inventory';
import { hasPrivatePages, RunnerPage } from '@/components/runner-tabs';
import { useRunner } from '@/lib/api';

/** What a runner keeps where they live, and in their vehicles. Only their player and admins. */
export function RunnerInventoryPage() {
    const { id } = useParams();
    const { data: runner, isError } = useRunner(id);

    if (isError) return <Say>no such runner.</Say>;
    if (!runner) return <Loading>pulling records...</Loading>;
    if (!hasPrivatePages(runner)) return <Navigate to={`/runners/${runner.slug}`} replace />;

    return (
        <RunnerPage runner={runner} label="INVENTORY">
            <Inventory key={runner.id} owner={{ kind: 'runners', id: runner.id }} />
        </RunnerPage>
    );
}
