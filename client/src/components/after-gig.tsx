import type { RunnerView } from '@shared/schemas';
import type { ReactNode } from 'react';
import { AutoRecordsButton, autoText, useAutoRecords } from '@/components/gig-records';
import { Card, CardTitle } from '@/components/ui/card';
import { useRunnerBank } from '@/lib/api';
import { cn } from '@/lib/utils';

/**
 * What a finished gig does for a runner by itself, on their Lifestyle page: pay into their
 * account (when they bank), DT from where they live, IP (when tracked), their crews' HQ IP and
 * the gig on their profile. Follows what's on, so it says what will happen, not what could.
 */
export function AfterGigCard({ runner }: { runner: RunnerView }) {
    const { data: bank } = useRunnerBank(runner.id);
    const { data: records } = useAutoRecords(runner.id);
    const d = runner.downtime;
    if (!d) return null;
    const open = bank?.accounts.filter((a) => !a.closed) ?? [];
    const primary = open.find((a) => a.primary);
    const splitting = !!bank && bank.splits.length + bank.priority.length > 0;
    const ipOn = runner.ip?.current != null && runner.ip.earned != null;
    const dt = d.totals.dtGig;

    const rows: { label: string; on: boolean; text: ReactNode }[] = [
        {
            label: 'Pay',
            on: !!primary,
            text: !bank ? '…' : primary ? `into ${primary.name}${splitting ? ', after the gig pay split' : ''}` : 'on your sheet: banking is off',
        },
        { label: 'Downtime', on: dt > 0, text: dt > 0 ? `+${dt} DT, from where they live` : 'none from where they live' },
        { label: 'IP', on: ipOn, text: ipOn ? 'the gig’s IP, added to theirs' : 'not tracked' },
        ...(runner.crews.length ? [{ label: 'Crew HQ', on: true, text: `IP for ${runner.crews.length === 1 ? runner.crews[0].name : 'their crews'}, when the crew was on the gig` }] : []),
        { label: 'Records', on: !!records?.on, text: records ? autoText(records) : '…' },
        { label: 'Profile', on: true, text: 'the gig lands under Gigs run' },
    ];

    return (
        <Card className="space-y-3" data-tour="after-gig">
            <CardTitle private actions={<AutoRecordsButton runner={runner} />} help={`what the board does by itself when a GM finishes a gig ${runner.handle} was on. nothing here needs doing by hand. turn on IP or banking and it shows here.`}>
                After each gig
            </CardTitle>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                {rows.map((r) => (
                    <div key={r.label} className="contents">
                        <dt className="text-2xs leading-5 tracking-wider text-muted-foreground uppercase">{r.label}</dt>
                        <dd className={cn(!r.on && 'text-muted-foreground')}>{r.text}</dd>
                    </div>
                ))}
            </dl>
        </Card>
    );
}
