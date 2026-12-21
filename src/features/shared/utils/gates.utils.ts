import type { PlanResponseSchema } from "@billing/schemas/output/plan";
import type { ErrorResponseType } from "../schemas/output/responses.schemas";
import {
    BILLING_ROUTE,
    PLAN_UPGRADE_ACTION_LABEL,
    getApiErrorMessage,
    parseRequiredPlan,
} from "./errors.utils";

export interface PlanGateCopy {
    title: string;
    message: string;
    currentPlanLabel: string | null;
    requiredPlanLabel: string | null;
    featureIncluded: boolean | null;
    actionLabel: string;
    to: typeof BILLING_ROUTE;
}

interface PlanGateContext {
    plan?: PlanResponseSchema | null;
    featureKey?: string;
}

/**
 * Build the copy for a 403 `plan_required_error` empty state. The tenant
 * payload only exposes plan features/quotas (limits), never current usage, so
 * this context is limited to the current plan and whether the feature is enabled.
 */
export const buildPlanGateCopy = (
    error: ErrorResponseType | null | undefined,
    featureName: string,
    { plan = null, featureKey }: PlanGateContext = {},
): PlanGateCopy => {
    const requiredPlan = parseRequiredPlan(error);
    const requiredPlanLabel = requiredPlan ? requiredPlan.toUpperCase() : null;
    const backendMessage = getApiErrorMessage(error);
    const currentPlanLabel = plan?.plan_type ? plan.plan_type.toUpperCase() : null;
    const featureIncluded = featureKey && plan
        ? plan.features.some((feature) => feature.name === featureKey && feature.enabled)
        : null;

    return {
        title: requiredPlanLabel
            ? `${featureName}: requiere el plan ${requiredPlanLabel}`
            : `${featureName}: requiere un plan superior`,
        message: backendMessage ?? `${featureName} requiere un plan superior.`,
        currentPlanLabel,
        requiredPlanLabel,
        featureIncluded,
        actionLabel: PLAN_UPGRADE_ACTION_LABEL,
        to: BILLING_ROUTE,
    };
};
