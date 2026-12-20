import { useMemo } from "react";

import { useSubscriptions } from "./subscription.hook";
import {
    isSubscriptionEntitled,
    isSubscriptionExpired,
    selectCurrentSubscription,
} from "../../utils/subscription.utils";

/**
 * Derived subscription state for the tenant. The list endpoint returns every
 * row (possibly an empty list); `selectCurrentSubscription` picks the row that
 * represents the tenant today so gates and billing views agree.
 */
export const useSubscriptionState = () => {
    const { subscriptions, isPending, isError, error, refetch } = useSubscriptions();

    const subscription = useMemo(
        () => selectCurrentSubscription(subscriptions),
        [subscriptions],
    );

    return {
        subscriptions,
        subscription,
        isEntitled: isSubscriptionEntitled(subscription),
        isExpired: subscription ? isSubscriptionExpired(subscription) : false,
        isPending,
        isError,
        error,
        refetch,
    };
};
