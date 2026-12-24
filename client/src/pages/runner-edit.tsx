import { FREE_START } from '@shared/downtime';
import type { PlaceToTake } from '@shared/properties';
import { MAIN_ROLE_START } from '@shared/roles';
import { FIXER_ROLE, runnerInput, type RunnerInput, type RunnerView } from '@shared/schemas';
import { MAX_ART } from '@shared/images';
import { toSlug } from '@shared/slug';
import { useQuery } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router';
import { ArtField } from '@/components/art';
import { ConfirmButton, FieldError, Help, Loading, Say } from '@/components/common';
import { HandleDisplay, HandleField, useHandleCheck } from '@/components/handle-field';
import { StartCard } from '@/components/lifestyle-card';
import { MarkdownEditor } from '@/components/markdown';
import { RetireControls } from '@/components/retire';
import { RoleList } from '@/components/role-list';
import { RunnerAvatar } from '@/components/runner';
import { RunnerPage } from '@/components/runner-tabs';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { UploadButton } from '@/components/upload-button';
import { api, useAction, usePlayers, useRoles, useRunner, useUser } from '@/lib/api';
import { useDraft, useUnsavedForm } from '@/lib/unsaved';
import { cn, firstIssue } from '@/lib/utils';

/**
 * New runner, or editing one. Players make their own characters here, fixers included (a
 * fixer only counts once they have the fixer role in Discord). Admins can pick who plays it.
 * NPC fixers have their own form (fixer-edit.tsx).
 */
export function RunnerEdit() {
    const { id } = useParams();
    const me = useUser();
    const { data: runner, isError } = useRunner(id);
    if (isError) return <Say>no such runner.</Say>;
    if (id && !runner) return <Loading>pulling records...</Loading>;
    if (runner && !me.isAdmin && runner.ownerId !== me.id) return <Say>that runner isn't yours to change.</Say>;
    if (runner && !runner.ownerId) return <Navigate to={`/fixers/${runner.slug}/edit`} replace />;
    // Keyed so going from editing one runner to a new one starts a fresh form
    return <RunnerForm key={runner?.id ?? 'new'} runner={runner} />;
}

/** The handle an alias makes, until one's typed: as a link would have it, cut to a handle's length. */
const autoHandle = (alias: string) => toSlug(alias).slice(0, 24).replace(/-+$/, '');

