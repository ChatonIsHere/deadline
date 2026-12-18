import { type FileContent, type FileKind, fileType } from '@shared/files';
import { Aperture, BrainCircuit, Bug, Contact, Copy, DraftingCompass, FileLock2, FileText, Folder, HeartPulse, Image, KeyRound, type LucideIcon, Map, MessagesSquare, Mic, ReceiptText, SquareTerminal, StickyNote, Video } from 'lucide-react';
import { toast } from 'sonner';
import { Markdown } from '@/components/markdown';
import { MentionText } from '@/components/mentions';
import { Button } from '@/components/ui/button';
import { overlineClass } from '@/components/ui/card';
import { artPreviewUrl, artUrl } from '@/lib/api';
import { cn } from '@/lib/utils';

const ICONS: Record<FileKind | 'folder', LucideIcon> = {
    folder: Folder,
    memo: StickyNote,
    document: FileText,
    image: Image,
    credentials: KeyRound,
    contact: Contact,
    recording: Mic,
    footage: Video,
    messages: MessagesSquare,
    log: SquareTerminal,
    braindance: BrainCircuit,
    medical: HeartPulse,
    blueprint: Map,
    schematic: DraftingCompass,
    ledger: ReceiptText,
    program: Bug,
    encrypted: FileLock2,
};

export function FileIcon({ type, className }: { type: FileKind | 'folder'; className?: string }) {
    const Glyph = ICONS[type] ?? Aperture;
    return <Glyph className={cn('size-4 shrink-0', type === 'folder' ? 'text-primary' : 'text-accent', className)} aria-hidden />;
}

/** What a file says: its picture, then its fields, then the wall of base64. */
export function FileContents({ file }: { file: Pick<FileContent, 'type' | 'fields' | 'imageId'> }) {
    const filled = fileType(file.type).fields.filter((f) => file.fields[f.key]);
    const lines = filled.filter((f) => f.kind === 'line');
    const texts = filled.filter((f) => f.kind === 'text');
    if (!filled.length && !file.imageId) return <p className="text-sm text-muted-foreground">nothing in it.</p>;
    return (
        <div className="space-y-4">
            {file.imageId && (
                <a href={artUrl(file.imageId)} target="_blank" rel="noreferrer" title="Open at full size" className="block">
                    <img src={artPreviewUrl(file.imageId)} alt="" className="cut mx-auto max-h-[50vh] max-w-full object-contain [--cut:10px]" />
                </a>
            )}
            {lines.length > 0 && (
                <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                    {lines.map((f) => (
                        <div key={f.key} className="min-w-0">
                            <dt className={overlineClass}>{f.label}</dt>
                            <dd className="text-sm"><MentionText inline text={file.fields[f.key]} /></dd>
                        </div>
                    ))}
                </dl>
            )}
            {texts.map((f) => (
                <div key={f.key}>
                    <p className={overlineClass}>{f.label}</p>
                    {f.markdown ? <Markdown text={file.fields[f.key]} className="text-sm wrap-anywhere" /> : <MentionText text={file.fields[f.key]} />}
                </div>
            ))}
            {filled
                .filter((f) => f.kind === 'cipher')
                .map((f) => (
                    <div key={f.key}>
                        <div className="mb-1 flex items-center justify-between gap-2">
                            <p className={overlineClass}>{f.label}</p>
                            <Button type="button" variant="ghost" size="icon-sm" aria-label={`Copy ${f.label.toLowerCase()}`} title="Copy" onClick={() => void navigator.clipboard.writeText(file.fields[f.key]).then(() => toast.success('copied.'))}>
                                <Copy />
                            </Button>
                        </div>
                        <p className="cut max-h-40 overflow-y-auto bg-muted p-3 font-mono text-xs break-all text-accent [--cut:8px]">{file.fields[f.key]}</p>
                    </div>
                ))}
        </div>
    );
}
