import { FIXER_ROLE, GOODS, MIDNIGHT_MARKET_RANK, NIGHT_MARKET_RANK, type NightMarketsView, type NightMarketView, priceOf } from '@shared/night-market';
import type { RunnerView } from '@shared/schemas';
import { useQuery } from '@tanstack/react-query';
import { BookOpen } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { ConfirmButton, Eb, Say } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, headingClass, overlineClass } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label, Textarea } from '@/components/ui/input';
import { api, useAction } from '@/lib/api';

export const isFixerRunner = (r: Pick<RunnerView, 'role' | 'extraRoles'>) => r.role === FIXER_ROLE || r.extraRoles.includes(FIXER_ROLE);
const monthName = (month: string) => new Date(`${month}-01T00:00:00Z`).toLocaleString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });

/**
 * A Fixer's monthly Night Market (Core pp. 337–340): from Operator Rank 5 the board rolls its
 * two kinds of goods and what's on their shelves, and the Fixer can post it to their crews.
 * Their player and admins.
 */
export function NightMarketCard({ runner }: { runner: RunnerView }) {
    const url = `/api/runners/${runner.id}/night-markets`;
    const { data } = useQuery({ queryKey: ['runners', runner.id, 'night-markets'], queryFn: () => api<NightMarketsView>(url), retry: false });
    const [dialog, setDialog] = useState<'set-up' | NightMarketView | null>(null);
    const post = useAction((m: NightMarketView) => api<{ crews: number }>(`${url}/${m.id}/post`, 'POST'), (r) => `posted in ${r.crews} crew chat${r.crews === 1 ? '' : 's'}.`);
    const remove = useAction((m: NightMarketView) => api(`${url}/${m.id}`, 'DELETE'), 'taken down.');
    if (!data) return null;
    const m = data.current;

    return (
        <Card className="space-y-4">
            <CardTitle
                private
                help={`from operator rank ${NIGHT_MARKET_RANK}, once a month, with other fixers of your rank. the board rolls 1d6 twice for its goods, 1d10 for how many types of item each has, and d100 for each. it lists what's on offer, not the full stock. from rank ${MIDNIGHT_MARKET_RANK} there's a midnight market inside it: 1d10 + 5 rare items of the GM's choice.`}
                actions={
                    data.canSetUp && (
                        <Button size="sm" onClick={() => setDialog('set-up')}>
                            Set up a Night Market
                        </Button>
                    )
                }
            >
                Night Market
            </CardTitle>
            {!m ? (
                <Say>{data.rank < NIGHT_MARKET_RANK ? `a fixer sets up night markets from operator rank ${NIGHT_MARKET_RANK}.` : `none set up for ${monthName(data.month)} yet.`}</Say>
            ) : (
                <Market market={m} />
            )}
            {m && (
                <div className="flex flex-wrap justify-end gap-2">
                    <ConfirmButton size="sm" label="Take it down" title={`Take down ${m.name || 'this Night Market'}?`} description="its rolls go. it can be set up again this month." onConfirm={() => remove.mutate(m)} disabled={remove.isPending} />
                    <Button size="sm" variant="outline" onClick={() => setDialog(m)}>
                        Change
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => post.mutate(m)} disabled={post.isPending}>
                        {m.posted ? 'Post it again' : 'Post it to the crew'}
                    </Button>
                </div>
            )}
            {data.past.length > 0 && (
                <details className="border-t border-border pt-3">
                    <summary className={`${overlineClass} cursor-pointer`}>Past markets</summary>
                    <div className="mt-3 space-y-5">
                        {data.past.map((p) => (
                            <Market key={p.id} market={p} />
                        ))}
                    </div>
                </details>
            )}
            <Dialog open={dialog !== null} onOpenChange={(o) => !o && setDialog(null)}>
                <DialogContent aria-describedby={undefined}>{dialog && <MarketForm runner={runner} market={dialog === 'set-up' ? null : dialog} onDone={() => setDialog(null)} />}</DialogContent>
            </Dialog>
        </Card>
    );
}

