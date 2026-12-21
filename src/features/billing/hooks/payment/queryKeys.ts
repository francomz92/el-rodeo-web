const paymentQueryKeys = {
    all: () => ["payments"] as const,
    lists: () => [...paymentQueryKeys.all(), "list"] as const,
    list: <T>(params: T) => [...paymentQueryKeys.lists(), params] as const,
};

export default paymentQueryKeys;
