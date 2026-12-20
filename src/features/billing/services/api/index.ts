import { httpClient } from "@shared/utils/http/clients"

import SubscriptionAPI from "./subscription.api.service";

export const subscriptionAPI = new SubscriptionAPI(httpClient);
