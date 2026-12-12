import { MONEY_RANGES, type MoneyRange, type MoneySeries } from '@shared/schemas';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { type KeyboardEvent, type PointerEvent, useEffect, useId, useRef, useState } from 'react';
import { Eb, Loading, Say } from '@/components/common';
import { ACCOUNT_COLOURS } from '@/components/pay-split';
import { Card, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api } from '@/lib/api';
import { useTimeZone } from '@/lib/time';
import { cn } from '@/lib/utils';

const RANGE_LABEL: Record<MoneyRange, string> = { '30': '30d', '90': '90d', '365': '1y', all: 'all' };
const RANGE_WORDS: Record<MoneyRange, string> = { '30': 'the last 30 days', '90': 'the last 90 days', '365': 'the last year', all: 'since the first entry' };
type View = 'total' | 'accounts' | 'table';

/** The plot's height, and the band under it for the dates */
const PLOT_H = 150;
const AXIS_H = 20;
/** Room above the top line, so the highest point's line and dot aren't cut */
const PAD_TOP = 8;

/** A runner's money over time, on their bank page. Their player and admins. */
export function RunnerMoneyChart({ runnerId, className }: { runnerId: string; className?: string }) {
    return (
        <MoneyChart
            queryKey={['bank', runnerId]}
            url={`/api/bank/runners/${runnerId}/series`}
            help="what was in their accounts at the end of each day, on your clock. total adds them up; accounts draws each one in its colour; table lists the days the money moved. a closed account shows while it held money."
            className={className}
        />
    );
}

/** A crew's money over time, on its Banking tab. Whoever sees inside its HQ. */
export function CrewMoneyChart({ crewId, className }: { crewId: string; className?: string }) {
    return (
        <MoneyChart
            queryKey={['crews', crewId, 'hq']}
            url={`/api/bank/crews/${crewId}/series`}
            help="what was in the crew's accounts at the end of each day, on your clock. total adds them up; accounts draws each one; table lists the days the money moved. a closed account shows while it held money."
            className={className}
        />
    );
}

function MoneyChart({ queryKey, url, help, className }: { queryKey: unknown[]; url: string; help: string; className?: string }) {
    const tz = useTimeZone();
    const [range, setRange] = useState<MoneyRange>('30');
    const [view, setView] = useState<View>('total');
    const { data, isFetching, isPlaceholderData, isError } = useQuery({
        queryKey: [...queryKey, 'series', range, tz],
        queryFn: () => api<MoneySeries>(`${url}?range=${range}&tz=${encodeURIComponent(tz)}`),
        placeholderData: keepPreviousData,
    });
    const several = (data?.accounts.length ?? 0) > 1;
    const views: View[] = several ? ['total', 'accounts', 'table'] : ['total', 'table'];
    const shown = views.includes(view) ? view : 'total';
    const days = data?.days ?? [];
    const first = days[0]?.total ?? 0;
    const last = days.at(-1)?.total ?? 0;
    const empty = !data?.accounts.length || days.every((d) => d.total === 0);

    return (
        <Card className={cn('space-y-3', className)}>
            <CardTitle help={help}>Money over time</CardTitle>
            {/* Both redraw the one chart, so neither has a panel of its own (aria-controls). The range first (it scopes everything under it), then how to show it */}
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <Tabs value={range} onValueChange={(v) => setRange(v as MoneyRange)}>
                    <TabsList className="mb-0" aria-label="How far back">
                        {MONEY_RANGES.map((r) => (
                            <TabsTrigger key={r} value={r} aria-controls={undefined} className="px-2.5 py-1.5 text-xs tracking-normal">
                                {RANGE_LABEL[r]}
                            </TabsTrigger>
                        ))}
                    </TabsList>
                </Tabs>
                <Tabs value={shown} onValueChange={(v) => setView(v as View)}>
                    <TabsList className="mb-0" aria-label="Show">
                        {views.map((v) => (
                            <TabsTrigger key={v} value={v} aria-controls={undefined} className="px-2.5 py-1.5 text-xs tracking-normal">
                                {v}
                            </TabsTrigger>
                        ))}
                    </TabsList>
                </Tabs>
            </div>
            {isError ? (
                <Say>couldn't pull the numbers.</Say>
            ) : !data ? (
                <Loading>counting...</Loading>
            ) : empty ? (
                <Say>nothing in {several ? 'them' : 'it'} in {RANGE_WORDS[range]}.</Say>
            ) : (
                // A refetch keeps the last chart up, faded, so nothing jumps
                <div className={cn('space-y-3 transition-opacity duration-150 motion-reduce:transition-none', isFetching && isPlaceholderData && 'opacity-60')}>
                    <p className="flex flex-wrap items-baseline gap-x-2 text-sm text-muted-foreground">
                        <span className={cn('font-semibold', last > first ? 'text-success' : last < first ? 'text-destructive' : 'text-foreground')}>
                            <Eb amount={last - first} signed />
                        </span>
                        <span>over {RANGE_WORDS[range]}</span>
                    </p>
                    {shown === 'table' ? <MoneyTable series={data} /> : <Plot series={data} byAccount={shown === 'accounts'} words={RANGE_WORDS[range]} />}
                    {shown === 'accounts' && <Legend series={data} />}
                </div>
            )}
        </Card>
    );
}

