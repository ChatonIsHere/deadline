import { FREE_START } from '@shared/downtime';
import { FIXER_ROLE, runnerInput, type RunnerInput, type RunnerView } from '@shared/schemas';
import { MAX_ART } from '@shared/images';
import { type FormEvent, useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router';
import { ArtField } from '@/components/art';
import { ConfirmButton, Loading, Say } from '@/components/common';
import { LivingCard } from '@/components/living-card';
import { MarkdownEditor } from '@/components/markdown';
import { RetireControls } from '@/components/retire';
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

/** A role's rank, 1 to 10, or none */
const RANK_OPTIONS = [{ value: '', label: '—' }, ...Array.from({ length: 10 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))];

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
    if (id && !runner) return <Loading>loading runner...</Loading>;
    if (runner && !me.isAdmin && runner.ownerId !== me.id) return <Say>that runner isn't yours to change.</Say>;
    if (runner && !runner.ownerId) return <Navigate to={`/fixers/${runner.slug}/edit`} replace />;
    // Keyed so going from editing one runner to a new one starts a fresh form
    return <RunnerForm key={runner?.id ?? 'new'} runner={runner} />;
}

function RunnerForm({ runner }: { runner?: RunnerView }) {
    const me = useUser();
    const navigate = useNavigate();
    // Setup sends people here to make their first runner, then takes them back (?next=/setup)
    const asked = useSearchParams()[0].get('next');
    const next = asked?.startsWith('/') && !asked.startsWith('//') ? asked : null;
    const roles = useRoles().data ?? [];
    const players = usePlayers(me.isAdmin).data ?? [];
    const [error, setError] = useState('');
    const [form, setForm] = useDraft<RunnerInput>('runner', () => ({
        handle: runner?.handle ?? '',
        role: runner?.role ?? '',
        extraRoles: runner?.extraRoles ?? [],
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
    useUnsavedForm(form);

    const save = useAction(
        (input: RunnerInput) => (runner ? api<RunnerView>(`/api/runners/${runner.id}`, 'PATCH', input) : api<RunnerView>('/api/runners', 'POST', input)),
        runner ? 'runner saved.' : 'runner on file.',
        (saved) => navigate(next ?? `/runners/${saved.slug}`),
    );

    // Drafts from before ranks have none
    const ranks = form.roleRanks ?? {};
    const setRank = (role: string, rank: string) => {
        const { [role]: _, ...rest } = ranks;
        set({ roleRanks: rank ? { ...rest, [role]: Number(rank) } : rest });
    };
    const toggleExtra = (role: string) => set({ extraRoles: form.extraRoles.includes(role) ? form.extraRoles.filter((r) => r !== role) : [...form.extraRoles, role] });
    const isFixer = form.role === FIXER_ROLE || form.extraRoles.includes(FIXER_ROLE);
    // Keep roles the runner already has, even if they've been taken off the list since
    const roleList = [...new Set([...roles, ...(runner ? [runner.role, ...runner.extraRoles] : [])])];

    const submit = (e: FormEvent) => {
        e.preventDefault();
        // Living is changed on their downtime page now: send what's saved, never what this form started with
        const d = runner?.downtime;
        const result = runnerInput.safeParse(d ? { ...form, living: d.living, lifestyle: d.lifestyle, customLiving: d.customLiving, crewHomeId: d.crewHomeId } : form);
        if (!result.success) {
            setError(firstIssue(result.error));
            return;
        }
        setError('');
        save.mutate(result.data);
    };

    const page = (
        // Fifths: the picture (with the gallery in a window) and the danger zone, then the runner, then what's written about them. Phones: one column.
        <div className='grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,2fr)]'>
            {/* Outside the form, so nothing in its windows submits it */}
            <div className='space-y-5'>
                <PictureCard form={form} set={set} />
                {runner && <DangerCard runner={runner} />}
            </div>

            {/* Its columns join the grid around it. The buttons (Save by the name, Create at the bottom) submit it by its id. */}
            <form id='runner-form' onSubmit={submit} className='contents'>
                <div className='space-y-5'>
                    {/* Admins: who plays it */}
                    {me.isAdmin && (
                        <Card className='space-y-2'>
                            <CardTitle help="the runner shows on that player's Runners tab, and they can sign it up for gigs.">Player</CardTitle>
                            <Select
                                id='player'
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
                    <Card className='space-y-4'>
                        <CardTitle>Runner</CardTitle>
                        <div>
                            <Label htmlFor='handle'>Handle</Label>
                            <Input id='handle' value={form.handle} onChange={(e) => set({ handle: e.target.value })} maxLength={40} />
                        </div>
                        <div>
                            <Label htmlFor='tagline' help='one line, shown under their name.'>
                                Tagline
                            </Label>
                            <Input id='tagline' value={form.tagline ?? ''} onChange={(e) => set({ tagline: e.target.value })} maxLength={120} />
                        </div>
                        <div className='grid grid-cols-[minmax(0,1fr)_6rem] gap-2'>
                            <div>
                                <Label htmlFor='role'>Role</Label>
                                <Select id='role' value={form.role} placeholder='Pick a role' onChange={(role) => set({ role, extraRoles: form.extraRoles.filter((r) => r !== role) })} options={roleList.map((r) => ({ value: r, label: r }))} />
                            </div>
                            <div>
                                <Label htmlFor='role-rank' help='how good they are at it, 1 to 10. shown in their role tag.'>
                                    Rank
                                </Label>
                                <Select id='role-rank' value={String(ranks[form.role] ?? '')} onChange={(v) => setRank(form.role, v)} options={RANK_OPTIONS} disabled={!form.role} />
                            </div>
                        </div>
                        <div>
                            <Label help='other roles this runner has. Fixer gives them a fixer profile.'>Extra roles</Label>
                            <div className='flex flex-wrap gap-1.5'>
                                {roleList
                                    .filter((r) => r !== form.role)
                                    .map((r) => (
                                        <button key={r} type='button' onClick={() => toggleExtra(r)} className={cn('cut cursor-pointer px-2 py-1 font-display text-xs tracking-wider uppercase [--cut:5px]', form.extraRoles.includes(r) ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground')}>
                                            {r}
                                        </button>
                                    ))}
                            </div>
                            {form.extraRoles.length > 0 && (
                                <div className='mt-3 grid gap-2 sm:grid-cols-2'>
                                    {form.extraRoles.map((r) => (
                                        <div key={r} className='flex items-center gap-2'>
                                            <span className='min-w-0 flex-1 truncate text-sm text-muted-foreground'>{r} rank</span>
                                            <Select className='w-24' value={String(ranks[r] ?? '')} onChange={(v) => setRank(r, v)} options={RANK_OPTIONS} aria-label={`${r} rank`} />
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </Card>
                </div>

                <div className='flex flex-col gap-5'>
                    <Card className='flex flex-1 flex-col'>
                        <CardTitle help='who they are. shown on their profile.'>Bio</CardTitle>
                        <MarkdownEditor value={form.bio ?? ''} onChange={(bio) => set({ bio })} max={2000} fill />
                    </Card>
                    {isFixer && (
                        <Card className='space-y-4'>
                            <CardTitle help="shown on the Fixers tab. a player's fixer only counts once an admin gives them the fixer role in Discord.">Fixer profile</CardTitle>
                            {/* One a row, the longer ones in boxes that show all of it (one line each, so no line breaks) */}
                            <div>
                                <Label htmlFor='alias' help='shows instead of their handle on the Fixers tab.'>
                                    Fixer alias
                                </Label>
                                <Input id='alias' value={form.fixerAlias ?? ''} onChange={(e) => set({ fixerAlias: e.target.value })} maxLength={40} placeholder={form.handle || 'Their handle'} />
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
                    )}
                </div>

                {/* A new runner picks it here. After that it's on their Lifestyle page, next to what it gives them. */}
                {!runner && (
                    <div className='lg:col-span-3'>
                        <LivingCard value={form} onChange={set} starting />
                    </div>
                )}
            </form>

            {!runner && (
                <div className='space-y-3 lg:col-span-3'>
                    {error && <p className='text-destructive'>{error}</p>}
                    <Button type='submit' form='runner-form' className='w-full' disabled={save.isPending}>
                        Create
                    </Button>
                </div>
            )}
        </div>
    );
    // A new runner has no tabs yet
    return runner ? (
        <RunnerPage
            runner={runner}
            label='EDIT PUBLIC PROFILE'
            secret={false}
            aside={
                <div className='flex flex-wrap items-center justify-end gap-3'>
                    {error && <p className='text-sm text-destructive'>{error}</p>}
                    <Button type='submit' form='runner-form' disabled={save.isPending}>
                        Save changes
                    </Button>
                </div>
            }
        >
            {page}
        </RunnerPage>
    ) : (
        <div className='space-y-5'>{page}</div>
    );
}

/** The square picture, and the gallery in a window off it. Neither is kept until the form is saved. */
function PictureCard({ form, set }: { form: RunnerInput; set: (patch: Partial<RunnerInput>) => void }) {
    const [gallery, setGallery] = useState(false);
    return (
        <Card className='space-y-3'>
            <CardTitle help="a square picture, shown on gigs, crews and the runner's profile. the gallery is more pictures, any shape, on their profile.">Picture</CardTitle>
            <RunnerAvatar runner={{ handle: form.handle || '?', imageId: form.imageId }} framed className='aspect-square h-auto w-full text-5xl' />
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
