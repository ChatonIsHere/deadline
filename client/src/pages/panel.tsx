import type { FileOwner } from '@shared/files';
import type { InventoryView } from '@shared/inventory';
import { gigCard, gigText, itemText } from '@shared/panel';
import { type GigLink, isLive, type RunnerCard } from '@shared/schemas';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, ExternalLink } from 'lucide-react';
import { lazy, type ReactNode, Suspense, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Eb, Loading, Say } from '@/components/common';
import { Markdown } from '@/components/markdown';
import { inventoryKey, inventoryUrl } from '@/components/inventory-items';
import { NetDiagram } from '@/components/net/diagram';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, overlineClass } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { MoreMenu } from '@/components/ui/menu';
import { Select } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api, ApiError, queries, useCrewNets, useGig, useMe, useMyRunners, useRunner, useRunnerBank } from '@/lib/api';
import { useLiveUpdates } from '@/lib/live';
import { itemKey } from '@/lib/items';

// The Roll20 panel: Deadline in a browser extension's side panel, beside a game. It only reads,
// and copies text for the player to paste into Roll20 themselves: nothing here goes near Roll20.
// It has a session of its own (AuthService.panelUser), started from /panel/connect in a window
// of its own, where the board's sign-in is.

const PanelCompendium = lazy(() => import('@/components/panel-compendium'));

/** What the Connect window says when it's done: the code to start the panel's session with */
interface Connected {
    type: 'deadline-panel';
    code: string;
}

/** Puts text on the clipboard, and says so. In the extension's frame that needs its say-so, which the extension gives. */
export async function copy(text: string, what = 'copied.') {
    try {
        await navigator.clipboard.writeText(text);
        // One at a time: the panel's narrow, and copying again shouldn't stack them up
        toast.success(what, { id: 'panel-copy' });
    } catch {
        toast.error("couldn't copy. select the text and copy it yourself.", { id: 'panel-copy' });
    }
}

/** A button that copies, with what it copies as its name */
export function CopyButton({ text, children = 'Copy', toastText, variant = 'outline' }: { text: string; children?: ReactNode; toastText?: string; variant?: 'outline' | 'default' }) {
    return (
        <Button size="sm" variant={variant} onClick={() => void copy(text, toastText)}>
            <Copy /> {children}
        </Button>
    );
}

export function PanelPage() {
    const me = useMe();
    useLiveUpdates(!!me.data);
    return <main className="min-h-dvh p-3">{me.data ? <Board /> : me.isError && !(me.error instanceof ApiError && me.error.status === 401) ? <Say>{me.error.message}</Say> : me.isError ? <Connect /> : <Loading>connecting...</Loading>}</main>;
}

/** Not signed in here yet: the Connect window, where the board's sign-in is, gives the panel a session of its own */
function Connect() {
    const queryClient = useQueryClient();
    const [waiting, setWaiting] = useState(false);
    const [error, setError] = useState('');
    useEffect(() => {
        const heard = (e: MessageEvent<Connected>) => {
            if (e.origin !== location.origin || e.data?.type !== 'deadline-panel' || typeof e.data.code !== 'string') return;
            setError('');
            api('/api/panel/session', 'POST', { code: e.data.code })
                .then(() => queryClient.invalidateQueries({ queryKey: queries.me.queryKey }))
                .catch((err: Error) => setError(err.message))
                .finally(() => setWaiting(false));
        };
        window.addEventListener('message', heard);
        return () => window.removeEventListener('message', heard);
    }, [queryClient]);
    return (
        <Card className="space-y-4">
            <CardTitle help="the panel shows your runners, their inventory and gigs, your crews' NET Architectures and the compendium, and copies text to paste in Roll20. it only reads: nothing changes from here.">
                Connect to Deadline
            </CardTitle>
            <p>Log in once, in a window of its own, and the panel stays connected.</p>
            {error && <p className="text-destructive">{error}</p>}
            <div className="flex justify-end">
                <Button
                    disabled={waiting}
                    onClick={() => {
                        setWaiting(!!window.open('/panel/connect', 'deadline-connect', 'popup,width=480,height=640'));
                    }}
                >
                    {waiting ? 'Waiting for the window' : 'Connect'}
                </Button>
            </div>
        </Card>
    );
}

