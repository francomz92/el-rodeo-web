import { describe, expect, it } from "vitest";

import type { PlanResponseSchema } from "../src/features/billing/schemas/output/plan";
import type { SubscriptionResponseSchema } from "../src/features/billing/schemas/output/subscription";
import type { PlanChangeResponseSchema } from "../src/features/billing/schemas/output/planChange";
import {
    ACTIVATION_BLOCK_NOTICES,
    getActivationEligibility,
} from "../src/features/billing/utils/activation.utils";
import { classifyPlanChangeOutcome } from "../src/features/billing/utils/planChange.utils";
import { splitPaymentMethod } from "../src/features/billing/utils/payment.utils";
import {
    canManageSubscription,
    canReadSubscription,
    canViewPayments,
} from "../src/features/billing/utils/permissions.utils";

const subscription = (
    overrides: Partial<SubscriptionResponseSchema> = {},
): SubscriptionResponseSchema => ({
    id: "sub-1",
    tenant_id: "tenant-1",
    plan_id: "plan-1",
    status: "trial",
    current_period_start: "2026-12-01T00:00:00Z",
    current_period_end: "2026-12-15T00:00:00Z",
    trial_end: "2026-12-15T00:00:00Z",
    canceled_at: null,
    billing_date: null,
    gateway_card_id: null,
    gateway_subscription_id: null,
    ...overrides,
});

const plan = (overrides: Partial<PlanResponseSchema> = {}): PlanResponseSchema => ({
    id: "plan-1",
    plan_type: "pro",
    name: "Pro",
    description: null,
    features: [],
    quotas: [],
    price_monthly: { amount: 15000, currency: "ARS" },
    price_yearly: { amount: 150000, currency: "ARS" },
    is_active: true,
    ...overrides,
});

describe("getActivationEligibility", () => {
    it("allows activation of a trial on its current paid plan", () => {
        expect(getActivationEligibility(subscription({ status: "trial" }), "pro")).toEqual({
            eligible: true,
            planType: "pro",
        });
    });

    it("allows reactivation of a canceled subscription on its current paid plan", () => {
        expect(
            getActivationEligibility(subscription({ status: "canceled" }), "enterprise"),
        ).toEqual({
            eligible: true,
            planType: "enterprise",
        });
    });

    it("blocks expired subscriptions (backend gap 3.7: POST does not update plan_id)", () => {
        expect(getActivationEligibility(subscription({ status: "expired" }), "pro")).toEqual({
            eligible: false,
            reason: "expired",
        });
        expect(ACTIVATION_BLOCK_NOTICES.expired).toContain("gap 3.7");
        expect(ACTIVATION_BLOCK_NOTICES.expired).toContain("plan");
    });

    it("blocks the free plan even for trial or canceled subscriptions", () => {
        expect(getActivationEligibility(subscription({ status: "trial" }), "free")).toEqual({
            eligible: false,
            reason: "free_plan",
        });
        expect(getActivationEligibility(subscription({ status: "canceled" }), "free")).toEqual({
            eligible: false,
            reason: "free_plan",
        });
        expect(getActivationEligibility(subscription(), null)).toEqual({
            eligible: false,
            reason: "free_plan",
        });
    });

    it("blocks statuses that cannot be activated", () => {
        for (const status of ["active", "pending", "past_due", "paused"] as const) {
            expect(getActivationEligibility(subscription({ status }), "pro")).toEqual({
                eligible: false,
                reason: "unsupported_status",
            });
        }
    });

    it("blocks a missing subscription row", () => {
        expect(getActivationEligibility(null, "pro")).toEqual({
            eligible: false,
            reason: "missing_subscription",
        });
        expect(getActivationEligibility(undefined, plan().plan_type)).toEqual({
            eligible: false,
            reason: "missing_subscription",
        });
    });
});

describe("classifyPlanChangeOutcome", () => {
    const base: PlanChangeResponseSchema = {
        subscription: subscription({ status: "active" }),
        checkout_url: null,
        quota_warnings: [],
    };

    it("classifies a response with checkout_url as checkout", () => {
        expect(
            classifyPlanChangeOutcome({
                ...base,
                checkout_url: "https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=1",
            }),
        ).toEqual({
            outcome: "checkout",
            checkoutUrl: "https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=1",
        });
    });

    it("classifies a downgrade with quota warnings as warnings", () => {
        const warnings = [{ resource: "animals", current_usage: 130, limit: 100 }];

        expect(
            classifyPlanChangeOutcome({
                ...base,
                quota_warnings: warnings,
            }),
        ).toEqual({
            outcome: "warnings",
            quotaWarnings: warnings,
        });
    });

    it("classifies no checkout and no warnings as a no-op", () => {
        expect(classifyPlanChangeOutcome(base)).toEqual({ outcome: "noop" });
    });

    it("prefers checkout when both checkout_url and quota warnings are present", () => {
        expect(
            classifyPlanChangeOutcome({
                ...base,
                checkout_url: "https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=1",
                quota_warnings: [{ resource: "animals", current_usage: 130, limit: 100 }],
            }).outcome,
        ).toBe("checkout");
    });
});

describe("splitPaymentMethod", () => {
    it("splits a full payment_method into brand and type", () => {
        expect(splitPaymentMethod("visa|credit_card")).toEqual({
            brand: "visa",
            type: "credit_card",
        });
    });

    it("keeps a partial value when one side is missing", () => {
        expect(splitPaymentMethod("visa")).toEqual({ brand: "visa", type: null });
        expect(splitPaymentMethod("|credit_card")).toEqual({ brand: null, type: "credit_card" });
        expect(splitPaymentMethod("visa|")).toEqual({ brand: "visa", type: null });
    });

    it("returns nulls for missing values", () => {
        expect(splitPaymentMethod(null)).toEqual({ brand: null, type: null });
        expect(splitPaymentMethod(undefined)).toEqual({ brand: null, type: null });
        expect(splitPaymentMethod("")).toEqual({ brand: null, type: null });
    });
});

describe("billing role permissions", () => {
    it("allows OWNER and SUPERADMIN to manage subscription mutations", () => {
        expect(canManageSubscription("owner")).toBe(true);
        expect(canManageSubscription("super_admin")).toBe(true);
    });

    it("denies subscription mutations to lower roles and unknown roles", () => {
        for (const role of ["viewer", "editor", "admin", null, undefined, "unknown"]) {
            expect(canManageSubscription(role)).toBe(false);
        }
    });

    it("allows ADMIN+ to view payments", () => {
        expect(canViewPayments("admin")).toBe(true);
        expect(canViewPayments("owner")).toBe(true);
        expect(canViewPayments("super_admin")).toBe(true);
    });

    it("denies payments to lower roles", () => {
        for (const role of ["viewer", "editor", null, undefined, "unknown"]) {
            expect(canViewPayments(role)).toBe(false);
        }
    });

    it("allows any authenticated tenant role to read subscription state", () => {
        for (const role of ["viewer", "editor", "admin", "owner", "super_admin"]) {
            expect(canReadSubscription(role)).toBe(true);
        }
        for (const role of [null, undefined, "unknown"]) {
            expect(canReadSubscription(role)).toBe(false);
        }
    });
});
