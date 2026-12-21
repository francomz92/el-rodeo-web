import { AUTH_ROLES } from "@auth/constants";

const ROLE_RANK: Record<string, number> = {
    [AUTH_ROLES.VIEWER]: 1,
    [AUTH_ROLES.EDITOR]: 2,
    [AUTH_ROLES.ADMIN]: 3,
    [AUTH_ROLES.OWNER]: 4,
    [AUTH_ROLES.SUPERADMIN]: 5,
};

const hasRoleAtLeast = (role: string | null | undefined, minimum: string): boolean => {
    if (!role) return false;
    const rank = ROLE_RANK[role];
    const minimumRank = ROLE_RANK[minimum];
    return rank !== undefined && minimumRank !== undefined && rank >= minimumRank;
};

/** Subscription mutations require OWNER or higher (`billing-subscriptions.md` §6). */
export const canManageSubscription = (role: string | null | undefined): boolean =>
    hasRoleAtLeast(role, AUTH_ROLES.OWNER);

/** Payments history requires ADMIN or higher (`billing-subscriptions.md` §6). */
export const canViewPayments = (role: string | null | undefined): boolean =>
    hasRoleAtLeast(role, AUTH_ROLES.ADMIN);

/** Subscription reads are available to any authenticated tenant role. */
export const canReadSubscription = (role: string | null | undefined): boolean =>
    Object.values(AUTH_ROLES).some((value) => value === role);
