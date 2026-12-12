import { canCreateCrew } from '@shared/permissions';
import type { CrewView } from '@shared/schemas';
import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Icon, LinkCard, liveKey, Loading, Say } from '@/components/common';
import { squareCut } from '@/components/picture';
import { RunnerAvatar } from '@/components/runner';
import { StaggeredImage } from '@/components/staggered-image';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { TagInput } from '@/components/ui/tag-input';
import { api, imageUrl, useAction, useCrews, useMyRunners, useRunners, useUser } from '@/lib/api';
import { usePhone } from '@/lib/media';
import { useDraft, useUnsavedChanges } from '@/lib/unsaved';
import { cn } from '@/lib/utils';

/**
 * Every crew in one grid, yours first in a yellow frame. Sized like the fixers' cards: there are
 * only ever a few crews. New crews are registered at /crews/new, from the corner +.
 */
export function Crews() {
    const me = useUser();
    const phone = usePhone();
    const { data: crews, isPending } = useCrews();

    if (isPending) return <Loading>pulling records...</Loading>;
    if (!crews?.length)
        return (
            <div data-tour="crew">
                <Say>no crews registered yet.</Say>
            </div>
        );
    const isMine = (c: CrewView) => c.members.some((m) => m.ownerId === me.id);
    const sorted = [...crews.filter(isMine), ...crews.filter((c) => !isMine(c))];
    return (
        <div className="card-rows [--gap:0.75rem] sm:[--cols:2] sm:[--gap:1rem] xl:[--cols:3] 3xl:[--cols:4]">
            {sorted.map((c) =>
                phone ? <CrewMiniCard key={liveKey(c.id, c)} crew={c} mine={isMine(c)} /> : <CrewCard key={liveKey(c.id, c)} crew={c} mine={isMine(c)} />,
            )}
        </div>
    );
}

export function NewCrewPage() {
    const me = useUser();
    if (!canCreateCrew(me)) return <Say>you need the edgerunner role to register a crew.</Say>;
    return (
        <div className="mx-auto w-full max-w-2xl space-y-5">
            <div>
                <p className="text-xs tracking-widest text-muted-foreground">// NEW CREW</p>
                <h1 className="text-2xl text-primary">Register a crew</h1>
            </div>
            <NewCrew />
        </div>
    );
}

/**
 * A crew on the list: its logo across the top, then name, tagline, who's at the top and the
 * runners' faces. Your own crews get a yellow frame. Each part has a set height, kept even
 * when it's empty, so every card is the same size and their lines match up.
 *
 * Wider screens: the logo stays the size it'd be a column narrower, and the room beside it
 * holds the counts. Narrower: it's the card's full width, the counts run along the bottom, and
 * the card's corner is cut to match the logo's frame (as a fixer's card does).
 */
function CrewCard({ crew, mine }: { crew: CrewView; mine?: boolean }) {
    const leaders = crew.members.filter((m) => m.rank === crew.ranks[0]);
    // Eight places in the row: with more runners than that, the last one says how many are left
    const shown = crew.members.slice(0, crew.members.length > 8 ? 7 : 8);
    const picture = 'aspect-square w-full shrink-0 lg:w-2/3 xl:w-3/4 3xl:w-4/5';
    return (
        <div className="@container" data-tour="crew">
            <LinkCard to={`/crews/${crew.slug}`} className={cn('flex h-full flex-col', crew.imageId && 'max-lg:[--cut:11.1cqw]', mine && '[--frame:var(--color-primary)]')}>
                <div className="-mx-4 -mt-4 mb-3 flex">
                    {crew.imageId ? (
                        <StaggeredImage src={imageUrl(crew.imageId)} className={picture} />
                    ) : (
                        // Cut like the card, or its corner covers the card's diagonal border
                        <span className={cn(picture, 'cut grid place-items-center bg-muted')}>
                            <Icon name="crew" className="size-2/5" />
                        </span>
                    )}
                    <dl className="flex flex-1 flex-col items-center justify-evenly py-3 text-center max-lg:hidden">
                        <Count label="Runners" value={crew.members.length} />
                        <Count label="Allies" value={crew.allies.length} />
                        <Count label="Gigs" value={crew.gigs.filter((g) => g.status === 'completed').length} />
                    </dl>
                </div>
                <h3 className="truncate text-xl leading-7">{crew.name}</h3>
                {/* Room for the tagline even without one */}
                <p className="mb-2 h-5 truncate text-sm leading-5 text-muted-foreground italic">{crew.tagline && `"${crew.tagline}"`}</p>
                <Leaders crew={crew} leaders={leaders} />
                {/* The places shrink to fit a narrow card */}
                <div className="mt-3 grid h-12 grid-cols-[repeat(8,minmax(0,3rem))] items-center gap-1.5">
                    {shown.map((m) => (
                        <RunnerAvatar key={m.id} runner={m} large className="aspect-square h-auto w-full text-lg" />
                    ))}
                    {crew.members.length > shown.length && <span className="text-center text-sm text-muted-foreground">+{crew.members.length - shown.length}</span>}
                </div>
                <dl className="mt-auto grid grid-cols-3 gap-2 border-t-2 border-border pt-3 lg:hidden">
                    <Count label="Runners" value={crew.members.length} />
                    <Count label="Allies" value={crew.allies.length} />
                    <Count label="Gigs" value={crew.gigs.filter((g) => g.status === 'completed').length} />
                </dl>
            </LinkCard>
        </div>
    );
}

