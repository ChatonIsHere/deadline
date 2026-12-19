import { MEDIA_ROLE, RUMOUR_LEVEL, type RumourCheckView, type RunnerRumoursView } from '@shared/rumours';
import type { RunnerView } from '@shared/schemas';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { FieldError, Say } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, headingClass } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { api, useAction, useQuinnOn } from '@/lib/api';
import { formatDay, useTimeZone } from '@/lib/time';

export const isMediaRunner = (r: Pick<RunnerView, 'role' | 'extraRoles'>) => r.role === MEDIA_ROLE || r.extraRoles.includes(MEDIA_ROLE);

/**
 * A Media runner's passive rumours (Core p. 151): twice a week a check to roll (Credibility +
 * 1d10), and the rumours they've heard, as much of each as they beat. Their player and admins.
 */
export function RumoursCard({ runner }: { runner: RunnerView }) {
    const tz = useTimeZone();
    const { data } = useQuery({ queryKey: ['runners', runner.id, 'rumours'], queryFn: () => api<RunnerRumoursView>(`/api/runners/${runner.id}/rumours`), retry: false });
    if (!data) return null;
    const waiting = data.checks.filter((c) => c.roll === null);
    const done = data.checks.filter((c) => c.roll !== null);
    return (
        <Card className="space-y-4">
            <CardTitle private help={`twice a week the board asks for credibility + 1d10. beat a rumour's DV (vague 7, typical 9, substantial 11, detailed 13) and you hear the one with the highest DV you beat, as much of it as you beat. rumours are often untrue and never the full story. hitting the street for them is a roll the GM sets.`}>
                Rumours
            </CardTitle>
            {waiting.map((c) => (
                <RollCheck key={c.id} runner={runner} check={c} credibility={data.credibility} />
            ))}
            {!data.heard.length ? (
                <Say>nothing heard yet.</Say>
            ) : (
                <ul className="space-y-4">
                    {data.heard.map((h) => (
                        <li key={h.id} className="space-y-1">
                            <p className={headingClass}>
                                {RUMOUR_LEVEL[h.level].label} · {formatDay(h.at, tz)}
                            </p>
                            {h.texts.map((t) => (
                                <p key={t.level} className="text-sm break-words">
                                    {t.text}
                                </p>
                            ))}
                        </li>
                    ))}
                </ul>
            )}
            {done.length > 0 && (
                <p className="border-t border-border pt-3 text-sm text-muted-foreground">
                    last check: {done[0].roll} + {done[0].credibility} = {done[0].roll! + done[0].credibility}
                    {done[0].quinn && ', by Quinn'}. {done[0].told ? `heard something ${RUMOUR_LEVEL[done[0].told.level].label.toLowerCase()}.` : 'nothing new.'}
                </p>
            )}
        </Card>
    );
}

function RollCheck({ runner, check, credibility }: { runner: RunnerView; check: RumourCheckView; credibility: number }) {
    const tz = useTimeZone();
    const quinnOn = useQuinnOn();
    const [roll, setRoll] = useState('');
    const [error, setError] = useState('');
    const told = (v: RunnerRumoursView) => {
        const c = v.checks.find((x) => x.id === check.id);
        return c?.told ? `${c.roll} + ${credibility}: you hear something.` : `${c?.roll} + ${credibility}: nothing new.`;
    };
    const send = useAction((body: { roll: number | null }) => api<RunnerRumoursView>(`/api/runners/${runner.id}/rumours/${check.id}/roll`, 'POST', body), told);
    const n = Number(roll);
    return (
        <form
            className="space-y-2"
            onSubmit={(e) => {
                e.preventDefault();
                if (!Number.isInteger(n) || n < 1 || n > 10) return setError('Enter what the d10 came to, 1 to 10.');
                setError('');
                send.mutate({ roll: n });
            }}
        >
            <div className="flex flex-wrap items-end gap-2">
                <div className="w-28">
                    <Label htmlFor={`rumour-${check.id}`} help={`asked ${formatDay(check.at, tz)}. credibility ${credibility} is added.`}>
                        1d10
                    </Label>
                    <Input id={`rumour-${check.id}`} type="number" inputMode="numeric" min={1} max={10} value={roll} onChange={(e) => setRoll(e.target.value)} />
                </div>
                <div className="ml-auto flex flex-wrap gap-2">
                    {quinnOn && (
                        <Button type="button" variant="outline" disabled={send.isPending} onClick={() => send.mutate({ roll: null })}>
                            Roll with Quinn
                        </Button>
                    )}
                    <Button type="submit" variant="accent" disabled={send.isPending}>
                        Listen in
                    </Button>
                </div>
            </div>
            <FieldError>{error}</FieldError>
        </form>
    );
}
