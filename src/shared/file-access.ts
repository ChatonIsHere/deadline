import { z } from 'zod';
import { accessInput, type AccessRule, EVERYONE, tidyRules } from './access';
import { driveInput } from './files';

// Who can see, add to, change and set permissions on a crew's files (shared/access.ts): `store` is
// adding, `take` is changing, moving and deleting what others put there. Set on a drive, a folder
// or a single file; what has none of its own goes by what it's in. A runner's files have no rules:
// they're their player's.

/** What a drive nobody has set permissions on goes by: everyone sees it and adds to it, and those who design the crew's NET change it. */
export const usualRules = (crew: { inventoryRank: string | null }): AccessRule[] => [
    { to: EVERYONE, can: ['see', 'store'] },
    ...(crew.inventoryRank ? [{ to: `rank:${crew.inventoryRank}`, can: ['see', 'store', 'take'] } satisfies AccessRule] : []),
    { to: 'role:Netrunner', can: ['see', 'store', 'take'] },
];

/** Nothing can be added to files unseen, so adding means seeing too. */
export const fileRules = (rules: readonly AccessRule[]): AccessRule[] => tidyRules(rules.map((r) => ({ ...r, can: r.can.length ? [...r.can, 'see'] : [] })));

/** Which drive, folder or file */
const spotInput = z.union([z.object({ fileId: z.uuid() }), z.object({ drive: driveInput })]);
export type AccessSpot = z.infer<typeof spotInput>;
export const accessSpot = z.object({ on: spotInput });
/** `access` null: none of its own, so it goes by what it's in (a drive: by the usual ones). */
export const fileAccessInput = z.object({ on: spotInput, access: accessInput.transform(fileRules).nullable() });
export type FileAccessInput = z.infer<typeof fileAccessInput>;

export interface FileAccessView {
    own: AccessRule[] | null;
    /** What it goes by without any of its own */
    above: AccessRule[];
}
