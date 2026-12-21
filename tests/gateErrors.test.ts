import { describe, expect, it, vi } from "vitest";

import {
    BILLING_ROUTE,
    notifyApiError,
    parseRequiredPlan,
    resolveApiError,
    selectPlanRequiredError,
} from "../src/features/shared/utils/errors.utils";

const planRequiredError = (
    details: { field?: string; message?: string }[] = [
        { field: "plan_type", message: "actual: free, requerido: pro" },
    ],
) => ({
    success: false,
    error: {
        code: "plan_required_error",
        message: "Esta funcionalidad requiere el plan PRO",
        details,
    },
});

const quotaExceededError = () => ({
    success: false,
    error: {
        code: "quota_exceeded_error",
        message: "Cuota 'animals' excedida: 50 en uso, límite 50",
        details: [],
    },
});

const validationError = () => ({
    success: false,
    error: {
        code: "validation_error",
        message: "Los datos enviados no son válidos",
        details: [{ field: "name", message: "Requerido" }],
    },
});

describe("parseRequiredPlan", () => {
    it("reads the required plan from the plan_type detail", () => {
        expect(parseRequiredPlan(planRequiredError())).toBe("pro");
    });

    it("falls back to the backend message when there are no details", () => {
        expect(
            parseRequiredPlan({
                success: false,
                error: {
                    code: "plan_required_error",
                    message: "Esta funcionalidad requiere el plan ENTERPRISE",
                    details: [],
                },
            }),
        ).toBe("enterprise");
    });

    it("returns null for the generic plan_required_error", () => {
        expect(
            parseRequiredPlan({
                success: false,
                error: {
                    code: "plan_required_error",
                    message: "Esta funcionalidad requiere un plan superior",
                    details: [],
                },
            }),
        ).toBeNull();
    });
});

describe("resolveApiError", () => {
    it("classifies a 403 plan_required_error as an upgrade wall decision", () => {
        expect(resolveApiError(planRequiredError())).toEqual({
            kind: "plan_required",
            message: "Esta funcionalidad requiere el plan PRO",
            requiredPlan: "pro",
            action: { label: "Mejorar plan", to: BILLING_ROUTE },
        });
    });

    it("classifies a generic 403 plan_required_error without a required plan", () => {
        const error = {
            success: false,
            error: {
                code: "plan_required_error",
                message: "Esta funcionalidad requiere un plan superior",
                details: [],
            },
        };

        expect(resolveApiError(error)).toEqual({
            kind: "plan_required",
            message: "Esta funcionalidad requiere un plan superior",
            requiredPlan: null,
            action: { label: "Mejorar plan", to: BILLING_ROUTE },
        });
    });

    it("classifies a 409 quota_exceeded_error with message and upgrade action", () => {
        expect(resolveApiError(quotaExceededError())).toEqual({
            kind: "quota_exceeded",
            message: "Cuota 'animals' excedida: 50 en uso, límite 50",
            action: { label: "Ver planes", to: BILLING_ROUTE },
        });
    });

    it("classifies field validation errors so they stay out of toasts", () => {
        expect(resolveApiError(validationError())).toEqual({ kind: "field_validation" });
    });

    it("preserves the fallback toast for field validation when a fallback is provided", () => {
        expect(resolveApiError(validationError(), "Fallo")).toEqual({
            kind: "message",
            message: "Fallo",
        });
    });

    it("keeps other structural errors as plain messages", () => {
        expect(
            resolveApiError({
                success: false,
                error: { code: "not_found_error", message: "No encontrado", details: [] },
            }),
        ).toEqual({ kind: "message", message: "No encontrado" });
    });

    it("uses the fallback for a non-toastable error and returns none without one", () => {
        expect(resolveApiError({ success: true }, "Fallo")).toEqual({
            kind: "message",
            message: "Fallo",
        });
        expect(resolveApiError({ success: true })).toEqual({ kind: "none" });
    });
});

describe("selectPlanRequiredError", () => {
    it("returns the first plan_required_error and ignores other failures", () => {
        expect(selectPlanRequiredError(null, quotaExceededError(), planRequiredError())).toEqual(
            planRequiredError(),
        );
        expect(selectPlanRequiredError(quotaExceededError(), validationError())).toBeNull();
    });
});

describe("notifyApiError gate actions", () => {
    it("adds an upgrade action to a 403 plan_required_error toast", () => {
        const notifier = { error: vi.fn() };
        const onAction = vi.fn();

        notifyApiError(notifier, planRequiredError(), undefined, { onAction });

        expect(notifier.error).toHaveBeenCalledTimes(1);
        const [message, options] = notifier.error.mock.calls[0] as [
            string,
            { action: { label: string; onClick: () => void } },
        ];
        expect(message).toBe("Esta funcionalidad requiere el plan PRO");
        expect(options.action.label).toBe("Mejorar plan");
        options.action.onClick();
        expect(onAction).toHaveBeenCalledWith(BILLING_ROUTE);
    });

    it("adds an upgrade action to a 409 quota_exceeded_error toast", () => {
        const notifier = { error: vi.fn() };
        const onAction = vi.fn();

        notifyApiError(notifier, quotaExceededError(), undefined, { onAction });

        expect(notifier.error).toHaveBeenCalledTimes(1);
        const [message, options] = notifier.error.mock.calls[0] as [
            string,
            { action: { label: string; onClick: () => void } },
        ];
        expect(message).toBe("Cuota 'animals' excedida: 50 en uso, límite 50");
        expect(options.action.label).toBe("Ver planes");
        options.action.onClick();
        expect(onAction).toHaveBeenCalledWith(BILLING_ROUTE);
    });

    it("stays quiet for field validation errors and preserves plain error toasts", () => {
        const notifier = { error: vi.fn() };

        notifyApiError(notifier, validationError());
        expect(notifier.error).not.toHaveBeenCalled();

        notifyApiError(notifier, {
            success: false,
            error: { code: "not_found_error", message: "No encontrado", details: [] },
        });
        expect(notifier.error).toHaveBeenCalledWith("No encontrado");
    });
});
