import { type ReactNode, useMemo } from 'react';
import type { EntryField, HomebrewKind } from '@shared/compendium/homebrew';
import { FieldError } from '@/components/common';
import { useKinds } from '@/components/compendium-entry';
import { Combobox } from '@/components/ui/combobox';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { cn } from '@/lib/utils';

/**
 * One of a compendium entry's fields, by its type, for a form of two columns: the long ones have
 * its whole width. A line that suggests offers what the table's other entries say there. `idPrefix`
 * keeps two forms' fields apart ("entry-name").
 */
export function EntryFieldInput({ kind, field: f, value, onChange, error, idPrefix = 'entry', children }: { kind: HomebrewKind; field: EntryField; value: string | boolean; onChange: (value: string | boolean) => void; error?: string; idPrefix?: string; children?: ReactNode }) {
    const id = `${idPrefix}-${f.key}`;
    const text = String(value);
    const kinds = useKinds();
    // What the table's other entries say there, the commonest first
    const suggestions = useMemo(() => {
        if (!f.suggest) return [];
        const counts = new Map<string, number>();
        for (const e of kinds.find((k) => k.kind === kind)!.entries) {
            const v = (e as unknown as Record<string, unknown>)[f.key];
            if (typeof v === 'string' && v.length <= f.max!) counts.set(v, (counts.get(v) ?? 0) + 1);
        }
        return [...counts].sort((a, b) => b[1] - a[1]).map(([v]) => ({ value: v }));
    }, [kinds, kind, f]);
    if (f.type === 'yes')
        return (
            <label className="flex cursor-pointer items-center gap-2 text-sm sm:self-center">
                <input id={id} type="checkbox" checked={value === true} onChange={(e) => onChange(e.target.checked)} /> {f.label}
            </label>
        );
    const wide = f.type === 'text' || f.type === 'list' || f.max === 200;
    const shared = {
        id,
        'value': text,
        'placeholder': f.placeholder,
        'aria-invalid': !!error,
        'aria-describedby': error ? `${id}-error` : undefined,
        'aria-required': f.required,
    };
    return (
        <div className={cn('min-w-0', wide && 'sm:col-span-2')}>
            <Label htmlFor={id} help={f.help}>
                {f.label}
            </Label>
            {f.type === 'choice' ? <Select id={id} aria-invalid={!!error} aria-describedby={shared['aria-describedby']} value={text} onChange={onChange} options={[...(text ? [] : [{ value: '', label: 'Pick one' }]), ...f.options!.map((o) => ({ value: o, label: o }))]} /> : f.type === 'number' ? <Input {...shared} type="number" min={0} max={f.max} onChange={(e) => onChange(e.target.value)} /> : f.type === 'text' ? <Textarea {...shared} maxLength={f.max} className={f.key === 'text' ? 'min-h-40' : undefined} onChange={(e) => onChange(e.target.value)} /> : f.suggest ? <Combobox id={id} value={text} maxLength={f.max} placeholder={f.placeholder} onChange={onChange} suggestions={suggestions} aria-invalid={!!error} aria-describedby={shared['aria-describedby']} /> : <Input {...shared} maxLength={f.type === 'list' ? undefined : f.max} autoComplete="off" onChange={(e) => onChange(e.target.value)} />}
            <FieldError id={`${id}-error`} className="mt-1">{error}</FieldError>
            {children}
        </div>
    );
}
