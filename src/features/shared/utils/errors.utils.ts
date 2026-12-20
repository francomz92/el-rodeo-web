import { API_ERROR_CODES, type ErrorResponseType } from "../schemas/output/responses.schemas";


/** Minimal toast surface required by the shared error helpers. */
export interface ErrorNotifier {
    error: (message: string) => void;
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
 *
 * @param fallback message used when the error carries no toastable message
 *   (pass one when the mutation has no field-level error handling of its own).
 */
export const notifyApiError = (
    notifier: ErrorNotifier,
    error: ErrorResponseType | null | undefined,
    fallback?: string,
): void => {
    const message = getApiErrorMessage(error, fallback);
    if (message) notifier.error(message);
};
