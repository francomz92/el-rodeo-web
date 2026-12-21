export type SplitPaymentMethod = {
    brand: string | null;
    type: string | null;
};

/**
 * PaymentSchema.payment_method is `"<card_brand>|<payment_type_id>"` (for
 * example `"visa|credit_card"`), or partial if one side is missing
 * (`billing-subscriptions.md` §3.1/§8.7).
 */
export const splitPaymentMethod = (
    paymentMethod: string | null | undefined,
): SplitPaymentMethod => {
    if (!paymentMethod) {
        return { brand: null, type: null };
    }

    const [brand, type] = paymentMethod.split("|");
    return {
        brand: brand?.trim() || null,
        type: type?.trim() || null,
    };
};
