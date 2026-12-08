// A runner's roles: any number, each once, in the order their player puts them, one of them the
// main one (role, shown as their profession). extraRoles is the rest, in order.

/**
 * All of a runner's roles, in their player's order. A saved order that doesn't hold exactly
 * their roles (none saved yet, or the roles changed some other way) gives the main one first.
 */
export function orderedRoles(r: { role: string; extraRoles: string[]; roleOrder?: string[] }): string[] {
    const roles = [r.role, ...r.extraRoles].filter(Boolean);
    const order = r.roleOrder ?? [];
    const same = order.length === roles.length && roles.every((role) => order.includes(role)) && new Set(order).size === order.length;
    return same ? [...order] : roles;
}

/**
 * The lowest Rank a player runner's main role can be made at: the table's rule, so the Rank 4
 * Core asks for before taking a second Role (p. 143) is always there. Later Ranks are bought with IP.
 */
export const MAIN_ROLE_START = 4;
