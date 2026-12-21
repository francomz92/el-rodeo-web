import type { ErrorResponseType } from "../schemas/output/responses.schemas";
import { isPlanRequiredError, isQuotaExceededError } from "./errors.utils";


interface MapErrorsProps {
    form: any;
    error: ErrorResponseType | Error;
}

export const mapErrors = ({ form, error }: MapErrorsProps) => {
    if (!Object.hasOwn(error, "error")) return;

    const result = error as ErrorResponseType
    // 403 plan_required_error and 409 quota_exceeded_error are structural gates,
    // never form field errors (quota-and-feature-gates.md §5/§8.1).
    if (isPlanRequiredError(result) || isQuotaExceededError(result)) return;

    result?.error?.details?.forEach((e) => {
        const field = e.field?.split(".").at(-1);
        form.setError(field as keyof typeof form.errors, { message: e.message! });
    });
};
