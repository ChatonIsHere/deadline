import { ACHIEVEMENTS, type CrewAchievementView, MYSTERY_BOXES } from '@shared/achievements';
import type { CrewView } from '@shared/schemas';
import {
    Bath,
    Bomb,
    Building2,
    CalendarCheck,
    CarFront,
    Clapperboard,
    CloudLightning,
    Cpu,
    Crosshair,
    Crown,
    Dices,
    Gamepad2,
    Gem,
    Gift,
    GraduationCap,
    HeartCrack,
    Banknote,
    Beer,
    EyeOff,
    Flower2,
    Heart,
    Leaf,
    type LucideIcon,
    Medal,
    RollerCoaster,
    Shirt,
    Skull,
    Swords,
    Target,
    Ticket,
    Trophy,
    Truck,
    Utensils,
    Zap,
} from 'lucide-react';
import { Popover } from 'radix-ui';
import { type PointerEvent, useState } from 'react';
import { ConfirmButton, FieldError, Say } from '@/components/common';
import { RunnerChip } from '@/components/runner';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { TagInput } from '@/components/ui/tag-input';
import { api, useAction, useCrewAchievements, useQuinnOn, useUser } from '@/lib/api';
import { cn } from '@/lib/utils';

/** Each Achievement's mark, by key */
const ICONS: Record<string, LucideIcon> = {
    '15-minutes-of-fame': Clapperboard,
    'bad-day': HeartCrack,
    'chamber-36': Swords,
    'chippin-in': Cpu,
    clotheshorse: Shirt,
    'dirty-duck': Bath,
    'double-kill': Bomb,
    flatlined: Flower2,
    gamer: Gamepad2,
    'going-dark': EyeOff,
    'ground-zero': Building2,
    'the-happiest-place': RollerCoaster,
    'high-life': Utensils,
    'inner-peace': Leaf,
    'input-output': Heart,
    investment: Gem,
    longshot: Crosshair,
    'night-city-legend': Crown,
    'one-is-the-loneliest-number': Target,
    payday: Banknote,
    'perfect-attendance': CalendarCheck,
    'pub-crawl': Beer,
    'road-warrior': Truck,
    'self-improvement': GraduationCap,
    'strange-weather': CloudLightning,
    'the-edge': Zap,
    totaled: CarFront,
    'trophy-hunter': Trophy,
    vengeance: Skull,
    vip: Ticket,
};
const iconOf = (key: string) => ICONS[key] ?? Medal;

const spentText = (a: CrewAchievementView) =>
    !a.spent ? 'mystery box not opened yet.' : a.spent.how === 'reroll' ? `${a.spent.by} spent it on a reroll.` : `${a.spent.by} opened ${a.spent.boxName}: ${a.spent.itemName}.`;

/** One mark in the crew's row: hovering (or tapping, on a phone) shows what it is and who did it */
function Mark({ a }: { a: CrewAchievementView }) {
    const [open, setOpen] = useState(false);
    const Glyph = iconOf(a.key);
    const hover = (to: boolean) => (e: PointerEvent) => e.pointerType === 'mouse' && setOpen(to);
    return (
        <Popover.Root open={open} onOpenChange={setOpen}>
            <Popover.Trigger asChild>
                <button type="button" aria-label={a.name} title={a.name} onPointerEnter={hover(true)} onPointerLeave={hover(false)} className="cut grid size-7 pointer-coarse:size-8 shrink-0 cursor-pointer place-items-center bg-primary/15 text-primary outline-none [--cut:5px] hover:bg-primary hover:text-primary-foreground focus-visible:bg-primary focus-visible:text-primary-foreground">
                    <Glyph className="size-4" aria-hidden />
                </button>
            </Popover.Trigger>
            <Popover.Portal>
                <Popover.Content side="bottom" align="start" sideOffset={6} collisionPadding={16} onOpenAutoFocus={(e) => e.preventDefault()} className="z-50 w-72 max-w-[calc(100vw-2rem)]">
                    <div className="cut-frame space-y-1 p-3 text-xs [--cut:8px] [--frame:var(--color-primary)]">
                        <p className="font-display font-semibold tracking-wider text-primary uppercase">{a.name}</p>
                        <p>{a.requirement}</p>
                        <p className="text-muted-foreground">{a.runners.map((r) => r.handle).join(', ') || 'nobody'}</p>
                    </div>
                </Popover.Content>
            </Popover.Portal>
        </Popover.Root>
    );
}