function Market({ market: m }: { market: NightMarketView }) {
    return (
        <div className="space-y-3">
            <div>
                <p className="font-display font-semibold tracking-wider break-words uppercase">{m.name || monthName(m.month)}</p>
                <p className="text-sm text-muted-foreground">
                    {m.name && monthName(m.month)}
                    {m.where && `${m.name ? ' · ' : ''}${m.where}`}
                </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
                {m.rolls.goods.map((g) => (
                    <div key={g.goods} className="space-y-2">
                        <div className="flex items-center gap-2">
                            <p className={`${headingClass} min-w-0 flex-1`} title={GOODS[g.goods].notes}>
                                {GOODS[g.goods].label}
                            </p>
                            <Button asChild size="icon-sm" variant="outline" aria-label={`Browse ${GOODS[g.goods].label} in the compendium`} title={`Browse ${GOODS[g.goods].label} in the compendium`}>
                                <Link to={GOODS[g.goods].browse} target="_blank" rel="noopener">
                                    <BookOpen aria-hidden />
                                </Link>
                            </Button>
                        </div>
                        <ul className="space-y-1 text-sm">
                            {g.items.map((i) => {
                                const price = priceOf(i.text);
                                return (
                                    <li key={i.d100} className="flex gap-3">
                                        <span className="w-7 shrink-0 text-right text-muted-foreground tabular-nums">{String(i.d100).padStart(2, '0')}</span>
                                        <span className="min-w-0 flex-1 break-words">{price === null ? i.text : i.text.replace(/\s*[\d,]+eb$/, '')}</span>
                                        {price !== null && <Eb amount={price} />}
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                ))}
            </div>
            {m.rolls.midnight !== null && (
                <div className="space-y-1">
                    <p className={headingClass}>Midnight Market · {m.rolls.midnight} rare items</p>
                    {m.midnightItems ? (
                        <ul className="space-y-1 text-sm">
                            {m.midnightItems
                                .split('\n')
                                .filter((l) => l.trim())
                                .map((l, i) => (
                                    <li key={i} className="break-words">
                                        {l}
                                    </li>
                                ))}
                        </ul>
                    ) : (
                        <Say>the GM's choice: list them with change.</Say>
                    )}
                </div>
            )}
            {m.note && <p className="text-sm break-words text-muted-foreground">{m.note}</p>}
        </div>
    );
}

function MarketForm({ runner, market, onDone }: { runner: RunnerView; market: NightMarketView | null; onDone: () => void }) {
    const url = `/api/runners/${runner.id}/night-markets`;
    const [name, setName] = useState(market?.name ?? '');
    const [where, setWhere] = useState(market?.where ?? '');
    const [midnight, setMidnight] = useState(market?.midnightItems ?? '');
    const [note, setNote] = useState(market?.note ?? '');
    const save = useAction(
        () => (market ? api(`${url}/${market.id}`, 'PUT', { name: name.trim(), where: where.trim(), midnightItems: midnight.trim(), note: note.trim() }) : api(url, 'POST', { name: name.trim(), where: where.trim() })),
        market ? 'saved.' : 'night market set up.',
        onDone,
    );
    return (
        <form
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                save.mutate();
            }}
        >
            <DialogTitle help={market ? undefined : 'the board rolls what it sells when you set it up. one a month.'}>{market ? `Change ${market.name || 'the Night Market'}` : 'Set up a Night Market'}</DialogTitle>
            <div>
                <Label htmlFor="market-name">Name</Label>
                <Input id="market-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="e.g. Under the Bay Bridge" />
            </div>
            <div>
                <Label htmlFor="market-where" help="where and when, and what it takes to find it.">
                    Where
                </Label>
                <Input id="market-where" value={where} onChange={(e) => setWhere(e.target.value)} maxLength={200} />
            </div>
            {market?.rolls.midnight != null && (
                <div>
                    <Label htmlFor="market-midnight" help={`${market.rolls.midnight} rare, sought-after items of the GM's choice. one a line.`}>
                        Midnight Market
                    </Label>
                    <Textarea id="market-midnight" value={midnight} onChange={(e) => setMidnight(e.target.value)} maxLength={2000} />
                </div>
            )}
            {market && (
                <div>
                    <Label htmlFor="market-note">Note</Label>
                    <Textarea id="market-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
                </div>
            )}
            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onDone}>
                    Cancel
                </Button>
                <Button type="submit" disabled={save.isPending}>
                    {market ? 'Save changes' : 'Roll it'}
                </Button>
            </div>
        </form>
    );
}
