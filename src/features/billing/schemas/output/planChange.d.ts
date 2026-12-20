import type { SubscriptionResponseSchema } from "./subscription";

export type QuotaWarningSchema = {
    resource: string;
    current_usage: number;
    limit: number;
};

export type PlanChangeResponseSchema = {
    subscription: SubscriptionResponseSchema;
    checkout_url: string | null;
    quota_warnings: QuotaWarningSchema[];
};
