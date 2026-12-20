import type {
    SubscriptionResponseSchema,
    SubscriptionStatus,
} from "../schemas/output/subscription";
import { SUBSCRIPTION_STATUS } from "../constants";

/**
 * Mirrors `SubscriptionEntity.is_active()`: only TRIAL and ACTIVE are candidates
 * for entitlement (`subscription-lifecycle.md` §2).
 */
export const isActiveSubscriptionStatus = (
    status: SubscriptionStatus | null | undefined,
): boolean => status === SUBSCRIPTION_STATUS.ACTIVE || status === SUBSCRIPTION_STATUS.TRIAL;

/**
 * Mirrors `SubscriptionEntity.is_expired(now)` so the client denies at the
 * boundary without waiting for the nightly batch:
 * - EXPIRED and CANCELED are always expired;
 * - a TRIAL is decided by `trial_end`; without any date it fails closed;
 * - any subscription past `current_period_end` is expired.
 */
export const isSubscriptionExpired = (
    subscription: SubscriptionResponseSchema,
    now: Date = new Date(),
): boolean => {
    if (
        subscription.status === SUBSCRIPTION_STATUS.EXPIRED ||
        subscription.status === SUBSCRIPTION_STATUS.CANCELED
    ) {
        return true;
    }

    const reference = now.getTime();

    if (subscription.status === SUBSCRIPTION_STATUS.TRIAL) {
        if (subscription.trial_end === null && subscription.current_period_end === null) {
            return true;
        }
        if (subscription.trial_end !== null && reference > Date.parse(subscription.trial_end)) {
            return true;
        }
    }

    return (
        subscription.current_period_end !== null &&
        reference > Date.parse(subscription.current_period_end)
    );
};

/** Mirrors `is_feature_entitled` from the backend entitlement port. */
export const isSubscriptionEntitled = (
    subscription: SubscriptionResponseSchema | null | undefined,
    now: Date = new Date(),
): boolean => {
    if (!subscription) return false;
    return (
        isActiveSubscriptionStatus(subscription.status) &&
        !isSubscriptionExpired(subscription, now)
    );
};

/**
 * Picks the subscription that represents the tenant today. The list endpoint
 * does not document an order, so prefer an entitled row and fall back to the
 * most recently started one.
 */
export const selectCurrentSubscription = (
    subscriptions: SubscriptionResponseSchema[] | undefined,
    now: Date = new Date(),
): SubscriptionResponseSchema | null => {
    if (!subscriptions || subscriptions.length === 0) return null;

    const entitled = subscriptions.filter((item) => isSubscriptionEntitled(item, now));
    const pool = entitled.length > 0 ? entitled : subscriptions;

    return [...pool].sort(
        (a, b) => Date.parse(b.current_period_start) - Date.parse(a.current_period_start),
    )[0];
};
