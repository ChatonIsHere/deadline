import type { FilePlace, SaveTo } from '@shared/files';
import { type ReactNode, useState } from 'react';
import { Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { driveSpot, type NamedOwner, placeOptions, useFiles } from '@/lib/files';

export const ownerOption = (o: NamedOwner) => ({ value: `${o.kind}:${o.id}`, label: o.name, hint: o.kind === 'crews' ? 'crew' : 'runner' });
const spotOfPlace = (p: FilePlace) => ('folderId' in p ? p.folderId : driveSpot(p));

/**
 * Picking whose files and where among them: a drive or a folder, the primary storage until one's
 * picked. `start`: what was picked before. `to` is null until there's somewhere (a crew with no
 * drives has nowhere).
 */
export function usePlace(id: string, owners: NamedOwner[], start: SaveTo | null): { to: SaveTo | null; owner: NamedOwner | undefined; fields: ReactNode } {
    const [picked, setPicked] = useState(start ? `${start.owner.kind}:${start.owner.id}` : '');
    const [at, setAt] = useState(start ? spotOfPlace(start.place) : '');
    const owner = owners.find((o) => ownerOption(o).value === picked) ?? owners[0];
    const { data: list } = useFiles(owner ?? null);
    const places = list ? placeOptions(list) : [];
    const primary = list?.drives.find((d) => d.primary);
    const place = places.find((p) => p.value === at) ?? (primary && places.find((p) => p.value === driveSpot(primary))) ?? places[0];
    return {
        owner,
        to: owner && place ? { owner: { kind: owner.kind, id: owner.id }, place: place.place } : null,
        fields: (
            <div className="grid gap-4 sm:grid-cols-2">
                <div className="min-w-0">
                    <Label htmlFor={`${id}-owner`}>Whose files</Label>
                    <Select
                        id={`${id}-owner`}
                        value={owner ? ownerOption(owner).value : ''}
                        onChange={(v) => {
                            setPicked(v);
                            setAt('');
                        }}
                        options={owners.map(ownerOption)}
                    />
                </div>
                <div className="min-w-0">
                    <Label htmlFor={`${id}-at`}>Where</Label>
                    <Select id={`${id}-at`} value={place?.value ?? ''} onChange={setAt} placeholder={list ? 'No drives yet' : ''} options={places} />
                </div>
            </div>
        ),
    };
}
