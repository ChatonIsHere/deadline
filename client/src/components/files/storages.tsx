import { copyName, type FileDrive, type FileOwner, isInbox, MAX_FILE_NAME, PRIMARY_KEYS, STORAGE_KEYS, STORAGE_KINDS, type StorageKind, type StorageView } from '@shared/files';
import { Brain, HardDrive, type LucideIcon, MemoryStick, Smartphone, TabletSmartphone } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { ConfirmDialog } from '@/components/common';
import { PermissionsDialog } from '@/components/files/permissions';
import { RecipientForm } from '@/components/files/recipient-form';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { MoreMenu } from '@/components/ui/menu';
import { Select } from '@/components/ui/select';
import { api, useAction } from '@/lib/api';
import { filesUrl, type NamedOwner } from '@/lib/files';

const ICONS: Record<StorageKind, LucideIcon> = { holophone: Smartphone, agent: TabletSmartphone, internal_agent: Brain, shard: MemoryStick };
export const storageIcon = (s: StorageView): LucideIcon => ICONS[s.kind] ?? HardDrive;

interface Draft {
    kind: StorageKind;
    name: string;
}

/** A storage's name and kind. No name: it goes by what it is. Crews only hold shards, so there's no kind to pick. */
function StorageForm({ was, crew, primary = false, button, busy, onSave }: { was?: Draft; crew: boolean; /** Can't be a shard */ primary?: boolean; button: string; busy: boolean; onSave: (draft: Draft) => void }) {
    const [kind, setKind] = useState<StorageKind>(was?.kind ?? 'shard');
    // One called what it is stays so when that changes
    const [name, setName] = useState(was && was.name !== STORAGE_KINDS[was.kind] ? was.name : '');
    const draft = { kind, name: name.trim() || STORAGE_KINDS[kind] };
    const same = !!was && was.kind === draft.kind && was.name === draft.name;
    return (
        <form
            onSubmit={(e: FormEvent) => {
                e.preventDefault();
                e.stopPropagation();
                onSave(draft);
            }}
            className="mt-4 space-y-4"
        >
            <div>
                <Label htmlFor="storage-name">Name</Label>
                <Input id="storage-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={MAX_FILE_NAME} placeholder={STORAGE_KINDS[kind]} autoFocus autoComplete="off" />
            </div>
            {!crew && (
                <div>
                    <Label htmlFor="storage-kind">Type</Label>
                    <Select id="storage-kind" value={kind} onChange={(k) => setKind(k as StorageKind)} options={(primary ? PRIMARY_KEYS : STORAGE_KEYS).map((k) => ({ value: k, label: STORAGE_KINDS[k] }))} />
                </div>
            )}
            <div className="flex justify-end">
                <Button disabled={same || busy}>{button}</Button>
            </div>
        </form>
    );
}

/** The button over the drives: another device or shard for a runner, a shard for a crew. */
export function NewStorage({ owner, onMade }: { owner: NamedOwner; onMade: (nodeId: string) => void }) {
    const [open, setOpen] = useState(false);
    const crew = owner.kind === 'crews';
    const add = useAction(
        (draft: Draft) => api<{ nodeId: string }>(`${filesUrl(owner)}/storages`, 'POST', draft),
        crew ? 'shard added.' : 'storage added.',
        (made) => {
            setOpen(false);
            onMade(made.nodeId);
        },
    );
    return (
        <>
            <Button size="sm" onClick={() => setOpen(true)}>
                <HardDrive /> {crew ? 'New shard' : 'New storage'}
            </Button>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent aria-describedby={undefined}>
                    <DialogTitle help="a shard can be given to another runner, an NPC or a crew later, with everything on it.">{crew ? 'New shard' : 'New storage'}</DialogTitle>
                    <StorageForm crew={crew} button="Add" busy={add.isPending} onSave={add.mutate} />
                </DialogContent>
            </Dialog>
        </>
    );
}

type Doing = 'edit' | 'copy' | 'send' | 'give' | 'share' | 'delete' | null;

/**
 * What can be done with a whole drive. Any of them can be copied onto a new shard, yours or
 * someone else's. Storages can be renamed, shards given away, and all but the primary one deleted.
 * A crew's NET designers pick which is its primary one.
 */
