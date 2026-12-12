import { FILE_KEYS, FILE_TYPES, type FileHolder, fileName, filePath, HELD_BY, type HeldBy } from '@shared/files';
import { MemoryStick } from 'lucide-react';
import { type ReactNode, useDeferredValue } from 'react';
import { Link, useSearchParams } from 'react-router';
import { AdminTabs } from '@/components/admin-tabs';
import { Loading, Say } from '@/components/common';
import { FileIcon } from '@/components/files/file-body';
import { PageFrame } from '@/components/page-nav';
import { RunnerAvatar } from '@/components/runner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { type Tag, TagInput } from '@/components/ui/tag-input';
import { useCrews, useFixers, useRunners, useUser } from '@/lib/api';
import { useAllFiles } from '@/lib/files';
import { formatDay, useTimeZone } from '@/lib/time';
import { cn } from '@/lib/utils';

type What = 'files' | 'shards';
/** Which sort of holder each kind of tag is, for "Show" */
const HELD: Record<string, HeldBy> = { npc: 'npcs', runner: 'runners', crew: 'crews' };

/**
 * Admins: everyone's files and shards in one list, newest first, by who has them. NPCs have no
 * player, so this is where the GMs see what they've been given. A file or a shard opens among its
 * holder's files. The filters are in the address, so Back from one returns to the same list.
 */
export function AllFilesPage() {
    const me = useUser();
    if (!me.isAdmin) return <Say>admins only.</Say>;
    return (
        <PageFrame nav={<AdminTabs />}>
            <FileSearch />
        </PageFrame>
    );
}

function FileSearch() {
    const [params, setParams] = useSearchParams();
    const { data: runners } = useRunners();
    const { data: fixers } = useFixers();
    const { data: crews } = useCrews();
    const get = (key: string) => params.get(key) ?? '';
    const set = (patch: Record<string, string>) =>
        setParams(
            (now) => {
                for (const [k, v] of Object.entries(patch)) {
                    if (v) now.set(k, v);
                    else now.delete(k);
                }
                return now;
            },
            { replace: true, preventScrollReset: true },
        );

    const what: What = get('show') === 'shards' ? 'shards' : 'files';
    const held = (get('held') in HELD_BY ? get('held') : 'all') as HeldBy;
    const holders: Tag[] = [
        ...(runners ?? []).map((r) => ({ key: `runners:${r.id}`, label: r.handle, handle: r.slug, kind: 'runner', icon: <RunnerAvatar runner={r} className="size-4 [--cut:3px]" /> })),
        // Player fixers are among the runners
        ...(fixers ?? []).filter((f) => !f.ownerId).map((f) => ({ key: `runners:${f.id}`, label: f.handle, handle: f.slug, kind: 'npc', icon: <RunnerAvatar runner={f} className="size-4 [--cut:3px]" /> })),
        ...(crews ?? []).map((c) => ({ key: `crews:${c.id}`, label: c.name, kind: 'crew' })),
    ].filter((h) => held === 'all' || HELD[h.kind] === held);

    return (
        <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <CardTitle help="everything runners, crews and NPCs keep, newest first. what's sent or given to someone is theirs, so pick them under Sent to. an NPC's files have no player: only admins see them. a file or shard opens where it's kept.">All files</CardTitle>
                <Tabs value={what} onValueChange={(v) => set({ show: v === 'files' ? '' : v })}>
                    <TabsList className="mb-0">
                        <TabsTrigger value="files">Files</TabsTrigger>
                        <TabsTrigger value="shards">Shards</TabsTrigger>
                    </TabsList>
                </Tabs>
            </div>
            <div className={cn('grid grid-cols-2 gap-3', what === 'files' ? 'lg:grid-cols-[2fr_1fr_1fr_1fr]' : 'lg:grid-cols-[2fr_1fr_1fr]')}>
                <div className="col-span-2 min-w-0 lg:col-span-1">
                    <Label htmlFor="all-who">Sent to</Label>
                    <TagInput id="all-who" options={holders} value={get('who') ? [get('who')] : []} onChange={([who = '']) => set({ who })} single placeholder="Runner, NPC or crew" />
                </div>
                <div className="min-w-0">
                    <Label htmlFor="all-held">Show</Label>
                    <Select
                        id="all-held"
                        value={held}
                        onChange={(v) => {
                            const picked = holders.find((h) => h.key === get('who'));
                            set({ held: v === 'all' ? '' : v, ...(picked && v !== 'all' && HELD[picked.kind] !== v && { who: '' }) });
                        }}
                        options={Object.entries(HELD_BY).map(([value, label]) => ({ value, label }))}
                    />
                </div>
                {what === 'files' && (
                    <div className="min-w-0">
                        <Label htmlFor="all-type">Type</Label>
                        <Select id="all-type" value={get('type')} onChange={(type) => set({ type })} options={[{ value: '', label: 'Any' }, ...FILE_KEYS.map((k) => ({ value: k, label: FILE_TYPES[k].label }))]} />
                    </div>
                )}
                <div className={cn('min-w-0', what === 'files' && 'col-span-2 lg:col-span-1')}>
                    <Label htmlFor="all-q">Name or sender</Label>
                    <Input id="all-q" value={get('q')} onChange={(e) => set({ q: e.target.value })} placeholder="Search" autoComplete="off" />
                </div>
            </div>
            <Results what={what} filters={{ q: get('q'), held: held === 'all' ? '' : held, who: get('who'), type: what === 'files' ? get('type') : '' }} />
        </Card>
    );
}

