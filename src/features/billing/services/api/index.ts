import { httpClient } from "@shared/utils/http/clients"

import SubscriptionAPI from "./subscription.api.service";
import PaymentAPI from "./payment.api.service";

export const subscriptionAPI = new SubscriptionAPI(httpClient);
export const paymentAPI = new PaymentAPI(httpClient);
