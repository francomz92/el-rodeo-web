import type {
    PlanChangeResponseSchema,
    QuotaWarningSchema,
} from "../schemas/output/planChange";

export type PlanChangeOutcome =
    | { outcome: "checkout"; checkoutUrl: string }
    | { outcome: "warnings"; quotaWarnings: QuotaWarningSchema[] }
    | { outcome: "noop" };

/**
 * `PUT /billing/subscriptions/plan` returns a checkout URL for upgrades,
 * `quota_warnings` for scheduled downgrades, and neither for a same-plan no-op
 * (`billing-subscriptions.md` §3.2/§8.4).
 */
export const classifyPlanChangeOutcome = (
    response: PlanChangeResponseSchema,
): PlanChangeOutcome => {
    if (response.checkout_url) {
        return { outcome: "checkout", checkoutUrl: response.checkout_url };
    }

    if (response.quota_warnings.length > 0) {
        return { outcome: "warnings", quotaWarnings: response.quota_warnings };
    }

    return { outcome: "noop" };
};
