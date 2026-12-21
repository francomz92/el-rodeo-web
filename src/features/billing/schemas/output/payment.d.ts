/**
 * Type projection of GET /billing/payments (CursorPage[PaymentSchema])
 * (`billing-subscriptions.md` §2).
 */

export type PaymentStatus = "pending" | "approved" | "rejected";

export type PaymentResponseSchema = {
    id: string;
    status: PaymentStatus;
    amount: string | number;
    currency: string;
    description: string | null;
    payment_method: string | null;
    paid_at: string | null;
    created_at: string;
};

export type PaymentListResponseSchema = {
    items: PaymentResponseSchema[];
    cursor: string | null;
    next_cursor: string | null;
    total: number;
    has_next: boolean;
};
