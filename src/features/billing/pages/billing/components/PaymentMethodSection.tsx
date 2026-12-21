import { useState } from "react";

import { Card, CardContent, CardHeader } from "@components/ui/card";

import type { SubscriptionResponseSchema } from "@billing/schemas/output/subscription";
import { useUpdatePaymentMethod } from "@billing/hooks/subscription";

import CardTokenizationForm from "./CardTokenizationForm";

interface PaymentMethodSectionProps {
    subscription: SubscriptionResponseSchema | null;
    canManage: boolean;
    amount?: string;
}

const PaymentMethodSection: React.FC<PaymentMethodSectionProps> = ({
    subscription,
    canManage,
    amount,
}) => {
    const { updatePaymentMethod, isUpdatingPaymentMethod } = useUpdatePaymentMethod();
    const [formKey, setFormKey] = useState(0);

    if (!canManage) return null;

    return (
        <Card className="p-0">
            <CardHeader className="gap-2 px-6 pt-4 pb-4 border-b border-border">
                <h2 className="text-base font-medium text-card-foreground">Método de pago</h2>
            </CardHeader>
            <CardContent className="p-6 flex flex-col gap-4">
                {!subscription ? (
                    <p className="text-sm text-muted-foreground">
                        Se requiere una suscripción existente para actualizar el método de pago.
                    </p>
                ) : (
                    <>
                        <p className="text-sm text-muted-foreground">
                            Ingresá una nueva tarjeta para actualizar el método de pago de la
                            suscripción.
                        </p>
                        <CardTokenizationForm
                            key={formKey}
                            onToken={(card_token_id) =>
                                updatePaymentMethod(
                                    { subscriptionId: subscription.id, data: { card_token_id } },
                                    { onSuccess: () => setFormKey((key) => key + 1) },
                                )
                            }
                            isSubmitting={isUpdatingPaymentMethod}
                            amount={amount}
                        />
                    </>
                )}
            </CardContent>
        </Card>
    );
};

export default PaymentMethodSection;
