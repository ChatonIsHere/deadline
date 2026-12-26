import { frameSvg } from '@shared/frame';
import { BANNER } from '@shared/images';
import { type AddonsView, type BotProfile, FIXER_ROLE, type GuildOptions, type Option, type Settings, type SettingsView, settingsInput } from '@shared/schemas';
import type { QuinnSettingsView } from '@shared/dice';
import { ADDONS, BOOKS } from '@shared/compendium/books';
import { Toggle } from '@/components/notifications';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { type ComponentProps, type FormEvent, useState } from 'react';
import { ConfirmButton, FieldError, Loading, Say } from '@/components/common';
import { AdminTabs } from '@/components/admin-tabs';
import { PageFrame } from '@/components/page-nav';
import { Button } from '@/components/ui/button';
import { BalancedColumns } from '@/components/balanced-columns';
import { Card, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { Select, type SelectOption } from '@/components/ui/select';
import { api, plainImageUrl, thumbUrl, useAction, useAddons, useLibrary, useSettings, useUser } from '@/lib/api';
import { useUnsavedChanges } from '@/lib/unsaved';
import { cn } from '@/lib/utils';

// Settings on one page: the config in one form with one save, and the bot's profile beside it,
// which saves straight to Discord. The image library has its own tab (library.tsx).

const BANNER_FRAME = `data:image/svg+xml,${encodeURIComponent(frameSvg(BANNER.width, BANNER.height, { solid: true }).overlay)}`;

const ROLES: { key: 'adminRoleId' | 'fixerRoleId' | 'edgerunnerRoleId'; label: string }[] = [
    { key: 'adminRoleId', label: 'Admin' },
    { key: 'fixerRoleId', label: 'Fixer' },
    { key: 'edgerunnerRoleId', label: 'Edgerunner' },
];

/** Admins only. Desktop: three columns, with the tabs at the top and the columns centred under them (see the layout). */
export function SettingsPage() {
    const me = useUser();
    const { data } = useSettings(me.isAdmin);
    if (!me.isAdmin) return <Say>admins only.</Say>;
    return (
        <PageFrame nav={<AdminTabs />}>
            {data ? (
                <div className="grid items-start gap-5 xl:grid-cols-3">
                    <ConfigForm view={data} isOwner={me.isOwner} />
                    <div className="flex flex-col gap-5">
                        <BotProfileCard />
                        <AddonsCard />
                        <GifsCard />
                        <QuinnCard />
                    </div>
                </div>
            ) : (
                <Loading>pulling records...</Loading>
            )}
        </PageFrame>
    );
}

/** Whether two configs hold the same values, whatever order their fields come in. */
function sameSettings(a: Settings, b: Settings) {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)] as (keyof Settings)[]);
    return [...keys].every((k) => JSON.stringify(a[k] ?? null) === JSON.stringify(b[k] ?? null));
}

/**
 * The config being edited. Saving sends all of it.
 * `changed` compares it with the saved config; `invalid` holds the fields the server would refuse.
 */
function useConfig(view: SettingsView) {
    const [form, setForm] = useState(view.settings);
    const set = (patch: Partial<Settings>) => setForm((f) => ({ ...f, ...patch }));
    const changed = !sameSettings(form, view.settings);
    useUnsavedChanges(changed);
    const check = settingsInput.safeParse(form);
    const invalid = new Set(check.success ? [] : check.error.issues.map((i) => String(i.path[0])));
    // The form becomes what was saved (the server can add to it, like the Fixer role), so it's no longer unsaved
    const save = useAction(
        () => api<SettingsView>('/api/settings', 'PUT', form),
        'config saved.',
        (saved) => setForm(saved.settings),
    );
    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (changed && !invalid.size) save.mutate();
    };
    return { form, set, save, submit, changed, invalid };
}

/**
 * Grey until something changes, dim red while a change is invalid (the field is marked red too),
 * then the usual colour once it can be saved.
 */
function SaveButton({ pending, changed, invalid, label = 'Save config', size, ...props }: ComponentProps<'button'> & { pending: boolean; changed: boolean; invalid: boolean; label?: string; size?: 'sm' }) {
    return (
        <Button
            type="submit"
            size={size}
            {...props}
            className="enter disabled:opacity-100 data-[state=clean]:bg-muted data-[state=clean]:text-muted-foreground data-[state=invalid]:bg-destructive/20 data-[state=invalid]:text-destructive"
            data-state={!changed ? 'clean' : invalid ? 'invalid' : 'ready'}
            title={!changed ? 'Nothing to save yet' : invalid ? 'Fix the fields marked in red first' : undefined}
            disabled={pending || !changed || invalid}
        >
            {pending ? 'Saving' : label}
        </Button>
    );
}

