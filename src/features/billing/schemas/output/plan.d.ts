export type PlanType = "free" | "pro" | "enterprise";

export type PlanFeatureSchema = {
    name: string;
    enabled: boolean;
};

export type PlanQuotaSchema = {
    name: string;
    limit: number;
    description: string;
};

export type MoneySchema = {
    amount: number;
    currency: string;
};

export type PlanResponseSchema = {
    id: string;
    plan_type: PlanType;
    name: string;
    description: string | null;
    features: PlanFeatureSchema[];
    quotas: PlanQuotaSchema[];
    price_monthly: MoneySchema;
    price_yearly: MoneySchema;
    is_active: boolean;
};
