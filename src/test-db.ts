import './test-env';
import { config } from './config';
import { PrismaService } from './prisma/prisma.service';

/**
 * The tests' database: deadline_test on the local Docker Postgres (see docker-compose.yml).
 * `npm test` resets it to the current migrations first. Specs run one file at a time and
 * empty it before each test.
 */
export const prisma = new PrismaService();

const TABLES = [
    'settings',
    'user_prefs',
    'crews',
    'rumours',
    'crew_members',
    'crew_allies',
    'crew_invites',
    'runners',
    'runner_photos',
    'downtime_entries',
    'downtime_activities',
    'property_templates',
    'living_class_costs',
    'properties',
    'money_requests',
    'fixer_clients',
    'fixer_purchases',
    'loans',
    'loan_pools',
    'gigs',
    'gig_objectives',
    'gig_slots',
    'gig_reserves',
    'gig_rewards',
    'gig_records',
    'fixer_ratings',
    'regions',
    'images',
    'stale_objects',
    'chats',
    'chat_members',
    'chat_reads',
    'chat_staff',
    'chat_messages',
    'chat_message_images',
    'chat_message_files',
    'stored_files',
    'file_storages',
    'file_drive_access',
    'inventory_rooms',
    'inventory_containers',
    'crew_items',
    'inventory_log',
    'chat_voices',
    'chat_notify',
    'push_subscriptions',
    'bank_accounts',
    'cost_discounts',
    'admin_cut',
    'admin_cut_payouts',
    'compendium_entries',
    'inventions',
    'projects',
    'news_articles',
    'grants',
];

export async function emptyDb() {
    await prisma.$executeRawUnsafe(`TRUNCATE ${TABLES.map((t) => `"${t}"`).join(', ')} CASCADE`);
}

/** Runs `fn` with some limits (config.ts) changed, then puts them back. */
export async function withLimits(patch: Partial<typeof config>, fn: () => Promise<void>) {
    const before = { ...config };
    Object.assign(config, patch);
    try {
        await fn();
    } finally {
        Object.assign(config, before);
    }
}