/** "2026-12-06" as the board writes a day (06/12/2026) */
const fullDay = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}/${day.slice(0, 4)}`;
/** "6 Dec", for the axis; with the year when the chart spans more than one */
const shortDay = (day: string, year: boolean) =>
    new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', ...(year && { year: '2-digit' }) });
const compact = new Intl.NumberFormat('en-GB', { notation: 'compact', maximumFractionDigits: 1 });
/** Axis ticks: in full under 10,000, compact past it */
const tickLabel = (n: number, top: number) => (Math.abs(top) >= 10_000 ? compact.format(n) : n.toLocaleString('en-GB'));

/** Three or four round numbers from 0 (or the lowest, when it dips under) to past the highest */
function ticks(lo: number, hi: number): number[] {
    const span = Math.max(hi - lo, 1);
    const raw = span / 3;
    const mag = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
    const out: number[] = [];
    for (let v = Math.floor(lo / step) * step; v < hi + step; v += step) out.push(v);
    return out;
}

/** The plot's width: the space it's given, measured */
function useWidth() {
    const ref = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(0);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const observer = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
        observer.observe(el);
        return () => observer.disconnect();
    }, []);
    return [ref, width] as const;
}

/**
 * The line: the total as a yellow line over a faint wash, or each account as a line in its
 * colour. A crosshair snaps to the nearest day under the pointer or finger (or the arrow keys,
 * once focused) and says every value that day.
 */
function Plot({ series, byAccount, words }: { series: MoneySeries; byAccount: boolean; words: string }) {
    const [ref, width] = useWidth();
    const [at, setAt] = useState<number | null>(null);
    const clipId = useId();
    const { days, accounts } = series;
    const n = days.length;
    const lines = byAccount ? accounts.map((a, i) => ({ key: a.id, colour: ACCOUNT_COLOURS[a.colour % ACCOUNT_COLOURS.length], values: days.map((d) => d.balances[i]) })) : [{ key: 'total', colour: 'var(--color-primary)', values: days.map((d) => d.total) }];

    const all = lines.flatMap((l) => l.values);
    const scaleTicks = ticks(Math.min(0, ...all), Math.max(0, ...all));
    const scale = { ticks: scaleTicks, lo: scaleTicks[0], hi: scaleTicks.at(-1)! };
    const x = (i: number) => (n === 1 ? width / 2 : (i / (n - 1)) * width);
    const y = (v: number) => PAD_TOP + (1 - (v - scale.lo) / (scale.hi - scale.lo || 1)) * (PLOT_H - PAD_TOP);
    const path = (values: number[]) => values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
    const year = days[0]?.day.slice(0, 4) !== days.at(-1)?.day.slice(0, 4);
    // First, middle and last days under the axis; just the ends when it's narrow
    const labelled = n === 1 ? [0] : width < 360 ? [0, n - 1] : [0, Math.round((n - 1) / 2), n - 1];

    const pick = (e: PointerEvent<SVGRectElement>) => {
        const box = e.currentTarget.getBoundingClientRect();
        setAt(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - box.left) / box.width) * (n - 1)))));
    };
    const key = (e: KeyboardEvent) => {
        const step = { ArrowLeft: -1, ArrowRight: 1, PageDown: -7, PageUp: 7 }[e.key];
        if (step) setAt((now) => Math.max(0, Math.min(n - 1, (now ?? n - 1) + step)));
        else if (e.key === 'Home') setAt(0);
        else if (e.key === 'End') setAt(n - 1);
        else return;
        e.preventDefault();
    };
    const first = days[0];
    const last = days.at(-1)!;
    const label = `Money over ${words}: ${first.total.toLocaleString('en-GB')}eb on ${fullDay(first.day)}, ${last.total.toLocaleString('en-GB')}eb on ${fullDay(last.day)}. Arrow keys go day by day.`;

    return (
        <div
            ref={ref}
            className="relative rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-accent"
            style={{ height: PLOT_H + AXIS_H }}
            tabIndex={0}
            role="img"
            aria-label={label}
            onKeyDown={key}
            onFocus={() => setAt((now) => now ?? n - 1)}
            onBlur={() => setAt(null)}
        >
            {width > 0 && (
                <svg width={width} height={PLOT_H + AXIS_H} className="block overflow-visible" aria-hidden>
                    <clipPath id={clipId}>
                        <rect x={-6} y={0} width={width + 12} height={PLOT_H + 1} />
                    </clipPath>
                    {/* Hairline gridlines */}
                    {scale.ticks.map((t) => (
                        <line key={t} x1={0} x2={width} y1={y(t)} y2={y(t)} stroke="var(--color-border)" strokeOpacity={t === 0 ? 1 : 0.45} strokeWidth={1} shapeRendering="crispEdges" />
                    ))}
                    <g clipPath={`url(#${clipId})`}>
                        {!byAccount && n > 1 && <path d={`${path(lines[0].values)}L${x(n - 1)},${y(Math.max(scale.lo, 0))}L${x(0)},${y(Math.max(scale.lo, 0))}Z`} fill="var(--color-primary)" fillOpacity={0.1} />}
                        {lines.map((l) => (
                            <path key={l.key} d={path(l.values)} fill="none" stroke={l.colour} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
                        ))}
                    </g>
                    {/* Their amounts on them at the left, over the lines with a halo of the card's colour so a line passing under doesn't cross them out */}
                    {scale.ticks.map((t) => (
                        <text key={t} x={0} y={y(t) - 4} stroke="var(--color-card)" strokeWidth={3} paintOrder="stroke" strokeLinejoin="round" className="fill-muted-foreground text-2xs tabular-nums">
                            {tickLabel(t, scale.hi)}
                        </text>
                    ))}
                    {/* Today's end of each line, ringed in the card's colour so it stays clear where lines cross */}
                    {at === null &&
                        lines.map((l) => <circle key={l.key} cx={x(n - 1)} cy={y(l.values[n - 1])} r={4} fill={l.colour} stroke="var(--color-card)" strokeWidth={2} />)}
                    {at !== null && (
                        <g>
                            <line x1={x(at)} x2={x(at)} y1={0} y2={PLOT_H} stroke="var(--color-muted-foreground)" strokeWidth={1} shapeRendering="crispEdges" />
                            {lines.map((l) => (
                                <circle key={l.key} cx={x(at)} cy={y(l.values[at])} r={4} fill={l.colour} stroke="var(--color-card)" strokeWidth={2} />
                            ))}
                        </g>
                    )}
                    {labelled.map((i, k) => (
                        <text
                            key={i}
                            x={x(i)}
                            y={PLOT_H + AXIS_H - 4}
                            textAnchor={n === 1 ? 'middle' : k === 0 ? 'start' : k === labelled.length - 1 ? 'end' : 'middle'}
                            className="fill-muted-foreground text-2xs tabular-nums"
                        >
                            {shortDay(days[i].day, year)}
                        </text>
                    ))}
                    {/* The whole plot is the target: the pointer only has to be near a day */}
                    <rect
                        x={0}
                        y={0}
                        width={width}
                        height={PLOT_H + AXIS_H}
                        fill="transparent"
                        className="touch-pan-y"
                        onPointerMove={pick}
                        onPointerDown={pick}
                        onPointerLeave={(e) => e.pointerType === 'mouse' && setAt(null)}
                    />
                </svg>
            )}
            {at !== null && width > 0 && <Readout series={series} at={at} byAccount={byAccount} left={x(at)} width={width} />}
        </div>
    );
}

