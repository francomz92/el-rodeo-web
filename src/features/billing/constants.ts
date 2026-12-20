export const BILLING_ENDPOINTS = {
    getSubscriptions: "/billing/subscriptions",
    getSubscription: "/billing/subscriptions/{subscriptionId}",
};

export const SUBSCRIPTION_STATUS = {
    PENDING: "pending",
    TRIAL: "trial",
    ACTIVE: "active",
    CANCELED: "canceled",
    EXPIRED: "expired",
    PAST_DUE: "past_due",
    PAUSED: "paused",
} as const;
