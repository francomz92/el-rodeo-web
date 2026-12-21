import { API_ERROR_CODES, type ErrorResponseType } from "../schemas/output/responses.schemas";


/** Route where the upgrade path lives. */
export const BILLING_ROUTE = "/billing" as const;

export const PLAN_UPGRADE_ACTION_LABEL = "Mejorar plan";
export const QUOTA_UPGRADE_ACTION_LABEL = "Ver planes";

export interface ErrorToastAction {
    label: string;
    onClick: () => void;
}

export interface ErrorToastOptions {
    action?: ErrorToastAction;
}

/** Minimal toast surface required by the shared error helpers. */
export interface ErrorNotifier {
    error: (message: string, options?: ErrorToastOptions) => void;
}

export interface NotifyApiErrorOptions {
    /** Override the navigation used by gate actions (defaults to a browser navigation). */
    onAction?: (to: string) => void;
}

/** A 403 that blocks a feature behind a higher plan. */
export const isPlanRequiredError = (error: ErrorResponseType | null | undefined): boolean =>
    error?.success === false && error.error?.code === API_ERROR_CODES.planRequired;

/** A 409 that rejects a write over a plan quota. */
export const isQuotaExceededError = (error: ErrorResponseType | null | undefined): boolean =>
    error?.success === false && error.error?.code === API_ERROR_CODES.quotaExceeded;

/**
 * A validation failure whose `details` belong to form fields (`mapErrors`).
 * Structural failures such as 403 `plan_required_error` also carry `details`
 * (for example the required `plan_type`), but their message is user-facing.
 */
export const isFieldValidationError = (error: ErrorResponseType | null | undefined): boolean =>
    error?.success === false &&
    error.error?.code === API_ERROR_CODES.validation &&
    (error.error?.details?.length ?? 0) > 0;

/**
 * Read the required plan from a 403 `plan_required_error`: first from the
 * `plan_type` detail (`actual: free, requerido: pro`), then from the backend
 * message (`Esta funcionalidad requiere el plan PRO`). Returns null for the
 * generic 403.
 */
export const parseRequiredPlan = (
    error: ErrorResponseType | null | undefined,
): string | null => {
    const detail = error?.error?.details?.find((item) => item.field === "plan_type");
    const detailMatch = detail?.message?.match(/requerido:\s*([a-z]+)/i);
    if (detailMatch?.[1]) return detailMatch[1].toLowerCase();

    const messageMatch = error?.error?.message?.match(/requiere el plan\s+([a-z]+)/i);
    if (messageMatch?.[1]) return messageMatch[1].toLowerCase();

    return null;
};

export type ApiErrorDecision =
    | {
        kind: "plan_required";
        message: string;
        requiredPlan: string | null;
        action: { label: string; to: typeof BILLING_ROUTE };
    }
    | {
        kind: "quota_exceeded";
        message: string;
        action: { label: string; to: typeof BILLING_ROUTE };
    }
    | { kind: "field_validation" }
    | { kind: "message"; message: string }
    | { kind: "none" };

/**
 * Decide how an API failure is surfaced. Gate failures carry an upgrade path,
 * field validation stays for `mapErrors`, and every other failure keeps the
 * existing message/fallback behavior.
 */
export const resolveApiError = (
    error: ErrorResponseType | null | undefined,
    fallback?: string,
): ApiErrorDecision => {
    if (isPlanRequiredError(error)) {
        return {
            kind: "plan_required",
            message: getApiErrorMessage(error, fallback) ?? "Esta funcionalidad requiere un plan superior",
            requiredPlan: parseRequiredPlan(error),
            action: { label: PLAN_UPGRADE_ACTION_LABEL, to: BILLING_ROUTE },
        };
    }

    if (isQuotaExceededError(error)) {
        return {
            kind: "quota_exceeded",
            message: getApiErrorMessage(error, fallback) ?? "Superaste el límite de tu plan",
            action: { label: QUOTA_UPGRADE_ACTION_LABEL, to: BILLING_ROUTE },
        };
    }

    if (isFieldValidationError(error)) {
        return fallback
            ? { kind: "message", message: fallback }
            : { kind: "field_validation" };
    }

    const message = getApiErrorMessage(error, fallback);
    if (message) return { kind: "message", message };
    return { kind: "none" };
};

/** Pick the first query error that is a 403 `plan_required_error`. */
export const selectPlanRequiredError = (
    ...errors: unknown[]
): ErrorResponseType | null => {
    for (const error of errors) {
        const candidate = error as ErrorResponseType | null | undefined;
        if (isPlanRequiredError(candidate)) return candidate ?? null;
    }
    return null;
};

/**
 * Resolve the message to surface for a failed API call.
 *
 * Field-level validation failures belong to the forms (`mapErrors`), so they are
 * suppressed here and `fallback` is returned instead. Every other failure with a
 * message surfaces it, including 403/409 responses that carry `details`.
 */
export const getApiErrorMessage = (
    error: ErrorResponseType | null | undefined,
    fallback?: string,
): string | undefined => {
    if (error?.success === false && !isFieldValidationError(error) && error.error?.message) {
        return error.error.message;
    }
    return fallback;
};

/**
 * Show exactly one toast for a failed mutation, unless there is nothing to say.
 * 403 `plan_required_error` and 409 `quota_exceeded_error` add an upgrade action
 * navigating to billing; every other error keeps the previous behavior.
 *
 * @param fallback message used when the error carries no toastable message
 *   (pass one when the mutation has no field-level error handling of its own).
 */
export const notifyApiError = (
    notifier: ErrorNotifier,
    error: ErrorResponseType | null | undefined,
    fallback?: string,
    options?: NotifyApiErrorOptions,
): void => {
    const decision = resolveApiError(error, fallback);

    if (decision.kind === "plan_required" || decision.kind === "quota_exceeded") {
        notifier.error(decision.message, {
            action: {
                label: decision.action.label,
                onClick: () => {
                    if (options?.onAction) {
                        options.onAction(decision.action.to);
                        return;
                    }
                    if (typeof window !== "undefined") {
                        window.location.assign(decision.action.to);
                    }
                },
            },
        });
        return;
    }

    if (decision.kind === "message") {
        notifier.error(decision.message);
    }
};
