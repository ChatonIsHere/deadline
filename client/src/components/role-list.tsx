import { orderedRoles } from '@shared/roles';
import { FIXER_ROLE, type RunnerInput } from '@shared/schemas';
import { GripVertical, Star, X } from 'lucide-react';
import { type PointerEvent, useRef, useState } from 'react';
import { Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { cn } from '@/lib/utils';

/** A role's rank, 1 to 10, or none */
const RANK_OPTIONS = [{ value: '', label: 'Rank' }, ...Array.from({ length: 10 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))];

type Roles = Pick<RunnerInput, 'role' | 'extraRoles' | 'roleOrder' | 'roleRanks'>;

/**
 * A runner's roles: a row each (at least one, each role once), in the order they show on their
 * profile, with its rank and a star for the main one, their profession (exactly one). The handle
 * on the left drags a row up or down (mouse or touch), or moves it with the arrow keys.
 */
export function RoleList({ value, onChange, options }: { value: Roles; onChange: (patch: Partial<Roles>) => void; options: string[] }) {
    const list = orderedRoles(value);
    const main = list.includes(value.role) ? value.role : (list[0] ?? '');
    const ranks = value.roleRanks ?? {};
    const rows = useRef<(HTMLLIElement | null)[]>([]);
    const [dragging, setDragging] = useState<string | null>(null);

    const commit = (next: string[], star = main) => {
        const role = next.includes(star) ? star : (next[0] ?? '');
        onChange({ roleOrder: next, role, extraRoles: next.filter((r) => r !== role) });
    };
    const move = (from: number, to: number) => {
        if (to < 0 || to >= list.length || from === to) return;
        const next = [...list];
        next.splice(to, 0, ...next.splice(from, 1));
        commit(next);
    };
    const swap = (old: string, role: string) => {
        commit(
            list.map((r) => (r === old ? role : r)),
            main === old ? role : main,
        );
        // Its rank goes with the row
        const { [old]: rank, ...rest } = ranks;
        if (rank) onChange({ roleRanks: { ...rest, [role]: rank } });
    };
    const setRank = (role: string, rank: string) => {
        const { [role]: _, ...rest } = ranks;
        onChange({ roleRanks: rank ? { ...rest, [role]: Number(rank) } : rest });
    };

    // Dragging by the handle: the row goes wherever the pointer is over another row
    const drag = (e: PointerEvent<HTMLButtonElement>) => {
        if (!dragging) return;
        const from = list.indexOf(dragging);
        const to = rows.current.findIndex((row) => {
            const box = row?.getBoundingClientRect();
            return box && e.clientY >= box.top && e.clientY <= box.bottom;
        });
        if (to !== -1) move(from, to);
    };

    const unused = options.filter((r) => !list.includes(r));
    return (
        <div>
            <Label help={`their roles, in the order they show on their profile: drag the handle to move one. the star is their main role, shown as their profession. ranks are 1 to 10.${list.includes(FIXER_ROLE) ? '' : ' Fixer gives them a fixer profile.'}`}>Roles</Label>
            <ul className='space-y-1.5'>
                {list.map((role, i) => (
                    <li
                        key={role}
                        ref={(row) => {
                            rows.current[i] = row;
                        }}
                        className={cn('flex items-center gap-1.5', dragging === role && 'opacity-60')}
                    >
                        <button
                            type='button'
                            aria-label={`Move ${role} (arrow keys)`}
                            title='drag to move'
                            className='grid h-9 w-6 shrink-0 cursor-grab touch-none place-items-center text-muted-foreground hover:text-foreground active:cursor-grabbing'
                            onPointerDown={(e) => {
                                e.currentTarget.setPointerCapture(e.pointerId);
                                setDragging(role);
                            }}
                            onPointerMove={drag}
                            onPointerUp={() => setDragging(null)}
                            onPointerCancel={() => setDragging(null)}
                            onKeyDown={(e) => {
                                if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                                    e.preventDefault();
                                    move(i, i + (e.key === 'ArrowUp' ? -1 : 1));
                                }
                            }}
                        >
                            <GripVertical className='size-4' aria-hidden />
                        </button>
                        <Select className='min-w-0 flex-[2]' value={role} onChange={(r) => swap(role, r)} options={[role, ...unused].map((r) => ({ value: r, label: r }))} />
                        <Select className='min-w-0 flex-1' value={String(ranks[role] ?? '')} onChange={(rank) => setRank(role, rank)} options={RANK_OPTIONS} />
                        <button
                            type='button'
                            aria-pressed={role === main}
                            aria-label={role === main ? `${role} is their main role` : `Make ${role} their main role`}
                            title={role === main ? 'main role: shown as their profession' : 'make this their main role'}
                            onClick={() => commit(list, role)}
                            className={cn('grid size-8 shrink-0 cursor-pointer place-items-center', role === main ? 'text-primary' : 'text-muted-foreground/50 hover:text-primary')}
                        >
                            <Star className={cn('size-4', role === main && 'fill-current')} aria-hidden />
                        </button>
                        <button
                            type='button'
                            aria-label={`Remove ${role}`}
                            title={list.length > 1 ? 'remove' : 'they need at least one role'}
                            disabled={list.length <= 1}
                            onClick={() => commit(list.filter((r) => r !== role))}
                            className='grid size-8 shrink-0 cursor-pointer place-items-center text-muted-foreground hover:text-destructive disabled:cursor-default disabled:opacity-30 disabled:hover:text-muted-foreground'
                        >
                            <X className='size-4' aria-hidden />
                        </button>
                    </li>
                ))}
            </ul>
            {unused.length > 0 && (
                // The new one goes at the end; a runner's first is their main one
                <div className='mt-1.5 flex items-center gap-1.5 pl-7.5'>
                    <Select className='flex-1' value='' placeholder={list.length ? 'Add a role' : 'Pick a role'} onChange={(r) => r && commit([...list, r], main || r)} options={unused.map((r) => ({ value: r, label: r }))} />
                </div>
            )}
        </div>
    );
}
