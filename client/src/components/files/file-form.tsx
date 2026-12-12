import { type FileContent, FILE_KEYS, type FileField, type FileKind, type FileSide, fileType, maxOf, MAX_FILE_NAME, sideOf } from '@shared/files';
import { X } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { FileIcon } from '@/components/files/file-body';
import { MentionBox } from '@/components/mentions';
import { Button } from '@/components/ui/button';
import { Input, Label, Textarea } from '@/components/ui/input';
import { UploadButton } from '@/components/upload-button';
import { api, artPreviewUrl, useAction } from '@/lib/api';
import { useUnsavedChanges } from '@/lib/unsaved';
import { cn } from '@/lib/utils';

export type FileDraft = Pick<FileContent, 'type' | 'name' | 'fields' | 'imageId'>;

/** A wall of base64 that means nothing, for keys and encrypted files to look the part. */
export const gibberish = (bytes = 360) => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(bytes))));
const cipherOf = (type: FileKind) => fileType(type).fields.find((f) => f.kind === 'cipher');

/** A new file (no `file`: pick its kind) or one being changed. `action`: what the button says. */
export function FileForm({ file, action = file ? 'Save' : 'Create', busy, onSave, onCancel }: { file?: FileDraft; action?: string; busy: boolean; onSave: (draft: FileDraft) => void; onCancel: () => void }) {
    const [type, setType] = useState<FileKind>(file?.type ?? 'memo');
    const [name, setName] = useState(file?.name ?? '');
    const [fields, setFields] = useState<Record<string, string>>(file?.fields ?? {});
    const [imageId, setImageId] = useState(file?.imageId ?? null);
    const kind = fileType(type);
    const [side, setSide] = useState<FileSide>((file && sideOf(file.type, file.fields)) ?? 'content');
    /** This kind's fields, without the side that isn't picked */
    const shown = kind.fields.filter((f) => !kind.content || !f.side || f.side === side);
    const picture = !!kind.image && (!kind.content || side === 'content');
    const undescribed = !!kind.content && side === 'description' && !shown.some((f) => f.side && fields[f.key]?.trim());
    const dirty = name !== (file?.name ?? '') || (!!file && side !== (sideOf(file.type, file.fields) ?? 'content')) || imageId !== (file?.imageId ?? null) || kind.fields.some((f) => f.kind !== 'cipher' && (fields[f.key] ?? '') !== (file?.fields[f.key] ?? ''));
    useUnsavedChanges(dirty);

    const pick = (next: FileKind) => {
        setType(next);
        // Keys and the like start with something to look at
        const cipher = cipherOf(next);
        if (cipher && !fields[cipher.key]) setFields((f) => ({ ...f, [cipher.key]: gibberish() }));
    };
    const submit = (e: FormEvent) => {
        e.preventDefault();
        e.stopPropagation();
        // Only this kind's own, on the side that's picked: what was typed for another goes
        const own = Object.fromEntries(shown.map((f) => [f.key, fields[f.key] ?? '']));
        onSave({ type, name: name.trim(), fields: own, imageId: picture ? imageId : null });
    };

    return (
        <form onSubmit={submit} className="mt-4 space-y-4">
            {!file && (
                <div role="radiogroup" aria-label="Kind of file" className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                    {FILE_KEYS.map((k) => (
                        <button
                            key={k}
                            type="button"
                            role="radio"
                            aria-checked={k === type}
                            title={fileType(k).hint}
                            onClick={() => pick(k)}
                            className={cn(
                                'cut flex cursor-pointer items-center gap-2 px-2.5 py-2 text-left text-sm outline-none [--cut:6px] focus-visible:shadow-[inset_0_0_0_2px_var(--color-accent)]',
                                k === type ? 'bg-primary text-primary-foreground' : 'bg-muted hover:text-primary',
                            )}
                        >
                            <FileIcon type={k} className={cn(k === type && 'text-primary-foreground')} />
                            <span className="min-w-0 truncate">{fileType(k).label}</span>
                        </button>
                    ))}
                </div>
            )}
            <div>
                <Label htmlFor="file-name">Name</Label>
                <div className="flex items-center gap-2">
                    <Input id="file-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={MAX_FILE_NAME} required autoFocus={!!file} autoComplete="off" />
                    <span className="shrink-0 text-sm text-muted-foreground">.{kind.ext}</span>
                </div>
            </div>
            {kind.content && (
                <div>
                    <Label id="file-side" help="one or the other: the thing itself, or what it's like. changing it drops what the other says when you save.">
                        What's in it
                    </Label>
                    <div role="radiogroup" aria-labelledby="file-side" className="grid grid-cols-2 gap-1.5">
                        {(['content', 'description'] as const).map((s) => (
                            <button
                                key={s}
                                type="button"
                                role="radio"
                                aria-checked={s === side}
                                onClick={() => setSide(s)}
                                className={cn(
                                    'cut min-w-0 cursor-pointer truncate px-2.5 py-2 text-sm outline-none [--cut:6px] focus-visible:shadow-[inset_0_0_0_2px_var(--color-accent)]',
                                    s === side ? 'bg-primary text-primary-foreground' : 'bg-muted hover:text-primary',
                                )}
                            >
                                {s === 'content' ? kind.content : 'Description'}
                            </button>
                        ))}
                    </div>
                </div>
            )}
            {picture && <PictureField imageId={imageId} onChange={setImageId} />}
            {shown.map((f) => (
                <Field key={f.key} field={f} value={fields[f.key] ?? ''} onChange={(v) => setFields((now) => ({ ...now, [f.key]: v }))} />
            ))}
            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onCancel}>
                    Cancel
                </Button>
                <Button disabled={!name.trim() || undescribed || busy}>{action}</Button>
            </div>
        </form>
    );
}

