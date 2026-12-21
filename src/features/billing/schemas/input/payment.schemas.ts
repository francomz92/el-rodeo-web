import { parseAsInteger, parseAsString, type inferParserType } from "nuqs";

/**
 * `GET /billing/payments` query params: limit, cursor and order_by only.
 * `offset` is deprecated by the backend and deliberately omitted.
 */
export const PaymentListQueryParamsSchema = {
    limit: parseAsInteger.withDefault(20),
    cursor: parseAsString,
    order_by: parseAsString.withDefault("id"),
};

export type PaymentListQueryParams = inferParserType<typeof PaymentListQueryParamsSchema>;

export type PaymentListRequestParams = Partial<PaymentListQueryParams>;
