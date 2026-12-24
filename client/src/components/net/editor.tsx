import {
    BLACK_ICE,
    DEMONS,
    DRIVE_ICE_MAX,
    DRIVE_ICE_PRICE,
    DV_PRICE,
    driveIceDv,
    floorNumbers,
    MAX_FLOORS,
    NET_DVS,
    type NetDesign,
    type NetFloor,
    type NetIssue,
    type NetItem,
    type NetItemKind,
    type NetSettings,
    newNetId,
    PROGRAMS,
} from '@shared/net';
import { ArrowDown, ArrowUp, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { headingClass } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { eb } from '@shared/money';

type Edit = (change: (d: NetDesign) => void) => void;

const dvOptions = NET_DVS.map((dv) => ({ value: String(dv), label: `DV${dv}`, hint: eb(DV_PRICE[dv]) }));
const howOptions = [
    { value: 'craft', label: 'Craft' },
    { value: 'buy', label: 'Buy' },
];
const KIND_NAMES: Record<NetItemKind, string> = { node: 'Control Node', file: 'File', password: 'Password', ice: 'Black ICE', demon: 'Demon' };

/** Craft or Buy, or just Buy when nothing can be crafted (a crew HQ's initial setup). */
function HowField({ id, 'aria-label': ariaLabel = 'Buy or craft', how, buyOnly, onChange }: { id?: string; 'aria-label'?: string; how: 'buy' | 'craft'; buyOnly: boolean; onChange: (how: 'buy' | 'craft') => void }) {
    if (!buyOnly) return <Select id={id} aria-label={id ? undefined : ariaLabel} value={how} onChange={(v) => onChange(v as 'buy' | 'craft')} options={howOptions} />;
    return how === 'buy' ? (
        <span className="text-sm text-muted-foreground">Buy</span>
    ) : (
        <Button size="sm" variant="ghost" className="text-destructive" title="The initial setup is bought, not crafted" onClick={() => onChange('buy')}>
            Craft: buy it
        </Button>
    );
}

function newItem(kind: NetItemKind, how: 'buy' | 'craft'): NetItem {
    const id = newNetId();
    switch (kind) {
        case 'node':
        case 'file':
            return { id, kind, name: '', dv: 6, how };
        case 'password':
            return { id, kind, dv: 6, how };
        case 'ice':
            return { id, kind, ice: 'wisp', how };
        case 'demon':
            return { id, kind, demon: 'imp', how };
    }
}

const newFloor = (): NetFloor => ({ id: newNetId(), items: [], shared: false, barrier: null });

/**
 * Builds a design: floor 0 for a vehicle, the main branch and any side branches floor by floor,
 * and spare deck programs. `onChange` gets a changed copy.
 */
export function NetEditor({
    design,
    settings,
    vehicle,
    issues,
    buyOnly = false,
    onChange,
}: {
    design: NetDesign;
    settings: NetSettings;
    vehicle: boolean;
    issues: NetIssue[];
    /** A crew HQ's initial setup: everything is bought with the Server Room's budget */
    buyOnly?: boolean;
    onChange: (d: NetDesign) => void;
}) {
    const defaultHow = buyOnly ? 'buy' : 'craft';
    const edit: Edit = (change) => {
        const next = structuredClone(design);
        change(next);
        onChange(next);
    };
    const numbers = floorNumbers(design);
    const bad = new Set(issues.flatMap((i) => (i.floorId ? [i.floorId] : [])));
    const main = design.branches[0];
    const total = numbers.size;

    return (
        <div className="space-y-5">
            {vehicle && settings.floorZero && (
                <section className="cut-frame space-y-2 p-3 [--cut:8px] [--frame:var(--color-accent)]">
                    <h3 className={headingClass}>Floor 0</h3>
                    {design.floor0 ? (
                        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_8rem_7rem]">
                            <div>
                                <Label htmlFor="net-floor0">Quickhack node</Label>
                                <Input id="net-floor0" value={design.floor0.node} maxLength={60} onChange={(e) => edit((d) => void (d.floor0!.node = e.target.value))} placeholder="What it controls" />
                            </div>
                            <div>
                                <Label htmlFor="net-floor0-ice" help={`${eb(DRIVE_ICE_PRICE)} each. 1, 2 or 3 copies set the breach DV to 6, 8 or 10.`}>
                                    Drive-ICE
                                </Label>
                                <Select
                                    id="net-floor0-ice"
                                    value={String(design.floor0.driveIce)}
                                    onChange={(v) => edit((d) => void (d.floor0!.driveIce = Number(v)))}
                                    options={Array.from({ length: DRIVE_ICE_MAX + 1 }, (_, n) => ({ value: String(n), label: n ? `×${n}` : 'None', hint: n ? `DV${driveIceDv(n)}` : undefined }))}
                                />
                            </div>
                            <div>
                                <Label htmlFor="net-floor0-how">How</Label>
                                <HowField id="net-floor0-how" how={design.floor0.how} buyOnly={buyOnly} onChange={(v) => edit((d) => void (d.floor0!.how = v))} />
                            </div>
                        </div>
                    ) : (
                        <Button size="sm" variant="outline" onClick={() => edit((d) => void (d.floor0 = { node: 'Vehicle controls', driveIce: 0, how: defaultHow }))}>
                            Add floor 0
                        </Button>
                    )}
                </section>
            )}

            {design.branches.map((b, bi) => (
                <section key={b.id} className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className={headingClass}>{bi === 0 ? 'Main branch' : `Side branch ${bi}`}</h3>
                        {bi > 0 && (
                            <>
                                <span className="text-xs text-muted-foreground">splits off floor</span>
                                <Select
                                    aria-label={`Floor side branch ${bi} splits off`}
                                    value={String(b.from ?? '')}
                                    onChange={(v) => edit((d) => void (d.branches[bi].from = Number(v)))}
                                    className="w-20"
                                    options={main.floors.map((_, i) => ({ value: String(i + 1), label: String(i + 1) }))}
                                />
                                <Button variant="ghost" size="icon" className="ml-auto" title="Remove this branch" aria-label={`Remove side branch ${bi}`} onClick={() => edit((d) => void d.branches.splice(bi, 1))}>
                                    <X className="size-4" />
                                </Button>
                            </>
                        )}
                        <span className="h-0.5 flex-1 bg-border" />
                    </div>
                    {b.floors.map((f, fi) => (
                        <FloorEditor
                            key={f.id}
                            floor={f}
                            number={numbers.get(f.id)!}
                            settings={settings}
                            buyOnly={buyOnly}
                            bad={bad.has(f.id)}
                            first={fi === 0}
                            last={fi === b.floors.length - 1}
                            edit={(change) => edit((d) => change(d.branches[bi].floors[fi]))}
                            move={(by) =>
                                edit((d) => {
                                    const floors = d.branches[bi].floors;
                                    const [moved] = floors.splice(fi, 1);
                                    floors.splice(fi + by, 0, moved);
                                })
                            }
                            remove={() => edit((d) => void d.branches[bi].floors.splice(fi, 1))}
                        />
                    ))}
                    <Button size="sm" variant="outline" disabled={total >= MAX_FLOORS} onClick={() => edit((d) => void d.branches[bi].floors.push(newFloor()))}>
                        <Plus className="size-3.5" /> Floor
                    </Button>
                </section>
            ))}
            <Button
                size="sm"
                variant="ghost"
                disabled={main.floors.length < 4 || total >= MAX_FLOORS || design.branches.length >= 6}
                title={main.floors.length < 4 ? 'The main branch needs at least 4 floors: no branch before floor 3, and the main branch goes deepest.' : undefined}
                onClick={() => edit((d) => void d.branches.push({ id: newNetId(), from: 3, floors: [newFloor()] }))}
            >
                <Plus className="size-3.5" /> Side branch
            </Button>

            <section className="space-y-2">
                <div className="flex items-center gap-2">
                    <h3 className={headingClass}>Spare programs</h3>
                    <span className="h-0.5 flex-1 bg-border" />
                </div>
                {design.programs.map((p, pi) => (
                    <div key={p.id} className="grid grid-cols-[minmax(0,1fr)_7rem_2rem] items-center gap-2">
                        <Select aria-label="Program" value={p.program} onChange={(v) => edit((d) => void (d.programs[pi].program = v))} options={PROGRAMS.map((r) => ({ value: r.key, label: r.name, hint: `${eb(r.price)} · ${r.effect}` }))} />
                        <HowField how={p.how} buyOnly={buyOnly} onChange={(v) => edit((d) => void (d.programs[pi].how = v))} />
                        <Button variant="ghost" size="icon" title="Remove" aria-label="Remove the program" onClick={() => edit((d) => void d.programs.splice(pi, 1))}>
                            <X className="size-4" />
                        </Button>
                    </div>
                ))}
                <Button size="sm" variant="ghost" onClick={() => edit((d) => void d.programs.push({ id: newNetId(), program: 'eraser', how: defaultHow }))}>
                    <Plus className="size-3.5" /> Program
                </Button>
            </section>
        </div>
    );
}

