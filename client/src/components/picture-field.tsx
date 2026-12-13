import { X } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { UploadButton } from '@/components/upload-button';
import { api, artPreviewUrl, useAction } from '@/lib/api';

/** A picture by upload or from a link (the board keeps its own copy). */
export function PictureField({ imageId, onChange }: { imageId: string | null; onChange: (id: string | null) => void }) {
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
            <Label htmlFor="picture-link" help="upload one, or paste a link to one and the board keeps its own copy.">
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
                            id="picture-link"
                            type="url"
                            value={link}
                            onChange={(e) => setLink(e.target.value)}
                            // Enter here gets the picture, rather than saving the form without it
                            onKeyDown={(e) => {
                                if (e.key !== 'Enter') return;
                                e.preventDefault();
                                if (link.trim() && !fetchLink.isPending) fetchLink.mutate();
                            }}
                            placeholder="Or paste a link to one"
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
