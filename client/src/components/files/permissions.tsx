import type { AccessRule } from '@shared/access';
import type { AccessSpot, FileAccessView } from '@shared/file-access';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { AccessEditor, accessSummary, type GrantNames } from '@/components/access-editor';
import { Loading, Say } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { api, useAction, useCrew } from '@/lib/api';
import { filesUrl, type NamedOwner } from '@/lib/files';

const GRANTS: GrantNames = [
    ['see', 'See'],
    ['store', 'Add'],
    ['take', 'Change'],
    ['manage', 'Permissions'],
];

/** What permissions are set on */
export interface Shared {
    on: AccessSpot;
    name: string;
    /** A file has nothing to add to */
    file: boolean;
    /** What it goes by without any of its own: "Loot", or the usual ones for a drive */
    above: string;
}

/** Who in a crew can see, add to and change a drive, a folder or a file. */
export function PermissionsDialog({ owner, of, onClose }: { owner: NamedOwner; of: Shared | null; onClose: () => void }) {
    return (
        <Dialog open={!!of} onOpenChange={(o) => !o && onClose()}>
            <DialogContent aria-describedby={undefined}>
                <DialogTitle className="break-words" help="add is putting things in it. change is renaming, moving and deleting what's there. permissions is all of that, and this window. whoever added something can always do everything with it while they can see where it is. nobody gets at something in a place they can't see.">
                    Permissions for {of?.name}
                </DialogTitle>
                {of && <PermissionsBody owner={owner} of={of} onDone={onClose} />}
            </DialogContent>
        </Dialog>
    );
}

function PermissionsBody({ owner, of, onDone }: { owner: NamedOwner; of: Shared; onDone: () => void }) {
    const { data: crew } = useCrew(owner.id);
    // Asked for each time it's opened: a form starts from what's there now
    const { data, isError, error } = useQuery({ queryKey: [owner.kind, owner.id, 'file-access', of.on], queryFn: () => api<FileAccessView>(`${filesUrl(owner)}/access`, 'POST', { on: of.on }), retry: false, staleTime: 0, gcTime: 0, refetchOnWindowFocus: false });
    if (isError) return <Say>{error.message}</Say>;
    if (!crew || !data) return <Loading>checking the locks...</Loading>;
    return <PermissionsForm owner={owner} of={of} crew={crew} start={data} onDone={onDone} />;
}

function PermissionsForm({ owner, of, crew, start, onDone }: { owner: NamedOwner; of: Shared; crew: Parameters<typeof AccessEditor>[0]['crew']; start: FileAccessView; onDone: () => void }) {
    const names = of.file ? GRANTS.filter(([g]) => g !== 'store') : GRANTS;
    const [own, setOwn] = useState(!!start.own);
    const [rules, setRules] = useState<AccessRule[]>(start.own ?? start.above);
    const save = useAction(() => api(`${filesUrl(owner)}/access`, 'PUT', { on: of.on, access: own ? rules : null }), 'permissions saved.', onDone);
    return (
        <form
            className="mt-4 space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                e.stopPropagation();
                save.mutate();
            }}
        >
            <label className="flex cursor-pointer items-center gap-2 text-sm pointer-coarse:min-h-8">
                <input type="checkbox" checked={!own} onChange={(e) => setOwn(!e.target.checked)} />
                <span className="min-w-0 break-words">{of.above}</span>
            </label>
            {own ? <AccessEditor crew={crew} rules={rules} onChange={setRules} names={names} seeFirst /> : <p className="border-t border-border pt-3 text-sm break-words text-muted-foreground">{accessSummary(start.above, crew, names)}</p>}
            <div className="flex justify-end">
                <Button disabled={save.isPending}>Save permissions</Button>
            </div>
        </form>
    );
}
