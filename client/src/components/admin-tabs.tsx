import { useLocation } from 'react-router';
import { PageNav } from '@/components/page-nav';
import { useSales } from '@/components/property-sales';
import { useUser } from '@/lib/api';
import { useHomebrew } from '@/lib/homebrew';
import { useInventions } from '@/lib/inventions';
import { useWills } from '@/lib/wills';
import { nameOf } from '@shared/inventions';

const TABS = [
    { to: '/admin/settings', label: 'Settings' },
    // Near the front: its count of what's waiting has to be in view from the other tabs
    { to: '/admin/compendium', label: 'Compendium' },
    { to: '/admin/inventions', label: 'Inventions' },
    { to: '/admin/wills', label: 'Wills' },
    { to: '/admin/rewards', label: 'Rewards' },
    { to: '/admin/rumours', label: 'Rumours' },
    { to: '/admin/library', label: 'Image library' },
    { to: '/admin/availability', label: 'Player availability' },
    { to: '/admin/costs', label: 'Living costs' },
    { to: '/admin/bills', label: 'Bills' },
    { to: '/admin/properties', label: 'Properties' },
    { to: '/admin/downtime', label: 'Downtime activities' },
    { to: '/admin/chats', label: 'All chats' },
    { to: '/admin/files', label: 'All files' },
];

/**
 * The tabs along the top of the Admin pages, pinned to the top as the page scrolls like other
 * pages' tabs. Put it straight in the page's outermost box: inside a smaller one it only stays
 * pinned while that box is on screen: pass it to PageFrame as `nav`, which also puts the gap under it.
 */
export function AdminTabs() {
    const entries = useHomebrew().data?.waiting ?? [];
    const inventions = (useInventions().data?.inventions ?? []).filter((i) => i.status === 'sent');
    const sales = useSales(useUser().isAdmin).data ?? [];
    const wills = useWills(useUser().isAdmin).data ?? [];
    const waiting: Record<string, string[]> = {
        '/admin/compendium': entries.map((e) => `${e.sent!.data.name} by ${e.by}`),
        '/admin/properties': sales.map((s) => `${s.whose} is selling ${s.name}`),
        '/admin/wills': wills.map((w) => `What ${w.runner.handle} left`),
        '/admin/inventions': inventions.map((i) => `${nameOf(i)} by ${i.runner.handle}`),
    };
    const { pathname } = useLocation();
    const open = TABS.find((t) => t.to === pathname);
    return (
        <>
            <h1 className="sr-only">{open ? `Admin: ${open.label}` : 'Admin'}</h1>
            <PageNav label="Admin" items={TABS.map((t) => (waiting[t.to] ? { ...t, waiting: waiting[t.to] } : t))} />
        </>
    );
}
