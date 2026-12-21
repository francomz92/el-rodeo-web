import { describe, expect, it, vi } from "vitest";

import { getApiErrorMessage, notifyApiError } from "../src/features/shared/utils/errors.utils";
import { mapErrors } from "../src/features/shared/utils/forms.utils";

const apiError = (overrides: Record<string, unknown> = {}) => ({
    success: false,
    error: {
        code: "validation_error",
        message: "Error de validación",
        details: [],
        ...overrides,
    },
    timestamp: "2026-12-19T10:00:00Z",
});

const emptyForm = () => ({ setError: vi.fn(), errors: {} });

describe("mapErrors", () => {
    it("maps each field detail to its form field", () => {
        const form = emptyForm();

        mapErrors({
            form,
            error: apiError({
                details: [
                    { field: "code", message: "El código debe tener 6 dígitos" },
                    { field: "new_password", message: "La contraseña debe tener al menos 8 caracteres" },
                ],
            }),
        });

        expect(form.setError).toHaveBeenNthCalledWith(1, "code", {
            message: "El código debe tener 6 dígitos",
        });
        expect(form.setError).toHaveBeenNthCalledWith(2, "new_password", {
            message: "La contraseña debe tener al menos 8 caracteres",
        });
    });

    it("maps a nested field path to its last segment", () => {
        const form = emptyForm();

        mapErrors({
            form,
            error: apiError({ details: [{ field: "body.code", message: "Inválido" }] }),
        });

        expect(form.setError).toHaveBeenCalledWith("code", { message: "Inválido" });
    });

    it("does nothing when the error carries no details", () => {
        const form = emptyForm();

        mapErrors({
            form,
            error: apiError({ message: "El código es inválido o ya venció. Pedí uno nuevo." }),
        });

        expect(form.setError).not.toHaveBeenCalled();
    });
});

describe("confirm 422 failures", () => {
    it("surfaces the invalid-or-expired code message when details are empty", () => {
        const error = apiError({ message: "El código es inválido o ya venció. Pedí uno nuevo." });
        const notifier = { error: vi.fn() };

        expect(getApiErrorMessage(error)).toBe("El código es inválido o ya venció. Pedí uno nuevo.");
        notifyApiError(notifier, error);

        expect(notifier.error).toHaveBeenCalledTimes(1);
        expect(notifier.error).toHaveBeenCalledWith("El código es inválido o ya venció. Pedí uno nuevo.");
    });

    it("surfaces the same-password message when details are empty", () => {
        const error = apiError({ message: "La nueva contraseña debe ser diferente" });

        expect(getApiErrorMessage(error)).toBe("La nueva contraseña debe ser diferente");
    });

    it("leaves a field-level validation failure to the form", () => {
        const error = apiError({
            details: [{ field: "code", message: "El código debe tener 6 dígitos" }],
        });
        const notifier = { error: vi.fn() };

        expect(getApiErrorMessage(error)).toBeUndefined();
        notifyApiError(notifier, error);

        expect(notifier.error).not.toHaveBeenCalled();
    });
});

describe("429 rate limit", () => {
    it("surfaces the backend message even though it carries a rate_limit detail", () => {
        const error = apiError({
            code: "rate_limit_exceeded_error",
            message: "Demasiadas solicitudes. Intentá de nuevo en un minuto.",
            details: [{ field: "rate_limit", message: "3 per 1 minute" }],
        });
        const notifier = { error: vi.fn() };

        expect(getApiErrorMessage(error)).toBe("Demasiadas solicitudes. Intentá de nuevo en un minuto.");
        notifyApiError(notifier, error);

        expect(notifier.error).toHaveBeenCalledTimes(1);
        expect(notifier.error).toHaveBeenCalledWith("Demasiadas solicitudes. Intentá de nuevo en un minuto.");
    });
});
