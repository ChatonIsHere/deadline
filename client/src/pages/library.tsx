import type { RegionView } from '@shared/schemas';
import { useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, X } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { ConfirmButton, Loading, Say } from '@/components/common';
import { AdminTabs } from '@/components/admin-tabs';
import { PageFrame } from '@/components/page-nav';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, headingClass } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { UploadButton } from '@/components/upload-button';
import { api, thumbUrl, useAction, useLibrary, useUser } from '@/lib/api';
import { useUnsavedChanges } from '@/lib/unsaved';
import { cn } from '@/lib/utils';

export function LibraryPage() {
    const me = useUser();
    const { data } = useLibrary();
    if (!me.isAdmin) return <Say>admins only.</Say>;
    if (!data)
        return (
            <PageFrame nav={<AdminTabs />}>
                <Loading>pulling records...</Loading>
            </PageFrame>
        );

    const districts = data.regions.filter((r) => !r.district);
    const inDistrict = (name: string) => data.regions.filter((r) => r.district === name);
    const orphans = data.regions.filter((r) => r.district && !districts.some((d) => d.name === r.district));

    return (
        <PageFrame nav={<AdminTabs />}>
                <Say>gig pictures. a gig gets one from its region, then its district, then the general pool.</Say>

                <Pictures title="General pool" ids={data.pool} region={null} />

            {districts.map((d) => (
                <section key={d.id} className="space-y-3">
                    <h2 className={headingClass}>{d.name}</h2>
                    <Pictures title="Whole district" ids={d.images} region={d} />
                    {inDistrict(d.name).map((r) => (
                        <Pictures key={r.id} title={r.name} ids={r.images} region={r} />
                    ))}
                </section>
            ))}
            {orphans.map((r) => (
                <Pictures key={r.id} title={r.name} ids={r.images} region={r} />
            ))}

                <NewRegion districts={districts.map((d) => d.name)} />
        </PageFrame>
    );
}

function Pictures({ title, ids, region }: { title: string; ids: string[]; region: RegionView | null }) {
    const remove = useAction((id: string) => api(`/api/library/images/${id}`, 'DELETE'), 'picture removed.');
    const removeRegion = useAction(() => api(`/api/library/regions/${region!.id}`, 'DELETE'), 'region deleted.');
    const queryClient = useQueryClient();

    return (
        // None yet: just the title row, without the room for pictures under it
        <Card className={cn('space-y-3', !ids.length && 'py-3 [&>div]:mb-0')}>
            <CardTitle
                actions={
                    <>
                        {region && (
                            <ConfirmButton
                                size="icon-sm"
                                aria-label={`Delete ${region.name}`}
                                label={<Trash2 />}
                                title={`Delete ${region.name}?`}
                                description="Its pictures move to the general pool."
                                onConfirm={() => removeRegion.mutate()}
                            />
                        )}
                        <UploadButton
                            multiple
                            options={{ library: true, regionId: region?.id }}
                            onUploaded={() => queryClient.invalidateQueries({ queryKey: ['library'] })}
                        />
                    </>
                }
            >
                {title} <span className="text-muted-foreground tabular-nums">({ids.length})</span>
            </CardTitle>
            {ids.length > 0 && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                    {ids.map((id) => (
                        <div key={id} className="group relative">
                            <img src={thumbUrl(id)} alt="" loading="lazy" className="aspect-video w-full object-cover" />
                            {/* Always shown on touch screens, on hover elsewhere */}
                            <ConfirmButton
                                size="icon"
                                aria-label="Remove this picture"
                                label={<X className="size-3" />}
                                title="Remove this picture?"
                                description="Gigs already using it keep it."
                                onConfirm={() => remove.mutate(id)}
                                className="absolute top-1 right-1 size-6 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:size-8 pointer-fine:opacity-0"
                            />
                        </div>
                    ))}
                </div>
            )}
        </Card>
    );
}

function NewRegion({ districts }: { districts: string[] }) {
    const [name, setName] = useState('');
    const [district, setDistrict] = useState('');
    const add = useAction(() => api('/api/library/regions', 'POST', { name, district: district || null }), 'region added.', () => setName(''));
    useUnsavedChanges(!!name.trim());

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (name.trim()) add.mutate();
    };

    return (
        <Card>
            <CardTitle>Add a region</CardTitle>
            <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
                <div className="min-w-48 flex-1">
                    <Label htmlFor="region-name">Name</Label>
                    <Input id="region-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
                </div>
                <div className="min-w-48 flex-1">
                    <Label htmlFor="region-district">Part of</Label>
                    <Select
                        id="region-district"
                        value={district}
                        onChange={setDistrict}
                        options={[{ value: '', label: "Nothing (it's a district)" }, ...districts.map((d) => ({ value: d, label: d, hint: 'District' }))]}
                    />
                </div>
                <Button type="submit" className="ml-auto" disabled={add.isPending || !name.trim()}>
                    <Plus className="size-4" /> Add
                </Button>
            </form>
        </Card>
    );
}
