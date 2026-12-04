import { Link, Navigate, useParams } from 'react-router';
import { Loading, Say } from '@/components/common';
import { DowntimeCard, DowntimeLogCard } from '@/components/downtime';
import { HumanityCard } from '@/components/humanity';
import { ImprovementCard } from '@/components/improvement';
import { RunnerAvatar } from '@/components/runner';
import { useRunner } from '@/lib/api';

/** A runner's downtime, Humanity and Improvement Points, on their own page off their profile. Only their player and admins get it. */
export function RunnerDowntimePage() {
    const { id } = useParams();
    const { data: runner, isError } = useRunner(id);

    if (isError) return <Say>no such runner.</Say>;
    if (!runner) return <Loading>pulling records...</Loading>;
    // The server only sends downtime to the runner's player and admins
    if (!runner.downtime) return <Navigate to={`/runners/${runner.slug}`} replace />;

    return (
        <div className="space-y-5">
            <Link to={`/runners/${runner.slug}`} className="group flex w-fit items-center gap-3">
                <RunnerAvatar runner={runner} large className="size-12 text-xl [--cut:6px]" />
                <div>
                    <p className="text-xs tracking-widest text-muted-foreground">// DOWNTIME, HUMANITY AND IP</p>
                    <h1 className="text-2xl text-primary group-hover:underline">{runner.handle}</h1>
                </div>
            </Link>
            {/* Two columns that stack on their own, so a short card doesn't leave a gap beside a tall one */}
            <div className="grid items-start gap-5 lg:grid-cols-2">
                <div className="space-y-5">
                    <DowntimeCard runner={runner} />
                    <HumanityCard runner={runner} />
                </div>
                <div className="space-y-5">
                    <DowntimeLogCard runner={runner} />
                    <ImprovementCard runner={runner} />
                </div>
            </div>
        </div>
    );
}