/** The Connect window: opened by the panel, signed in as the board is. Hands the panel a code, then closes. */
export function PanelConnectPage() {
    const me = useMe();
    const [done, setDone] = useState(false);
    const [error, setError] = useState('');
    const opener = window.opener as Window | null;
    const connect = async () => {
        setError('');
        try {
            const { code } = await api<{ code: string }>('/api/panel/code', 'POST');
            // Only to a page of ours: the panel's frame
            opener!.postMessage({ type: 'deadline-panel', code } satisfies Connected, location.origin);
            setDone(true);
            window.close();
        } catch (err) {
            setError((err as Error).message);
        }
    };
    return (
        <main className="mx-auto max-w-md p-5">
            {me.isPending ? (
                <Loading>connecting...</Loading>
            ) : !me.data ? (
                <Card className="space-y-4">
                    <CardTitle>Log in to connect the panel</CardTitle>
                    <div className="flex justify-end">
                        <Button asChild>
                            <a href="/auth/login?next=/panel/connect">Log in with Discord</a>
                        </Button>
                    </div>
                </Card>
            ) : done ? (
                <Say>connected. you can close this window.</Say>
            ) : !opener ? (
                <Say>open this from the Connect button in the Roll20 panel.</Say>
            ) : (
                <Card className="space-y-4">
                    <CardTitle help="the panel gets a sign-in of its own that only reads. log out of it from its menu.">Connect the Roll20 panel?</CardTitle>
                    <p>
                        It shows what you can see on Deadline, as <span className="text-primary">{me.data.name}</span>, and can't change anything.
                    </p>
                    {error && <p className="text-destructive">{error}</p>}
                    <div className="flex justify-end gap-2">
                        <Button variant="ghost" onClick={() => window.close()}>
                            Cancel
                        </Button>
                        <Button onClick={() => void connect()}>Connect</Button>
                    </div>
                </Card>
            )}
        </main>
    );
}

const TABS = [
    { key: 'runner', label: 'Runner' },
    { key: 'inventory', label: 'Inventory' },
    { key: 'gig', label: 'Gig' },
    { key: 'compendium', label: 'Compendium' },
    { key: 'net', label: 'NET' },
] as const;

/** Signed in: their runner at the top, and a tab for each thing */
function Board() {
    const { data: runners } = useMyRunners();
    const [runnerId, setRunnerId] = useState<string | null>(() => localStorage.getItem('deadline-panel-runner'));
    const [tab, setTab] = useState<string>(() => localStorage.getItem('deadline-panel-tab') ?? 'runner');
    const queryClient = useQueryClient();
    const active = (runners ?? []).filter((r) => r.status === 'active');
    const runner = active.find((r) => r.id === runnerId) ?? active[0] ?? null;
    const pick = (id: string) => {
        setRunnerId(id);
        localStorage.setItem('deadline-panel-runner', id);
    };
    const logOut = () => void api('/api/panel/logout', 'POST').then(() => queryClient.resetQueries());
    if (!runners) return <Loading>finding your runners...</Loading>;
    return (
        <div className="space-y-3">
            <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                    {active.length > 1 ? (
                        <>
                            <Label htmlFor="panel-runner">Runner</Label>
                            <Select id="panel-runner" value={runner?.id ?? ''} onChange={pick} options={active.map((r) => ({ value: r.id, label: r.handle, handle: r.slug }))} />
                        </>
                    ) : (
                        <p className="truncate font-display text-lg text-primary uppercase">{runner?.handle ?? 'Deadline'}</p>
                    )}
                </div>
                <Button asChild size="icon" variant="outline" title="Open Deadline" aria-label="Open Deadline in a new tab">
                    <a href={runner ? `/runners/${runner.slug}` : '/gigs'} target="_blank" rel="noreferrer">
                        <ExternalLink />
                    </a>
                </Button>
                <MoreMenu size="icon" label="More for the panel" items={[{ key: 'out', label: 'Disconnect', hint: 'log the panel out. Deadline stays logged in', onSelect: logOut }]} />
            </div>
            <Tabs
                value={tab}
                onValueChange={(t) => {
                    setTab(t);
                    localStorage.setItem('deadline-panel-tab', t);
                }}
            >
                <TabsList className="mb-3">
                    {TABS.map((t) => (
                        <TabsTrigger key={t.key} value={t.key} className="px-2">
                            {t.label}
                        </TabsTrigger>
                    ))}
                </TabsList>
                <TabsContent value="runner">{runner ? <RunnerTab runner={runner} /> : <NoRunner />}</TabsContent>
                <TabsContent value="inventory">{runner ? <InventoryTab runner={runner} /> : <NoRunner />}</TabsContent>
                <TabsContent value="gig">{runner ? <GigTab runner={runner} /> : <NoRunner />}</TabsContent>
                <TabsContent value="compendium">
                    <Suspense fallback={<Loading>opening the books...</Loading>}>
                        <PanelCompendium />
                    </Suspense>
                </TabsContent>
                <TabsContent value="net">{runner ? <NetTab runner={runner} /> : <NoRunner />}</TabsContent>
            </Tabs>
        </div>
    );
}

