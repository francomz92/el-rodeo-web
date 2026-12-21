import { describe, expect, it, vi } from "vitest";

import {
    getApiErrorMessage,
    isFieldValidationError,
    isPlanRequiredError,
    isQuotaExceededError,
    notifyApiError,
} from "../src/features/shared/utils/errors.utils";

const structuralError = (overrides: Record<string, unknown> = {}) => ({
    success: false,
    error: {
        code: "validation_error",
        message: "No se pudo completar la operación",
        details: [],
        ...overrides,
    },
    timestamp: "2026-10-25T10:00:00Z",
});

describe("getApiErrorMessage", () => {
    it("returns the message of a structural error without field details", () => {
        expect(getApiErrorMessage(structuralError())).toBe("No se pudo completar la operación");
    });

    it("returns undefined when the error carries field-level details", () => {
        const error = structuralError({
            details: [{ field: "name", message: "Requerido" }],
        });

        expect(getApiErrorMessage(error)).toBeUndefined();
    });

    it("returns the fallback when field-level details are present", () => {
        const error = structuralError({
            details: [{ field: "name", message: "Requerido" }],
        });

        expect(getApiErrorMessage(error, "Fallo")).toBe("Fallo");
    });

    it("returns undefined when a structural error has no message", () => {
        expect(getApiErrorMessage(structuralError({ message: undefined }))).toBeUndefined();
    });

    it("returns undefined without a fallback for a non-structural error", () => {
        expect(getApiErrorMessage({ success: true })).toBeUndefined();
    });

    it("returns the fallback for a non-structural error", () => {
        expect(getApiErrorMessage({ success: true }, "Fallo")).toBe("Fallo");
    });

    it("does not throw on a missing error", () => {
        expect(getApiErrorMessage(undefined)).toBeUndefined();
        expect(getApiErrorMessage(null, "Fallo")).toBe("Fallo");
    });

    it("reads the message of a failed payload that has no details array", () => {
        const error = { success: false, error: { message: "Boom" } };

        expect(getApiErrorMessage(error)).toBe("Boom");
    });

    it("surfaces a 403 plan_required_error that carries plan details", () => {
        const error = structuralError({
            code: "plan_required_error",
            message: "Esta funcionalidad requiere el plan PRO",
            details: [{ field: "plan_type", message: "actual: free, requerido: pro" }],
        });

        expect(getApiErrorMessage(error)).toBe("Esta funcionalidad requiere el plan PRO");
    });

    it("surfaces a 409 quota_exceeded_error", () => {
        const error = structuralError({
            code: "quota_exceeded_error",
            message: "Cuota 'animals' excedida: 50 en uso, límite 50",
        });

        expect(getApiErrorMessage(error)).toBe("Cuota 'animals' excedida: 50 en uso, límite 50");
    });

    it("surfaces a 403 plan_required_error that carries no details", () => {
        const error = structuralError({
            code: "plan_required_error",
            message: "Esta funcionalidad requiere un plan superior",
        });

        expect(getApiErrorMessage(error)).toBe("Esta funcionalidad requiere un plan superior");
    });
});

describe("error guards", () => {
    it("recognizes a 403 plan_required_error", () => {
        expect(isPlanRequiredError({ success: false, error: { code: "plan_required_error" } })).toBe(true);
        expect(isPlanRequiredError({ success: false, error: { code: "quota_exceeded_error" } })).toBe(false);
        expect(isPlanRequiredError({ success: true })).toBe(false);
    });

    it("recognizes a 409 quota_exceeded_error", () => {
        expect(isQuotaExceededError({ success: false, error: { code: "quota_exceeded_error" } })).toBe(true);
        expect(isQuotaExceededError({ success: false, error: { code: "plan_required_error" } })).toBe(false);
        expect(isQuotaExceededError(undefined)).toBe(false);
    });

    it("recognizes field-level validation errors only when details are present", () => {
        const withDetails = structuralError({ details: [{ field: "email", message: "Requerido" }] });

        expect(isFieldValidationError(withDetails)).toBe(true);
        expect(isFieldValidationError(structuralError())).toBe(false);
        expect(isFieldValidationError(structuralError({ code: "plan_required_error", details: [{ field: "plan_type" }] }))).toBe(false);
    });
});

describe("notifyApiError", () => {
    it("toasts the structural error message exactly once", () => {
        const notifier = { error: vi.fn() };

        notifyApiError(notifier, structuralError());

        expect(notifier.error).toHaveBeenCalledTimes(1);
        expect(notifier.error).toHaveBeenCalledWith("No se pudo completar la operación");
    });

    it("keeps quiet when the error carries field-level details", () => {
        const notifier = { error: vi.fn() };
        const error = structuralError({ details: [{ field: "name", message: "Requerido" }] });

        notifyApiError(notifier, error);

        expect(notifier.error).not.toHaveBeenCalled();
    });

    it("toasts the message of a 403 plan_required_error even with details", () => {
        const notifier = { error: vi.fn() };
        const error = structuralError({
            code: "plan_required_error",
            message: "Esta funcionalidad requiere el plan PRO",
            details: [{ field: "plan_type", message: "actual: free, requerido: pro" }],
        });

        notifyApiError(notifier, error);

        expect(notifier.error).toHaveBeenCalledTimes(1);
        expect(notifier.error).toHaveBeenCalledWith(
            "Esta funcionalidad requiere el plan PRO",
            expect.objectContaining({
                action: expect.objectContaining({ label: "Mejorar plan" }),
            }),
        );
    });

    it("toasts the message of a 409 quota_exceeded_error exactly once", () => {
        const notifier = { error: vi.fn() };
        const error = structuralError({
            code: "quota_exceeded_error",
            message: "Cuota 'animals' excedida: 50 en uso, límite 50",
        });

        notifyApiError(notifier, error);

        expect(notifier.error).toHaveBeenCalledTimes(1);
        expect(notifier.error).toHaveBeenCalledWith(
            "Cuota 'animals' excedida: 50 en uso, límite 50",
            expect.objectContaining({
                action: expect.objectContaining({ label: "Ver planes" }),
            }),
        );
    });

    it("toasts the fallback when there is no toastable message", () => {
        const notifier = { error: vi.fn() };

        notifyApiError(notifier, { success: true }, "Error al exportar su información");

        expect(notifier.error).toHaveBeenCalledTimes(1);
        expect(notifier.error).toHaveBeenCalledWith("Error al exportar su información");
    });

    it("stays quiet when neither a message nor a fallback exists", () => {
        const notifier = { error: vi.fn() };

        notifyApiError(notifier, { success: true });

        expect(notifier.error).not.toHaveBeenCalled();
    });
});
