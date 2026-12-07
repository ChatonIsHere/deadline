import type { Me, RunnerCard } from '@shared/schemas';
import type { ReactNode } from 'react';

/** What a step knows about who's taking the tour. */
export interface TourContext {
    me: Me;
    runners: RunnerCard[];
    /** The runner it shows them: the one they just made, or their first */
    runner: RunnerCard | null;
    /** In first-time setup: only the runner form's steps show */
    setup: boolean;
}

export interface TourStep {
    /** Kept on the server as where they are: lowercase, numbers and - */
    id: string;
    /** The part of the page it highlights (data-tour="..."). None: a card in the middle. */
    anchor?: string;
    /** The page it's on: the tour goes there first */
    route?: (ctx: TourContext) => string | null;
    title: (ctx: TourContext) => ReactNode;
    body: (ctx: TourContext) => ReactNode;
    /** They can use what's highlighted (type in it, pick from it). Otherwise it's only to look at. */
    interactive?: boolean;
    /** Waits for them to make a runner, in place of a Next button */
    waitsForRunner?: boolean;
    /** Not for them right now (no runner to show, one already made) */
    skip?: (ctx: TourContext) => boolean;
    /** Shows during first-time setup too, on the runner form */
    setup?: boolean;
    /** The Next button's words */
    next?: string;
    /** A second way on, to another step */
    jump?: { label: string; to: string };
}

const name = (ctx: TourContext) => ctx.runner?.handle ?? 'your runner';
const profile = (ctx: TourContext) => (ctx.runner ? `/runners/${ctx.runner.slug}` : null);
/** The runner form's steps: while they make their first, or are making one in the tour */
const making = (ctx: TourContext) => ctx.runners.length > 0 && !ctx.setup;

/**
 * The walkthrough, in order. Steps that don't apply are passed over. Words follow the board's
 * own: short, lower case, what it does for them. Later parts (Lifestyle, Banking, gigs, crews)
 * go after the profile.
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
        jump: { label: 'Not now', to: 'done' },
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
        skip: (ctx) => !ctx.runner,
    },
    {
        id: 'profile-gigs',
        anchor: 'profile-gigs',
        route: profile,
        title: () => 'Gigs run',
        body: (ctx) => <p>fills itself in: when a GM finishes a gig {name(ctx)} was on, it lands here. there’s nothing to keep up by hand.</p>,
        skip: (ctx) => !ctx.runner,
    },
    {
        id: 'runner-tabs',
        anchor: 'runner-tabs',
        route: profile,
        title: () => 'Their own pages',
        body: (ctx) => (
            <>
                <p>
                    only you and the GMs see these. <b className="text-foreground">lifestyle</b> keeps their downtime (from where they live), humanity and IP; <b className="text-foreground">banking</b> holds their money. humanity, IP and banking start off: turn on the ones you’ll use.
                </p>
                <p>once they’re on, a finished gig pays {name(ctx)} and adds their DT and IP by itself. <b className="text-foreground">edit public profile</b> changes the alias, picture and bio.</p>
            </>
        ),
        skip: (ctx) => !ctx.runner,
    },
    {
        id: 'done',
        title: () => 'That’s the basics',
        body: () => (
            <>
                <p>
                    every <span className="text-accent">?</span> explains the thing beside it, and the Reference page has the rules the board follows.
                </p>
                <p>take the walkthrough again any time from your settings (press your name in the prompt bar), or find it with Ctrl+K.</p>
            </>
        ),
    },
];
