import type { PlanType } from "../schemas/output/plan";
import type { SubscriptionResponseSchema } from "../schemas/output/subscription";

export type ActivationBlockReason =
    | "missing_subscription"
    | "free_plan"
    | "expired"
    | "unsupported_status";

export type ActivationEligibility =
    | { eligible: true; planType: Exclude<PlanType, "free"> }
    | { eligible: false; reason: ActivationBlockReason };

export const ACTIVATION_BLOCK_NOTICES: Record<ActivationBlockReason, string> = {
    missing_subscription:
        "No existe una suscripción para este tenant; no hay una fila sobre la cual activar.",
    free_plan:
        "El plan FREE no se puede activar. Además, el backend todavía no actualiza el plan al reactivar (gap 3.7 de subscription-lifecycle), por lo que esta acción no está disponible.",
    expired:
        "La suscripción está vencida y el backend todavía no actualiza el plan al reactivar (gap 3.7 de subscription-lifecycle): se cobraría sin cambiar el plan. Por eso no se ofrece la activación.",
    unsupported_status:
        "La activación solo está disponible para suscripciones en prueba o canceladas.",
};

/**
 * Activation (`POST /billing/subscriptions`) never switches plans while the
 * backend gap 3.7 is open, so it is only offered for a `trial` or `canceled`
 * subscription on its current non-FREE plan. `expired` and `free` plans are
 * blocked with a notice instead of an action.
 */
export const getActivationEligibility = (
    subscription: SubscriptionResponseSchema | null | undefined,
    planType: PlanType | null | undefined,
): ActivationEligibility => {
    if (!subscription) {
        return { eligible: false, reason: "missing_subscription" };
    }

    if (planType !== "pro" && planType !== "enterprise") {
        return { eligible: false, reason: "free_plan" };
    }

    if (subscription.status === "expired") {
        return { eligible: false, reason: "expired" };
    }

    if (subscription.status === "trial" || subscription.status === "canceled") {
        return { eligible: true, planType };
    }

    return { eligible: false, reason: "unsupported_status" };
};