function FloorEditor({
    floor,
    number,
    settings,
    buyOnly,
    bad,
    first,
    last,
    edit,
    move,
    remove,
}: {
    floor: NetFloor;
    number: number;
    settings: NetSettings;
    buyOnly: boolean;
    bad: boolean;
    first: boolean;
    last: boolean;
    edit: (change: (f: NetFloor) => void) => void;
    move: (by: number) => void;
    remove: () => void;
}) {
    const kinds: NetItemKind[] = ['node', 'file', 'ice', 'demon', ...(settings.passwordBarriers ? [] : (['password'] as const))];
    return (
        <div className="space-y-1">
            {settings.passwordBarriers && (
                <div className="flex items-center gap-2 pl-3">
                    {floor.barrier ? (
                        <>
                            <span className="font-display text-xs tracking-widest text-destructive uppercase">Password above</span>
                            <Select aria-label="Password DV" value={String(floor.barrier.dv)} onChange={(v) => edit((f) => void (f.barrier!.dv = Number(v) as 6))} className="w-28" options={dvOptions} />
                            <span className="w-28">
                                <HowField how={floor.barrier.how ?? 'buy'} buyOnly={buyOnly} onChange={(v) => edit((f) => void (f.barrier!.how = v))} />
                            </span>
                            <Button variant="ghost" size="icon" title="Remove the Password" aria-label={`Remove the Password above floor ${number}`} onClick={() => edit((f) => void (f.barrier = null))}>
                                <X className="size-4" />
                            </Button>
                        </>
                    ) : (
                        <Button variant="ghost" size="sm" onClick={() => edit((f) => void (f.barrier = { id: newNetId(), dv: 6, how: buyOnly ? 'buy' : 'craft' }))}>
                            <Plus className="size-3" /> Password above
                        </Button>
                    )}
                </div>
            )}
            <div className={cn('cut-frame space-y-2 p-3 [--cut:8px]', bad && '[--frame:var(--color-destructive)]')}>
                <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-primary">Floor {number}</span>
                    {(settings.twoNodes || floor.shared) && (
                        <label className="flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground">
                            <input type="checkbox" checked={floor.shared} onChange={(e) => edit((f) => void (f.shared = e.target.checked))} />
                            Shared-floor upgrade (room for two Control Nodes or Files)
                        </label>
                    )}
                    <span className="ml-auto flex">
                        <Button variant="ghost" size="icon" disabled={first} title="Move up" aria-label={`Move floor ${number} up`} onClick={() => move(-1)}>
                            <ArrowUp className="size-4" />
                        </Button>
                        <Button variant="ghost" size="icon" disabled={last} title="Move down" aria-label={`Move floor ${number} down`} onClick={() => move(1)}>
                            <ArrowDown className="size-4" />
                        </Button>
                        <Button variant="ghost" size="icon" title="Remove the floor" aria-label={`Remove floor ${number}`} onClick={remove}>
                            <X className="size-4" />
                        </Button>
                    </span>
                </div>
                {floor.items.map((item, ii) => (
                    <ItemRow key={item.id} item={item} buyOnly={buyOnly} edit={(change) => edit((f) => change(f.items[ii]))} remove={() => edit((f) => void f.items.splice(ii, 1))} />
                ))}
                <div className="flex flex-wrap gap-1">
                    {kinds.map((k) => (
                        <Button key={k} variant="ghost" size="sm" onClick={() => edit((f) => void f.items.push(newItem(k, buyOnly ? 'buy' : 'craft')))}>
                            <Plus className="size-3" /> {KIND_NAMES[k]}
                        </Button>
                    ))}
                </div>
            </div>
        </div>
    );
}

