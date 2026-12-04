import { Navigate, useParams } from 'react-router';
import { BalancedColumns } from '@/components/balanced-columns';
import { Loading, Say } from '@/components/common';
import { DowntimeCard, DowntimeLogCard } from '@/components/downtime';
import { HumanityCard } from '@/components/humanity';
import { ImprovementCard } from '@/components/improvement';
import { LivingSettings } from '@/components/living-settings';
import { RunnerHqCard } from '@/components/runner-hq';
import { RunnerSubHeader } from '@/components/runner-tabs';
import { useRunner } from '@/lib/api';

/**
 * A runner's downtime, Humanity and Improvement Points, where they live and what their crews'
 * HQs give them, on their own page off their profile. Only their player and admins get it.
 */
export function RunnerDowntimePage() {
    const { id } = useParams();
    const { data: runner, isError } = useRunner(id);

    if (isError) return <Say>no such runner.</Say>;
    if (!runner) return <Loading>pulling records...</Loading>;
    // The server only sends downtime to the runner's player and admins
    if (!runner.downtime) return <Navigate to={`/runners/${runner.slug}`} replace />;

    return (
        // Desktop: fills the height instead of centring, so the tabs start at the top like other pages with tabs
        <div className="space-y-5 xl:flex-1">
            <RunnerSubHeader runner={runner} label="DOWNTIME, HUMANITY AND IP" />
            {/* Two columns that end level, split when the page loads. Phones: one, the numbers first and settings after. */}
            <BalancedColumns>
                <DowntimeCard key="downtime" runner={runner} />
                <HumanityCard key="humanity" runner={runner} />
                <ImprovementCard key="ip" runner={runner} />
                {runner.crews.length > 0 && <RunnerHqCard key="hq" runnerId={runner.id} />}
                <LivingSettings key="living" runner={runner} />
            </BalancedColumns>
            {/* The full width, under everything: it's looking back */}
            <DowntimeLogCard runner={runner} />
        </div>
    );
}
