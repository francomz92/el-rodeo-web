import type { IHttpClient } from "@shared/interfaces/http/clients";

import { BILLING_ENDPOINTS } from "../../constants";
import type { PaymentListRequestParams } from "../../schemas/input/payment.schemas";
import type { PaymentListResponseSchema } from "../../schemas/output/payment";

class PaymentAPI {
    private httpClient: IHttpClient;

    constructor(httpClient: IHttpClient) {
        this.httpClient = httpClient;
    }

    getList(queryParams: PaymentListRequestParams = {}): Promise<PaymentListResponseSchema> {
        const params = Object.fromEntries(
            Object.entries(queryParams).filter(
                ([, value]) => value !== undefined && value !== null && value !== "",
            ),
        );
        return this.httpClient.get(BILLING_ENDPOINTS.getPayments, params);
    }
}

export default PaymentAPI;
