import { type ChatSticker, emojiUrl, stickerUrl } from '@shared/chat-text';
import { cardPath, type ChatCardRef, type ChatMoneyView, type ChatNoticeView, type ChatRunner, type ChatTransferView, type LoanView, type NoticeTone } from '@shared/schemas';
import { Button } from '@/components/ui/button';
import { ConfirmButton, Eb, Money } from '@/components/common';
import { Fragment, type ReactNode, useMemo } from 'react';
import { Link } from 'react-router';
import { SquareCrop, squareCut } from '@/components/picture';
import { api, useAction, useChatCard, useRunnerLoans, useRunners, useUser } from '@/lib/api';
import { cn } from '@/lib/utils';

// A chat message's words on the web: Discord's custom emoji as pictures, mentions of characters
// as links to them, links clickable, and cards under it for links to runners, fixers, crews and
// gigs. See shared/chat-text.ts for how they're stored.

const TOKEN_RE = /<(a?):(\w{2,32}):(\d{15,25})>|<@r:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})>|(https?:\/\/[^\s<>]+)/gi;
/** A board page that gets a card */
const CARD_PATH_RE = /^\/(runners|fixers|crews|gigs)\/[\w%-]+$/;
/** Emoji alone (up to this many) show big, as on Discord */
const JUMBO_MAX = 27;
const UNICODE_EMOJI_RE = /\p{Extended_Pictographic}(\p{Emoji_Modifier}|\u{FE0F}|\u{200D}\p{Extended_Pictographic})*/gu;

export const profilePath = (r: Pick<ChatRunner, 'isNpc' | 'slug' | 'fixerSlug'>) => (r.isNpc ? `/fixers/${r.fixerSlug ?? r.slug}` : `/runners/${r.slug}`);

/** A link's path on this board, or null for anywhere else. */
function boardPath(url: string): string | null {
    try {
        const u = new URL(url);
        return u.origin === window.location.origin ? `${u.pathname}${u.search}${u.hash}` : null;
    } catch {
        return null;
    }
}

/** Mentioned characters: the chat's own, or anyone's from the runner list. */
function useMentioned(members: ChatRunner[]) {
    const { data: runners } = useRunners();
    return useMemo(() => {
        const map = new Map<string, { handle: string; path: string }>();
        for (const r of runners ?? []) map.set(r.id, { handle: r.handle, path: `/runners/${r.slug}` });
        for (const m of members) map.set(m.id, { handle: m.handle, path: profilePath(m) });
        return map;
    }, [members, runners]);
}

/** Handles for decodeText, from the chat and the runner list. */
export function useHandleOf(members: ChatRunner[]) {
    const mentioned = useMentioned(members);
    return (id: string) => mentioned.get(id)?.handle;
}

export function MessageBody({ body, members, after }: { body: string; members: ChatRunner[]; after?: ReactNode }) {
    const mentioned = useMentioned(members);
    const jumbo = useMemo(() => {
        const customs = body.match(/<a?:\w{2,32}:\d{15,25}>/g)?.length ?? 0;
        const rest = body.replace(/<a?:\w{2,32}:\d{15,25}>/g, '');
        const unicode = rest.match(UNICODE_EMOJI_RE)?.length ?? 0;
        return customs + unicode > 0 && customs + unicode <= JUMBO_MAX && !rest.replace(UNICODE_EMOJI_RE, '').trim();
    }, [body]);

    const parts: ReactNode[] = [];
    const cards: string[] = [];
    let at = 0;
    for (const m of body.matchAll(TOKEN_RE)) {
        const index = m.index ?? 0;
        if (index > at) parts.push(body.slice(at, index));
        const [whole, animated, name, emojiId, runnerId, url] = m;
        let end = index + whole.length;
        if (emojiId) {
            parts.push(
                <img
                    key={index}
                    src={emojiUrl({ id: emojiId, animated: !!animated }, jumbo ? 96 : 48)}
                    loading="lazy"
                    decoding="async"
                    alt={`:${name}:`}
                    title={`:${name}:`}
                    className={cn('inline-block object-contain align-bottom', jumbo ? 'size-12' : 'size-[1.375em]')}
                />,
            );
        } else if (runnerId) {
            const who = mentioned.get(runnerId.toLowerCase());
            parts.push(
                who ? (
                    <Link key={index} to={who.path} className="bg-accent/15 px-0.5 text-accent hover:underline">
                        @{who.handle}
                    </Link>
                ) : (
                    <span key={index} className="bg-muted px-0.5 text-muted-foreground">
                        @someone
                    </span>
                ),
            );
        } else if (url) {
            // Full stops and brackets after a link are the sentence's
            const trimmed = url.replace(/[.,!?;:)\]'"]+$/, '');
            end = index + trimmed.length;
            const path = boardPath(trimmed);
            if (path && CARD_PATH_RE.test(path) && cards.length < 3 && !cards.includes(path)) cards.push(path);
            parts.push(
                path ? (
                    <Link key={index} to={path} className="text-accent underline-offset-2 hover:underline">
                        {trimmed}
                    </Link>
                ) : (
                    <a key={index} href={trimmed} target="_blank" rel="noreferrer" className="text-accent underline-offset-2 hover:underline">
                        {trimmed}
                    </a>
                ),
            );
        }
        at = end;
    }
    if (at < body.length) parts.push(body.slice(at));

    return (
        <>
            {body && (
                <p className={cn('break-words whitespace-pre-wrap', jumbo ? 'text-4xl leading-tight' : 'text-sm')}>
                    {parts.map((p, i) => (
                        <Fragment key={i}>{p}</Fragment>
                    ))}
                    {after}
                </p>
            )}
            {cards.length > 0 && (
                <div className="mt-1 flex flex-col gap-1.5">
                    {cards.map((path) => (
                        <LinkCard key={path} path={path} />
                    ))}
                </div>
            )}
        </>
    );
}

