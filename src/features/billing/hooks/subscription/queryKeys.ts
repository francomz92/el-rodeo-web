const subscriptionQueryKeys = {
    all: () => ["subscriptions"] as const,
    lists: () => [...subscriptionQueryKeys.all(), "list"] as const,
    detail: <T>(id: T) => [...subscriptionQueryKeys.all(), "detail", id] as const,
};

export default subscriptionQueryKeys;