/** The crew's Achievements as a row of marks, beside its numbers */
export function AchievementRow({ crew }: { crew: CrewView }) {
    const { data } = useCrewAchievements(crew.id);
    if (!data?.unlocked.length) return null;
    return (
        <ul className="flex flex-wrap gap-1.5" aria-label="Achievements">
            {data.unlocked.map((a) => (
                <li key={a.id}>
                    <Mark a={a} />
                </li>
            ))}
        </ul>
    );
}

/** The crew's Achievements tab: what it has, with each one's Mystery Box, and what's still to get */
export function CrewAchievements({ crew }: { crew: CrewView }) {
    const me = useUser();
    const { data } = useCrewAchievements(crew.id);
    const [giving, setGiving] = useState<string | null>(null);
    const [editing, setEditing] = useState<CrewAchievementView | null>(null);
    const [opening, setOpening] = useState<CrewAchievementView | null>(null);
    const url = `/api/crews/${crew.id}/achievements`;
    const revoke = useAction((id: string) => api(`${url}/${id}`, 'DELETE'), 'achievement taken back.');
    if (!data) return <Say>pulling records...</Say>;
    const have = new Set(data.unlocked.map((a) => a.key));
    const locked = ACHIEVEMENTS.filter((a) => !have.has(a.key));
    // Which credited runners the player can use one for: their own, or any for admins
    const usable = (a: CrewAchievementView) => a.runners.filter((r) => me.isAdmin || r.ownerId === me.id);

    return (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
            <Card className="space-y-3">
                <CardTitle help="the crew earns each one once, credited to whoever did it. each gives one mystery box (1d10 for the box, then 1d6 for what's in it), or a reroll instead. the board spots some on its own, and admins give the rest.">
                    Unlocked
                </CardTitle>
                {!data.unlocked.length && <Say>none yet.</Say>}
                <ul className="space-y-4">
                    {data.unlocked.map((a) => {
                        const Glyph = iconOf(a.key);
                        const mine = usable(a);
                        return (
                            <li key={a.id} className="space-y-2 border-t border-border pt-4 first:border-t-0 first:pt-0">
                                <div className="flex items-start gap-3">
                                    <span className="cut grid size-8 shrink-0 place-items-center bg-primary text-primary-foreground [--cut:5px]">
                                        <Glyph className="size-4" aria-hidden />
                                    </span>
                                    <div className="min-w-0 flex-1 space-y-1">
                                        <p className="font-display font-semibold tracking-wider uppercase">{a.name}</p>
                                        <p className="text-sm">{a.requirement}</p>
                                        {a.note && <p className="text-sm text-muted-foreground italic">{a.note}</p>}
                                    </div>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {a.runners.map((r) => (
                                        <RunnerChip key={r.id} runner={r} />
                                    ))}
                                </div>
                                <p className="text-sm text-muted-foreground">
                                    {a.auto ? 'spotted by the board. ' : ''}
                                    {spentText(a)}
                                </p>
                                <div className="flex flex-wrap justify-end gap-2">
                                    {me.isAdmin && (
                                        <>
                                            <ConfirmButton size="sm" label="Take back" title={`Take back ${a.name}?`} description={a.spent ? 'what it was spent on stays with the runner: take that back by hand.' : "its mystery box goes with it. the board doesn't give it again on its own."} onConfirm={() => revoke.mutate(a.id)} disabled={revoke.isPending} />
                                            <Button size="sm" variant="outline" onClick={() => setEditing(a)}>
                                                Change credits
                                            </Button>
                                        </>
                                    )}
                                    {!a.spent && mine.length > 0 && (
                                        <Button size="sm" variant="accent" onClick={() => setOpening(a)}>
                                            <Gift aria-hidden /> Open the box
                                        </Button>
                                    )}
                                </div>
                            </li>
                        );
                    })}
                </ul>
            </Card>

            <Card className="space-y-3">
                <CardTitle
                    help="what the crew can still earn. the board unlocks the marked ones itself when it sees them. ask an admin for the others."
                    actions={
                        me.isAdmin && (
                            <Button size="sm" onClick={() => setGiving('')} disabled={!locked.length}>
                                Give an achievement
                            </Button>
                        )
                    }
                >
                    Still to get
                </CardTitle>
                {!locked.length && <Say>every one unlocked.</Say>}
                <ul className="space-y-3">
                    {locked.map((a) => {
                        const Glyph = iconOf(a.key);
                        return (
                            <li key={a.key} className="flex items-start gap-3">
                                <span className="cut grid size-8 shrink-0 place-items-center bg-muted text-muted-foreground [--cut:5px]">
                                    <Glyph className="size-4" aria-hidden />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="font-display font-semibold tracking-wider uppercase">{a.name}</p>
                                    <p className="text-sm text-muted-foreground">
                                        {a.requirement}
                                        {a.auto && ' the board spots this one.'}
                                    </p>
                                </div>
                                {me.isAdmin && (
                                    <Button size="sm" variant="outline" onClick={() => setGiving(a.key)}>
                                        Give
                                    </Button>
                                )}
                            </li>
                        );
                    })}
                </ul>
            </Card>

            <Dialog open={giving !== null || editing !== null} onOpenChange={(open) => !open && (setGiving(null), setEditing(null))}>
                <DialogContent className="max-w-lg" aria-describedby={undefined}>
                    {(giving !== null || editing) && <GrantForm crew={crew} url={url} initialKey={giving ?? ''} editing={editing} locked={locked.map((a) => a.key)} onDone={() => (setGiving(null), setEditing(null))} />}
                </DialogContent>
            </Dialog>
            <Dialog open={!!opening} onOpenChange={(open) => !open && setOpening(null)}>
                <DialogContent className="max-w-lg" aria-describedby={undefined}>
                    {opening && <BoxForm url={url} a={opening} runners={usable(opening)} onDone={() => setOpening(null)} />}
                </DialogContent>
            </Dialog>
        </div>
    );
}

