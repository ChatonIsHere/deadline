import { FIXER_ROLE, runnerInput, type RunnerInput, type RunnerView } from '@shared/schemas';
import { HANDLE_RULES, toSlug } from '@shared/slug';
import { type FormEvent, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { ArtField } from '@/components/art';
import { FieldError, Help, Loading, Say } from '@/components/common';
import { HandleField, useHandleCheck } from '@/components/handle-field';
import { PageHeader } from '@/components/page-nav';
import { MarkdownEditor } from '@/components/markdown';
import { RunnerAvatar } from '@/components/runner';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/input';
import { UploadButton } from '@/components/upload-button';
import { api, useAction, useRunner, useUser } from '@/lib/api';
import { useDraft, useUnsavedForm } from '@/lib/unsaved';
import { firstIssue } from '@/lib/utils';

/**
 * New NPC fixer, or editing one. Admins only. An NPC fixer has no player, so there's no
 * player or roles to pick: just who they are and their fixer profile. Players make their own
 * fixers with the runner form.
 */
export function FixerEdit() {
    const { id } = useParams();
    const me = useUser();
    const { data: fixer, isError } = useRunner(id);
    if (!me.isAdmin) return <Say>admins only.</Say>;
    if (isError) return <Say>no such fixer.</Say>;
    if (id && !fixer) return <Loading>pulling records...</Loading>;
    // A player's fixer is their runner: edit it there
    if (fixer && fixer.ownerId) return <Navigate to={`/runners/${fixer.slug}/edit`} replace />;
    return <FixerForm key={fixer?.id ?? 'new'} fixer={fixer} />;
}

function FixerForm({ fixer }: { fixer?: RunnerView }) {
    const navigate = useNavigate();
    const [error, setError] = useState('');
    const [form, setForm] = useDraft<RunnerInput>('fixer', () => ({
        handle: fixer?.handle ?? '',
        // A new one's handle: made from the alias until it's typed over
        slug: fixer ? undefined : '',
        role: FIXER_ROLE,
        extraRoles: [],
        roleRanks: fixer?.ranks ?? {},
        imageId: fixer?.imageId ?? null,
        artIds: fixer?.artIds ?? [],
        tagline: fixer?.tagline ?? null,
        living: null,
        lifestyle: null,
        customLiving: null,
        crewHomeId: null,
        fixerAlias: null,
        officeLocation: fixer?.officeLocation ?? null,
        specialties: fixer?.specialties ?? null,
        contact: fixer?.contact ?? null,
        bio: fixer?.bio ?? null,
        ownerId: null,
    }));
    const set = (patch: Partial<RunnerInput>) => setForm((f) => ({ ...f, ...patch }));
    useUnsavedForm(form);
    const auto = (alias: string) => toSlug(alias).slice(0, 24).replace(/-+$/, '');
    const setAlias = (handle: string) => setForm((f) => ({ ...f, handle, ...(!fixer && (f.slug ?? '') === auto(f.handle) && { slug: auto(handle) }) }));
    const slugProblem = useHandleCheck(form.slug ?? '');

    const save = useAction(
        (input: RunnerInput) => (fixer ? api<RunnerView>(`/api/runners/${fixer.id}`, 'PATCH', input) : api<RunnerView>('/api/runners', 'POST', input)),
        fixer ? 'fixer saved.' : 'fixer on file.',
        (saved) => navigate(`/fixers/${saved.fixerSlug}`),
    );

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (!fixer && slugProblem) {
            setError(`Handle: ${slugProblem}`);
            return;
        }
        const result = runnerInput.safeParse(form);
        if (!result.success) {
            setError(firstIssue(result.error));
            return;
        }
        setError('');
        save.mutate(result.data);
    };

    return (
        <form onSubmit={submit} className="mx-auto max-w-2xl space-y-5">
            {fixer ? (
                <PageHeader
                    to={`/fixers/${fixer.id}`}
                    picture={<RunnerAvatar runner={{ handle: fixer.handle, imageId: fixer.imageId }} className="size-12 [--cut:8px]" />}
                    label="EDIT FIXER"
                    name={fixer.handle}
                />
            ) : (
                <div>
                    <p className="text-xs tracking-widest text-muted-foreground">// NEW FIXER</p>
                    <h1 className="text-2xl text-primary">Make a fixer</h1>
                </div>
            )}
            <div className="grid items-start gap-5 sm:grid-cols-[12rem_1fr]">
                <div className="space-y-5">
                    <Card className="space-y-3">
                        <CardTitle help="a square picture, shown on gigs and the fixer's profile.">Picture</CardTitle>
                        <RunnerAvatar runner={{ handle: form.handle || '?', imageId: form.imageId }} framed className="aspect-square h-auto w-full text-5xl" />
                        <UploadButton className="w-full" options={{ kind: 'avatar' }} onUploaded={([imageId]) => set({ imageId })} />
                    </Card>
                </div>

                <Card className="space-y-4">
                    <CardTitle help="an NPC fixer has no player. they show on the Fixers tab and can be picked for gigs.">NPC fixer</CardTitle>
                    <div>
                        <Label htmlFor="handle" help="the name everyone sees. one of a kind, and it can change.">
                            Alias
                        </Label>
                        <Input id="handle" value={form.handle} onChange={(e) => setAlias(e.target.value)} maxLength={40} />
                    </div>
                    {fixer ? (
                        <div>
                            <p className="mb-1 flex items-center gap-2 font-display text-xs tracking-widest text-muted-foreground uppercase">
                                Handle <Help>{`their link and @name. it was set once and can't be changed.`}</Help>
                            </p>
                            <p className="text-sm text-muted-foreground">@{fixer.slug}</p>
                        </div>
                    ) : (
                        <HandleField value={form.slug ?? ''} onChange={(slug) => set({ slug })} problem={form.slug ? slugProblem : undefined} help={`their link and @name: deadline/fixers/<handle>. ${HANDLE_RULES}. it's set once and can never change.`} />
                    )}
                    <div>
                        <Label htmlFor="tagline" help="one line, shown under their name.">Tagline</Label>
                        <Input id="tagline" value={form.tagline ?? ''} onChange={(e) => set({ tagline: e.target.value })} maxLength={120} />
                    </div>
                    <div>
                        <Label htmlFor="office">Office location</Label>
                        <Input id="office" value={form.officeLocation ?? ''} onChange={(e) => set({ officeLocation: e.target.value })} maxLength={100} />
                    </div>
                </Card>
            </div>

            <Card className="space-y-4">
                <CardTitle>Fixer profile</CardTitle>
                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <Label htmlFor="contact">How to reach them</Label>
                        <Textarea id="contact" rows={2} className="min-h-0 resize-none" value={form.contact ?? ''} onChange={(e) => set({ contact: e.target.value.replace(/\s*\n\s*/g, ' ') })} maxLength={150} />
                    </div>
                    <div>
                        <Label htmlFor="specialties">Specialties</Label>
                        <Textarea id="specialties" rows={2} className="min-h-0 resize-none" value={form.specialties ?? ''} onChange={(e) => set({ specialties: e.target.value.replace(/\s*\n\s*/g, ' ') })} maxLength={150} />
                    </div>
                </div>
                <div>
                    <Label>Bio</Label>
                    <MarkdownEditor value={form.bio ?? ''} onChange={(bio) => set({ bio })} max={2000} />
                </div>
            </Card>

            <ArtField value={form.artIds} onChange={(artIds) => set({ artIds })} />

            <div className="flex flex-wrap items-center justify-end gap-3">
                <FieldError>{error}</FieldError>
                <Button type="submit" disabled={save.isPending}>
                    {fixer ? 'Save changes' : 'Create'}
                </Button>
            </div>
        </form>
    );
}
