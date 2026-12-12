import { PageNav } from '@/components/page-nav';

const TABS = [
    { to: '/admin/settings', label: 'Settings' },
    { to: '/admin/library', label: 'Image library' },
    { to: '/admin/availability', label: 'Player availability' },
    { to: '/admin/costs', label: 'Living costs' },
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
    return <PageNav label="Admin" items={TABS} />;
}
