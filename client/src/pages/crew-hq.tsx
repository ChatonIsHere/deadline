import { canManageCrew, canSeeInventory } from '@shared/permissions';
import { type CrewView, hqInput, type HqInput } from '@shared/schemas';
import { type FormEvent, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Icon, Live, Loading, Say } from '@/components/common';
import { CrewInventory } from '@/components/crew-inventory';
import { Homes, Vehicles } from '@/components/crew-hq/homes-vehicles';
import { hqUrl, IMPROVEMENT_TABS, ImprovementTab, Improvements } from '@/components/crew-hq/improvements';
import { NetList } from '@/components/net/net-list';
import { CrewMoneyCard, FundCard, HqRecord, RentCard, RentWarning } from '@/components/crew-hq/record';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RunnerAvatar } from '@/components/runner';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { api, useAction, useCrew, useCrewHq, useUser } from '@/lib/api';
import { useTimeZone } from '@/lib/time';
import { cn, firstIssue } from '@/lib/utils';
import { useDraft } from '@/lib/unsaved';

/**
 * A crew's HQ, on its own page off the crew's. Everyone sees its HQ IP. The crew's players (and
 * admins) see the rest: the record sheet and rent, Improvements, accommodation and vehicles, what's
 * in the hideout and the crew's NET Architectures.
 */
export function CrewHqPage() {
    const { id, tab: tabParam } = useParams();
    const navigate = useNavigate();
    const me = useUser();
    const { data: crew, isError } = useCrew(id);
    const inside = !!crew && canSeeInventory(me, crew);
    const { data: hq } = useCrewHq(crew?.id ?? '', inside);

    if (isError) return <Say>no such crew.</Say>;
    if (!crew) return <Loading>scanning...</Loading>;
    // Tabs of their own for what bought Improvements keep track of: prisoners, practice, projects
    // Each only for players with a runner in the crew who can use it (and admins)
    const mine = crew.members.filter((m) => m.ownerId === me.id && m.status === 'active');
    const extraTabs = IMPROVEMENT_TABS.filter((t) => {
        const have = hq?.improvements.find((i) => i.key === t.key);
        const able = !t.roles || me.isAdmin || mine.some((m) => t.roles!.some((r) => m.role === r || m.extraRoles.includes(r)));
        return !!have && t.shown(have) && able;
    });
    // Beside the record sheet for the crew, stacked; across the page for everyone else
    const ipCard = (stacked = false) => (
        <Live value={[crew.hqIp, crew.hqLog.length]}>
            <HqCard crew={crew} url={`/api/crews/${crew.id}`} canSpend={canManageCrew(me, crew)} canAdd={me.isAdmin} stacked={stacked} />
        </Live>
    );

    return (
        <div className="space-y-5">
            <Link to={`/crews/${crew.slug}`} className="group flex w-fit items-center gap-3">
                {crew.imageId ? (
                    <RunnerAvatar runner={{ handle: crew.name, imageId: crew.imageId }} large className="size-12 text-xl [--cut:6px]" />
                ) : (
                    <span className="cut grid size-12 shrink-0 place-items-center bg-muted [--cut:6px]">
                        <Icon name="crew" className="size-6" />
                    </span>
                )}
                <div>
                    <p className="text-xs tracking-widest text-muted-foreground">// HQ</p>
                    <h1 className="text-2xl text-primary group-hover:underline">{crew.name}</h1>
                </div>
            </Link>
            {!inside ? (
                ipCard()
            ) : !hq ? (
                <Loading>opening the door...</Loading>
            ) : (
                <>
                    <RentWarning crew={crew} hq={hq} />
                    {/* Each tab has its own address, /crews/<crew>/hq/<tab>; the HQ tab is /crews/<crew>/hq */}
                    <Tabs
                        value={tabParam && (BASE_TABS.includes(tabParam) || extraTabs.some((t) => t.path === tabParam)) ? tabParam : 'overview'}
                        onValueChange={(t) => navigate(hqUrl(crew, t === 'overview' ? undefined : t), { replace: true })}
                    >
                        <TabsList>
                            <TabsTrigger value="overview">HQ</TabsTrigger>
                            <TabsTrigger value="improvements">
                                Improvements <span className="text-xs opacity-60">{hq.improvements.length}</span>
                            </TabsTrigger>
                            <TabsTrigger value="living">Living and vehicles</TabsTrigger>
                            <TabsTrigger value="inventory">Inventory</TabsTrigger>
                            {extraTabs.map((t) => (
                                <TabsTrigger key={t.key} value={t.path}>
                                    {t.label}
                                    {t.key === 'lockup' && <span className="text-xs opacity-60"> {hq.prisoners.length}</span>}
                                </TabsTrigger>
                            ))}
                            <TabsTrigger value="net">NET</TabsTrigger>
                        </TabsList>
                        <TabsContent value="overview" className="space-y-5">
                            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                                <HqRecord crew={crew} hq={hq} />
                                <div className="space-y-5">
                                    <FundCard crew={crew} hq={hq} />
                                    <CrewMoneyCard crew={crew} hq={hq} />
                                    <RentCard hq={hq} />
                                    {ipCard(true)}
                                </div>
                            </div>
                        </TabsContent>
                        <TabsContent value="improvements">
                            <Improvements crew={crew} hq={hq} />
                        </TabsContent>
                        <TabsContent value="living" className="grid items-start gap-5 lg:grid-cols-2">
                            <Homes crew={crew} hq={hq} />
                            <Vehicles crew={crew} hq={hq} />
                        </TabsContent>
                        <TabsContent value="inventory">
                            <CrewInventory crew={crew} />
                        </TabsContent>
                        {extraTabs.map((t) => (
                            <TabsContent key={t.key} value={t.path}>
                                <ImprovementTab crew={crew} hq={hq} tab={t.key} />
                            </TabsContent>
                        ))}
                        <TabsContent value="net">
                            <NetList crew={crew} hq={hq} />
                        </TabsContent>
                    </Tabs>
                </>
            )}
        </div>
    );
}