/** What a link to a runner, fixer, crew or gig shows: its picture, name and a line or two. */
export function LinkCard({ path, fallback = null }: { path: string; /** What shows when there's no card */ fallback?: ReactNode }) {
    const { data: card } = useChatCard(path);
    if (!card) return fallback;
    return (
        <Link to={card.path} className="cut-frame flex max-w-md gap-3 p-2.5 [--cut:8px] hover:[--frame:var(--color-primary)]">
            {card.image &&
                // Gigs' and stories' pictures are wide
                (/^\/(gigs|news)\//.test(card.path) ? <SquareCrop src={card.image} className="size-14" /> : <img src={card.image} alt="" loading="lazy" className={cn(squareCut, 'size-14 shrink-0 object-cover')} />)}
            <span className="min-w-0">
                <span className="block truncate font-display text-primary">{card.title}</span>
                {card.description && <span className="line-clamp-3 text-xs whitespace-pre-line text-muted-foreground">{card.description}</span>}
            </span>
        </Link>
    );
}

/** A message's stickers. Lottie ones (Discord's own animated set) can't be drawn here, so they show by name. */
export function Stickers({ stickers }: { stickers: ChatSticker[] }) {
    if (!stickers.length) return null;
    return (
        <div className="mt-1 flex flex-wrap gap-2">
            {stickers.map((s) => {
                const url = stickerUrl(s);
                return url ? (
                    <img key={s.id} src={url} alt={s.name} title={s.name} loading="lazy" className="size-40 object-contain" />
                ) : (
                    <span key={s.id} className="cut bg-muted px-2 py-1 text-xs text-muted-foreground [--cut:4px]">
                        🏷️ {s.name}
                    </span>
                );
            })}
        </div>
    );
}

const CARD_KIND: Record<ChatCardRef['kind'], string> = { gig: 'GIG', runner: 'RUNNER', fixer: 'FIXER', news: 'NIGHT CITY TODAY' };

/** Gigs, runners and fixers attached to a message (or shared with /gig, /runner and /fixer in Discord), as they are now. */
export function AttachedCards({ cards }: { cards: ChatCardRef[] }) {
    if (!cards.length) return null;
    return (
        <div className="mt-1 flex flex-col gap-2">
            {cards.map((c) => (
                <AttachedCard key={`${c.kind}:${c.id}`} card={c} />
            ))}
        </div>
    );
}

function AttachedCard({ card: ref }: { card: ChatCardRef }) {
    const { data: card, isPending } = useChatCard(cardPath(ref));
    if (isPending) return <div className="cut-frame h-24 max-w-md motion-safe:animate-pulse [--cut:10px]" />;
    if (!card) return <p className="text-xs text-muted-foreground italic">that {ref.kind} isn't on the board any more.</p>;
    const wide = (ref.kind === 'gig' || ref.kind === 'news') && card.image;
    return (
        <Link
            to={card.path}
            className={cn('cut-frame flex max-w-md gap-3 p-3 [--cut:10px] hover:[--frame:var(--color-primary)]', ref.kind === 'fixer' ? '[--frame:var(--color-accent)]' : '', wide && 'flex-col')}
        >
            {card.image && <img src={card.image} alt="" loading="lazy" className={cn('shrink-0 object-cover', ref.kind === 'gig' ? 'aspect-video w-full' : ref.kind === 'news' ? 'cut aspect-[1.91] w-full [--cut:6px]' : cn(squareCut, 'size-20'))} />}
            <span className="min-w-0">
                <span className="block text-2xs tracking-widest text-muted-foreground">// {CARD_KIND[ref.kind]}</span>
                <span className="block truncate font-display text-lg text-primary">{card.title}</span>
                {card.description && <span className="line-clamp-4 text-xs whitespace-pre-line text-muted-foreground">{card.description}</span>}
            </span>
        </Link>
    );
}

/** Money sent in a message: how much, to whom, and what for. Which accounts it moved between stays on the bank pages. */
export function TransferCard({ transfer: t, members }: { transfer: ChatTransferView; /** The chat's characters: whoever got it can count it towards a loan to the sender */ members?: ChatRunner[] }) {
    const me = useUser();
    const received = !!members?.some((r) => r.id === t.to.id && r.ownerId === me.id);
    return (
        <div className="cut-frame my-2 max-w-md space-y-2 px-4 py-3 [--cut:10px] [--frame:var(--color-primary)]">
            <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-lg">💸</span>
                <Money amount={t.amount} className="text-xl" />
                <span className="text-sm text-muted-foreground">to {t.to.handle}</span>
            </p>
            {t.note && <p className="text-sm break-words">{t.note}</p>}
            {t.loanId && <p className="text-xs text-muted-foreground">counted as a payment on what they owe {t.to.handle}</p>}
            {received && !t.loanId && t.deposited && <TowardsLoan transfer={t} />}
        </div>
    );
}

/** Money from someone who owes the recipient (a loan from an account they hold, or a payment plan): a button to count it as a payment. */
function TowardsLoan({ transfer: t }: { transfer: ChatTransferView }) {
    const { data } = useRunnerLoans(t.to.id);
    const owing = (data?.loans ?? []).filter((l) => l.side === 'lender' && l.status === 'active' && l.borrower.id === t.fromRunnerId);
    if (!owing.length) return null;
    return (
        <div className="flex flex-wrap gap-2">
            {owing.map((l) => (
                <TowardsButton key={l.id} transfer={t} loan={l} several={owing.length > 1} />
            ))}
        </div>
    );
}

function TowardsButton({ transfer: t, loan: l, several }: { transfer: ChatTransferView; loan: LoanView; several: boolean }) {
    const paid = Math.min(t.amount, l.owed);
    const what = l.kind === 'plan' ? `the plan for "${l.note}"` : `${l.account.name}'s loan`;
    const count = useAction(() => api(`/api/loans/${l.id}/towards`, 'POST', { runnerId: t.to.id, transferId: t.id }), 'counted as a payment.');
    const where = l.account.name;
    return (
        <ConfirmButton
            size="sm"
            variant="accent"
            disabled={count.isPending}
            label={several ? `Put towards ${l.kind === 'plan' ? `"${l.note}"` : `${l.account.name}'s loan`}` : l.kind === 'plan' ? 'Put towards their plan' : 'Put towards their loan'}
            title={`Count ${paid.toLocaleString('en-GB')}eb as a payment on ${what}?`}
            description={`It comes off the ${l.owed.toLocaleString('en-GB')}eb they owe${paid < t.amount ? ' (the rest of what they sent stays yours)' : ''}, as if they'd paid it on the board, and moves into ${where} if it isn't there already.`}
            onConfirm={() => count.mutate()}
        />
    );
}

const NOTICE_FRAME: Record<NoticeTone, string> = {
    yellow: '[--frame:var(--color-primary)]',
    cyan: '[--frame:var(--color-accent)]',
    green: '[--frame:var(--color-success)]',
    red: '[--frame:var(--color-destructive)]',
};
const NOTICE_TITLE: Record<NoticeTone, string> = { yellow: 'text-primary', cyan: 'text-accent', green: 'text-success', red: 'text-destructive' };

/** Something the board posts about what happened (crew HQ, rent, loans, wills, pay), as a card: the same as Discord's embed. */
export function NoticeCard({ notice: n }: { notice: ChatNoticeView }) {
    return (
        <div className={cn('cut-frame my-2 max-w-md space-y-2 px-4 py-3 [--cut:10px]', NOTICE_FRAME[n.tone])}>
            <p className={cn('font-display font-semibold break-words', NOTICE_TITLE[n.tone])}>
                <span className="mr-1.5">{n.icon}</span>
                {n.title}
            </p>
            {n.lines.map((line, i) => (
                <p key={i} className="text-sm break-words">
                    {/* **bold** names, as Discord shows them */}
                    {line.split(/\*\*(.+?)\*\*/g).map((part, j) => (j % 2 ? <strong key={j}>{part}</strong> : part))}
                </p>
            ))}
            {n.fields.length > 0 && (
                <dl className="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-x-4 gap-y-1.5">
                    {n.fields.map((f, i) => (
                        <div key={i} className="min-w-0">
                            <dt className="text-xs text-muted-foreground">{f.name}</dt>
                            <dd className="text-sm break-words">{f.value}</dd>
                        </div>
                    ))}
                </dl>
            )}
            {n.link && (
                <Button size="sm" variant="outline" asChild>
                    <Link to={n.link.path}>{n.link.label}</Link>
                </Button>
            )}
        </div>
    );
}

/** Money put in or taken out of a crew's account, in the crew chat: how much, from and to where, what for, and what's in the account now. */
export function MoneyCard({ money: m }: { money: ChatMoneyView }) {
    return (
        <div className="cut-frame my-2 max-w-md space-y-2 px-4 py-3 [--cut:10px] [--frame:var(--color-primary)]">
            <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-lg">💸</span>
                <Money amount={m.amount} className="text-xl" />
                <span className="text-sm text-muted-foreground">
                    {m.from && `from ${m.from} `}
                    {m.to && `to ${m.to}`}
                </span>
            </p>
            {m.note && <p className="text-sm break-words">{m.note}</p>}
            {m.balance && (
                <p className="text-xs text-muted-foreground">
                    {m.balance.account}: <Eb amount={m.balance.amount} /> now
                </p>
            )}
        </div>
    );
}
