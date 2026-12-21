import { describe, expect, it } from "vitest";

import {
    CreateSubscriptionValidationSchema,
    PlanChangeValidationSchema,
    UpdatePaymentMethodValidationSchema,
} from "../src/features/billing/schemas/input/subscription.schemas";
import { PaymentListQueryParamsSchema } from "../src/features/billing/schemas/input/payment.schemas";

describe("billing input schemas", () => {
    it("accepts every documented plan_type for a plan change and rejects unknown values", () => {
        for (const planType of ["free", "pro", "enterprise"] as const) {
            expect(PlanChangeValidationSchema.safeParse({ plan_type: planType }).success).toBe(true);
        }

        expect(PlanChangeValidationSchema.safeParse({ plan_type: "gold" }).success).toBe(false);
        expect(PlanChangeValidationSchema.safeParse({}).success).toBe(false);
    });

    it("requires a paid plan_type and a non-empty card token to create a subscription", () => {
        expect(
            CreateSubscriptionValidationSchema.safeParse({
                plan_type: "pro",
                card_token_id: "token-123",
            }).success,
        ).toBe(true);
        expect(
            CreateSubscriptionValidationSchema.safeParse({
                plan_type: "enterprise",
                card_token_id: "token-123",
            }).success,
        ).toBe(true);
        expect(
            CreateSubscriptionValidationSchema.safeParse({
                plan_type: "gold",
                card_token_id: "token-123",
            }).success,
        ).toBe(false);
        expect(
            CreateSubscriptionValidationSchema.safeParse({
                plan_type: "pro",
                card_token_id: "",
            }).success,
        ).toBe(false);
        expect(
            CreateSubscriptionValidationSchema.safeParse({
                plan_type: "pro",
                card_token_id: "   ",
            }).success,
        ).toBe(false);
        expect(
            CreateSubscriptionValidationSchema.safeParse({ plan_type: "pro" }).success,
        ).toBe(false);
    });

    it("requires a non-empty card token to update the payment method", () => {
        expect(
            UpdatePaymentMethodValidationSchema.safeParse({ card_token_id: "token-123" }).success,
        ).toBe(true);
        expect(
            UpdatePaymentMethodValidationSchema.safeParse({ card_token_id: "" }).success,
        ).toBe(false);
        expect(
            UpdatePaymentMethodValidationSchema.safeParse({ card_token_id: "  " }).success,
        ).toBe(false);
        expect(UpdatePaymentMethodValidationSchema.safeParse({}).success).toBe(false);
    });

    it("exposes only limit, cursor and order_by for payments (never deprecated offset)", () => {
        expect(Object.keys(PaymentListQueryParamsSchema)).toEqual([
            "limit",
            "cursor",
            "order_by",
        ]);
        expect("offset" in PaymentListQueryParamsSchema).toBe(false);
    });
});
