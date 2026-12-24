import { orderedRoles } from "@shared/roles";
import { FIXER_ROLE, type RunnerInput } from "@shared/schemas";
import { GripVertical, Star, X } from "lucide-react";
import { type PointerEvent, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";

/** A role's rank, 1 to 10. One without a rank is 1, and saves as 1. */
const RANK_OPTIONS = Array.from({ length: 10 }, (_, i) => ({ value: String(i + 1), label: `Rank ${i + 1}` }));

type Roles = Pick<RunnerInput, "role" | "extraRoles" | "roleOrder" | "roleRanks">;

/**
 * A runner's roles: a row each (at least one, each role once), in the order they show on their
 * profile, with its rank and a star for the main one, their profession (exactly one). The handle
 * on the left drags a row up or down (mouse or touch), or moves it with the arrow keys.
 * `mainFrom`: the lowest rank the main role can have (4 for a new runner: the table's rule).
 */
export function RoleList({ value, onChange, options, mainFrom = 1 }: { value: Roles; onChange: (patch: Partial<Roles>) => void; options: string[]; mainFrom?: number }) {
    const list = orderedRoles(value);
    const main = list.includes(value.role) ? value.role : (list[0] ?? "");
    const ranks = value.roleRanks ?? {};
    const rows = useRef<(HTMLLIElement | null)[]>([]);
    const [dragging, setDragging] = useState<string | null>(null);

    const commit = (next: string[], star = main) => {
        const role = next.includes(star) ? star : (next[0] ?? "");
        // The main role is never below its lowest rank
        const raise = role && (ranks[role] ?? 1) < mainFrom ? { roleRanks: { ...ranks, [role]: mainFrom } } : {};
        onChange({ roleOrder: next, role, extraRoles: next.filter((r) => r !== role), ...raise });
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
        if (rank) onChange({ roleRanks: { ...rest, [role]: Math.max(rank, main === old ? mainFrom : 1) } });
    };
    const setRank = (role: string, rank: string) => onChange({ roleRanks: { ...ranks, [role]: Number(rank) || 1 } });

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
            <Label help={`their roles, in the order they show on their profile: drag the handle to move one. the star is their main role, shown as their profession. ranks are 1 to 10${mainFrom > 1 ? `, and a new runner's main role starts at rank ${mainFrom} or higher` : ""}.${list.includes(FIXER_ROLE) ? "" : " Fixer gives them a fixer profile."}`}>Roles</Label>
            <ul className="space-y-1.5">
                {list.map((role, i) => (
                    <li
                        key={role}
                        ref={(row) => {
                            rows.current[i] = row;
                        }}
                        className={cn("flex flex-wrap items-center gap-1 sm:gap-1.5", dragging === role && "opacity-60")}
                    >
                        {/* In two halves: the second goes under the first where there isn't room for both */}
                        <div className="flex min-w-0 flex-1 basis-36 items-center gap-1 sm:gap-1.5">
                            <button
                                type="button"
                                aria-label={`Move ${role} (arrow keys)`}
                                title="drag to move"
                                className="grid h-9 w-5 shrink-0 sm:w-6 pointer-coarse:w-8 cursor-grab touch-none place-items-center text-muted-foreground hover:text-foreground active:cursor-grabbing"
                                onPointerDown={(e) => {
                                    e.currentTarget.setPointerCapture(e.pointerId);
                                    setDragging(role);
                                }}
                                onPointerMove={drag}
                                onPointerUp={() => setDragging(null)}
                                onPointerCancel={() => setDragging(null)}
                                onKeyDown={(e) => {
                                    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                                        e.preventDefault();
                                        move(i, i + (e.key === "ArrowUp" ? -1 : 1));
                                    }
                                }}
                            >
                                <GripVertical className="size-4" aria-hidden />
                            </button>
                            <Select aria-label="Role" className="min-w-0 flex-1 max-sm:gap-1 max-sm:px-2" value={role} onChange={(r) => swap(role, r)} options={[role, ...unused].map((r) => ({ value: r, label: r }))} />
                        </div>
                        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-1.5">
                            <Select
                                aria-label={`${role} rank`}
                                className="w-24 shrink-0 max-sm:gap-1 max-sm:px-2 sm:w-25"
                                value={String(Math.max(ranks[role] ?? 1, role === main ? mainFrom : 1))}
                                onChange={(rank) => setRank(role, rank)}
                                options={role === main ? RANK_OPTIONS.slice(mainFrom - 1) : RANK_OPTIONS}
                            />
                            <Button
                                variant="ghost"
                                size="icon"
                                aria-pressed={role === main}
                                aria-label={role === main ? `${role} is their main role` : `Make ${role} their main role`}
                                title={role === main ? "main role: shown as their profession" : "make this their main role"}
                                onClick={() => commit(list, role)}
                                className={cn("pointer-coarse:!w-8 max-sm:not-pointer-coarse:!w-7", role === main ? "text-primary hover:text-primary" : "text-muted-foreground hover:text-primary")}
                            >
                                <Star className={cn(role === main && "fill-current")} aria-hidden />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Remove ${role}`}
                                title={list.length > 1 ? "remove" : "they need at least one role"}
                                disabled={list.length <= 1}
                                onClick={() => commit(list.filter((r) => r !== role))}
                                className="hover:text-destructive max-sm:-mr-1.5 pointer-coarse:!w-8 max-sm:not-pointer-coarse:!w-7"
                            >
                                <X aria-hidden />
                            </Button>
                        </div>
                    </li>
                ))}
            </ul>
            {unused.length > 0 && (
                // The new one goes at the end; a runner's first is their main one
                <div className="mt-1.5 flex items-center gap-1.5 pl-6 sm:pl-7.5 pointer-coarse:pl-9">
                    <Select aria-label="Add a role" className="flex-1" value="" placeholder={list.length ? "Add a role" : "Pick a role"} onChange={(r) => r && commit([...list, r], main || r)} options={unused.map((r) => ({ value: r, label: r }))} />
                </div>
            )}
        </div>
    );
}
