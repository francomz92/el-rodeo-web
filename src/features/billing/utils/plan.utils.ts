import type { PlanResponseSchema } from "../schemas/output/plan";
import type { SubscriptionResponseSchema } from "../schemas/output/subscription";
import { isSubscriptionEntitled } from "./subscription.utils";

/**
 * A feature grants access only when present with `enabled: true`; absent or
 * disabled fails closed (`quota-and-feature-gates.md` §3).
 */
export const isFeatureEnabled = (
    plan: PlanResponseSchema | null | undefined,
    feature: string,
): boolean => plan?.features.some((item) => item.name === feature && item.enabled) ?? false;

/** Quota limits use `-1` for unlimited (`quota-and-feature-gates.md` §3). */
export const getQuotaLimit = (
    plan: PlanResponseSchema | null | undefined,
    resource: string,
): number | null => plan?.quotas.find((item) => item.name === resource)?.limit ?? null;

/** Mirrors the backend gate: entitled subscription AND enabled feature. */
export const isFeatureEntitled = (
    plan: PlanResponseSchema | null | undefined,
    subscription: SubscriptionResponseSchema | null | undefined,
    feature: string,
    now: Date = new Date(),
): boolean => isSubscriptionEntitled(subscription, now) && isFeatureEnabled(plan, feature);