const NoRunner = () => <Say>no active runner yet. make one on Deadline.</Say>;

function RunnerTab({ runner }: { runner: RunnerCard }) {
    const { data: profile } = useRunner(runner.slug);
    const { data: bank } = useRunnerBank(runner.id);
    if (!profile) return <Loading>reading {runner.handle}...</Loading>;
    const humanity = profile.humanity?.current != null ? `${profile.humanity.current}/${profile.humanity.max ?? '?'}` : null;
    const ip = profile.ip?.current ?? null;
    const accounts = (bank?.accounts ?? []).filter((a) => !a.closed);
    const total = accounts.reduce((n, a) => n + a.balance, 0);
    const line = [runner.handle, humanity && `Humanity ${humanity}`, ip != null && `IP ${ip.toLocaleString('en-GB')}`, bank && `${total.toLocaleString('en-GB')}eb`].filter(Boolean).join(' · ');
    return (
        <Card className="space-y-4">
            <CardTitle actions={<CopyButton text={line} />}>{runner.handle}</CardTitle>
            <dl className="grid grid-cols-2 gap-3">
                <Fact label="Humanity" value={humanity ?? 'not set'} />
                <Fact label="IP" value={ip != null ? ip.toLocaleString('en-GB') : 'not set'} />
            </dl>
            {bank && (
                <div>
                    <p className={overlineClass}>Bank</p>
                    <ul className="divide-y divide-border">
                        {accounts.map((a) => (
                            <li key={a.id} className="flex items-center justify-between gap-3 py-1.5">
                                <span className="min-w-0 break-words">{a.name}</span>
                                <Eb amount={a.balance} className="tabular-nums" />
                            </li>
                        ))}
                    </ul>
                    {accounts.length === 0 && <Say>no accounts.</Say>}
                </div>
            )}
        </Card>
    );
}

function Fact({ label, value }: { label: string; value: string }) {
    return (
        <div>
            <dt className={overlineClass}>{label}</dt>
            <dd className="font-display text-lg text-primary tabular-nums">{value}</dd>
        </div>
    );
}

/** Theirs, and each crew's they're in */
function InventoryTab({ runner }: { runner: RunnerCard }) {
    const { data: profile } = useRunner(runner.slug);
    const owners = useMemo(() => [{ value: `runners:${runner.id}`, label: runner.handle }, ...(profile?.crews ?? []).map((c) => ({ value: `crews:${c.id}`, label: c.name }))], [runner, profile?.crews]);
    const [picked, setPicked] = useState('');
    const [search, setSearch] = useState('');
    const key = owners.some((o) => o.value === picked) ? picked : owners[0].value;
    const [kind, id] = key.split(':') as [FileOwner['kind'], string];
    const owner: FileOwner = { kind, id };
    const { data: view, error } = useQuery({ queryKey: inventoryKey(owner), queryFn: () => api<InventoryView>(inventoryUrl(owner)), retry: false });
    // Every word, anywhere in its name or note
    const words = itemKey(search).split(/\s+/).filter(Boolean);
    const q = words.length > 0;
    const rooms = new Map(view?.rooms.map((r) => [r.key, r.name]));
    const containers = (view?.containers ?? [])
        .map((c) => ({ ...c, items: (c.items ?? []).filter((i) => words.every((w) => itemKey(`${i.name} ${i.description}`).includes(w))) }))
        .filter((c) => c.items.length);
    return (
        <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
                <div className="min-w-0">
                    <Label htmlFor="panel-owner">Whose</Label>
                    <Select id="panel-owner" value={key} onChange={setPicked} options={owners} />
                </div>
                <div className="min-w-0">
                    <Label htmlFor="panel-search">Search</Label>
                    <Input id="panel-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="e.g. Grenade" />
                </div>
            </div>
            {error ? (
                <Say>{error.message}</Say>
            ) : !view ? (
                <Loading>counting...</Loading>
            ) : !containers.length ? (
                <Say>{q ? 'nothing like that.' : 'nothing kept here yet.'}</Say>
            ) : (
                containers.map((c) => (
                    <Card key={c.id} className="space-y-1 p-3">
                        <p className={overlineClass}>
                            {c.name}
                            {rooms.get(c.room) ? `, ${rooms.get(c.room)}` : ''}
                        </p>
                        <ul className="divide-y divide-border">
                            {c.items.map((i) => (
                                <li key={i.id} className="flex items-center gap-2 py-1">
                                    <span className="min-w-0 flex-1 break-words">{itemText(i)}</span>
                                    <Button variant="ghost" size="icon-sm" title="Copy" aria-label={`Copy ${i.name}`} onClick={() => void copy(itemText(i))}>
                                        <Copy />
                                    </Button>
                                </li>
                            ))}
                        </ul>
                    </Card>
                ))
            )}
        </div>
    );
}

