export const BILLING_ENDPOINTS = {
    getSubscriptions: "/billing/subscriptions",
    getSubscription: "/billing/subscriptions/{subscriptionId}",
    changePlan: "/billing/subscriptions/plan",
    createSubscription: "/billing/subscriptions",
    cancelSubscription: "/billing/subscriptions/{subscriptionId}/cancel",
    updatePaymentMethod: "/billing/subscriptions/{subscriptionId}/payment-method",
    getPayments: "/billing/payments",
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