/** Two columns: the server, its gig forum and scheduling, then who does what and the runner roles. One save for all of it. */
function ConfigForm({ view, isOwner }: { view: SettingsView; isOwner: boolean }) {
    const { form, set, save, submit, changed, invalid } = useConfig(view);
    const [adding, setAdding] = useState('');

    // Forums and roles come with the saved server. Picking another one loads its own.
    const sameGuild = form.guildId === view.settings.guildId;
    const other = useQuery({
        queryKey: ['guild-options', form.guildId],
        queryFn: () => api<GuildOptions>(`/api/settings/guilds/${form.guildId}`),
        enabled: !!form.guildId && !sameGuild,
    });
    const options = sameGuild ? view.options : other.data;

    const roles = form.runnerRoles;
    const addRole = () => {
        const role = adding.trim();
        if (role && !roles.some((r) => r.toLowerCase() === role.toLowerCase())) set({ runnerRoles: [...roles, role] });
        setAdding('');
    };

    return (
        <form onSubmit={submit} className="space-y-5 xl:col-span-2">
            {/* Two columns that end level, split when the page loads (BalancedColumns) */}
            <BalancedColumns minWidth="48rem">
                <Card className="space-y-3">
                    <CardTitle>Server</CardTitle>
                    {view.guilds.length ? (
                        <Select
                            aria-label="Server"
                            value={form.guildId ?? ''}
                            disabled={!isOwner}
                            placeholder="Pick a server"
                            options={toOptions(view.guilds)}
                            onChange={(guildId) => set({ guildId: guildId || null, forumId: null, dmChannelId: null, icCategoryId: null, newsChannelId: null, adminRoleId: null, fixerRoleId: null, edgerunnerRoleId: null })}
                        />
                    ) : (
                        <Say>the bot isn't in any server yet.</Say>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs text-muted-foreground">{isOwner ? 'Changing this orphans existing gig posts.' : 'Only the bot owner can change this.'}</p>
                        <Button asChild variant="outline" size="sm">
                            <a href={view.inviteUrl} target="_blank" rel="noreferrer">
                                Invite the bot
                            </a>
                        </Button>
                    </div>
                </Card>

                {form.guildId && !options && <Loading>scanning server...</Loading>}

                {options && (
                    <Card className="space-y-3">
                        <CardTitle>Gig forum</CardTitle>
                        <Select aria-label="Gig forum" value={form.forumId ?? ''} placeholder="Pick a forum" options={toOptions(options.forums)} onChange={(forumId) => set({ forumId: forumId || null })} />
                        {!options.forums.length && <Say>no forums the bot can see. make one, or check the bot's permissions.</Say>}
                    </Card>
                )}

                {options && (
                    <Card className="space-y-3">
                        <CardTitle help="each chat between characters gets a private thread here, kept in step with the web. the bot posts as the characters through a webhook, and swaps what players type in a thread for a post as their character. it needs Manage Webhooks, Manage Messages and Create Private Threads (re-invite it with the link above), and the Message Content intent turned on in the developer portal.">
                            DM channel
                        </CardTitle>
                        <Select
                            aria-label="DM channel"
                            value={form.dmChannelId ?? ''}
                            placeholder="None: chats stay on the web"
                            options={[{ value: '', label: 'None: chats stay on the web' }, ...toOptions(options.textChannels ?? [])]}
                            onChange={(dmChannelId) => set({ dmChannelId: dmChannelId || null })}
                        />
                    </Card>
                )}

                {options && (
                    <Card className="space-y-3">
                        <CardTitle help="in this category's channels, their threads and forum posts, what players type is posted again as their character (name and picture) and theirs deleted. each channel and thread remembers its own character: /ic as picks it, and anyone with several is asked the first time. once a day the bot says who they are there, briefly. ((like this)) stays as the player. Edit message and Delete message in the message menu work on their posts. it needs Manage Webhooks and Manage Messages in the category.">
                            In-character category
                        </CardTitle>
                        <Select
                            aria-label="In-character category"
                            value={form.icCategoryId ?? ''}
                            placeholder="None"
                            options={[{ value: '', label: 'None' }, ...toOptions(options.categories ?? [])]}
                            onChange={(icCategoryId) => set({ icCategoryId: icCategoryId || null })}
                        />
                    </Card>
                )}

                <Card className="space-y-4">
                    <CardTitle>Gig scheduling</CardTitle>
                    <div>
                        <Label htmlFor="reminder-hours" help="a second one goes out 30 minutes before.">
                            Day-of reminder (hours before)
                        </Label>
                        <Input
                            id="reminder-hours"
                            type="number"
                            min={1}
                            max={72}
                            value={form.reminderHours}
                            aria-invalid={invalid.has('reminderHours') || undefined}
                            onChange={(e) => set({ reminderHours: Number(e.target.value) })}
                        />
                        {invalid.has('reminderHours') && <FieldError className="mt-1">Whole hours, 1 to 72.</FieldError>}
                    </div>
                    <div>
                        <Label htmlFor="confirm-hours" help="ends an hour before the session if that's sooner. one nudge with 12 hours left, then the slot goes to the reserves.">
                            Time to confirm (hours)
                        </Label>
                        <Input
                            id="confirm-hours"
                            type="number"
                            min={1}
                            max={168}
                            value={form.confirmHours}
                            aria-invalid={invalid.has('confirmHours') || undefined}
                            onChange={(e) => set({ confirmHours: Number(e.target.value) })}
                        />
                        {invalid.has('confirmHours') && <FieldError className="mt-1">Whole hours, 1 to 168.</FieldError>}
                    </div>
                    <div>
                        <Label
                            htmlFor="max-signups"
                            help={`across all of a player's runners, reserves included. 0 uses the server's default (${view.defaultMaxSignups ? view.defaultMaxSignups : 'no limit'}, set by MAX_SIGNUPS). admins adding someone can go over it.`}
                        >
                            Most live gigs per player
                        </Label>
                        <Input
                            id="max-signups"
                            type="number"
                            min={0}
                            max={50}
                            value={form.maxSignups}
                            aria-invalid={invalid.has('maxSignups') || undefined}
                            onChange={(e) => set({ maxSignups: Number(e.target.value) })}
                        />
                        {invalid.has('maxSignups') && <FieldError className="mt-1">Whole number, 0 to 50.</FieldError>}
                    </div>
                </Card>

                <Card className="space-y-4">
                    <CardTitle>News</CardTitle>
                    {options && (
                        <div>
                            <Label htmlFor="news-channel" help="stories are posted here as their tabloid, with a button to claim each coupon. the bot needs View Channel, Send Messages, Embed Links and Attach Files there.">
                                News channel
                            </Label>
                            <Select
                                id="news-channel"
                                value={form.newsChannelId ?? ''}
                                placeholder="None: stories stay on the web"
                                options={[{ value: '', label: 'None: stories stay on the web' }, ...toOptions(options.newsChannels ?? [])]}
                                onChange={(newsChannelId) => set({ newsChannelId: newsChannelId || null })}
                            />
                        </div>
                    )}
                    <div>
                        <Label htmlFor="breaking-hours" help="counted from when the story was published. it stays marked breaking on the tabloid. 0 keeps it there until it's unticked.">
                            Breaking news stays in the ticker (hours)
                        </Label>
                        <Input
                            id="breaking-hours"
                            type="number"
                            min={0}
                            max={720}
                            value={form.breakingHours}
                            aria-invalid={invalid.has('breakingHours') || undefined}
                            onChange={(e) => set({ breakingHours: Number(e.target.value) })}
                        />
                        {invalid.has('breakingHours') && <FieldError className="mt-1">Whole hours, 0 to 720.</FieldError>}
                    </div>
                </Card>
                {options && (
                    <Card className="space-y-4">
                        <CardTitle help="anyone with Manage Server counts as an admin too. @everyone works for edgerunners.">Roles</CardTitle>
                        {ROLES.map((r) => (
                            <div key={r.key}>
                                <Label htmlFor={r.key}>{r.label}</Label>
                                <Select
                                    id={r.key}
                                    value={form[r.key] ?? ''}
                                    options={[{ value: '', label: 'Nobody' }, ...toOptions(options.roles)]}
                                    onChange={(roleId) => set({ [r.key]: roleId || null })}
                                />
                            </div>
                        ))}
                    </Card>
                )}

                <Card className="space-y-3">
                    <CardTitle help="fixer can't be removed: it's what puts a runner on the Fixers tab.">Runner roles</CardTitle>
                    <div className="flex flex-wrap gap-1.5">
                        {roles.map((r) => (
                            <span key={r} className="cut inline-flex items-center gap-1 bg-muted py-1 pr-1 pl-2 font-display text-xs tracking-wider uppercase [--cut:5px]">
                                {r}
                                <button
                                    type="button"
                                    aria-label={`Remove ${r}`}
                                    disabled={r === FIXER_ROLE}
                                    onClick={() => set({ runnerRoles: roles.filter((x) => x !== r) })}
                                    className="-my-1 grid size-6 cursor-pointer place-items-center text-muted-foreground hover:text-destructive disabled:hidden pointer-coarse:size-8"
                                >
                                    <X className="size-3.5" aria-hidden />
                                </button>
                            </span>
                        ))}
                    </div>
                    <div className="flex gap-2">
                        <Input
                            value={adding}
                            onChange={(e) => setAdding(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    addRole();
                                }
                            }}
                            placeholder="Add a role"
                            aria-label="Add a role"
                            maxLength={30}
                        />
                        <Button type="button" variant="outline" disabled={!adding.trim()} onClick={addRole}>
                            Add
                        </Button>
                    </div>
                </Card>
            </BalancedColumns>

            <div className="flex justify-end">
                <SaveButton pending={save.isPending} changed={changed} invalid={invalid.size > 0} />
            </div>
        </form>
    );
}

const toOptions = (list: Option[]): SelectOption[] => list.map((o) => ({ value: o.id, label: o.name, color: o.color }));

/** Add-on books (the table's homebrew): on, they're in the compendium, quick reference and name boxes like any book. */
function AddonsCard() {
    const { data } = useAddons(ADDONS.length > 0);
    const queryClient = useQueryClient();
    const save = useAction(
        (enabled: string[]) => api<AddonsView>('/api/settings/addons', 'PUT', { enabled }),
        'add-ons saved.',
        (view) => queryClient.setQueryData(['settings', 'addons'], view),
    );
    const enabled = data?.enabled ?? [];
    return (
        <Card className="space-y-3">
            <CardTitle help="the table's own books. on, one shows everywhere the official books do: the compendium, the quick reference and the item boxes' suggestions. off, it's hidden from everyone. nothing anyone saved with its items changes.">Add-ons</CardTitle>
            {ADDONS.length ? (
                <div className="space-y-2">
                    {ADDONS.map((id) => (
                        <Toggle
                            key={id}
                            title={BOOKS[id].title}
                            hint={`shown as ${BOOKS[id].tag} in the quick reference and compendium.`}
                            on={enabled.includes(id)}
                            onChange={(on) => !save.isPending && save.mutate(on ? [...enabled, id] : enabled.filter((x) => x !== id))}
                        />
                    ))}
                </div>
            ) : (
                <p className="text-sm text-muted-foreground">No add-ons yet.</p>
            )}
        </Card>
    );
}

/** The GIPHY key for the chat's GIF keyboard. Saved after GIPHY accepts it; never shown again. */
function GifsCard() {
    const { data } = useQuery({ queryKey: ['settings-gifs'], queryFn: () => api<{ configured: boolean }>('/api/settings/gifs') });
    const [key, setKey] = useState('');
    const save = useAction((next: string | null) => api('/api/settings/gifs', 'PUT', { key: next }), (r) => ((r as { configured: boolean }).configured ? 'GIPHY key saved.' : 'GIPHY key removed.'), () => setKey(''));
    useUnsavedChanges(!!key.trim());
    return (
        <Card className="space-y-3">
            <CardTitle help="players turn GIFs on for themselves on the Me page. get a key at developers.giphy.com (create an app, API). searches go through the board, so the key stays on the server.">GIFs</CardTitle>
            <p className="text-sm">{data?.configured ? 'GIPHY key set: the GIF keyboard works.' : 'No GIPHY key: the GIF keyboard is off.'}</p>
            <form
                className="flex gap-2"
                onSubmit={(e) => {
                    e.preventDefault();
                    if (key.trim()) save.mutate(key.trim());
                }}
            >
                <Input type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} placeholder={data?.configured ? 'New key' : 'GIPHY API key'} aria-label="GIPHY API key" maxLength={100} />
                <Button type="submit" size="sm" disabled={!key.trim() || save.isPending}>
                    Save
                </Button>
            </form>
            {data?.configured && <ConfirmButton size="sm" label="Remove key" title="Remove the GIPHY key?" description="The GIF keyboard goes off for everyone. GIFs already sent stay." onConfirm={() => save.mutate(null)} />}
        </Card>
    );
}

/** Roll with Quinn: the Dox Box campaign its rolls go under, checked with Dox Box first. Hidden until the board has its Dox Box secret. */
function QuinnCard() {
    const { data } = useQuery({ queryKey: ['settings-quinn'], queryFn: () => api<QuinnSettingsView>('/api/settings/quinn') });
    const [id, setId] = useState('');
    const save = useAction((campaignId: string | null) => api<QuinnSettingsView>('/api/settings/quinn', 'PUT', { campaignId }), (r) => (r.campaign ? `linked to ${r.campaign.name}.` : 'campaign cleared.'), () => setId(''));
    useUnsavedChanges(!!id.trim());
    if (!data?.available) return null;
    const c = data.campaign;
    return (
        <Card className="space-y-3">
            <CardTitle help="players switch Roll with Quinn on for themselves on the Me page. Quinn files their rolls under this Dox Box campaign and posts them to its channels with notifications on, for players who are in it. the ID is in the campaign's address in the Dox Box Portal.">
                Roll with Quinn
            </CardTitle>
            <p className="text-sm">
                {!data.campaignId ? 'No campaign: rolls are made but not posted.' : c ? `${c.name}: rolls post to ${c.channels} channel${c.channels === 1 ? '' : 's'}.` : "Campaign set. Dox Box can't say which right now."}
            </p>
            <form
                className="flex gap-2"
                onSubmit={(e) => {
                    e.preventDefault();
                    if (id.trim()) save.mutate(id.trim());
                }}
            >
                <Input value={id} onChange={(e) => setId(e.target.value)} placeholder={data.campaignId ? 'Another campaign ID' : 'Dox Box campaign ID'} aria-label="Dox Box campaign ID" maxLength={36} />
                <Button type="submit" size="sm" disabled={!id.trim() || save.isPending}>
                    Save
                </Button>
            </form>
            {data.campaignId && <ConfirmButton size="sm" label="Clear campaign" title="Clear the Dox Box campaign?" description="Rolls with Quinn are still made, but no longer posted to Discord." onConfirm={() => save.mutate(null)} />}
        </Card>
    );
}

/** The bot's Discord banner (a library picture, framed) and About me. Saved straight to Discord. */
function BotProfileCard() {
    const { data: profile } = useQuery({ queryKey: ['bot-profile'], queryFn: () => api<BotProfile>('/api/settings/bot-profile') });
    const library = useLibrary().data;
    const [about, setAbout] = useState<string | null>(null);
    const [bannerImageId, setBannerImageId] = useState<string | null>(null);
    const save = useAction(() => api('/api/settings/bot-profile', 'PUT', { about: about ?? profile?.about ?? '', bannerImageId }), 'bot profile updated.', () => setBannerImageId(null));

    // About me can't be over the limit: the field stops at 400.
    const changed = !!profile && (bannerImageId !== null || (about !== null && about !== profile.about));
    useUnsavedChanges(changed);
    const pictures = library ? [...library.pool, ...library.regions.flatMap((r) => r.images)] : [];

    return (
        <Card className="space-y-4">
            <CardTitle>Bot profile</CardTitle>
            <div>
                <Label>Banner</Label>
                {profile?.bannerUrl && !bannerImageId && <img src={profile.bannerUrl} alt="" loading="lazy" decoding="async" className="mb-2 aspect-[5/2] w-full object-cover" />}
                {/* Drawn as the server will: the plain picture cut to the banner's shape, then the frame */}
                {bannerImageId && (
                    <div className="relative mb-2 aspect-[5/2]">
                        <img src={plainImageUrl(bannerImageId)} alt="" decoding="async" className="size-full object-cover" />
                        <img src={BANNER_FRAME} alt="" className="absolute inset-0 size-full" />
                    </div>
                )}
                <div className="grid max-h-56 grid-cols-4 gap-1.5 overflow-y-auto sm:grid-cols-6 xl:grid-cols-4">
                    {pictures.map((id, i) => (
                        <button
                            key={id}
                            type="button"
                            aria-label={`Picture ${i + 1}`}
                            aria-pressed={bannerImageId === id}
                            onClick={() => setBannerImageId(id)}
                            className={cn('cursor-pointer outline-2 outline-offset-1', bannerImageId === id ? 'outline-primary' : 'outline-transparent')}
                        >
                            <img src={thumbUrl(id)} alt="" loading="lazy" className="aspect-video w-full object-cover" />
                        </button>
                    ))}
                </div>
            </div>
            <div>
                <Label htmlFor="about">About me</Label>
                <Input id="about" value={about ?? profile?.about ?? ''} onChange={(e) => setAbout(e.target.value)} maxLength={400} />
            </div>
            <div className="flex justify-end">
                <SaveButton type="button" size="sm" label="Update bot profile" pending={save.isPending} changed={changed} invalid={false} onClick={() => save.mutate()} />
            </div>
        </Card>
    );
}
