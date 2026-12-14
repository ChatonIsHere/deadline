import { demonRule, driveIceDv, floorNumbers, iceRule, levelOf, type NetDesign, type NetFloor, type NetIssue, type NetItem } from '@shared/net';
import { cn } from '@/lib/utils';

/** What an item reads as in the diagram. */
export function itemLabel(item: NetItem): string {
    switch (item.kind) {
        case 'node':
            return `Control Node${item.name ? `: ${item.name}` : ''}`;
        case 'file':
            return `File${item.name ? `: ${item.name}` : ''}`;
        case 'password':
            return 'Password';
        case 'ice':
            return iceRule(item.ice).name;
        case 'demon':
            return `${demonRule(item.demon).name} (Demon)`;
    }
}

/** The DV a floor shows: its Password's, File's or Control Node's. */
export const floorDv = (f: NetFloor) => {
    const dvs = f.items.flatMap((i) => ('dv' in i ? [i.dv] : []));
    return dvs.length ? Math.max(...dvs) : null;
};

export function Row({ number, contents, dv, bad, tone = 'floor' }: { number: string; contents: React.ReactNode; dv: number | null; bad?: boolean; tone?: 'floor' | 'zero' }) {
    return (
        <div className={cn('grid grid-cols-[3.5rem_minmax(0,1fr)_3rem] gap-1', bad && 'outline-2 outline-offset-2 outline-destructive')}>
            <div className={cn('cut grid place-items-center py-2 font-display text-sm [--cut:6px]', tone === 'zero' ? 'bg-accent text-accent-foreground' : 'bg-primary text-primary-foreground')}>
                <span className="text-2xs tracking-widest uppercase opacity-80">Floor</span>
                <span className="text-lg leading-none">{number}</span>
            </div>
            <div className="cut-frame flex min-h-14 flex-col justify-center px-3 py-1.5 text-sm [--cut:6px]">{contents}</div>
            <div className="cut grid place-items-center bg-muted font-display [--cut:6px]">
                {dv !== null ? (
                    <>
                        <span className="text-2xs tracking-widest text-muted-foreground uppercase">DV</span>
                        <span className="leading-none text-primary">{dv}</span>
                    </>
                ) : (
                    <span className="text-muted-foreground">—</span>
                )}
            </div>
        </div>
    );
}

/** Between floors: a Password, or a Neuroport's Passwall. */
export function Barrier({ dv, name = 'Password' }: { dv: number; name?: string }) {
    return (
        <div className="cut my-1 flex items-center justify-center gap-2 bg-destructive/80 px-2 py-0.5 font-display text-xs tracking-widest text-foreground uppercase [--cut:4px]">
            {name} <span className="opacity-80">DV{dv}</span>
        </div>
    );
}

/**
 * The architecture laid out like the book's: a Floor tile, what's there and its DV on each row,
 * Passwords as barriers between rows, and side branches beside the main one, level with where they split.
 */
export function NetDiagram({ design, issues = [] }: { design: NetDesign; issues?: NetIssue[] }) {
    const numbers = floorNumbers(design);
    const bad = new Set(issues.flatMap((i) => (i.floorId ? [i.floorId] : [])));
    const columns = design.branches.length;
    // Two grid rows a level: the barrier above, then the floor
    const rowOf = (level: number) => ({ barrier: level * 2 + 1, floor: level * 2 + 2 });

    return (
        <div className="overflow-x-auto pb-2">
            <div className="grid items-end gap-x-4" style={{ gridTemplateColumns: `repeat(${columns}, minmax(15rem, 1fr))` }}>
                {design.floor0 && (
                    <div style={{ gridColumn: 1, gridRow: rowOf(0).floor }}>
                        <Row
                            number="0"
                            tone="zero"
                            dv={design.floor0.driveIce ? driveIceDv(design.floor0.driveIce) : null}
                            contents={
                                <>
                                    <span>Quickhack node{design.floor0.node ? `: ${design.floor0.node}` : ''}</span>
                                    {design.floor0.driveIce > 0 && <span className="text-destructive">Drive-ICE ×{design.floor0.driveIce}</span>}
                                </>
                            }
                        />
                    </div>
                )}
                {design.branches.map((b, bi) =>
                    b.floors.map((f, fi) => {
                        const level = levelOf(b, fi);
                        const rows = rowOf(level);
                        return [
                            <div key={`${f.id}-above`} style={{ gridColumn: bi + 1, gridRow: rows.barrier }} className="self-end">
                                {bi > 0 && fi === 0 && <p className="pt-2 text-xs text-muted-foreground">↳ branches off floor {b.from}</p>}
                                {f.barrier && <Barrier dv={f.barrier.dv} />}
                                {!f.barrier && <div className="h-2" />}
                            </div>,
                            <div key={f.id} style={{ gridColumn: bi + 1, gridRow: rows.floor }}>
                                <Row
                                    number={String(numbers.get(f.id))}
                                    dv={floorDv(f)}
                                    bad={bad.has(f.id)}
                                    contents={
                                        f.items.length ? (
                                            f.items.map((item) => (
                                                <span key={item.id} className={cn(item.kind === 'ice' && 'text-destructive', item.kind === 'demon' && 'text-accent')}>
                                                    {itemLabel(item)}
                                                </span>
                                            ))
                                        ) : (
                                            <span className="text-muted-foreground">Empty</span>
                                        )
                                    }
                                />
                            </div>,
                        ];
                    }),
                )}
            </div>
        </div>
    );
}
