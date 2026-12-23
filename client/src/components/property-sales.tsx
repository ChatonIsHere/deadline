import type { PropertySaleView } from '@shared/properties';
import { fullPrice, MAX_PROPERTY_PRICE } from '@shared/properties';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { ConfirmButton, Eb } from '@/components/common';
import { Card, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { api, useAction, useUser } from '@/lib/api';
import { formatDay, useTimeZone } from '@/lib/time';

export const useSales = (enabled: boolean) => useQuery({ queryKey: ['properties', 'sales'], queryFn: () => api<PropertySaleView[]>('/api/properties/sales'), enabled });

/** Places up for sale, for admins: what each goes for, or no sale. Nothing while there are none. */
export function SalesCard() {
    const me = useUser();
    const { data } = useSales(me.isAdmin);
    if (!data?.length) return null;
    return (
        <Card className="space-y-3">
            <CardTitle help="places their owners want to sell. put in what each goes for: the money lands in the account they picked, and the place goes, with anyone living there moved out and told. turning it down leaves it theirs.">Up for sale</CardTitle>
            <ul className="space-y-3">
                {data.map((s) => (
                    <Sale key={s.id} sale={s} />
                ))}
            </ul>
        </Card>
    );
}

function Sale({ sale: s }: { sale: PropertySaleView }) {
    const tz = useTimeZone();
    const [amount, setAmount] = useState('');
    const url = `/api/properties/sales/${s.id}`;
    const sell = useAction((amount: number) => api(url, 'POST', { amount }), 'sold.');
    const refuse = useAction(() => api(url, 'POST', { amount: null }), 'sale turned down.');
    const busy = sell.isPending || refuse.isPending;
    const n = Number(amount);
    const ok = amount !== '' && Number.isInteger(n) && n >= 0 && n <= MAX_PROPERTY_PRICE;
    const living = s.residents ? ` ${s.residents} other${s.residents === 1 ? '' : 's'} living there will be moved out.` : '';
    return (
        <li className="flex flex-wrap items-end gap-x-3 gap-y-2 border-t border-border pt-3">
            <div className="min-w-60 flex-1 text-sm">
                <p>
                    <Link to={s.path} className="text-primary underline underline-offset-2">
                        {s.whose}
                    </Link>
                    : {s.name}
                    {s.home && (s.path.startsWith('/crews') ? ', their HQ' : ', their home')}
                </p>
                <p className="text-xs text-muted-foreground">
                    full price {fullPrice(s) === null ? 'not set' : <Eb amount={fullPrice(s)!} />}
                    {s.installed > 0 && <> (bedrooms <Eb amount={s.installed} />)</>} · into {s.account ?? 'their primary account'} · asked {formatDay(s.at, tz)}
                </p>
                {s.note && <p className="text-xs text-muted-foreground">"{s.note}"</p>}
            </div>
            <div className="w-40">
                <Label htmlFor={`sale-${s.id}`}>Sells for</Label>
                <Input id={`sale-${s.id}`} type="number" min={0} max={MAX_PROPERTY_PRICE} step={500} after="eb" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
            <div className="ml-auto flex gap-2">
                <ConfirmButton size="sm" label="Turn down" title={`Turn down the sale of ${s.name}?`} description={`${s.whose} keeps it, and is told.`} disabled={busy} onConfirm={() => refuse.mutate()} />
                <ConfirmButton size="sm" variant="default" label="Sell it" title={`Sell ${s.name} for ${n.toLocaleString('en-GB')}eb?`} description={`${s.whose} gets the money and the place goes.${s.home ? ' They will have nowhere set until they move.' : ''}${living}`} disabled={!ok || busy} onConfirm={() => sell.mutate(n)} />
            </div>
        </li>
    );
}