export function DriveMenu({ owner, drive, files, usual, canSetPrimary = false, onGo }: { owner: NamedOwner; drive: FileDrive; canSetPrimary?: boolean; /** How many are on it */ files: number; /** What its permissions are without any of its own */ usual: string; /** Opens another drive, or the first one */ onGo: (nodeId?: string) => void }) {
    const [doing, setDoing] = useState<Doing>(null);
    const s = drive.storage;
    const mine = !!s?.canEdit;
    const shard = mine && !s.main && s.kind === 'shard';
    const url = `${filesUrl(owner)}/storages`;
    const close = () => setDoing(null);
    const dialog = (which: Doing) => ({ open: doing === which, onOpenChange: (o: boolean) => setDoing(o ? which : null) });
    const on = files === 1 ? '1 file' : `${files} files`;

    const save = useAction((draft: Draft) => api(`${url}/${drive.nodeId}`, 'PUT', draft), 'storage saved.', close);
    const copy = useAction(
        ({ name, to = null }: { name: string; to?: FileOwner | null }) => api<{ nodeId: string }>(`${url}/copy`, 'POST', { drive: { netId: drive.netId, nodeId: drive.nodeId }, name, to }),
        'copied onto a new shard.',
        (made) => {
            // Someone else's isn't here to open
            if (doing === 'copy') onGo(made.nodeId);
            close();
        },
    );
    const give = useAction(
        ({ to }: { to: FileOwner }) => api(`${url}/${drive.nodeId}/give`, 'POST', { to }),
        'shard handed over.',
        () => {
            close();
            onGo();
        },
    );
    const primary = useAction(() => api(`${url}/primary`, 'PUT', { drive: { netId: drive.netId, nodeId: drive.nodeId } }), 'primary storage changed. the Inbox is here now.');
    const remove = useAction(() => api(`${url}/${drive.nodeId}`, 'DELETE'), 'storage deleted.', () => onGo());

    return (
        <>
            <MoreMenu
                label={s ? STORAGE_KINDS[s.kind] : isInbox(drive) ? 'Inbox' : 'Drive'}
                items={[
                    mine && { key: 'edit', label: owner.kind === 'crews' ? 'Rename' : 'Rename or change type', onSelect: () => setDoing('edit') },
                    { key: 'copy', label: 'Copy', hint: 'everything on it, onto a new shard', onSelect: () => setDoing('copy') },
                    { key: 'send', label: 'Give a copy', hint: 'on a shard. this one stays', onSelect: () => setDoing('send') },
                    canSetPrimary && !drive.primary && !isInbox(drive) && s?.kind !== 'shard' && { key: 'primary', label: 'Make primary', hint: "the crew's Inbox goes on it", onSelect: () => primary.mutate() },
                    shard && { key: 'give', label: 'Give the shard', hint: 'with everything on it', onSelect: () => setDoing('give') },
                    drive.canShare && { key: 'share', label: 'Permissions', hint: 'who in the crew can see or change it', onSelect: () => setDoing('share') },
                    mine && !s.main && { key: 'delete', label: 'Delete', danger: true, onSelect: () => setDoing('delete') },
                ]}
            />
            {s && (
                <Dialog {...dialog('edit')}>
                    <DialogContent aria-describedby={undefined}>
                        <DialogTitle help={s.main ? `${owner.name}'s primary storage: the Inbox is on it, and files written in a chat are kept on it. any name, and any type but a shard.` : undefined}>{owner.kind === 'crews' ? 'Rename shard' : 'Edit storage'}</DialogTitle>
                        <StorageForm was={{ kind: s.kind, name: drive.name }} primary={s.main} crew={owner.kind === 'crews'} button="Save" busy={save.isPending} onSave={save.mutate} />
                    </DialogContent>
                </Dialog>
            )}
            <Dialog {...dialog('copy')}>
                <DialogContent aria-describedby={undefined}>
                    <DialogTitle help={`makes a shard here with a copy of everything on it (${on}). this one stays as it is.`}>Copy {drive.name}</DialogTitle>
                    <CopyForm name={drive.name} busy={copy.isPending} onSave={(name) => copy.mutate({ name })} />
                </DialogContent>
            </Dialog>
            <Dialog {...dialog('send')}>
                <DialogContent aria-describedby={undefined}>
                    <DialogTitle help={`they get a shard with a copy of everything on it (${on}), and this one stays as it is.`}>Give a copy of {drive.name}</DialogTitle>
                    <RecipientForm owner={owner} button="Give a copy" busy={copy.isPending} onSend={(to) => copy.mutate({ name: drive.name, to })} />
                </DialogContent>
            </Dialog>
            <Dialog {...dialog('give')}>
                <DialogContent aria-describedby={undefined}>
                    <DialogTitle help="the shard itself, folders and files and all. you won't have it any more: give a copy to keep yours.">Give {drive.name}</DialogTitle>
                    <p className="mt-2 text-sm text-muted-foreground">{files ? `${on} on it. it leaves ${owner.name}'s files.` : `it's empty. it leaves ${owner.name}'s files.`}</p>
                    <RecipientForm owner={owner} button="Give" busy={give.isPending} onSend={(to) => give.mutate({ to })} />
                </DialogContent>
            </Dialog>
            <PermissionsDialog owner={owner} of={doing === 'share' ? { on: { drive: { netId: drive.netId, nodeId: drive.nodeId } }, name: drive.name, file: false, above: usual } : null} onClose={close} />
            <ConfirmDialog {...dialog('delete')} title={`Delete ${drive.name}?`} description={files ? `Everything on it goes too (${on}). Copies others have stay with them.` : "There's nothing on it."} onConfirm={() => remove.mutate()} />
        </>
    );
}

function CopyForm({ name: of, busy, onSave }: { name: string; busy: boolean; onSave: (name: string) => void }) {
    const [name, setName] = useState(copyName(of));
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
                <Label htmlFor="shard-name">New shard's name</Label>
                <Input id="shard-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={MAX_FILE_NAME} autoFocus autoComplete="off" />
            </div>
            <div className="flex justify-end">
                <Button disabled={!name.trim() || busy}>Copy</Button>
            </div>
        </form>
    );
}
