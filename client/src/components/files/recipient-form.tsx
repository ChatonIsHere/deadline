import type { FileOwner } from '@shared/files';
import { useState } from 'react';
import { RunnerAvatar } from '@/components/runner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/input';
import { type Tag, TagInput } from '@/components/ui/tag-input';
import { useChatCharacters, useCrews } from '@/lib/api';
import type { NamedOwner } from '@/lib/files';

/** Who a file or a shard goes to: another character, yours included, or a crew. */
export function RecipientForm({ owner, button, busy, onSend }: { owner: NamedOwner; button: string; busy: boolean; onSend: (to: FileOwner) => void }) {
    const { data: own } = useChatCharacters('as');
    const { data: others } = useChatCharacters('to');
    const { data: crews } = useCrews();
    const [to, setTo] = useState<string[]>([]);
    const options: Tag[] = [
        ...[...new Map([...(own ?? []), ...(others ?? [])].map((r) => [r.id, r])).values()]
            // NPCs keep no files: they're sent one in a message
            .filter((r) => r.status === 'active' && !r.isNpc && r.id !== owner.id)
            .map((r) => ({ key: `runners:${r.id}`, label: r.handle, handle: r.slug, kind: 'runner', icon: <RunnerAvatar runner={r} className="size-4 [--cut:3px]" /> })),
        ...(crews ?? []).filter((c) => c.id !== owner.id).map((c) => ({ key: `crews:${c.id}`, label: c.name, kind: 'crew' })),
    ];
    const who = options.find((o) => o.key === to[0]);
    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (!who) return;
                const [kind, id] = who.key.split(':');
                onSend({ kind: kind as FileOwner['kind'], id });
            }}
            className="mt-4"
        >
            <Label htmlFor="file-send-to">To</Label>
            <TagInput id="file-send-to" options={options} value={to} onChange={setTo} single placeholder="Runner or crew" />
            <div className="mt-6 flex justify-end">
                <Button disabled={!who || busy}>{button}</Button>
            </div>
        </form>
    );
}