/** A crew on a phone: logo, name and tagline, who's at the top, the runners' faces, and counts along the bottom. */
function CrewMiniCard({ crew, mine }: { crew: CrewView; mine?: boolean }) {
    const leaders = crew.members.filter((m) => m.rank === crew.ranks[0]);
    // Six places in the row: with more runners than that, the last one says how many are left
    const shown = crew.members.slice(0, crew.members.length > 6 ? 5 : 6);
    return (
        <LinkCard to={`/crews/${crew.slug}`} tour="crew" className={cn('flex flex-col gap-3', mine && '[--frame:var(--color-primary)]')}>
            {/* Tall enough for the name and two lines of tagline */}
            <div className="flex h-18 items-start gap-3">
                {crew.imageId ? (
                    <RunnerAvatar runner={{ handle: crew.name, imageId: crew.imageId }} large className="size-18 text-2xl" />
                ) : (
                    <span className={cn(squareCut, 'grid size-18 shrink-0 place-items-center bg-muted')}>
                        <Icon name="crew" className="size-9" />
                    </span>
                )}
                <div className="min-w-0">
                    <h3 className="truncate text-xl leading-7">{crew.name}</h3>
                    {crew.tagline && <p className="mt-1 line-clamp-2 text-sm leading-5 text-muted-foreground italic">"{crew.tagline}"</p>}
                </div>
            </div>
            <Leaders crew={crew} leaders={leaders} />
            {/* The places shrink to fit a narrow card */}
            <div className="grid h-10 grid-cols-[repeat(6,minmax(0,2.5rem))] items-center gap-1.5">
                {shown.map((m) => (
                    <RunnerAvatar key={m.id} runner={m} className="aspect-square h-auto w-full text-base" />
                ))}
                {crew.members.length > shown.length && <span className="text-center text-xs text-muted-foreground">+{crew.members.length - shown.length}</span>}
            </div>
            <dl className="mt-auto grid grid-cols-3 gap-2 border-t-2 border-border pt-3">
                <Count label="Runners" value={crew.members.length} />
                <Count label="Allies" value={crew.allies.length} />
                <Count label="Gigs" value={crew.gigs.filter((g) => g.status === 'completed').length} />
            </dl>
        </LinkCard>
    );
}

/** The top rank and who holds it, on one line kept even when nobody does. */
function Leaders({ crew, leaders }: { crew: CrewView; leaders: CrewView['members'] }) {
    return (
        <p className="h-4 truncate text-xs leading-4 text-muted-foreground">
            {leaders.length > 0 && (
                <>
                    <span className="tracking-widest uppercase">{crew.ranks[0]}</span> <span className="text-foreground">{leaders.map((l) => l.handle).join(', ')}</span>
                </>
            )}
        </p>
    );
}

function Count({ label, value }: { label: string; value: number }) {
    return (
        <div>
            <dt className="text-xs tracking-widest text-muted-foreground uppercase">{label}</dt>
            <dd className="font-display text-xl tabular-nums">{value}</dd>
        </div>
    );
}

/** The founding runner is the player's own. Admins can found a crew for anyone's runner. */
function NewCrew() {
    const me = useUser();
    const navigate = useNavigate();
    const myQuery = useMyRunners();
    const everyoneQuery = useRunners();
    const mine = myQuery.data ?? [];
    const everyone = (everyoneQuery.data ?? []).filter((r) => r.status === 'active');
    const loading = me.isAdmin ? everyoneQuery.isPending : myQuery.isPending;
    const choices = me.isAdmin ? everyone.map((r) => ({ value: String(r.id), label: r.handle, handle: r.slug, hint: r.owner?.name })) : mine.map((r) => ({ value: String(r.id), label: r.handle }));
    const [name, setName] = useDraft('name', '');
    const [tagline, setTagline] = useDraft('tagline', '');
    const [picked, setPicked] = useState('');
    useUnsavedChanges(!!name.trim() || !!tagline.trim());
    // One runner of your own needs no picking
    const runnerId = picked || (mine.length === 1 ? String(mine[0].id) : '');
    const create = useAction(() => api<CrewView>('/api/crews', 'POST', { name, tagline, runnerId }), 'crew registered.', (crew) => navigate(`/crews/${crew.slug}`));

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (name.trim()) create.mutate();
    };

    return (
        <Card className="h-fit">
            <form onSubmit={submit} className="space-y-4">
                <div>
                    <Label htmlFor="crew-name">Name</Label>
                    <Input id="crew-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={50} />
                </div>
                <div>
                    <Label htmlFor="crew-tagline">Tagline</Label>
                    <Input id="crew-tagline" value={tagline} onChange={(e) => setTagline(e.target.value)} maxLength={120} />
                </div>
                <div>
                    <Label htmlFor="crew-founder">Founder</Label>
                    {loading ? (
                        <Loading>pulling records...</Loading>
                    ) : me.isAdmin ? (
                        // Everyone's runners: found by name, three letters or more
                        <TagInput id="crew-founder" value={runnerId ? [runnerId] : []} onChange={(keys) => setPicked(keys.at(-1) ?? '')} placeholder="Runner" options={everyone.map((r) => ({ key: String(r.id), label: r.handle, handle: r.slug, kind: r.owner?.name ?? '' }))} />
                    ) : choices.length ? (
                        <Select id="crew-founder" value={runnerId} onChange={setPicked} placeholder="Which runner founds it?" options={choices} />
                    ) : (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <Say>make a runner first.</Say>
                            <Button asChild variant="outline" size="sm">
                                <Link to="/runners/new">New runner</Link>
                            </Button>
                        </div>
                    )}
                </div>
                <div className="flex justify-end">
                    <Button type="submit" disabled={create.isPending || !name.trim() || !runnerId}>
                        Register
                    </Button>
                </div>
            </form>
        </Card>
    );
}