function RunnerForm({ runner }: { runner?: RunnerView }) {
    const me = useUser();
    const navigate = useNavigate();
    // Setup sends people here to make their first runner, then takes them back (?next=/setup)
    const asked = useSearchParams()[0].get('next');
    const next = asked?.startsWith('/') && !asked.startsWith('//') ? asked : null;
    const roles = useRoles().data ?? [];
    const players = usePlayers(me.isAdmin).data ?? [];
    const [error, setError] = useState('');
    const [form, setForm, start] = useDraft<RunnerInput>('runner', () => ({
        handle: runner?.handle ?? '',
        // A new runner's handle: made from the alias until they type their own
        slug: runner ? undefined : '',
        role: runner?.role ?? '',
        extraRoles: runner?.extraRoles ?? [],
        roleOrder: runner?.roles ?? [],
        roleRanks: runner?.ranks ?? {},
        imageId: runner?.imageId ?? null,
        artIds: runner?.artIds ?? [],
        tagline: runner?.tagline ?? null,
        // A new runner starts in a cube hotel unless they pick somewhere else
        living: runner ? (runner.downtime?.living ?? null) : FREE_START,
        lifestyle: runner?.downtime?.lifestyle ?? null,
        customLiving: runner?.downtime?.customLiving ?? null,
        crewHomeId: runner?.downtime?.crewHomeId ?? null,
        fixerAlias: runner?.fixerAlias ?? null,
        officeLocation: runner?.officeLocation ?? null,
        specialties: runner?.specialties ?? null,
        contact: runner?.contact ?? null,
        bio: runner?.bio ?? null,
        // Only admins send a player. Everyone else's runners are their own.
        ownerId: me.isAdmin ? (runner?.ownerId ?? me.id) : undefined,
    }));
    const set = (patch: Partial<RunnerInput>) => setForm((f) => ({ ...f, ...patch }));
    useUnsavedForm(form, start);
    // The alias fills in the handle until the handle's been typed over
    const setAlias = (handle: string) => setForm((f) => ({ ...f, handle, ...(!runner && (f.slug ?? '') === autoHandle(f.handle) && { slug: autoHandle(handle) }) }));
    const slugProblem = useHandleCheck(form.slug ?? '');
    const places = useQuery({ queryKey: ['properties', 'first'], queryFn: () => api<PlaceToTake[]>('/api/properties/templates/first'), enabled: !runner }).data;

    const save = useAction(
        (input: RunnerInput) => (runner ? api<RunnerView>(`/api/runners/${runner.id}`, 'PATCH', input) : api<RunnerView>('/api/runners', 'POST', input)),
        runner ? 'runner saved.' : 'runner on file.',
        (saved) => navigate(next ?? `/runners/${saved.slug}`),
        { put: 'runners' },
    );

    const isFixer = form.role === FIXER_ROLE || form.extraRoles.includes(FIXER_ROLE);
    // Keep roles the runner already has, even if they've been taken off the list since
    const roleList = [...new Set([...roles, ...(runner ? [runner.role, ...runner.extraRoles] : [])])];

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (!runner && slugProblem) {
            setError(`Handle: ${slugProblem}`);
            return;
        }
        if (!runner && !form.living && !form.templateId) {
            setError('Pick the place they start out in.');
            return;
        }
        // Living is changed on their Lifestyle page now: send what's saved, never what this form started with
        const d = runner?.downtime;
        const result = runnerInput.safeParse(d ? { ...form, living: d.living, lifestyle: d.lifestyle, customLiving: d.customLiving, crewHomeId: d.crewHomeId } : { ...form, templateId: form.templateId ?? places?.find((p) => p.key === form.living)?.id ?? null });
        if (!result.success) {
            setError(firstIssue(result.error));
            return;
        }
        setError('');
        save.mutate(result.data);
    };

    const page = (
        // Fifths: the picture (with the gallery in a window) and the danger zone, then the runner, then what's written about them. Phones: one column.
        <div className='grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,2fr)]'>
            {/* Outside the form, so nothing in its windows submits it */}
            <div className='max-lg:contents lg:space-y-5'>
                <PictureCard form={form} set={set} />
                {runner?.neuroport && <NeuroportCard runner={runner} on={runner.neuroport.on} />}
                {/* Phones: the very end of the page, after the save button */}
                {runner && (
                    <div className='max-lg:order-last'>
                        <DangerCard runner={runner} />
                    </div>
                )}
            </div>

            {/* Its columns join the grid around it. The buttons (Save by the name, Create at the bottom) submit it by its id. */}
            <form id='runner-form' onSubmit={submit} className='contents'>
                {/* The bio over the runner; across both columns when there's no fixer profile to go beside them */}
                <div className={cn('flex flex-col gap-5', !isFixer && 'lg:col-span-2')}>
                    {/* Admins: who plays it */}
                    {me.isAdmin && (
                        <Card className='space-y-2'>
                            <CardTitle help="the runner shows on that player's Runners tab, and they can sign it up for gigs.">Player</CardTitle>
                            <Select
                                id='player'
                                aria-label='Player'
                                value={form.ownerId ?? ''}
                                onChange={(ownerId) => set({ ownerId })}
                                options={[
                                    ...players.map((p) => ({ value: p.id, label: p.name, hint: p.id === me.id ? 'you' : undefined })),
                                    // Someone who has left the server still shows as the current player
                                    ...(form.ownerId && !players.some((p) => p.id === form.ownerId) ? [{ value: form.ownerId, label: runner?.owner?.name ?? 'Unknown player' }] : []),
                                ]}
                            />
                        </Card>
                    )}
                    <Card className='flex flex-1 flex-col'>
                        <CardTitle help='who they are. shown on their profile.'>Bio</CardTitle>
                        <MarkdownEditor label='Bio' value={form.bio ?? ''} onChange={(bio) => set({ bio })} max={2000} fill />
                    </Card>
                    <Card className='space-y-4'>
                        <CardTitle>Runner</CardTitle>
                        {/* Wide (no fixer profile beside it): the names on the left, the roles on the right */}
                        <div className={cn('grid grid-cols-1 items-start gap-4', !isFixer && 'md:grid-cols-2')}>
                            <div className='space-y-4'>
                                <div data-tour='runner-alias'>
                                    <Label htmlFor='handle' help='the name everyone sees: on their profile, in chats and lists. one of a kind, and you can change it.'>
                                        Alias
                                    </Label>
                                    <Input id='handle' value={form.handle} onChange={(e) => setAlias(e.target.value)} maxLength={40} />
                                </div>
                                {runner ? (
                                    <HandleDisplay runner={runner} />
                                ) : (
                                    <div data-tour='runner-handle'>
                                        <HandleField value={form.slug ?? ''} onChange={(slug) => set({ slug })} problem={form.slug ? slugProblem : undefined} />
                                    </div>
                                )}
                                <div>
                                    <Label htmlFor='tagline' help='one line, shown under their name.'>
                                        Tagline
                                    </Label>
                                    <Input id='tagline' value={form.tagline ?? ''} onChange={(e) => set({ tagline: e.target.value })} maxLength={120} />
                                </div>
                            </div>
                            <div data-tour='runner-roles'>
                                <RoleList value={form} onChange={set} options={roleList} mainFrom={runner ? 1 : MAIN_ROLE_START} />
                            </div>
                        </div>
                    </Card>
                </div>

                {isFixer && (
                    <div className='space-y-5'>
                        <Card className='space-y-4'>
                            <CardTitle help="shown on the Fixers tab. a player's fixer only counts once an admin gives them the fixer role in Discord.">Fixer profile</CardTitle>
                            {/* One a row, the longer ones in boxes that show all of it (one line each, so no line breaks) */}
                            <div>
                                <Label htmlFor='alias' help='shows instead of their alias on the Fixers tab.'>
                                    Fixer alias
                                </Label>
                                <Input id='alias' value={form.fixerAlias ?? ''} onChange={(e) => set({ fixerAlias: e.target.value })} maxLength={40} placeholder={form.handle || 'Their alias'} />
                            </div>
                            <div>
                                <Label htmlFor='office'>Office location</Label>
                                <Input id='office' value={form.officeLocation ?? ''} onChange={(e) => set({ officeLocation: e.target.value })} maxLength={100} placeholder='Where to find them' />
                            </div>
                            <div>
                                <Label htmlFor='contact'>How to reach them</Label>
                                <Textarea id='contact' rows={2} className='min-h-0 resize-none' value={form.contact ?? ''} onChange={(e) => set({ contact: e.target.value.replace(/\s*\n\s*/g, ' ') })} maxLength={150} />
                            </div>
                            <div>
                                <Label htmlFor='specialties'>Specialties</Label>
                                <Textarea id='specialties' rows={2} className='min-h-0 resize-none' value={form.specialties ?? ''} onChange={(e) => set({ specialties: e.target.value.replace(/\s*\n\s*/g, ' ') })} maxLength={150} />
                            </div>
                        </Card>
                    </div>
                )}

                {/* A new runner picks it here. After that it's on their Lifestyle page, next to what it gives them. */}
                {!runner && (
                    <div className='lg:col-span-3' data-tour='runner-living'>
                        <StartCard value={form} places={places} onChange={set} />
                    </div>
                )}
            </form>

            {/* Changing one, Save is by the name; on phones that's a long way up, so it's here as well */}
            <div className={cn('flex flex-wrap items-center justify-end gap-3 lg:col-span-3', runner && 'lg:hidden')}>
                <FieldError>{error}</FieldError>
                <Button type='submit' form='runner-form' disabled={save.isPending} data-tour={runner ? undefined : 'runner-create'}>
                    {runner ? 'Save changes' : 'Create'}
                </Button>
            </div>
        </div>
    );
    // A new runner has no tabs yet
    return runner ? (
        <RunnerPage
            runner={runner}
            label='EDIT RUNNER'
            secret={false}
            aside={
                <div className='flex flex-wrap items-center justify-end gap-3'>
                    <FieldError>{error}</FieldError>
                    <Button type='submit' form='runner-form' disabled={save.isPending}>
                        Save changes
                    </Button>
                </div>
            }
        >
            {page}
        </RunnerPage>
    ) : (
        <div className='space-y-5'>
            <div>
                <p className='text-xs tracking-widest text-muted-foreground'>// NEW RUNNER</p>
                <h1 className='text-2xl text-primary'>Make a runner</h1>
            </div>
            {page}
        </div>
    );
}

