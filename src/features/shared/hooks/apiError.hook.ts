import { useNavigate } from "react-router-dom";

import type { ErrorResponseType } from "../schemas/output/responses.schemas";
import { notifyApiError } from "../utils/errors.utils";
import useToast from "./toast.hook";

/**
 * Central mutation error handler: gate errors surface an upgrade action that
 * navigates to billing inside the SPA, while every other error keeps the shared
 * `notifyApiError` behavior.
 */
const useApiErrorHandler = () => {
    const navigate = useNavigate();
    const toast = useToast();

    return (error: ErrorResponseType | null | undefined, fallback?: string) => {
        notifyApiError(toast, error, fallback, {
            onAction: (to) => navigate(to),
        });
    };
};

export default useApiErrorHandler;
