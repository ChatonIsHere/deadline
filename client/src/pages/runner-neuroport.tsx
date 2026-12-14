import { Link, Navigate, useParams } from 'react-router';
import { Loading, Say } from '@/components/common';
import { Neuroport } from '@/components/neuroport';
import { hasPrivatePages, RunnerPage } from '@/components/runner-tabs';
import { Button } from '@/components/ui/button';
import { useRunner } from '@/lib/api';

/** A runner's Neuroport as a NET Architecture. Only their player and admins, and only once it's turned on. */
export function RunnerNeuroportPage() {
    const { id } = useParams();
    const { data: runner, isError } = useRunner(id);

    if (isError) return <Say>no such runner.</Say>;
    if (!runner) return <Loading>pulling records...</Loading>;
    if (!hasPrivatePages(runner) || !runner.neuroport) return <Navigate to={`/runners/${runner.slug}`} replace />;

    return (
        <RunnerPage runner={runner} label="NEUROPORT">
            {runner.neuroport.on ? (
                <Neuroport key={runner.id} runner={runner} saved={runner.neuroport.design} />
            ) : (
                <div className="flex flex-col items-center gap-3">
                    <Say>the neuroport tab is off. it's turned on from their edit page.</Say>
                    <Button asChild variant="outline">
                        <Link to={`/runners/${runner.slug}/edit`}>Edit runner</Link>
                    </Button>
                </div>
            )}
        </RunnerPage>
    );
}