/** The square picture, and the gallery in a window off it. Neither is kept until the form is saved. */
function PictureCard({ form, set }: { form: RunnerInput; set: (patch: Partial<RunnerInput>) => void }) {
    const [gallery, setGallery] = useState(false);
    return (
        <Card className='space-y-3' data-tour='runner-picture'>
            <CardTitle help="a square picture, shown on gigs, crews and the runner's profile. the gallery is more pictures, any shape, on their profile.">Picture</CardTitle>
            <RunnerAvatar runner={{ handle: form.handle || '?', imageId: form.imageId }} framed className='aspect-square h-auto w-full max-lg:mx-auto max-lg:max-w-80 text-5xl' />
            <UploadButton className='w-full' options={{ kind: 'avatar' }} onUploaded={([imageId]) => set({ imageId })} />
            <Button type='button' variant='outline' size='sm' className='w-full' onClick={() => setGallery(true)}>
                Gallery · {form.artIds.length}/{MAX_ART}
            </Button>
            <Dialog open={gallery} onOpenChange={setGallery}>
                <DialogContent className='max-w-3xl'>
                    <DialogTitle className='sr-only'>Gallery</DialogTitle>
                    <DialogDescription className='sr-only'>more pictures of them, shown on their profile.</DialogDescription>
                    <ArtField value={form.artIds} onChange={(artIds) => set({ artIds })} bare />
                    <div className='mt-4 flex items-center justify-end gap-3'>
                        <p className='mr-auto text-xs text-muted-foreground'>kept when you save changes.</p>
                        <DialogClose asChild>
                            <Button type='button'>Done</Button>
                        </DialogClose>
                    </div>
                </DialogContent>
            </Dialog>
        </Card>
    );
}

