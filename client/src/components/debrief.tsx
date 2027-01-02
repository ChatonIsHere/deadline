import type { GigView, Rewards } from '@shared/schemas';
import { type ReactNode, useState } from 'react';
import { Link } from 'react-router';
import { Money, Say } from '@/components/common';
import { RecordsButtons } from '@/components/gig-records';
import { Markdown } from '@/components/markdown';
import { MentionBox } from '@/components/mentions';
import { RunnerAvatar, RunnerChip, StarPicker } from '@/components/runner';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, overlineClass } from '@/components/ui/card';
import { api, useAction } from '@/lib/api';
import { useDraft, useUnsavedChanges } from '@/lib/unsaved';
import { cn } from '@/lib/utils';

/** A finished gig's summary and rewards. */
export function DebriefCard({ gig }: { gig: GigView }) {
    const crew = gig.crewRewards;
    if (!crew) return null;
    return (
        <Panel team={!!gig.team}>
            <CardTitle help="the GM's wrap-up. everyone on the gig got their cut by DM. records: files about the gig, kept among your runner's or their crew's." actions={!gig.operation && <RecordsButtons gig={gig} />}>
                Debrief
            </CardTitle>
            {gig.summary ? <Markdown text={gig.summary} /> : <Say>no summary filed.</Say>}
            <div>
                <p className={cn('mb-1', overlineClass)}>{gig.operation ? 'Operation rewards' : 'Crew rewards'}</p>
                <RewardLine rewards={crew} hqIp={crew.hqIp} />
                {gig.splitPay && !!crew.eb && <p className="mt-1 text-xs text-muted-foreground">split between {gig.operation ? gig.runnerRewards.length : gig.slots.filter((s) => s.runner).length} runners</p>}
            </div>
            {gig.runnerRewards.length > 0 && (
                <ul className="space-y-2">
                    {gig.runnerRewards.map((r) => (
                        <li key={r.runner.id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <RunnerChip runner={r.runner} />
                            {r.share !== null && <Money amount={r.share} />}
                            {(r.share === null || r.eb || r.ip || r.hqIp || r.text) && <RewardLine rewards={r} hqIp={r.hqIp} plus />}
                        </li>
                    ))}
                </ul>
            )}
            {gig.crewHqIp.length > 0 && (
                <div>
                    <p className={cn('mb-1', overlineClass)}>HQ IP</p>
                    <ul className="space-y-1">
                        {gig.crewHqIp.map((c) => (
                            <li key={c.crew.id} className="flex items-center gap-2">
                                <Link to={`/crews/${c.crew.slug}`} className="flex min-w-0 items-center gap-2 text-accent hover:underline">
                                    <RunnerAvatar runner={{ handle: c.crew.name, imageId: c.crew.imageId }} />
                                    <span className="truncate">{c.crew.name}</span>
                                </Link>
                                <span className="font-display text-primary">+{c.hqIp}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
            {gig.fixerCut && (
                <div>
                    <p className={cn('mb-1', overlineClass)}>Fixer's cut</p>
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span>{gig.fixerName}</span>
                        <span className="inline-flex items-center gap-1">
                            +<Money amount={gig.fixerCut.eb} />
                        </span>
                        <span className="text-muted-foreground">{gig.fixerCut.percent}% of the crew's pay</span>
                    </p>
                </div>
            )}
        </Panel>
    );
}

/** A card of its own, or for a team of an Operation a part of the team's. */
const Panel = ({ team, children }: { team: boolean; children: ReactNode }) => (team ? <section className="space-y-4 border-t border-border pt-4">{children}</section> : <Card className="space-y-4 [--frame:var(--color-success)]">{children}</Card>);

function RewardLine({ rewards, hqIp, plus }: { rewards: Rewards; hqIp?: number | null; plus?: boolean }) {
    const p = plus ? '+' : '';
    const parts = [
        rewards.eb ? (
            <span key="eb" className="inline-flex items-center gap-1">
                {p}
                <Money amount={rewards.eb} />
            </span>
        ) : null,
        rewards.ip ? <span key="ip">{`${p}${rewards.ip} IP`}</span> : null,
        hqIp ? <span key="hq">{`${p}${hqIp} HQ IP`}</span> : null,
        rewards.text ? <span key="text">{rewards.text}</span> : null,
    ].filter(Boolean);
    if (!parts.length) return <span className="text-muted-foreground">none</span>;
    return <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">{parts}</span>;
}

/**
 * Runners on a finished gig review it: stars for the gig and its fixer, and an optional note,
 * shown on the fixer's profile. Same as the menu in their payout DM.
 */
export function RateFixer({ gig }: { gig: GigView }) {
    const [stars, setStars] = useState(gig.myRating?.stars ?? null);
    const [comment, setComment] = useDraft('review', gig.myRating?.comment ?? '');
    const rate = useAction(() => api<{ message: string }>(`/api/gigs/${gig.id}/rating`, 'POST', { stars, comment }), ({ message }) => message);
    const changed = stars !== (gig.myRating?.stars ?? null) || comment.trim() !== (gig.myRating?.comment ?? '');
    useUnsavedChanges(changed);
    return (
        <Card className="space-y-3">
            <CardTitle help={`anyone who had a runner on the gig can review it: stars for the gig and ${gig.fixerName}. the latest reviews show on ${gig.fixerName}'s fixer profile. you can change yours any time.`}>Review the gig</CardTitle>
            <StarPicker value={stars} onPick={setStars} disabled={rate.isPending} />
            <MentionBox aria-label="Your review" value={comment} onChange={setComment} maxLength={300} placeholder={`How did the job and ${gig.fixerName} treat you? (optional)`} />
            <div className="flex justify-end">
                <Button size="sm" disabled={!stars || !changed || rate.isPending} onClick={() => rate.mutate()}>
                    {gig.myRating ? 'Update review' : 'Post review'}
                </Button>
            </div>
        </Card>
    );
}
