import { canCreateCrew } from '@shared/permissions';
import type { Me, RunnerBankView, RunnerCard, RunnerView } from '@shared/schemas';
import type { ReactNode } from 'react';

/** What a step knows about who's taking the tour. */
export interface TourContext {
    me: Me;
    runners: RunnerCard[];
    /** The runner it shows them: the one they just made, or their first */
    runner: RunnerCard | null;
    /** In first-time setup: only the runner form's steps show */
    setup: boolean;
    /** That runner's private side (what's tracked), once loaded */
    view: RunnerView | null;
    /** Their banking, once loaded */
    bank: RunnerBankView | null;
}

export interface TourStep {
    /** Kept on the server as where they are: lowercase, numbers and - */
    id: string;
    /** The part of the page it highlights (data-tour="..."). None: a card in the middle. */
    anchor?: string | ((ctx: TourContext) => string);
    /** The page it's on: the tour goes there first */
    route?: (ctx: TourContext) => string | null;
    title: (ctx: TourContext) => ReactNode;
    body: (ctx: TourContext) => ReactNode;
    /** They can use what's highlighted (type in it, pick from it). Otherwise it's only to look at. */
    interactive?: boolean | ((ctx: TourContext) => boolean);
    /** Waits for them to make a runner, in place of a Next button */
    waitsForRunner?: boolean;
    /** Not for them right now (no runner to show, one already made) */
    skip?: (ctx: TourContext) => boolean;
    /** Shows during first-time setup too, on the runner form */
    setup?: boolean;
    /** The Next button's words */
    next?: string | ((ctx: TourContext) => string | undefined);
    /** A second way on, to another step */
    jump?: { label: string; to: string };
}

const name = (ctx: TourContext) => ctx.runner?.handle ?? 'your runner';
const profile = (ctx: TourContext) => (ctx.runner ? `/runners/${ctx.runner.slug}` : null);
const lifestyle = (ctx: TourContext) => (ctx.runner ? `/runners/${ctx.runner.slug}/downtime` : null);
const banking = (ctx: TourContext) => (ctx.runner ? `/runners/${ctx.runner.slug}/bank` : null);
const humanityOn = (ctx: TourContext) => ctx.view?.humanity?.current != null && ctx.view.humanity.max != null;
const ipOn = (ctx: TourContext) => ctx.view?.ip?.current != null && ctx.view.ip.earned != null;
/** Opted in to banking: any account, open or closed */
const banks = (ctx: TourContext) => !!ctx.bank?.accounts.length;
const noRunner = (ctx: TourContext) => !ctx.runner;
/** The runner form's steps: while they make their first, or are making one in the tour */
const making = (ctx: TourContext) => ctx.runners.length > 0 && !ctx.setup;

/**
 * The walkthrough, in order. Steps that don't apply are passed over. Words follow the board's
 * own: short, lower case, what it does for them. Then their own
 * pages: what's tracked (each off until they turn it on, which they can do right there, or pass)
 * and what a finished gig does by itself. Then the rest of the board: gigs, crews and messages.
 * A part added later goes out to those who'd finished (src/shared/tour.ts).
 */