/** The HQ page's tabs that are always there, by their place in the address. */
const BASE_TABS = ['improvements', 'living', 'inventory', 'net'];

/** What the amount box starts at. */
const DEFAULT_SPEND = 40;

/**
 * The crew's HQ IP: what it has, and spending it (founders, saying what on; admins can add some
 * too), then what it earned on gigs and spent. Side by side, or `stacked` in a narrow column.
 */
function HqCard({ crew, url, canSpend, canAdd, stacked }: { crew: CrewView; url: string; canSpend: boolean; canAdd: boolean; stacked?: boolean }) {
    const tz = useTimeZone();
    const [amount, setAmount] = useDraft('amount', String(DEFAULT_SPEND));
    const [note, setNote] = useDraft('note', '');
    const [error, setError] = useState('');
    const save = useAction(
        (input: HqInput) => api(`${url}/hq`, 'POST', input),
        'HQ IP logged.',
        () => {
            setAmount(String(DEFAULT_SPEND));
            setNote('');
        },
    );

    const submit = (sign: 1 | -1) => (e?: FormEvent) => {
        e?.preventDefault();
        setError('');
        const n = Number(amount);
        if (!Number.isInteger(n) || n <= 0) return setError('Enter a whole number of IP.');
        if (sign < 0 && n > crew.hqIp) return setError(`${crew.name} has ${crew.hqIp} HQ IP to spend.`);
        const result = hqInput.safeParse({ amount: sign * n, note });
        if (!result.success) return setError(firstIssue(result.error));
        save.mutate(result.data);
    };

    return (
        <div className={cn('grid items-start gap-5', !stacked && 'lg:grid-cols-2')}>
            <Card className="space-y-3">
                <CardTitle help="improvement points for the crew's headquarters. crews earn them on gigs, and founders spend them.">HQ IP</CardTitle>
                <p className="flex items-baseline gap-2">
                    <span className="font-display text-4xl leading-none text-primary">{crew.hqIp}</span>
                    <span className="text-xs text-muted-foreground uppercase">to spend</span>
                </p>
                {canSpend && (
                    <form onSubmit={submit(-1)} className="space-y-2">
                        <div className="grid grid-cols-[8rem_minmax(0,1fr)] gap-2">
                            <div>
                                <Label htmlFor="hq-amount">IP</Label>
                                <Input id="hq-amount" type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} />
                            </div>
                            <div>
                                <Label htmlFor="hq-note">On what</Label>
                                <Input id="hq-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="e.g. a med bay" />
                            </div>
                        </div>
                        {error && <p className="text-sm text-destructive">{error}</p>}
                        <div className="flex justify-end gap-2">
                            {canAdd && (
                                <Button type="button" variant="outline" size="sm" disabled={save.isPending} onClick={() => submit(1)()}>
                                    Add
                                </Button>
                            )}
                            <Button type="submit" size="sm" disabled={save.isPending || !crew.hqIp}>
                                Spend
                            </Button>
                        </div>
                    </form>
                )}
            </Card>

            <Card className="space-y-3">
                <CardTitle help="the latest of what the crew earned on gigs and spent, newest first.">History</CardTitle>
                {crew.hqLog.length ? (
                    <ul className="space-y-2">
                        {crew.hqLog.map((e) => (
                            <li key={e.id} className="live-in flex items-start gap-3 text-sm">
                                <span className={cn('w-10 shrink-0 text-right font-display', e.amount > 0 ? 'text-success' : 'text-destructive')}>
                                    {e.amount > 0 ? '+' : ''}
                                    {e.amount}
                                </span>
                                <span className="min-w-0 flex-1">
                                    {e.gig ? (
                                        <Link to={`/gigs/${e.gig.ref}`} className="hover:text-accent">
                                            {e.gig.name}
                                        </Link>
                                    ) : (
                                        <span className="break-words">{e.note}</span>
                                    )}
                                    <span className="block text-xs text-muted-foreground">
                                        {[e.by, new Date(e.at).toLocaleDateString('en-GB', { timeZone: tz })].filter(Boolean).join(' · ')}
                                    </span>
                                </span>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <Say>nothing earned yet.</Say>
                )}
            </Card>
        </div>
    );
}
