import { useQuery } from '@tanstack/react-query';
import { CLASS_KEYS, type InstallCosts, INSTALL_COSTS, installCostsInput, ROOM_CLASSES } from '@shared/properties';
import { useState } from 'react';
import { FieldError } from '@/components/common';
import { Cost } from '@/components/property-fields';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { api, useAction } from '@/lib/api';
import { useUnsavedChanges } from '@/lib/unsaved';
import { firstIssue } from '@/lib/utils';

/** Admins: what a crew pays to install a bedroom of each class in an open building */
export function InstallCostsCard() {
    const { data } = useQuery({ queryKey: ['properties', 'install-costs'], queryFn: () => api<InstallCosts>('/api/properties/templates/install-costs') });
    return data ? <CostsForm key={JSON.stringify(data)} saved={data} /> : null;
}

function CostsForm({ saved }: { saved: InstallCosts }) {
    const [form, setForm] = useState<Record<keyof InstallCosts, number | null>>(saved);
    const [error, setError] = useState('');
    const changed = CLASS_KEYS.some((k) => form[k] !== saved[k]);
    useUnsavedChanges(changed, 'the installation costs');
    const save = useAction((costs: InstallCosts) => api('/api/properties/templates/install-costs', 'PUT', costs), 'installation costs saved.');
    return (
        <Card>
            <form
                className="space-y-3"
                onSubmit={(e) => {
                    e.preventDefault();
                    if (CLASS_KEYS.some((k) => form[k] === null)) return setError('Give every class a cost.');
                    const result = installCostsInput.safeParse(form);
                    if (!result.success) return setError(firstIssue(result.error));
                    setError('');
                    save.mutate(result.data);
                }}
            >
                <CardTitle help="what a crew pays to install one bedroom of each class in an open building, like the Abandoned Factory. upgrading one later costs the difference between the two. to start with it's what the class's cheapest place costs to buy, less 5,000eb. bedrooms installed already aren't charged again.">Equivalent installation cost</CardTitle>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {CLASS_KEYS.map((k) => (
                        <Cost key={k} id={`install-${k}`} label={ROOM_CLASSES[k].label} none={`${INSTALL_COSTS[k]}`} value={form[k]} onChange={(n) => setForm({ ...form, [k]: n })} />
                    ))}
                </div>
                <FieldError>{error}</FieldError>
                <div className="flex justify-end">
                    <Button type="submit" size="sm" disabled={!changed || save.isPending}>
                        Save costs
                    </Button>
                </div>
            </form>
        </Card>
    );
}