/** The day's values beside the crosshair: the amount first and strong, what it is after */
function Readout({ series, at, byAccount, left, width }: { series: MoneySeries; at: number; byAccount: boolean; left: number; width: number }) {
    const day = series.days[at];
    const flip = left > width / 2;
    return (
        <div
            className="pointer-events-none absolute top-0 z-10 min-w-36 space-y-1 border border-border bg-background px-2.5 py-2 text-xs shadow-lg"
            style={flip ? { right: width - left + 10 } : { left: left + 10 }}
            aria-live="polite"
        >
            <p className="text-muted-foreground tabular-nums">{fullDay(day.day)}</p>
            <Row colour="var(--color-primary)" amount={day.total} name={series.accounts.length > 1 ? 'total' : series.accounts[0]?.name} keyed={!byAccount} />
            {series.accounts.length > 1 &&
                series.accounts.map((a, i) => <Row key={a.id} colour={ACCOUNT_COLOURS[a.colour % ACCOUNT_COLOURS.length]} amount={day.balances[i]} name={a.name} keyed={byAccount} muted={!byAccount} />)}
        </div>
    );
}

function Row({ colour, amount, name, keyed, muted }: { colour: string; amount: number; name?: string; keyed: boolean; muted?: boolean }) {
    return (
        <p className="flex items-center gap-2">
            {/* A short stroke of the line's colour, not a box */}
            <span className={cn('h-0.5 w-3 shrink-0 rounded-full', !keyed && 'invisible')} style={{ background: colour }} aria-hidden />
            <Eb amount={amount} className={cn(muted ? 'text-muted-foreground' : 'text-foreground')} />
            {name && <span className="min-w-0 truncate text-muted-foreground">{name}</span>}
        </p>
    );
}

