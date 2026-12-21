import { describe, expect, it } from "vitest";

import type { PlanResponseSchema } from "../src/features/billing/schemas/output/plan";
import { buildPlanGateCopy } from "../src/features/shared/utils/gates.utils";

const plan = (overrides: Partial<PlanResponseSchema> = {}): PlanResponseSchema => ({
    id: "plan-1",
    plan_type: "free",
    name: "Free",
    description: null,
    features: [
        { name: "cattle.read", enabled: true },
        { name: "reports.read", enabled: false },
    ],
    quotas: [{ name: "animals", limit: 50, description: "" }],
    price_monthly: { amount: 0, currency: "ARS" },
    price_yearly: { amount: 0, currency: "ARS" },
    is_active: true,
    ...overrides,
});

const planRequired = (
    message = "Esta funcionalidad requiere el plan PRO",
    details: { field?: string; message?: string }[] = [
        { field: "plan_type", message: "actual: free, requerido: pro" },
    ],
) => ({
    success: false,
    error: {
        code: "plan_required_error",
        message,
        details,
    },
});

describe("buildPlanGateCopy", () => {
    it("names the feature and required plan and links to billing", () => {
        const copy = buildPlanGateCopy(planRequired(), "Informes", {
            plan: plan(),
            featureKey: "reports.read",
        });

        expect(copy.title).toContain("Informes");
        expect(copy.title).toContain("PRO");
        expect(copy.message).toBe("Esta funcionalidad requiere el plan PRO");
        expect(copy.currentPlanLabel).toBe("FREE");
        expect(copy.requiredPlanLabel).toBe("PRO");
        expect(copy.featureIncluded).toBe(false);
        expect(copy.actionLabel).toBe("Mejorar plan");
        expect(copy.to).toBe("/billing");
    });

    it("uses the tenant plan feature context when the feature is enabled", () => {
        const copy = buildPlanGateCopy(planRequired(), "Ganado", {
            plan: plan(),
            featureKey: "cattle.read",
        });

        expect(copy.featureIncluded).toBe(true);
    });

    it("falls back to a generic required-plan title for a generic 403", () => {
        const copy = buildPlanGateCopy(
            planRequired("Esta funcionalidad requiere un plan superior", []),
            "Calendario",
        );

        expect(copy.title).toContain("Calendario");
        expect(copy.title).toContain("plan superior");
        expect(copy.message).toBe("Esta funcionalidad requiere un plan superior");
        expect(copy.requiredPlanLabel).toBeNull();
        expect(copy.currentPlanLabel).toBeNull();
        expect(copy.featureIncluded).toBeNull();
        expect(copy.to).toBe("/billing");
    });

    it("derives the required plan from the backend message when details are empty", () => {
        const copy = buildPlanGateCopy(
            planRequired("Esta funcionalidad requiere el plan ENTERPRISE", []),
            "Reporte de Ventas",
        );

        expect(copy.title).toContain("ENTERPRISE");
        expect(copy.requiredPlanLabel).toBe("ENTERPRISE");
    });
});
