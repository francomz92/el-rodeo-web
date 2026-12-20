import { formatString } from "@shared/utils/strings.utils";
import type { IHttpClient } from "@shared/interfaces/http/clients";

import { BILLING_ENDPOINTS } from "../../constants";
import type {
    SubscriptionListResponseSchema,
    SubscriptionResponseSchema,
} from "../../schemas/output/subscription";

class SubscriptionAPI {
    private httpClient: IHttpClient;

    constructor(httpClient: IHttpClient) {
        this.httpClient = httpClient;
    }

    getList(): Promise<SubscriptionListResponseSchema> {
        return this.httpClient.get(BILLING_ENDPOINTS.getSubscriptions);
    }

    getById(subscriptionId: string): Promise<SubscriptionResponseSchema> {
        return this.httpClient.get(formatString(BILLING_ENDPOINTS.getSubscription, { subscriptionId }));
    }
}

export default SubscriptionAPI;