/** An admin giving the crew an Achievement, or changing who one is credited to */
function GrantForm({ crew, url, initialKey, editing, locked, onDone }: { crew: CrewView; url: string; initialKey: string; editing: CrewAchievementView | null; locked: string[]; onDone: () => void }) {
    const [key, setKey] = useState(initialKey);
    const [who, setWho] = useState<string[]>(editing ? editing.runners.map((r) => r.id).filter((id) => crew.members.some((m) => m.id === id)) : []);
    const [note, setNote] = useState(editing?.note ?? '');
    const [error, setError] = useState('');
    const save = useAction(
        () => (editing ? api(`${url}/${editing.id}`, 'PUT', { runnerIds: who, note }) : api(url, 'POST', { key, runnerIds: who, note })),
        editing ? 'credits changed.' : 'achievement given.',
        onDone,
    );
    const options = crew.members.map((m) => ({ key: m.id, label: m.handle, kind: m.role, handle: m.slug }));
    const picked = ACHIEVEMENTS.find((a) => a.key === (editing?.key ?? key));
    return (
        <form
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                if (!editing && !key) return setError('Pick an achievement.');
                if (!who.length) return setError('Pick who did it.');
                setError('');
                save.mutate();
            }}
        >
            <DialogTitle help="credit whoever in the crew did it: they're the ones who can open its mystery box.">{editing ? `Change ${editing.name}` : 'Give an achievement'}</DialogTitle>
            {!editing && (
                <div>
                    <Label htmlFor="achievement-key">Achievement</Label>
                    <Select id="achievement-key" value={key} onChange={setKey} placeholder="Pick one" options={ACHIEVEMENTS.filter((a) => locked.includes(a.key)).map((a) => ({ value: a.key, label: a.name }))} />
                </div>
            )}
            {picked && <p className="text-sm text-muted-foreground">{picked.requirement}</p>}
            <div>
                <Label htmlFor="achievement-who">Credited to</Label>
                <TagInput id="achievement-who" options={options} value={who} onChange={setWho} placeholder="Type a runner" />
            </div>
            <div>
                <Label htmlFor="achievement-note">Note</Label>
                <Input id="achievement-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="e.g. the Arasaka job" />
            </div>
            <FieldError>{error}</FieldError>
            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onDone}>
                    Cancel
                </Button>
                <Button type="submit" disabled={save.isPending}>
                    {editing ? 'Save changes' : 'Give it'}
                </Button>
            </div>
        </form>
    );
}

