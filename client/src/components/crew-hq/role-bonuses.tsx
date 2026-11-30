import { IMPROVEMENTS, isFor } from '@shared/hq';
import type { CrewView } from '@shared/schemas';
import { Link } from 'react-router';
import { Card, CardTitle } from '@/components/ui/card';
import { useCrewHq, useUser } from '@/lib/api';

/**
 * On the crew page, for its players: what the HQ's Improvements do for their own runners' roles
 * (a Medtech's Medbay, a Nomad's Garage). Bonuses for everyone, and other roles', aren't listed.
 */
export function RoleBonuses({ crew }: { crew: CrewView }) {
    const me = useUser();
    const mine = crew.members.filter((m) => m.ownerId === me.id && m.status === 'active');
    const { data: hq } = useCrewHq(crew.id, mine.length > 0);
    if (!mine.length || !hq) return null;

    const groups = mine
        .map((runner) => {
            const roles = [runner.role, ...runner.extraRoles];
            const bonuses = IMPROVEMENTS.flatMap((rule) => {
                const have = hq.improvements.find((i) => i.key === rule.key);
                if (!have) return [];
                return rule.benefits.filter((b) => b.for !== 'all' && b.level <= have.upgrades && isFor(b, roles)).map((b) => ({ rule, benefit: b }));
            });
            return { runner, bonuses };
        })
        .filter((g) => g.bonuses.length);
    if (!groups.length) return null;

    return (
        <Card className="space-y-3">
            <CardTitle help="what the crew's HQ does for your runners' roles. everyone sees only their own.">Your HQ bonuses</CardTitle>
            {groups.map(({ runner, bonuses }) => (
                <section key={runner.id} className="space-y-1.5">
                    {groups.length > 1 && (
                        <h3 className="font-display text-xs tracking-widest text-accent uppercase">
                            {runner.handle} · {[runner.role, ...runner.extraRoles].join(', ')}
                        </h3>
                    )}
                    <ul className="space-y-1.5 text-sm">
                        {bonuses.map(({ rule, benefit }, i) => (
                            <li key={i}>
                                <span className="font-display text-primary">{rule.name}</span>
                                {benefit.level > 0 && <span className="text-xs text-muted-foreground"> (Upgraded)</span>}
                                <span className="text-xs text-muted-foreground"> · {benefit.for === 'all' ? '' : benefit.for.join(', ')}</span>: {benefit.text}
                            </li>
                        ))}
                    </ul>
                </section>
            ))}
            <Link to={`/crews/${crew.slug}/hq/improvements`} className="inline-block text-xs tracking-wider text-accent uppercase hover:underline">
                The HQ →
            </Link>
        </Card>
    );
}