function Field({ field: f, value, onChange }: { field: FileField; value: string; onChange: (value: string) => void }) {
    const id = `file-${f.key}`;
    if (f.kind === 'line')
        return (
            <div>
                <Label htmlFor={id}>{f.label}</Label>
                <MentionBox line id={id} value={value} onChange={onChange} maxLength={maxOf(f.kind)} placeholder={f.placeholder} />
            </div>
        );
    if (f.kind === 'text')
        return (
            <div>
                <Label htmlFor={id}>{f.label}</Label>
                <MentionBox id={id} value={value} onChange={onChange} maxLength={maxOf(f.kind)} placeholder={f.placeholder} className="min-h-32" />
            </div>
        );
    return (
        <div>
            <div className="mb-1 flex items-center justify-between gap-2">
                <Label htmlFor={id} className="mb-0">
                    {f.label}
                </Label>
                <Button type="button" variant="outline" size="sm" onClick={() => onChange(gibberish())}>
                    Generate
                </Button>
            </div>
            <Textarea id={id} value={value} onChange={(e) => onChange(e.target.value)} maxLength={maxOf(f.kind)} spellCheck={false} className="min-h-24 font-mono text-xs break-all text-accent" />
        </div>
    );
}

/** A picture by upload or from a link (the board keeps its own copy). */
function PictureField({ imageId, onChange }: { imageId: string | null; onChange: (id: string | null) => void }) {
    const [link, setLink] = useState('');
    const fetchLink = useAction(
        () => api<{ id: string }>('/api/library/images/from-link', 'POST', { url: link.trim() }),
        'picture copied.',
        ({ id }) => {
            onChange(id);
            setLink('');
        },
    );
    return (
        <div>
            <Label htmlFor="file-link" help="upload one, or paste a link to one and the board keeps its own copy.">
                Picture
            </Label>
            {imageId ? (
                <div className="flex items-start gap-2">
                    <img src={artPreviewUrl(imageId)} alt="" className="cut max-h-48 min-w-0 object-contain [--cut:8px]" />
                    <Button type="button" variant="ghost" size="icon-sm" aria-label="Take the picture off" title="Take it off" onClick={() => onChange(null)}>
                        <X />
                    </Button>
                </div>
            ) : (
                <div className="flex flex-wrap items-center gap-2">
                    <UploadButton options={{ kind: 'art' }} onUploaded={([id]) => onChange(id ?? null)} />
                    <div className="flex min-w-0 flex-1 basis-60 gap-2">
                        <Input
                            id="file-link"
                            type="url"
                            value={link}
                            onChange={(e) => setLink(e.target.value)}
                            // Enter here gets the picture, rather than saving the file without it
                            onKeyDown={(e) => {
                                if (e.key !== 'Enter') return;
                                e.preventDefault();
                                if (link.trim() && !fetchLink.isPending) fetchLink.mutate();
                            }}
                            placeholder="or paste a link to one"
                        />
                        <Button type="button" variant="outline" disabled={!link.trim() || fetchLink.isPending} onClick={() => fetchLink.mutate()}>
                            Get it
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}
