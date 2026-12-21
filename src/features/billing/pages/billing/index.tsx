import { useState } from "react";

import { Button } from "@components/ui/button";
import { Card, CardContent, CardHeader } from "@components/ui/card";
import { WaveSpinner } from "@components/index";
import { useProfile } from "@auth/hooks/profile";

import {
    useCancelSubscription,
    useSubscriptionState,
} from "@billing/hooks/subscription";
import {
    canManageSubscription,
    canViewPayments,
} from "@billing/utils/permissions.utils";

import {
    ActivationSection,
    CancelSubscriptionDialog,
    PaymentMethodSection,
    PaymentsSection,
    PlanChangeSection,
    SubscriptionSummary,
} from "./components";

const Billing: React.FC = () => {
    const { user, userTenant, isLoadingTenant } = useProfile();
    const {
        subscription,
        isPending: subscriptionIsPending,
        isError: subscriptionIsError,
        refetch: refetchSubscription,
    } = useSubscriptionState();
    const { cancel, isCanceling } = useCancelSubscription();
    const [showCancelDialog, setShowCancelDialog] = useState(false);

    const role = user?.role;
    const planType = userTenant?.plan?.plan_type ?? null;
    const planAmount = userTenant?.plan?.price_monthly?.amount;
    const amount = planAmount !== undefined && planAmount !== null ? String(planAmount) : undefined;
    const canManage = canManageSubscription(role);
    const canViewPaymentHistory = canViewPayments(role);

    return (
        <section className="py-4 sm:py-8 lg:py-12">
            {isCanceling && <WaveSpinner />}
            <div className="max-w-7xl xl:px-16 lg:px-8 px-4 mx-auto flex flex-col gap-6">
                <div>
                    <h1 className="text-xl font-semibold text-foreground">Facturación</h1>
                    <p className="text-sm text-muted-foreground">
                        Estado de tu suscripción, cambios de plan y pagos.
                    </p>
                </div>

                {subscriptionIsPending && (
                    <Card className="p-0">
                        <CardContent className="p-6 text-sm text-muted-foreground">
                            Cargando suscripción...
                        </CardContent>
                    </Card>
                )}

                {!subscriptionIsPending && subscriptionIsError && (
                    <Card className="p-0">
                        <CardContent className="p-6 flex flex-col gap-3">
                            <p className="font-medium text-destructive">
                                No se pudo cargar la suscripción.
                            </p>
                            <div>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        void refetchSubscription();
                                    }}
                                >
                                    Reintentar
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                )}

                {!subscriptionIsPending && !subscriptionIsError && (
                    <>
                        <SubscriptionSummary subscription={subscription} planType={planType} />

                        {canManage && subscription?.status === "active" && (
                            <PlanChangeSection
                                subscription={subscription}
                                planType={planType}
                                onRefetch={() => {
                                    void refetchSubscription();
                                }}
                            />
                        )}

                        <ActivationSection
                            subscription={subscription}
                            planType={planType}
                            canManage={canManage}
                            isTenantLoading={isLoadingTenant}
                            amount={amount}
                        />

                        <PaymentMethodSection
                            subscription={subscription}
                            canManage={canManage}
                            amount={amount}
                        />

                        {canManage && subscription && subscription.status !== "canceled" && (
                            <Card className="p-0">
                                <CardHeader className="gap-2 px-6 pt-4 pb-4 border-b border-border">
                                    <h2 className="text-base font-medium text-card-foreground">
                                        Cancelar suscripción
                                    </h2>
                                </CardHeader>
                                <CardContent className="p-6 flex flex-col gap-3">
                                    <p className="text-sm text-muted-foreground">
                                        La cancelación es inmediata: las funcionalidades con plan
                                        dejan de estar disponibles en el momento.
                                    </p>
                                    <div>
                                        <Button
                                            type="button"
                                            variant="destructive"
                                            onClick={() => setShowCancelDialog(true)}
                                        >
                                            Cancelar suscripción
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </>
                )}

                {canViewPaymentHistory && <PaymentsSection />}
            </div>

            <CancelSubscriptionDialog
                subscription={showCancelDialog ? subscription : null}
                isCanceling={isCanceling}
                onConfirm={(subscriptionId) => {
                    cancel(subscriptionId, {
                        onSuccess: () => setShowCancelDialog(false),
                    });
                }}
                onClose={() => setShowCancelDialog(false)}
            />
        </section>
    );
};

export default Billing;
