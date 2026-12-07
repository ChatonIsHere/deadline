// Links to records. Every gig, runner and crew is keyed by a UUID, which works in any URL. The
// links people see are readable: gigs are the first part of their UUID and their name
// (/gigs/3f2a9c1b-overzealous-squanch), runners and crews their handle or name (/runners/vex,
// /crews/static-wolves). Handles and crew names are one of a kind, so those links are too.

/** What a handle or name's link has to look like: has a letter, 1 to 40 long. */
export const SLUG = /^(?=.*[a-z])[a-z0-9_-]{1,40}$/;

/**
 * A runner's handle: their fixed link and @name. Lowercase letters, numbers, _ and -, 2 to 24 long,
 * with a letter in it. Set once (see Runner.slug); the name shown is their alias.
 */
export const HANDLE = /^(?=.*[a-z])[a-z0-9_-]{2,24}$/;
export const HANDLE_RULES = 'lowercase letters, numbers, _ and -, 2 to 24 long, with a letter in it';

/** Words the routes already use (/runners/new, /api/runners/mine, /api/crews/invites). */
export const RESERVED_SLUGS = ['new', 'mine', 'invites', 'edit'];
export const isFreeSlugWord = (slug: string) => SLUG.test(slug) && !RESERVED_SLUGS.includes(slug);

/** A name as it appears in links: "Static Wolves!" becomes "static-wolves". */
export function toSlug(name: string): string {
    return name
        .toLowerCase()
        .normalize('NFKD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9_-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 40);
}

export const isUuid = (ref: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(ref);

/** A gig's link: "3f2a9c1b-overzealous-squanch". The deadline:// bar shows it in capitals. */
export const gigRef = (gig: { id: string; name: string }) => [gig.id.slice(0, 8), toSlug(gig.name)].filter(Boolean).join('-');

/** The UUID start in a gig link ("3f2a9c1b" from "3f2a9c1b-overzealous-squanch"), or null if it isn't one. */
export const gigRefPrefix = (ref: string) => /^([0-9a-f]{8})(?:-|$)/i.exec(ref)?.[1].toLowerCase() ?? null;

/** A news article's link, like a gig's: "9c1e0b7a-cyberpsycho-on-the-loose". Matched on the UUID start (gigRefPrefix). */
export const newsRef = (article: { id: string; headline: string }) => gigRef({ id: article.id, name: article.headline });

/** A runner as bank records and pickers name them: their handle, which never changes ("@vex"). */
export const atHandle = (r: { slug: string }) => `@${r.slug}`;