/** Opening the Mystery Box: Quinn rolls both, or the player types in what they rolled. Or a reroll instead. */
function BoxForm({ url, a, runners, onDone }: { url: string; a: CrewAchievementView; runners: CrewAchievementView['runners']; onDone: () => void }) {
    const quinnOn = useQuinnOn();
    const [runnerId, setRunnerId] = useState(runners[0]?.id ?? '');
    const [box, setBox] = useState('');
    const [item, setItem] = useState('');
    const [error, setError] = useState('');
    const opened = (v: CrewAchievementView) => (v.spent?.how === 'box' ? `${v.spent.boxName}: ${v.spent.itemName}.` : 'box opened.');
    const open = useAction((body: { box: number | null; item: number | null }) => api<CrewAchievementView>(`${url}/${a.id}/box`, 'POST', { runnerId, ...body }), opened, onDone);
    const reroll = useAction(() => api(`${url}/${a.id}/reroll`, 'POST', { runnerId }), 'spent on a reroll.', onDone);
    const b = Number(box);
    const boxRow = Number.isInteger(b) && b >= 1 && b <= 10 ? MYSTERY_BOXES[b - 1] : null;
    const busy = open.isPending || reroll.isPending;
    return (
        <form
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                const i = Number(item);
                if (!boxRow) return setError('Enter the box roll, 1 to 10.');
                if (!Number.isInteger(i) || i < 1 || i > 6) return setError("Enter what's inside, 1 to 6.");
                setError('');
                open.mutate({ box: b, item: i });
            }}
        >
            <DialogTitle help="roll 1d10 for the box, then 1d6 for what's in it, and enter them, or have Quinn roll both. or spend it on a reroll instead (the crew rerolls one d10, once). it can only be used once.">Open the box for {a.name}</DialogTitle>
            {runners.length > 1 && (
                <div>
                    <Label htmlFor="box-runner">Opened by</Label>
                    <Select id="box-runner" value={runnerId} onChange={setRunnerId} options={runners.map((r) => ({ value: r.id, label: r.handle }))} />
                </div>
            )}
            <div className="grid grid-cols-2 gap-3">
                <div>
                    <Label htmlFor="box-roll">Box (1d10)</Label>
                    <Input id="box-roll" type="number" inputMode="numeric" min={1} max={10} value={box} onChange={(e) => setBox(e.target.value)} />
                </div>
                <div>
                    <Label htmlFor="box-item">Inside (1d6)</Label>
                    <Input id="box-item" type="number" inputMode="numeric" min={1} max={6} value={item} onChange={(e) => setItem(e.target.value)} />
                </div>
            </div>
            {boxRow && (
                <div className="space-y-1 text-sm">
                    <p className="text-primary">{boxRow[0]}</p>
                    <ol className="space-y-0.5">
                        {boxRow[1].map((thing, i) => (
                            <li key={i} className={cn('tabular-nums', String(i + 1) === item ? 'text-primary' : 'text-muted-foreground')}>
                                {i + 1}. {thing}
                            </li>
                        ))}
                    </ol>
                </div>
            )}
            <FieldError>{error}</FieldError>
            <div className="flex flex-wrap justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onDone}>
                    Cancel
                </Button>
                <ConfirmButton variant="outline" label="Spend on a reroll" title={`Spend ${a.name} on a reroll?`} description="its mystery box goes unopened, for good." onConfirm={() => reroll.mutate()} disabled={busy} />
                {quinnOn && (
                    <Button type="button" variant="outline" disabled={busy} onClick={() => open.mutate({ box: null, item: null })}>
                        <Dices aria-hidden /> Roll with Quinn
                    </Button>
                )}
                <Button type="submit" disabled={busy}>
                    Open it
                </Button>
            </div>
        </form>
    );
}
