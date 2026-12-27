import { Navigate, useLocation, useParams } from 'react-router';
import { AfterGigCard } from '@/components/after-gig';
import { BalancedColumns } from '@/components/balanced-columns';
import { Loading, Say } from '@/components/common';
import { DowntimeCard } from '@/components/downtime';
import { HumanityCard } from '@/components/humanity';
import { AddictionsCard } from '@/components/addictions';
import { InjuriesCard } from '@/components/injuries';
import { ImprovementCard } from '@/components/improvement';
import { LifestyleCard } from '@/components/lifestyle-card';
import { RunnerHqCard } from '@/components/runner-hq';
import { RunnerPage } from '@/components/runner-tabs';
import { SubscriptionsCard } from '@/components/subscriptions';
import { ReputationCard } from '@/components/reputation';
import { isMediaRunner, RumoursCard } from '@/components/rumours';
import { ExecTeamCard, isExecRunner } from '@/components/exec-team';
import { isFixerRunner, NightMarketCard } from '@/components/night-market';
import { useRunner } from '@/lib/api';

/**
 * A runner's downtime, Humanity and Improvement Points, how they live and what their crews' HQs
 * give them, on their own page off their profile. Where they live is on their Home page. Only their player and admins get it.
 */
export function RunnerDowntimePage() {
    const { id } = useParams();
    const { data: runner, isError } = useRunner(id);
    const { hash } = useLocation();

    if (isError) return <Say>no such runner.</Say>;
    if (!runner) return <Loading>pulling records...</Loading>;
    // The server only sends downtime to the runner's player and admins
    if (!runner.downtime) return <Navigate to={`/runners/${runner.slug}`} replace />;
    // Where the property was until January 2027, in older Discord messages
    if (hash === '#property') return <Navigate to={`/runners/${runner.slug}/bedroom#property`} replace />;

    return (
        <RunnerPage runner={runner} label="LIFESTYLE">
            {/* Two columns that end level, split when the page loads. Phones: one, the numbers first and settings after. */}
            {/* Keyed by runner, so what's typed for one never lands on another */}
            <BalancedColumns key={runner.id}>
                <DowntimeCard key="downtime" runner={runner} />
                <HumanityCard key="humanity" runner={runner} />
                <AddictionsCard key="addictions" runner={runner} />
                <InjuriesCard key="injuries" runner={runner} />
                <ImprovementCard key="ip" runner={runner} />
                <ReputationCard key="reputation" runner={runner} />
                {isMediaRunner(runner) && <RumoursCard key="rumours" runner={runner} />}
                {isExecRunner(runner) && <ExecTeamCard key="team" runner={runner} />}
                {isFixerRunner(runner) && <NightMarketCard key="night-market" runner={runner} />}
                <AfterGigCard key="after-gig" runner={runner} />
                {runner.crews.length > 0 && <RunnerHqCard key="hq" runnerId={runner.id} />}
                <LifestyleCard key="living" runner={runner} />
                <SubscriptionsCard key="subscriptions" runner={runner} />
            </BalancedColumns>
        </RunnerPage>
    );
}
