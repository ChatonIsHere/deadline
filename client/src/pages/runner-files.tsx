import { Navigate, useParams } from 'react-router';
import { Loading, Say } from '@/components/common';
import { FileBrowser } from '@/components/files/file-browser';
import { hasPrivatePages, RunnerPage } from '@/components/runner-tabs';
import { useRunner, useUser } from '@/lib/api';

/**
 * A runner's files: on their storages, on the File nodes of their player's own NET Architectures, and
 * what others sent them. Only their player and admins; only admins for an NPC, which has no tabs.
 */
export function RunnerFilesPage() {
    const { id } = useParams();
    const me = useUser();
    const { data: runner, isError } = useRunner(id);

    if (isError) return <Say>no such runner.</Say>;
    if (!runner) return <Loading>pulling records...</Loading>;
    if (!hasPrivatePages(runner) && !me.isAdmin) return <Navigate to={`/runners/${runner.slug}`} replace />;

    return (
        <RunnerPage runner={runner} label="FILES">
            <FileBrowser key={runner.id} owner={{ kind: 'runners', id: runner.id, name: runner.handle, slug: runner.slug }} />
        </RunnerPage>
    );
}
