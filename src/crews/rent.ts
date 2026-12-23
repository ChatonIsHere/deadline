import { lessPercent } from '../shared/downtime';
import { baseRent, reducedRent } from '../shared/hq';

/**
 * The HQ's monthly rent, after Rent Reduction and the admins' discount. On its own, importing no
 * services, so the bank can use it without an import loop (bank → crews → chats → bank), which
 * leaves an @Optional service undefined when Nest wires them up.
 */
export const hqRent = (crew: { hqLiving: string | null; hqRent: number | null; hqBeds: number | null; hqOwned?: boolean; hqOtherRent?: number }, improvements: { key: string }[], discount = 0) => {
    // Bought outright, the HQ has none of its own. The crew's other places are on the same bill, and Rent Reduction leaves them alone
    const own = crew.hqOwned ? 0 : baseRent({ living: crew.hqLiving, customRent: crew.hqRent, customBeds: crew.hqBeds });
    const reduced = improvements.some((i) => i.key === 'rent-reduction') ? reducedRent(own, crew.hqLiving) : own;
    const other = crew.hqOtherRent ?? 0;
    // The admins' discount comes off after Rent Reduction
    return { base: own + other, due: lessPercent(reduced + other, discount), discount };
};
