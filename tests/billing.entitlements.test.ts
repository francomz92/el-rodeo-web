import { describe, expect, it } from "vitest";

import type { PlanResponseSchema } from "../src/features/billing/schemas/output/plan";
import type { SubscriptionResponseSchema } from "../src/features/billing/schemas/output/subscription";
import {
    isSubscriptionEntitled,
    isSubscriptionExpired,
    selectCurrentSubscription,
} from "../src/features/billing/utils/subscription.utils";
import {
    getQuotaLimit,
    isFeatureEnabled,
    isFeatureEntitled,
} from "../src/features/billing/utils/plan.utils";

const now = new Date("2026-12-19T12:00:00Z");

const subscription = (
    overrides: Partial<SubscriptionResponseSchema> = {},
): SubscriptionResponseSchema => ({
    id: "sub-1",
    tenant_id: "tenant-1",
    plan_id: "plan-1",
    status: "active",
    current_period_start: "2026-12-01T00:00:00Z",
    current_period_end: "2027-01-01T00:00:00Z",
    trial_end: null,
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
    features: [
        { name: "market.write", enabled: true },
        { name: "reports.read", enabled: false },
    ],
    quotas: [{ name: "animals", limit: 100, description: "" }],
    price_monthly: { amount: 15000, currency: "ARS" },
    price_yearly: { amount: 150000, currency: "ARS" },
    is_active: true,
    ...overrides,
});

describe("isSubscriptionEntitled", () => {
    it("grants an active subscription inside its period", () => {
        expect(isSubscriptionEntitled(subscription(), now)).toBe(true);
    });

    it("denies an active subscription past current_period_end", () => {
        const expired = subscription({ current_period_end: "2026-12-18T00:00:00Z" });

        expect(isSubscriptionExpired(expired, now)).toBe(true);
        expect(isSubscriptionEntitled(expired, now)).toBe(false);
    });

    it("grants a trial until trial_end", () => {
        const trial = subscription({
            status: "trial",
            current_period_end: null,
            trial_end: "2026-12-25T00:00:00Z",
        });

        expect(isSubscriptionEntitled(trial, now)).toBe(true);
    });

    it("denies a trial past trial_end without waiting for the nightly batch", () => {
        const trial = subscription({
            status: "trial",
            current_period_end: null,
            trial_end: "2026-12-18T00:00:00Z",
        });

        expect(isSubscriptionEntitled(trial, now)).toBe(false);
    });

    it("denies a trial with no dates at all (fail closed)", () => {
        const trial = subscription({ status: "trial", current_period_end: null, trial_end: null });

        expect(isSubscriptionEntitled(trial, now)).toBe(false);
    });

    it.each(["pending", "past_due", "paused", "canceled", "expired"] as const)(
        "denies status %s",
        (status) => {
            expect(isSubscriptionEntitled(subscription({ status }), now)).toBe(false);
        },
    );

    it("denies a missing subscription", () => {
        expect(isSubscriptionEntitled(null, now)).toBe(false);
        expect(isSubscriptionEntitled(undefined, now)).toBe(false);
    });

    it("treats the exact period boundary as still entitled and one millisecond past as denied", () => {
        const atBoundary = subscription({ current_period_end: now.toISOString() });
        const oneMsPast = subscription({ current_period_end: new Date(now.getTime() - 1).toISOString() });

        expect(isSubscriptionEntitled(atBoundary, now)).toBe(true);
        expect(isSubscriptionEntitled(oneMsPast, now)).toBe(false);
    });

    it("uses trial_end for trial boundaries", () => {
        const atBoundary = subscription({ status: "trial", current_period_end: null, trial_end: now.toISOString() });
        const oneMsPast = subscription({
            status: "trial",
            current_period_end: null,
            trial_end: new Date(now.getTime() - 1).toISOString(),
        });

        expect(isSubscriptionEntitled(atBoundary, now)).toBe(true);
        expect(isSubscriptionEntitled(oneMsPast, now)).toBe(false);
    });

    it("denies a trial whose trial_end is null but whose period has ended", () => {
        const futurePeriod = subscription({
            status: "trial",
            trial_end: null,
            current_period_end: "2026-12-25T00:00:00Z",
        });
        const pastPeriod = subscription({
            status: "trial",
            trial_end: null,
            current_period_end: "2026-12-18T00:00:00Z",
        });

        expect(isSubscriptionEntitled(futurePeriod, now)).toBe(true);
        expect(isSubscriptionEntitled(pastPeriod, now)).toBe(false);
    });
});

describe("plan gate helpers", () => {
    it("enables a feature only when present and enabled", () => {
        expect(isFeatureEnabled(plan(), "market.write")).toBe(true);
        expect(isFeatureEnabled(plan(), "reports.read")).toBe(false);
        expect(isFeatureEnabled(plan(), "reports.export")).toBe(false);
        expect(isFeatureEnabled(null, "market.write")).toBe(false);
    });

    it("reads quota limits and returns null when absent", () => {
        expect(getQuotaLimit(plan(), "animals")).toBe(100);
        expect(getQuotaLimit(plan(), "users")).toBeNull();
        expect(getQuotaLimit(null, "animals")).toBeNull();
    });

    it("requires an entitled subscription and an enabled feature", () => {
        expect(isFeatureEntitled(plan(), subscription(), "market.write", now)).toBe(true);
        expect(isFeatureEntitled(plan(), subscription(), "reports.read", now)).toBe(false);
        expect(isFeatureEntitled(plan(), subscription({ status: "expired" }), "market.write", now)).toBe(false);
        expect(isFeatureEntitled(plan(), null, "market.write", now)).toBe(false);
        expect(isFeatureEntitled(null, subscription(), "market.write", now)).toBe(false);
    });
});

describe("selectCurrentSubscription", () => {
    it("returns null for an empty or missing list", () => {
        expect(selectCurrentSubscription([], now)).toBeNull();
        expect(selectCurrentSubscription(undefined, now)).toBeNull();
    });

    it("prefers the entitled row even when a newer row is expired", () => {
        const entitledTrial = subscription({
            id: "trial",
            status: "trial",
            current_period_start: "2026-11-01T00:00:00Z",
            current_period_end: null,
            trial_end: "2026-12-30T00:00:00Z",
        });
        const newerExpired = subscription({
            id: "expired",
            status: "expired",
            current_period_start: "2026-12-10T00:00:00Z",
        });

        expect(selectCurrentSubscription([newerExpired, entitledTrial], now)?.id).toBe("trial");
    });

    it("falls back to the most recently started row when none is entitled", () => {
        const older = subscription({ id: "older", status: "expired", current_period_start: "2026-01-01T00:00:00Z" });
        const newer = subscription({ id: "newer", status: "canceled", current_period_start: "2026-06-01T00:00:00Z" });

        expect(selectCurrentSubscription([older, newer], now)?.id).toBe("newer");
        expect(selectCurrentSubscription([newer, older], now)?.id).toBe("newer");
    });
});
