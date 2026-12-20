/** Type projection of GET /billing/subscriptions (list) and /{id} (billing-subscriptions.md §2). */

export type SubscriptionStatus =
    | "pending"
    | "trial"
    | "active"
    | "canceled"
    | "expired"
    | "past_due"
    | "paused";

export type SubscriptionResponseSchema = {
    id: string;
    tenant_id: string;
    plan_id: string;
    status: SubscriptionStatus;
    current_period_start: string;
    current_period_end: string | null;
    trial_end: string | null;
    canceled_at: string | null;
    billing_date: string | null;
    gateway_card_id: string | null;
    gateway_subscription_id: string | null;
};

export type SubscriptionListResponseSchema = SubscriptionResponseSchema[];
