import type { HandleCheck, RunnerView } from '@shared/schemas';
import { HANDLE, HANDLE_RULES, RESERVED_SLUGS } from '@shared/slug';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { FieldError, Help } from '@/components/common';
import { Button } from '@/components/ui/button';
import { overlineClass } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { api, useAction, useUser } from '@/lib/api';
import { cn } from '@/lib/utils';

/** What the site says about a handle as typed: why it can't be used, null when it can, or undefined while asking. */
export function useHandleCheck(slug: string, except?: string): string | null | undefined {
    const local = handleProblem(slug);
    // Asked once typing stops for a moment
    const [settled, setSettled] = useState(slug);
    useEffect(() => {
        const t = setTimeout(() => setSettled(slug), 300);
        return () => clearTimeout(t);
    }, [slug]);
    const ask = !local && settled === slug;
    const { data } = useQuery({
        queryKey: ['handle-check', settled, except ?? null],
        queryFn: () => api<HandleCheck>(`/api/runners/handles/check?slug=${encodeURIComponent(settled)}${except ? `&except=${except}` : ''}`),
        enabled: ask,
        staleTime: 10_000,
    });
    if (local) return local;
    if (!ask || !data) return undefined;
    return data.free ? null : (data.reason ?? "that handle's taken.");
}

/** Why a handle can't be used, before asking the site: its shape and the site's own words. */
export function handleProblem(slug: string): string | null {
    if (!slug) return 'pick a handle.';
    if (slug.length > 24) return `${slug.length} characters: a handle is 24 at most.`;
    if (slug.length < 2) return 'a handle is 2 characters at least.';
    if (!HANDLE.test(slug)) return `a handle is ${HANDLE_RULES}.`;
    if (RESERVED_SLUGS.includes(slug)) return "that's a word the site already uses.";
    return null;
}

/** A handle as it's typed: lowercase, no spaces. */
export const typedHandle = (value: string) => value.toLowerCase().replace(/\s+/g, '-');

export const HANDLE_HELP = `their link and @name: deadline/runners/<handle>. ${HANDLE_RULES}. it's set once and can never change; the alias is the name everyone sees, and that can.`;

/** The Handle box: "@" before it, lowercase as typed, and why it can't be used under it. */
export function HandleField({ id = 'slug', value, onChange, problem, label = 'Handle', help = HANDLE_HELP }: { id?: string; value: string; onChange: (slug: string) => void; problem: string | null | undefined; label?: string; help?: string }) {
    return (
        <div>
            <Label htmlFor={id} help={help}>
                {label}
            </Label>
            <div className="relative">
                <span aria-hidden className="pointer-events-none absolute top-1/2 left-3 z-10 -translate-y-1/2 text-muted-foreground">
                    @
                </span>
                <Input id={id} value={value} onChange={(e) => onChange(typedHandle(e.target.value))} maxLength={24} autoCapitalize="none" autoCorrect="off" spellCheck={false} className="pl-7" aria-invalid={!!problem} aria-describedby={problem ? `${id}-error` : undefined} />
            </div>
            <FieldError id={`${id}-error`} className="mt-1">{problem}</FieldError>
        </div>
    );
}

/**
 * A made runner's handle, as it stands: set once, so players only see it. Admins can change it
 * (a typo, a clash), and the old link keeps finding them.
 */
export function HandleDisplay({ runner, kind = 'runners' }: { runner: Pick<RunnerView, 'id' | 'slug'>; kind?: 'runners' | 'fixers' }) {
    const me = useUser();
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const [slug, setSlug] = useState(runner.slug);
    const problem = useHandleCheck(slug, runner.id);
    const save = useAction(
        () => api<RunnerView>(`/api/runners/${runner.id}/handle`, 'PUT', { slug }),
        (saved) => `handle is @${saved.slug} now.`,
        (saved) => {
            setOpen(false);
            navigate(`/${kind}/${saved.slug}/edit`, { replace: true });
        },
    );
    const changed = slug !== runner.slug;
    return (
        <div>
            <p className={cn('mb-1 flex items-center gap-2', overlineClass)}>
                Handle <Help end>{me.isAdmin ? `their link and @name. players can't change it once it's set; admins can, and the old link keeps finding them.` : `their link and @name. it was set once and can't be changed.`}</Help>
            </p>
            <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm text-muted-foreground">@{runner.slug}</p>
                {me.isAdmin && (
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                            setSlug(runner.slug);
                            setOpen(true);
                        }}
                    >
                        Change
                    </Button>
                )}
            </div>
            {me.isAdmin && (
                <Dialog open={open} onOpenChange={setOpen}>
                    <DialogContent aria-describedby={undefined}>
                        <DialogTitle help="admins only. the old handle keeps working as a link to them, and nobody else can take it.">Change handle</DialogTitle>
                        <form
                            className="mt-4 space-y-4"
                            onSubmit={(e) => {
                                e.preventDefault();
                                if (changed && problem === null) save.mutate();
                            }}
                        >
                            <HandleField id="change-slug" value={slug} onChange={setSlug} problem={changed ? problem : undefined} label="New handle" help={HANDLE_RULES} />
                            <div className="flex justify-end gap-2">
                                <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                                    Cancel
                                </Button>
                                <Button type="submit" disabled={!changed || problem !== null || save.isPending}>
                                    Change
                                </Button>
                            </div>
                        </form>
                    </DialogContent>
                </Dialog>
            )}
        </div>
    );
}
