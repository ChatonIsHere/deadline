import { lessPercent } from '../shared/downtime';
import { baseRent, reducedRent } from '../shared/hq';

/**
 * The HQ's monthly rent, after Rent Reduction and the admins' discount. On its own, importing no
 * services, so the bank can use it without an import loop (bank → crews → chats → bank), which
 * leaves an @Optional service undefined when Nest wires them up.
 */
export const hqRent = (crew: { hqLiving: string | null; hqRent: number | null; hqBeds: number | null }, improvements: { key: string }[], discount = 0) => {
    const base = baseRent({ living: crew.hqLiving, customRent: crew.hqRent, customBeds: crew.hqBeds });
    const reduced = improvements.some((i) => i.key === 'rent-reduction') ? reducedRent(base, crew.hqLiving) : base;
    // The admins' discount comes off after Rent Reduction
    return { base, due: lessPercent(reduced, discount), discount };
};
