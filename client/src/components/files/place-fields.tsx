import { type FileOwner, type FilePlace, INBOX_NODE, type SaveTo } from '@shared/files';
import { type ReactNode, useState } from 'react';
import { type At, PlacePicker } from '@/components/files/tree';
import { Label } from '@/components/ui/input';
import { driveSpot, type NamedOwner, sameOwner, type Spot, spotPath, spotsOf, useFiles } from '@/lib/files';

const spotOfPlace = (p: FilePlace) => ('folderId' in p ? p.folderId : driveSpot(p));

/** Somewhere to put things, as the server takes it. No place: the Inbox */
export interface Picked {
    owner: NamedOwner;
    place: FilePlace | null;
}

/**
 * Picking somewhere to keep things, from the tree of everyone's they can add to: the first one's
 * primary storage until something's picked. `start`: what was picked before. `inbox`: the Inbox can
 * be picked too, and is until something else is. `to` is null until there's somewhere (a crew with
 * no drives has nowhere).
 */
export function usePlace(id: string, owners: NamedOwner[], start: SaveTo | null, inbox = false): { to: Picked | null; fields: ReactNode } {
    const [picked, setPicked] = useState<{ owner: FileOwner; key: string } | null>(start && { owner: start.owner, key: spotOfPlace(start.place) });
    const owner = (picked && owners.find((o) => sameOwner(o, picked.owner))) ?? owners[0];
    const { data: list } = useFiles(owner ?? null);
    const spots = list ? spotsOf(list) : new Map<string, Spot>();
    const can = (_: NamedOwner, s: Spot | null) => !!s?.place || (inbox && s?.key === INBOX_NODE && !!s.drive?.canAdd);
    const all = [...spots.values()].filter((s) => can(owner, s));
    const spot = all.find((s) => s.key === picked?.key) ?? (inbox ? all.find((s) => s.key === INBOX_NODE) : undefined) ?? all.find((s) => s.drive?.primary && !s.folder) ?? all[0];
    const at: At | null = owner && spot ? { owner, key: spot.key } : null;
    return {
        to: owner && spot ? { owner, place: spot.place } : null,
        fields: (
            <div>
                <Label id={`${id}-where`}>Where</Label>
                <PlacePicker id={id} owners={owners} at={at} home={owner} can={can} onPick={(o, s) => setPicked({ owner: o, key: s!.key })} />
                <p className="mt-1.5 min-h-4 text-xs break-words text-muted-foreground" aria-live="polite">
                    {spot && `${owner.name}: ${spotPath(spot)}`}
                </p>
            </div>
        ),
    };
}

/** `usePlace`'s answer for a form that needs a place, not an Inbox */
export const saveToOf = (to: Picked | null): SaveTo | null => (to?.place ? { owner: { kind: to.owner.kind, id: to.owner.id }, place: to.place } : null);
