import { formatString } from "@shared/utils/strings.utils";
import type { IHttpClient } from "@shared/interfaces/http/clients";

import { BILLING_ENDPOINTS } from "../../constants";
import type {
    CreateSubscriptionType,
    PlanChangeType,
    UpdatePaymentMethodType,
} from "../../schemas/input/subscription.schemas";
import type {
    SubscriptionListResponseSchema,
    SubscriptionResponseSchema,
} from "../../schemas/output/subscription";
import type { PlanChangeResponseSchema } from "../../schemas/output/planChange";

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

    changePlan(data: PlanChangeType): Promise<PlanChangeResponseSchema> {
        return this.httpClient.put(BILLING_ENDPOINTS.changePlan, { ...data });
    }

    create(data: CreateSubscriptionType): Promise<SubscriptionResponseSchema> {
        return this.httpClient.post(BILLING_ENDPOINTS.createSubscription, { ...data });
    }

    cancel(subscriptionId: string): Promise<SubscriptionResponseSchema> {
        return this.httpClient.post(
            formatString(BILLING_ENDPOINTS.cancelSubscription, { subscriptionId }),
            {},
        );
    }

    updatePaymentMethod(
        subscriptionId: string,
        data: UpdatePaymentMethodType,
    ): Promise<SubscriptionResponseSchema> {
        return this.httpClient.post(
            formatString(BILLING_ENDPOINTS.updatePaymentMethod, { subscriptionId }),
            { ...data },
        );
    }
}

export default SubscriptionAPI;