export const STEPS: TourStep[] = [
    {
        id: 'welcome',
        title: () => 'Welcome to DEADLINE',
        body: (ctx) => (
            <>
                <p>the board for the table's Night City: gigs to sign up for, runners and fixers, crews, news and messages.</p>
                <p>{ctx.runners.length ? 'a quick look around, then your runner’s pages and what keeps them up to date.' : 'a quick look around, then making your first runner.'} nothing changes unless you change it.</p>
            </>
        ),
        next: 'Start',
    },
    {
        id: 'channels',
        anchor: 'channels',
        title: () => 'The channels',
        body: () => (
            <>
                <p>
                    <b className="text-foreground">gigs</b> is the job board: sign up, and confirm session times. <b className="text-foreground">runners</b> and <b className="text-foreground">fixers</b> are everyone on file. <b className="text-foreground">crews</b> are teams with a shared HQ and money.
                </p>
                <p>
                    <b className="text-foreground">news</b> is what’s happening in the city, and <b className="text-foreground">messages</b> are chats as your characters (they reach Discord too).
                </p>
                <p>
                    <b className="text-foreground">00 navigation</b> is your own grid of shortcuts: pin anything from Ctrl+K. On a phone, swipe this bar up for it.
                </p>
            </>
        ),
    },
    {
        id: 'runner-start',
        title: () => 'First, your runner',
        body: (ctx) => (
            <>
                <p>every job needs a face. the walkthrough takes you through the form, a box at a time.</p>
                {ctx.me.isAdmin && <p>only running the game? you can leave this for now.</p>}
            </>
        ),
        skip: making,
        next: 'Make one',
        jump: { label: 'Not now', to: 'gigs' },
    },
    {
        id: 'runner-alias',
        anchor: 'runner-alias',
        route: () => '/runners/new',
        title: () => 'Their alias',
        body: () => <p>the name everyone sees: on their profile, in chats and lists. one of a kind, and you can change it any time.</p>,
        interactive: true,
        skip: making,
        setup: true,
    },
    {
        id: 'runner-handle',
        anchor: 'runner-handle',
        route: () => '/runners/new',
        title: () => 'Their handle',
        body: () => (
            <>
                <p>
                    their link and @name: <span className="text-foreground">deadline/runners/handle</span>, and how people find them in pickers. it fills in from the alias.
                </p>
                <p className="text-foreground">it’s set once, so pick one you’ll keep.</p>
            </>
        ),
        interactive: true,
        skip: making,
        setup: true,
    },
    {
        id: 'runner-roles',
        anchor: 'runner-roles',
        route: () => '/runners/new',
        title: () => 'Roles and ranks',
        body: () => <p>their main role, and any others, each with its rank. the main one shows as their profession. some features follow roles, like a Tech’s workshop in a crew HQ.</p>,
        interactive: true,
        skip: making,
        setup: true,
    },
    {
        id: 'runner-picture',
        anchor: 'runner-picture',
        route: () => '/runners/new',
        title: () => 'A picture (or later)',
        body: () => <p>a square picture shows on gigs, crews and their profile; the gallery holds more, any shape. this, the tagline and the bio can all wait: they’re on Edit public profile.</p>,
        interactive: true,
        skip: making,
        setup: true,
    },
    {
        id: 'runner-living',
        anchor: 'runner-living',
        route: () => '/runners/new',
        title: () => 'Where they start out',
        body: () => <p>where they live sets their downtime: DT each month and after every gig, and the rent. a cube hotel room is free for the first month. it can change later, on their Lifestyle page.</p>,
        interactive: true,
        skip: making,
        setup: true,
    },
    {
        id: 'runner-create',
        anchor: 'runner-create',
        route: () => '/runners/new',
        title: () => 'On file',
        body: () => <p>an alias, a handle and a role are all it needs. the rest can wait.</p>,
        interactive: true,
        waitsForRunner: true,
        skip: making,
        setup: true,
    },
    {
        id: 'profile',
        anchor: 'profile-header',
        route: profile,
        title: (ctx) => `${name(ctx)}’s profile`,
        body: (ctx) => <p>what everyone sees: their alias, @{ctx.runner?.slug ?? 'handle'}, roles and who plays them. other players can message them or share them into a chat from here.</p>,
        skip: noRunner,
    },
    {
        id: 'profile-gigs',
        anchor: 'profile-gigs',
        route: profile,
        title: () => 'Gigs run',
        body: (ctx) => <p>fills itself in: when a GM finishes a gig {name(ctx)} was on, it lands here. there’s nothing to keep up by hand.</p>,
        skip: noRunner,
    },
    {
        id: 'runner-tabs',
        anchor: 'runner-tabs',
        route: profile,
        title: () => 'Their own pages',
        body: (ctx) => (
            <>
                <p>
                    only you and the GMs see these: <b className="text-foreground">lifestyle</b> and <b className="text-foreground">banking</b>, next. <b className="text-foreground">edit public profile</b> changes the alias, picture and bio.
                </p>
            </>
        ),
        skip: noRunner,
    },
    {
        id: 'lifestyle-downtime',
        anchor: 'lifestyle-downtime',
        route: lifestyle,
        title: () => 'Downtime',
        body: (ctx) => {
            const t = ctx.view?.downtime?.totals;
            return (
                <>
                    <p>DT is their time between gigs: spend it here on what they get up to. it starts over each month.</p>
                    <p>
                        {t && (t.dtMonth || t.dtGig) ? (
                            <>
                                where {name(ctx)} lives gives <span className="text-foreground">{t.dtMonth} DT</span> at the start of each month and <span className="text-foreground">{t.dtGig}</span> after every gig, by itself.
                            </>
                        ) : (
                            <>where {name(ctx)} lives sets their DT each month and after every gig, by itself.</>
                        )}{' '}
                        it’s always on: where they live is under Living, further down.
                    </p>
                </>
            );
        },
        skip: noRunner,
    },
    {
        id: 'lifestyle-humanity',
        anchor: 'lifestyle-humanity',
        route: lifestyle,
        title: () => 'Humanity',
        body: (ctx) =>
            humanityOn(ctx) ? (
                <p>it’s on. chrome going in and therapy are recorded here, and where {name(ctx)} lives changes it a little each month for you to apply.</p>
            ) : (
                <>
                    <p>keeps {name(ctx)}’s Humanity and EMP as chrome takes its toll, and where they live changes it a little each month.</p>
                    <p>to use it, fill this in from their sheet and press Start tracking. not for you? leave it off: it can go on here any time.</p>
                </>
            ),
        interactive: true,
        next: (ctx) => (humanityOn(ctx) ? undefined : 'Not now'),
        skip: noRunner,
    },
    {
        id: 'lifestyle-ip',
        anchor: 'lifestyle-ip',
        route: lifestyle,
        title: () => 'Improvement Points',
        body: (ctx) =>
            ipOn(ctx) ? (
                <p>it’s on. each finished gig adds its IP here by itself; spend it here as you do on your sheet.</p>
            ) : (
                <>
                    <p>once it’s on, each finished gig adds {name(ctx)}’s IP by itself, and you spend it here as on the sheet.</p>
                    <p>to use it, put in the IP they have now. not for you? leave it off: it can go on here any time.</p>
                </>
            ),
        interactive: true,
        next: (ctx) => (ipOn(ctx) ? undefined : 'Not now'),
        skip: noRunner,
    },
    {
        id: 'banking',
        anchor: (ctx) => (banks(ctx) ? 'bank-manage' : 'bank-optin'),
        route: banking,
        title: () => 'Banking',
        body: (ctx) =>
            banks(ctx) ? (
                <>
                    <p>{name(ctx)} banks: gig pay goes into their primary account, and rent and lifestyle come out at each month start.</p>
                    <p>
                        <b className="text-foreground">gig pay split</b> sends some of it elsewhere first (savings, a crew, a rent share). nothing’s split until you set one.
                    </p>
                </>
            ) : (
                <>
                    <p>optional too. opted in, the board keeps {name(ctx)}’s eddies: gig pay goes straight in, rent and lifestyle come out each month, and money moves between runners and crews.</p>
                    <p>to opt in, open their first account with what they have now. not for you? the eddies stay on your sheet. once in, only an admin can take them out again.</p>
                </>
            ),
        interactive: (ctx) => !banks(ctx),
        next: (ctx) => (banks(ctx) ? undefined : 'Not now'),
        skip: noRunner,
    },
    {
        id: 'after-gig',
        anchor: 'after-gig',
        route: lifestyle,
        title: () => 'After each gig',
        body: (ctx) => (
            <>
                <p>when a GM finishes a gig {name(ctx)} was on, all of this happens by itself. there’s nothing to fill in afterwards.</p>
                <p>this card stays on their Lifestyle page, and follows what you turn on or off.</p>
            </>
        ),
        skip: noRunner,
    },
    {
        id: 'gigs',
        anchor: 'gig',
        route: () => '/gigs',
        title: () => 'Gigs',
        body: (ctx) => (
            <>
                <p>
                    the job board. open a gig to sign up with a runner (or sign up on its Discord post); a full one puts you on the reserves. <b className="text-foreground">signed up</b> keeps the ones you’re on.
                </p>
                <p>when a GM sets the session time, everyone on it is asked to confirm. once it’s run and finished, {ctx.runner ? `${name(ctx)}’s` : 'your runner’s'} pay, DT and IP come in by themselves.</p>
            </>
        ),
    },
    {
        id: 'crews',
        anchor: 'crew',
        route: () => '/crews',
        title: () => 'Crews',
        body: (ctx) => {
            const crews = ctx.view?.crews ?? [];
            return (
                <>
                    <p>teams of runners, with a shared HQ (rooms that give them things, and IP from gigs together), shared money and their own chat.</p>
                    {crews.length ? (
                        <p>
                            {name(ctx)} is in <span className="text-foreground">{crews.map((c) => c.name).join(', ')}</span>, framed in yellow: its page has the lot.
                        </p>
                    ) : (
                        <p>a crew’s founders invite runners in: you’ll get it to join or decline. {canCreateCrew(ctx.me) && 'or register your own, with the + in the corner.'}</p>
                    )}
                </>
            );
        },
    },
    {
        id: 'messages',
        anchor: 'chats',
        route: () => '/messages',
        title: () => 'Messages',
        body: () => (
            <>
                <p>chats as your characters: one to one, groups, each crew’s and each gig’s. they reach Discord too, so you can answer there.</p>
                <p>
                    type <span className="text-foreground">@handle</span> to mention a runner. runners who bank can send money right in a chat.
                </p>
            </>
        ),
    },
    {
        id: 'done',
        anchor: 'prompt-bar',
        title: () => 'That’s the basics',
        body: () => (
            <>
                <p>
                    every <span className="text-accent">?</span> explains the thing beside it, and the Reference page has the rules the board follows.
                </p>
                <p>
                    this bar (or <span className="text-foreground">Ctrl+K</span>) jumps anywhere: a runner, a gig, a page. your name opens your settings, and you can take the walkthrough again from either.
                </p>
            </>
        ),
    },
];