function ItemRow({ item, buyOnly, edit, remove }: { item: NetItem; buyOnly: boolean; edit: (change: (i: NetItem) => void) => void; remove: () => void }) {
    const removeButton = (
        <Button variant="ghost" size="icon" title="Remove" aria-label={`Remove the ${KIND_NAMES[item.kind]}`} onClick={remove}>
            <X className="size-4" />
        </Button>
    );
    // One colour: red here would read as a failed check
    const kind = <span className="font-display text-xs tracking-wider text-muted-foreground uppercase">{KIND_NAMES[item.kind]}</span>;

    const dvField = (dv: number) => <Select value={String(dv)} onChange={(v) => edit((i) => void ((i as { dv: number }).dv = Number(v)))} options={dvOptions} aria-label={`${KIND_NAMES[item.kind]} DV`} />;
    const howField = (how: 'buy' | 'craft' | undefined) => <HowField how={how ?? 'buy'} buyOnly={buyOnly} onChange={(v) => edit((i) => void ((i as { how: string }).how = v))} />;

    // DV and Buy/Craft beside the name, or under it on a phone
    if (item.kind === 'node' || item.kind === 'file')
        return (
            <div className="grid grid-cols-[6.5rem_minmax(0,1fr)_2rem] items-center gap-2 sm:grid-cols-[6.5rem_minmax(0,1fr)_14rem_2rem]">
                {kind}
                <Input
                    value={item.name}
                    maxLength={60}
                    aria-label={`${KIND_NAMES[item.kind]} name`}
                    placeholder={item.kind === 'node' ? 'What it controls: cameras, a turret...' : 'What it holds'}
                    onChange={(e) => edit((i) => void ((i as { name: string }).name = e.target.value))}
                />
                <span className="col-start-3 row-start-1 sm:col-start-4">{removeButton}</span>
                <div className="col-start-2 grid grid-cols-2 gap-2 sm:col-start-3 sm:row-start-1">
                    {dvField(item.dv)}
                    {howField(item.how)}
                </div>
            </div>
        );
    if (item.kind === 'password')
        return (
            <div className="grid grid-cols-[6.5rem_minmax(0,1fr)_7rem_2rem] items-center gap-2">
                {kind}
                {dvField(item.dv)}
                {howField(item.how)}
                {removeButton}
            </div>
        );
    const rule = item.kind === 'ice' ? BLACK_ICE.find((r) => r.key === item.ice) : undefined;
    const demon = item.kind === 'demon' ? DEMONS.find((r) => r.key === item.demon) : undefined;
    return (
        <div className="grid grid-cols-[6.5rem_minmax(0,1fr)_7rem_2rem] items-center gap-x-2">
            {kind}
            {item.kind === 'ice' ? (
                <Select aria-label="Black ICE" value={item.ice} onChange={(v) => edit((i) => void ((i as { ice: string }).ice = v))} options={BLACK_ICE.map((r) => ({ value: r.key, label: r.name, hint: eb(r.price) }))} />
            ) : (
                <Select aria-label="Demon" value={item.demon} onChange={(v) => edit((i) => void ((i as { demon: string }).demon = v))} options={DEMONS.map((r) => ({ value: r.key, label: r.name, hint: eb(r.price) }))} />
            )}
            <HowField how={item.how} buyOnly={buyOnly} onChange={(v) => edit((i) => void ((i as { how: string }).how = v))} />
            {removeButton}
            <p className="col-start-2 col-end-4 text-xs text-muted-foreground">
                {rule ? `${rule.type}: ${rule.effect}` : demon ? `REZ ${demon.rez}, Interface ${demon.interface}, ${demon.actions} NET Actions, Combat Number 14` : ''}
            </p>
        </div>
    );
}