/** Whether they've a Neuroport tab. Most runners' Neuroports have nothing in them to show. */
function NeuroportCard({ runner, on }: { runner: RunnerView; on: boolean }) {
    const turn = useAction((to: boolean) => api<RunnerView>(`/api/runners/${runner.id}/neuroport`, 'PUT', { on: to }), (r) => (r.neuroport?.on ? 'neuroport tab on.' : 'neuroport tab off.'), undefined, { put: 'runners' });
    return (
        <Card className='space-y-3'>
            <CardTitle help="a tab with their Neuroport as a NET Architecture, for Self-ICE, Firewall Ports and the like. only you and the admins see it. what's in it is kept while the tab is off.">Neuroport</CardTitle>
            <Button type='button' variant='outline' size='sm' className='w-full' disabled={turn.isPending} onClick={() => turn.mutate(!on)}>
                {on ? 'Turn off' : 'Turn on'}
            </Button>
        </Card>
    );
}

/** Retiring, flatlining, bringing back and deleting: at the bottom of the edit page, in red, away from everyday buttons. */
function DangerCard({ runner }: { runner: RunnerView }) {
    const me = useUser();
    const navigate = useNavigate();
    const remove = useAction(() => api(`/api/runners/${runner.id}`, 'DELETE'), 'runner deleted.', () => navigate('/runners'));
    return (
        <Card className='space-y-3 [--frame:var(--color-destructive)]'>
            <CardTitle className='text-destructive' help="retired runners can come back. flatlined ones are gone for good (an admin can undo it). deleting takes them off the board.">
                Danger zone
            </CardTitle>
            <div className='flex flex-wrap gap-2 [&>*]:grow'>
                <RetireControls runner={runner} isAdmin={me.isAdmin} />
                <ConfirmButton size='action' label='Delete' title={`Delete ${runner.handle}?`} description="They're taken off any live gigs. Finished gigs keep the record." onConfirm={() => remove.mutate()} />
            </div>
        </Card>
    );
}
