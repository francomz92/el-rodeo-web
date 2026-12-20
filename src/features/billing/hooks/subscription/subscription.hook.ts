import { useQuery } from "@tanstack/react-query";

import subscriptionQueryKeys from "./queryKeys";
import { subscriptionAPI } from "../../services/api";

export const useSubscriptions = () => {
    const {
        data: subscriptions,
        isPending,
        isError,
        error,
        refetch,
    } = useQuery({
        queryKey: subscriptionQueryKeys.lists(),
        queryFn: () => subscriptionAPI.getList(),
    });

    return {
        subscriptions: subscriptions ?? [],
        isPending,
        isError,
        error,
        refetch,
    };
};

export const useSubscription = (subscriptionId?: string) => {
    const {
        data: subscription,
        isPending,
        isError,
        error,
    } = useQuery({
        queryKey: subscriptionQueryKeys.detail(subscriptionId),
        queryFn: () => subscriptionAPI.getById(subscriptionId!),
        enabled: Boolean(subscriptionId),
    });

    return {
        subscription,
        isPending,
        isError,
        error,
    };
};
