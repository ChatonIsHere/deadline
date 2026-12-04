import { Link } from 'react-router';
import { Card, CardTitle } from '@/components/ui/card';
import { useRunnerHq } from '@/lib/api';

/**
 * What a runner gets from their crews' HQs: benefits for anyone in the crew or for their roles,
 * LUCK, what they've Practiced and Studio projects. On their downtime page, for their player and admins.
 */
export function RunnerHqCard({ runnerId }: { runnerId: string }) {
    const { data } = useRunnerHq(runnerId);
    if (!data) return null;
    const crews = data.crews.filter((c) => c.benefits.length || !c.rentPaid);
    if (!crews.length && !data.practice && !data.projects.length) return null;

    return (
        <Card className="space-y-4">
            <CardTitle private help="what their crews' HQs do for them: for everyone in the crew, or for their roles. only you and the admins can see this.">From the crew HQ</CardTitle>
            {crews.map((c) => (
                <section key={c.crew.id} className="space-y-2">
                    <h3 className="flex flex-wrap items-center gap-3 font-display text-xs tracking-widest text-accent uppercase">
                        <Link to={`/crews/${c.crew.slug}/hq/improvements`} className="hover:underline">
                            {c.crew.name}
                        </Link>
                        {c.luck > 0 && <span className="text-primary">+{c.luck} LUCK</span>}
                        <span className="h-0.5 flex-1 bg-border" />
                    </h3>
                    {!c.rentPaid && <p className="cut bg-destructive px-3 py-1.5 text-sm text-destructive-foreground [--cut:6px]">The HQ's rent isn't paid this month.</p>}
                    <ul className="space-y-1.5 text-sm">
                        {c.benefits.map((b, i) => (
                            <li key={i}>
                                <span className="font-display text-primary">{b.improvement}</span>
                                {b.upgraded && <span className="text-xs text-muted-foreground"> (Upgraded)</span>}: {b.text}
                            </li>
                        ))}
                    </ul>
                </section>
            ))}
            {data.practice && (
                <p className="text-sm">
                    <span className="font-display text-primary">Practiced</span> at {data.practice.crew}: +1 to {data.practice.skills.join(' and ')} until the crew next earns IP.
                </p>
            )}
            {data.projects.map((p) => (
                <p key={`${p.crew}-${p.name}`} className="text-sm">
                    <span className="font-display text-primary">Studio project</span> "{p.name}" at {p.crew}: {p.weeks} week{p.weeks === 1 ? '' : 's'}, +{p.weeks * 2}
                </p>
            ))}
        </Card>
    );
}
