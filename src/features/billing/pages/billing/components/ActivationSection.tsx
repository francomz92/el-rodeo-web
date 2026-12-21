import { useState } from "react";

import { Card, CardContent, CardHeader } from "@components/ui/card";

import type { PlanType } from "@billing/schemas/output/plan";
import type { SubscriptionResponseSchema } from "@billing/schemas/output/subscription";
import { useActivateSubscription } from "@billing/hooks/subscription";
import {
    ACTIVATION_BLOCK_NOTICES,
    getActivationEligibility,
} from "@billing/utils/activation.utils";

import CardTokenizationForm from "./CardTokenizationForm";

interface ActivationSectionProps {
    subscription: SubscriptionResponseSchema | null;
    planType: PlanType | null;
    canManage: boolean;
    isTenantLoading: boolean;
    amount?: string;
}

const ActivationSection: React.FC<ActivationSectionProps> = ({
    subscription,
    planType,
    canManage,
    isTenantLoading,
    amount,
}) => {
    const { activate, isActivating } = useActivateSubscription();
    const [formKey, setFormKey] = useState(0);

    if (subscription?.status === "active") return null;
    if (isTenantLoading) return null;

    const eligibility = getActivationEligibility(subscription, planType);

    if (!eligibility.eligible) {
        return (
            <Card className="p-0">
                <CardHeader className="gap-2 px-6 pt-4 pb-4 border-b border-border">
                    <h2 className="text-base font-medium text-card-foreground">Activar suscripción</h2>
                </CardHeader>
                <CardContent className="p-6">
                    <p role="status" className="text-sm text-muted-foreground">
                        {ACTIVATION_BLOCK_NOTICES[eligibility.reason]}
                    </p>
                </CardContent>
            </Card>
        );
    }

    const planTypeToActivate = eligibility.planType;

    return (
        <Card className="p-0">
            <CardHeader className="gap-2 px-6 pt-4 pb-4 border-b border-border">
                <h2 className="text-base font-medium text-card-foreground">Activar suscripción</h2>
            </CardHeader>
            <CardContent className="p-6 flex flex-col gap-4">
                <p className="text-sm text-muted-foreground">
                    Activá tu suscripción del plan {planTypeToActivate.toUpperCase()} con tarjeta.
                    Se mantiene el plan actual de la suscripción.
                </p>
                {!canManage ? (
                    <p className="text-sm text-muted-foreground">
                        Solo el dueño de la cuenta puede activar la suscripción.
                    </p>
                ) : (
                    <CardTokenizationForm
                        key={formKey}
                        onToken={(card_token_id) =>
                            activate(
                                { plan_type: planTypeToActivate, card_token_id },
                                { onSuccess: () => setFormKey((key) => key + 1) },
                            )
                        }
                        isSubmitting={isActivating}
                        amount={amount}
                    />
                )}
            </CardContent>
        </Card>
    );
};

export default ActivationSection;
