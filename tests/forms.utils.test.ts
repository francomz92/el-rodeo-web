import { describe, expect, it, vi } from "vitest";

import { mapErrors } from "../src/features/shared/utils/forms.utils";

const fakeForm = () => ({
    setError: vi.fn(),
    errors: {},
});

const apiError = (
    code: string,
    details: { field?: string; message?: string }[],
) => ({
    success: false,
    error: {
        code,
        message: "Error de API",
        details,
    },
});

describe("mapErrors", () => {
    it("maps field validation details into the form", () => {
        const form = fakeForm();

        mapErrors({
            form,
            error: apiError("validation_error", [{ field: "name", message: "Requerido" }]),
        });

        expect(form.setError).toHaveBeenCalledTimes(1);
        expect(form.setError).toHaveBeenCalledWith("name", { message: "Requerido" });
    });

    it("maps dotted field names to their last segment", () => {
        const form = fakeForm();

        mapErrors({
            form,
            error: apiError("validation_error", [
                { field: "animal.name", message: "Requerido" },
            ]),
        });

        expect(form.setError).toHaveBeenCalledWith("name", { message: "Requerido" });
    });

    it("ignores a 403 plan_required_error even when it carries plan_type details", () => {
        const form = fakeForm();

        mapErrors({
            form,
            error: apiError("plan_required_error", [
                { field: "plan_type", message: "actual: free, requerido: pro" },
            ]),
        });

        expect(form.setError).not.toHaveBeenCalled();
    });

    it("ignores a 409 quota_exceeded_error", () => {
        const form = fakeForm();

        mapErrors({
            form,
            error: apiError("quota_exceeded_error", [
                { field: "animals", message: "Cuota excedida" },
            ]),
        });

        expect(form.setError).not.toHaveBeenCalled();
    });

    it("ignores plain Error instances without an API error envelope", () => {
        const form = fakeForm();

        mapErrors({ form, error: new Error("boom") });

        expect(form.setError).not.toHaveBeenCalled();
    });
});