function Results({ what, filters }: { what: What; filters: Record<string, string> }) {
    const query = useDeferredValue(new URLSearchParams(Object.entries(filters).filter(([, v]) => v.trim())).toString());
    const files = useAllFiles('files', query, what === 'files');
    const shards = useAllFiles('shards', query, what === 'shards');
    const list = what === 'files' ? files : shards;
    if (list.isError) return <Say>couldn't read the files. check the filters.</Say>;
    if (list.isPending) return <Loading>reading drives...</Loading>;
    const rows =
        what === 'files'
            ? (files.data?.pages ?? []).flatMap((p) => p.files).map((f) => <Row key={f.id} {...f} to={filePath(f.holder, f.id)} icon={<FileIcon type={f.type} />} name={fileName(f)} about={`${FILE_TYPES[f.type].label} · ${f.place}`} />)
            : (shards.data?.pages ?? []).flatMap((p) => p.shards).map((s) => <Row key={s.id} {...s} to={`/${s.holder.kind}/${s.holder.slug}/files?at=${s.id}`} icon={<MemoryStick className="size-4 shrink-0 text-accent" aria-hidden />} about={s.files === 1 ? '1 file' : `${s.files} files`} />);
    if (!rows.length) return <Say className="py-6 text-center">nothing matches.</Say>;
    return (
        <>
            <ul className="divide-y divide-border">{rows}</ul>
            {list.hasNextPage && (
                <div className="flex justify-center">
                    <Button variant="outline" disabled={list.isFetchingNextPage} onClick={() => void list.fetchNextPage()}>
                        Show more
                    </Button>
                </div>
            )}
        </>
    );
}

/** A file or a shard: what it is, whose it is and who from. The whole row opens it. */
function Row({ to, icon, name, about, holder, from, by, at }: { to: string; icon: ReactNode; name: string; about: string; holder: FileHolder; from: string | null; by: string; at: number }) {
    const tz = useTimeZone();
    return (
        <li>
            <Link to={to} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-2 py-2 outline-none hover:bg-muted focus-visible:shadow-[inset_0_0_0_2px_var(--color-accent)] sm:grid-cols-[auto_minmax(0,3fr)_minmax(0,2fr)_auto]">
                {icon}
                <span className="min-w-0">
                    <span className="block truncate text-sm">{name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{about}</span>
                </span>
                <span className="min-w-0 max-sm:col-start-2 max-sm:row-start-2">
                    <span className="flex min-w-0 items-center gap-2 text-sm">
                        <span className="min-w-0 truncate">{holder.name}</span>
                        {holder.npc && <Badge variant="muted">npc</Badge>}
                        {holder.kind === 'crews' && <Badge variant="muted">crew</Badge>}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">{from ? `from ${from}` : `added by ${by}`}</span>
                </span>
                <span className="text-xs text-muted-foreground max-sm:col-start-3 max-sm:row-start-1">{formatDay(at, tz)}</span>
            </Link>
        </li>
    );
}