/** Which line is which account, with what each holds today */
function Legend({ series }: { series: MoneySeries }) {
    const today = series.days.at(-1)!;
    return (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
            {series.accounts.map((a, i) => (
                <li key={a.id} className="flex items-center gap-1.5">
                    <span className="h-0.5 w-3 rounded-full" style={{ background: ACCOUNT_COLOURS[a.colour % ACCOUNT_COLOURS.length] }} aria-hidden />
                    <span className="text-muted-foreground">
                        {a.name}
                        {a.closed && ' (closed)'}
                    </span>
                    <Eb amount={today.balances[i]} className="text-foreground" />
                </li>
            ))}
        </ul>
    );
}

/** The days the money moved, newest first: what each account and the total ended the day on */
function MoneyTable({ series }: { series: MoneySeries }) {
    const moved = series.days.filter((d, i) => i === 0 || d.total !== series.days[i - 1].total || d.balances.some((b, k) => b !== series.days[i - 1].balances[k])).reverse();
    const several = series.accounts.length > 1;
    return (
        <div className="max-h-72 overflow-y-auto">
            <table className="w-full text-xs tabular-nums">
                <thead className="sticky top-0 bg-card text-left text-muted-foreground">
                    <tr>
                        <th className="py-1 pr-3 font-normal">Day</th>
                        {several && series.accounts.map((a) => <th key={a.id} className="py-1 pr-3 text-right font-normal">{a.name}</th>)}
                        <th className="py-1 text-right font-normal">{several ? 'Total' : series.accounts[0].name}</th>
                    </tr>
                </thead>
                <tbody>
                    {moved.map((d) => (
                        <tr key={d.day} className="border-t border-border/50">
                            <td className="py-1 pr-3 text-muted-foreground">{fullDay(d.day)}</td>
                            {several &&
                                d.balances.map((b, k) => (
                                    <td key={series.accounts[k].id} className="py-1 pr-3 text-right">
                                        <Eb amount={b} />
                                    </td>
                                ))}
                            <td className="py-1 text-right">
                                <Eb amount={d.total} className="text-primary" />
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
