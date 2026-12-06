import { useQuery } from '@tanstack/react-query';
import type { Discount } from '@shared/downtime';
import type { DiscountInput, DiscountsView } from '@shared/schemas';
import { type ReactNode, useState } from 'react';
import { AdminTabs } from '@/components/admin-tabs';
import { PageFrame } from '@/components/page-nav';
import { Avatar, ConfirmButton, Loading, Say } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { TagInput } from '@/components/ui/tag-input';
import { api, useAction, useUser } from '@/lib/api';

type Target = DiscountInput['target'];

/**
 * Admins' discounts on living costs: a percent off rent and off lifestyle, for everyone, or for
 * one player or crew. A player's own beats their crews', which beats everyone's. A crew's rent
 * discount also takes its HQ rent down.
 */
export function DiscountsPage() {
    const me = useUser();
    const { data } = useQuery({ queryKey: ['discounts'], queryFn: () => api<DiscountsView>('/api/settings/discounts'), enabled: me.isAdmin });
    if (!me.isAdmin) return <Say>admins only.</Say>;

    return (
        <PageFrame nav={<AdminTabs />}>
            {!data ? (
                <Loading>pulling records...</Loading>
            ) : (
                <div className="grid items-start gap-5 lg:grid-cols-3">
                    <Card className="space-y-3">
                        <CardTitle help="comes off every runner's rent and lifestyle at the month start, and every crew's HQ rent, unless a player or crew has their own.">Everyone</CardTitle>
                        <DiscountForm target={{ kind: 'everyone' }} value={data.everyone} />
                    </Card>
                    <Overrides
                        title="Players"
                        help="for all of a player's runners. beats their crews' and everyone's."
                        rows={data.players.map((p) => ({ key: p.member.id, label: p.member.name, icon: <Avatar member={p.member} className="size-5" />, discount: p.discount }))}
                        target={(id) => ({ kind: 'player', id })}
                        everyone={data.everyone}
                    />
                    <Overrides
                        title="Crews"
                        help="for the crew's HQ rent (its rent percent), and its members' own rent and lifestyle unless their player has one. a runner in more than one crew gets the best of them."
                        rows={data.crews.map((c) => ({ key: c.id, label: c.name, discount: c.discount }))}
                        target={(id) => ({ kind: 'crew', id })}
                        everyone={data.everyone}
                    />
                </div>
            )}
        </PageFrame>
    );
}

interface Row {
    key: string;
    label: string;
    icon?: ReactNode;
    discount: Discount | null;
}

/** Players' or crews' own discounts, and adding one for someone without. */
function Overrides({ title, help, rows, target, everyone }: { title: string; help: string; rows: Row[]; target: (id: string) => Target; everyone: Discount }) {
    const [adding, setAdding] = useState('');
    const own = rows.filter((r) => r.discount);
    const rest = rows.filter((r) => !r.discount);
    const added = rows.find((r) => r.key === adding);
    const kindOf = title === 'Crews' ? 'crew' : 'player';
    return (
        <Card className="space-y-4">
            <CardTitle help={help}>{title}</CardTitle>
            {own.length ? (
                <ul className="space-y-4">
                    {own.map((r) => (
                        <li key={r.key} className="space-y-2">
                            <p className="flex items-center gap-2 text-sm">
                                {r.icon}
                                <span className="truncate">{r.label}</span>
                            </p>
                            <DiscountForm target={target(r.key)} value={r.discount!} removable />
                        </li>
                    ))}
                </ul>
            ) : (
                <Say>none of their own. everyone's applies.</Say>
            )}
            {rest.length > 0 && (
                <div className="space-y-2 border-t border-border pt-3">
                    <Label htmlFor={`add-${title}`}>Give one their own</Label>
                    <TagInput
                        id={`add-${title}`}
                        single
                        options={rest.map((r) => ({ key: r.key, label: r.label, kind: kindOf, icon: r.icon }))}
                        value={adding ? [adding] : []}
                        onChange={(keys) => setAdding(keys[0] ?? '')}
                        placeholder={`Type a ${kindOf}`}
                    />
                    {added && <DiscountForm key={added.key} target={target(added.key)} value={everyone} onSaved={() => setAdding('')} />}
                </div>
            )}
        </Card>
    );
}

/**
 * One percent off rent and lifestyle together, or (the advanced toggle) one for each. Opens
 * split when they already differ.
 */
function DiscountForm({ target, value, removable = false, onSaved }: { target: Target; value: Discount; removable?: boolean; onSaved?: () => void }) {
    const [split, setSplit] = useState(value.rent !== value.lifestyle);
    const [rent, setRent] = useState(String(value.rent));
    const [lifestyle, setLifestyle] = useState(String(value.lifestyle));
    const ok = (s: string) => s !== '' && Number.isInteger(Number(s)) && Number(s) >= 0 && Number(s) <= 100;
    const next = { rent: Number(rent), lifestyle: Number(split ? lifestyle : rent) };
    const valid = ok(rent) && (!split || ok(lifestyle));
    const changed = next.rent !== value.rent || next.lifestyle !== value.lifestyle;
    const save = useAction(() => api('/api/settings/discounts', 'PUT', { target, discount: next }), 'discount saved.', onSaved);
    const remove = useAction(() => api('/api/settings/discounts', 'PUT', { target, discount: null }), 'their own discount is off. everyone’s applies.');
    const id = target.kind === 'everyone' ? 'everyone' : target.id;

    return (
        <form
            className="space-y-2"
            onSubmit={(e) => {
                e.preventDefault();
                if (valid) save.mutate();
            }}
        >
            <div className="flex flex-wrap items-end gap-2">
                <div className="w-28">
                    <Label htmlFor={`rent-${id}`}>{split ? 'Rent' : 'Rent and lifestyle'}</Label>
                    <PercentInput id={`rent-${id}`} value={rent} onChange={setRent} />
                </div>
                {split && (
                    <div className="w-28">
                        <Label htmlFor={`lifestyle-${id}`}>Lifestyle</Label>
                        <PercentInput id={`lifestyle-${id}`} value={lifestyle} onChange={setLifestyle} />
                    </div>
                )}
                {removable && (
                    <ConfirmButton size="sm" className="mb-0.5" label="Remove" title="Remove their own discount?" description="Everyone's discount applies to them instead." disabled={remove.isPending} onConfirm={() => remove.mutate()} />
                )}
                <Button type="submit" size="sm" className="mb-0.5" disabled={!valid || (!changed && !onSaved) || save.isPending}>
                    Save
                </Button>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    checked={split}
                    onChange={(e) => {
                        setSplit(e.target.checked);
                        if (!e.target.checked) setLifestyle(rent);
                    }}
                />
                separate rent and lifestyle
            </label>
        </form>
    );
}

function PercentInput({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
    return (
        <div className="flex items-center gap-1">
            <Input id={id} type="number" min={0} max={100} value={value} onChange={(e) => onChange(e.target.value)} className="min-w-0" />
            <span className="text-sm text-muted-foreground">%</span>
        </div>
    );
}