/** The gig to show first: one on now, the next to come, or the last they did */
function firstGig(gigs: GigLink[]): GigLink | undefined {
    const live = gigs.filter((g) => isLive(g.status));
    return live.sort((a, b) => (a.sessionAt ?? Infinity) - (b.sessionAt ?? Infinity))[0] ?? gigs.filter((g) => g.status === 'completed').sort((a, b) => (b.sessionAt ?? 0) - (a.sessionAt ?? 0))[0];
}

function GigTab({ runner }: { runner: RunnerCard }) {
    const { data: profile } = useRunner(runner.slug);
    const gigs = useMemo(() => (profile?.gigs ?? []).filter((g) => isLive(g.status) || g.status === 'completed'), [profile?.gigs]);
    const [picked, setPicked] = useState('');
    const shown = gigs.find((g) => g.id === picked) ?? firstGig(gigs);
    const { data: gig } = useGig(shown?.ref);
    if (!profile) return <Loading>reading {runner.handle}...</Loading>;
    if (!shown) return <Say>no gigs yet.</Say>;
    return (
        <div className="space-y-3">
            {gigs.length > 1 && (
                <div>
                    <Label htmlFor="panel-gig">Gig</Label>
                    <Select id="panel-gig" value={shown.id} onChange={setPicked} options={gigs.map((g) => ({ value: g.id, label: g.name, hint: g.status === 'completed' ? 'done' : undefined }))} />
                </div>
            )}
            {!gig ? (
                <Loading>reading the brief...</Loading>
            ) : (
                <Card className="space-y-3">
                    <CardTitle>{gig.name}</CardTitle>
                    {gig.location && <p className="text-muted-foreground">{gig.location}</p>}
                    <Markdown text={gig.brief} />
                    <ul className="list-disc space-y-1 pl-5">
                        {gig.primaryObjective.map((o) => (
                            <li key={o}>{o}</li>
                        ))}
                        {gig.objectives
                            .filter((o) => !o.secret && o.text.trim())
                            .map((o) => (
                                <li key={o.text}>
                                    {o.text}
                                    {o.bonus ? (
                                        <span className="text-muted-foreground">
                                            {' '}
                                            +<Eb amount={o.bonus} />
                                            {o.each ? ' each' : ''}
                                        </span>
                                    ) : null}
                                </li>
                            ))}
                    </ul>
                    <div className="flex flex-wrap justify-end gap-2">
                        <CopyButton text={gigText(gig)}>Copy brief</CopyButton>
                        <CopyButton text={gigCard(gig)} variant="default" toastText="copied. paste it in Roll20's chat.">
                            Copy for Roll20
                        </CopyButton>
                    </div>
                </Card>
            )}
        </div>
    );
}

/** The NET Architectures of their crews */
function NetTab({ runner }: { runner: RunnerCard }) {
    const { data: profile } = useRunner(runner.slug);
    if (!profile) return <Loading>reading {runner.handle}...</Loading>;
    if (!profile.crews.length) return <Say>{runner.handle} isn't in a crew.</Say>;
    return (
        <div className="space-y-3">
            {profile.crews.map((c) => (
                <CrewNets key={c.id} crewId={c.id} name={c.name} />
            ))}
        </div>
    );
}

function CrewNets({ crewId, name }: { crewId: string; name: string }) {
    const { data: nets, error } = useCrewNets(crewId);
    return (
        <section className="space-y-2" aria-label={name}>
            <p className={overlineClass}>{name}</p>
            {error ? <Say>{error.message}</Say> : !nets ? <Loading>tracing...</Loading> : !nets.length ? <Say>no NET Architectures.</Say> : null}
            {nets?.map((n) => (
                <Card key={n.id} className="space-y-2 p-3">
                    <p className="font-display text-primary uppercase">{n.name || n.vehicle?.nickname || n.vehicle?.name || (n.kind === 'hq' ? 'HQ' : 'NET Architecture')}</p>
                    <NetDiagram design={n.design} />
                </Card>
            ))}
        </section>
    );
}
