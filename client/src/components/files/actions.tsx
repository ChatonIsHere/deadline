import { fileName, type FileOwner, filePath, type FileRow, MAX_FILE_NAME } from '@shared/files';
import { type FormEvent, useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common';
import { PermissionsDialog, type Shared } from '@/components/files/permissions';
import { RecipientForm } from '@/components/files/recipient-form';
import { type At, type Drop, PlacePicker } from '@/components/files/tree';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import type { MenuItem } from '@/components/ui/menu';
import { api, useAction } from '@/lib/api';
import { canLand, filesUrl, type NamedOwner, sameOwner, type Spot, spotPath, useFileOwners } from '@/lib/files';

/** "plan.memo", or "3 items" */
export const namesOf = (files: FileRow[]) => (files.length === 1 ? fileName(files[0]) : `${files.length} items`);

type Doing = { what: 'move' | 'copy' | 'send' | 'delete' | 'rename' | 'share'; files: FileRow[] };

/**
 * What can be done with files and folders, one or several: the menu for them, and the windows behind
 * it, which go wherever the menu does. `onGone`: these aren't here any more: deleted, or
 * moved to someone else's. `inName`:
 * what a folder's in, for saying whose permissions it goes by.
 */
export function useFileActions(owner: NamedOwner, { inName, onGone }: { inName: string; onGone?: (files: FileRow[]) => void }) {
    const [doing, setDoing] = useState<Doing | null>(null);
    /** Stays while the window closes */
    const [last, setLast] = useState<Doing | null>(null);
    const start = (what: Doing['what'], files: FileRow[]) => {
        setDoing({ what, files });
        setLast({ what, files });
    };
    const close = () => setDoing(null);
    const files = last?.files ?? [];
    const ids = files.map((f) => f.id);
    const folder = files.length === 1 && files[0].type === 'folder' ? files[0] : null;
    const left = () => onGone?.(files);

    const remove = useAction(() => api(`${filesUrl(owner)}/delete`, 'POST', { ids }), files.length > 1 ? `${files.length} items deleted.` : folder ? 'folder deleted.' : 'file deleted.', left);
    const rename = useAction((name: string) => api(`${filesUrl(owner)}/${folder!.id}`, 'PUT', { name, updatedAt: folder!.updatedAt }), 'folder renamed.', close);
    const copyLink = (f: FileRow) => void navigator.clipboard.writeText(window.location.origin + filePath(owner, f.id)).then(() => toast.success('link copied. it opens for anyone who can see the file.'));

    const items = (on: FileRow[]): (MenuItem | false)[] => {
        const [one] = on;
        if (!one) return [];
        const single = on.length === 1;
        return [
            single && one.type === 'folder' && one.canEdit && { key: 'rename', label: 'Rename', onSelect: () => start('rename', on) },
            on.every((f) => f.canMove) && { key: 'move', label: 'Move', onSelect: () => start('move', on) },
            { key: 'copy', label: 'Copy', onSelect: () => start('copy', on) },
            { key: 'send', label: 'Send a copy', hint: "to someone else's Inbox", onSelect: () => start('send', on) },
            single && one.type !== 'folder' && { key: 'link', label: 'Copy link', hint: 'for whoever can see it here', onSelect: () => copyLink(one) },
            single && one.canShare && { key: 'share', label: 'Permissions', hint: 'who in the crew can see or change it', onSelect: () => start('share', on) },
            on.every((f) => f.canEdit) && { key: 'delete', label: 'Delete', danger: true, onSelect: () => start('delete', on) },
        ];
    };

    const shared: Shared | null = doing?.what === 'share' ? { on: { fileId: files[0].id }, name: fileName(files[0]), file: files[0].type !== 'folder', above: `Same as ${inName}` } : null;
    const windows = last && (
        <>
            <PlaceDialog key={`move ${ids}`} open={doing?.what === 'move'} onClose={close} owner={owner} files={files} onGiven={left} />
            <PlaceDialog key={`copy ${ids}`} copying open={doing?.what === 'copy'} onClose={close} owner={owner} files={files} />
            <SendDialog open={doing?.what === 'send'} onClose={close} owner={owner} files={files} />
            <NameDialog open={doing?.what === 'rename'} onClose={close} title="Rename folder" button="Save" name={folder?.name} busy={rename.isPending} onSave={rename.mutate} />
            <PermissionsDialog owner={owner} of={shared} onClose={close} />
            <ConfirmDialog
                open={doing?.what === 'delete'}
                onOpenChange={(o) => !o && close()}
                title={`Delete ${namesOf(files)}?`}
                description={files.some((f) => f.type === 'folder') ? `Everything in ${files.length > 1 ? 'the folders' : 'it'} goes too. Copies sent to others stay with them.` : `Copies sent to others stay with them. Links to ${files.length > 1 ? 'them' : 'it'} stop working.`}
                onConfirm={() => remove.mutate()}
            />
        </>
    );
    return { items, start, windows };
}

/** Moving or copying to a spot: from the window, or by dragging. */
export function usePut(then?: (done: Drop) => void) {
    return useAction(
        async (drop: Drop) => {
            const { from, files, to, spot, copying } = drop;
            await api(`${filesUrl(from)}/${copying ? 'copy' : 'move'}`, 'POST', { ids: files.map((f) => f.id), place: spot.place, to: sameOwner(from, to) ? null : { kind: to.kind, id: to.id } });
            return { drop, line: `${copying ? 'copied' : 'moved'} to ${sameOwner(from, to) ? '' : `${to.name}: `}${spotPath(spot)}.` };
        },
        (r) => r.line,
        (r) => then?.(r.drop),
    );
}

/** Moves files somewhere else, or puts copies there: among the same files, or anywhere else they can add to. */
function PlaceDialog({ copying = false, open, onClose, owner, files, onGiven }: { copying?: boolean; open: boolean; onClose: () => void; owner: NamedOwner; files: FileRow[]; /** Moved to someone else's */ onGiven?: () => void }) {
    const verb = copying ? 'Copy' : 'Move';
    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent aria-describedby={undefined}>
                <DialogTitle className="break-words" help={copying ? "the copies are yours, wherever they go. in a crew's files, who sees them goes by where they're put." : "in with someone else's, it's theirs: in a crew's files, who sees it goes by where it's put. only what you can change can go there. to keep yours, copy it."}>
                    {verb} {namesOf(files)}
                </DialogTitle>
                {open && (
                    <PlaceForm
                        verb={verb}
                        copying={copying}
                        owner={owner}
                        files={files}
                        onDone={(away) => {
                            onClose();
                            if (away) onGiven?.();
                        }}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
}

function PlaceForm({ verb, copying, owner, files, onDone }: { verb: string; copying: boolean; owner: NamedOwner; files: FileRow[]; /** `away`: to someone else's */ onDone: (away: boolean) => void }) {
    const mine = useFileOwners();
    const owners = [owner, ...mine.filter((o) => !sameOwner(o, owner))];
    const [to, setTo] = useState<{ owner: NamedOwner; spot: Spot } | null>(null);
    const put = usePut(({ from, to }) => onDone(!sameOwner(from, to)));
    const given = files.every((f) => f.canEdit);
    const can = (o: NamedOwner, s: Spot | null) => (sameOwner(o, owner) || copying || given) && canLand(files, s, sameOwner(o, owner), copying);
    const at: At | null = to && { owner: to.owner, key: to.spot.key };
    return (
        <form
            className="mt-4"
            onSubmit={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (to) put.mutate({ from: owner, files, to: to.owner, spot: to.spot, copying });
            }}
        >
            <Label>To</Label>
            <PlacePicker id="move-to" owners={owners} at={at} home={owner} can={can} onPick={(o, s) => setTo({ owner: o, spot: s! })} />
            <p className="mt-1.5 min-h-4 text-xs break-words text-muted-foreground" aria-live="polite">
                {to ? `${to.owner.name}: ${spotPath(to.spot)}` : 'Pick a drive or a folder.'}
            </p>
            <div className="mt-4 flex justify-end">
                <Button disabled={!to || put.isPending}>{verb}</Button>
            </div>
        </form>
    );
}

/** Sends copies to another character's or a crew's Inbox. */
function SendDialog({ open, onClose, owner, files }: { open: boolean; onClose: () => void; owner: NamedOwner; files: FileRow[] }) {
    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent aria-describedby={undefined}>
                <DialogTitle className="break-words" help="a copy lands in their Inbox and yours stays where it is. to point someone at this one instead, use Copy link, or send it as a link from a chat. what an NPC gets, the admins see.">
                    Send {namesOf(files)}
                </DialogTitle>
                {open && <SendForm owner={owner} files={files} onDone={onClose} />}
            </DialogContent>
        </Dialog>
    );
}

function SendForm({ owner, files, onDone }: { owner: NamedOwner; files: FileRow[]; onDone: () => void }) {
    const send = useAction((to: FileOwner) => api(`${filesUrl(owner)}/send`, 'POST', { ids: files.map((f) => f.id), to }), `sent. ${files.length > 1 ? "they're" : "it's"} in their Inbox.`, onDone);
    return <RecipientForm owner={owner} button="Send a copy" busy={send.isPending} onSend={(to) => send.mutate(to)} />;
}

export function NameDialog({ open, onClose, title, button, name: was = '', busy, onSave }: { open: boolean; onClose: () => void; title: string; button: string; name?: string; busy: boolean; onSave: (name: string) => void }) {
    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent aria-describedby={undefined}>
                <DialogTitle>{title}</DialogTitle>
                <NameForm was={was} button={button} busy={busy} onSave={onSave} />
            </DialogContent>
        </Dialog>
    );
}

function NameForm({ was, button, busy, onSave }: { was: string; button: string; busy: boolean; onSave: (name: string) => void }) {
    const [name, setName] = useState(was);
    return (
        <form
            onSubmit={(e: FormEvent) => {
                e.preventDefault();
                e.stopPropagation();
                onSave(name.trim());
            }}
            className="mt-4 space-y-4"
        >
            <div>
                <Label htmlFor="folder-name">Name</Label>
                <Input id="folder-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={MAX_FILE_NAME} autoFocus autoComplete="off" />
            </div>
            <div className="flex justify-end">
                <Button disabled={!name.trim() || name.trim() === was || busy}>{button}</Button>
            </div>
        </form>
    );
}
