import { Card, CardContent, CardHeader } from "@components/ui/card";
import { Badge } from "@components/ui/badge";
import { formatDateTime } from "@shared/utils/dates.utils";

import type { PlanType } from "@billing/schemas/output/plan";
import type { SubscriptionResponseSchema } from "@billing/schemas/output/subscription";

interface SubscriptionSummaryProps {
    subscription: SubscriptionResponseSchema | null;
    planType: PlanType | null;
}

const SubscriptionSummary: React.FC<SubscriptionSummaryProps> = ({ subscription, planType }) => {
    return (
        <Card className="p-0">
            <CardHeader className="gap-2 px-6 pt-4 pb-4 border-b border-border">
                <h2 className="text-base font-medium text-card-foreground">Suscripción actual</h2>
            </CardHeader>
            <CardContent className="p-6">
                {!subscription ? (
                    <p className="text-sm text-muted-foreground">
                        No existe una suscripción para este tenant.
                    </p>
                ) : (
                    <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                        <div className="flex flex-col gap-1">
                            <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                Plan
                            </dt>
                            <dd className="font-medium text-foreground">
                                {planType ? planType.toUpperCase() : "—"}
                            </dd>
                        </div>
                        <div className="flex flex-col gap-1">
                            <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                Estado
                            </dt>
                            <dd>
                                <Badge variant="outline">{subscription.status}</Badge>
                            </dd>
                        </div>
                        <div className="flex flex-col gap-1">
                            <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                Inicio del período
                            </dt>
                            <dd className="text-foreground">
                                {formatDateTime(subscription.current_period_start)}
                            </dd>
                        </div>
                        <div className="flex flex-col gap-1">
                            <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                Fin del período
                            </dt>
                            <dd className="text-foreground">
                                {subscription.current_period_end
                                    ? formatDateTime(subscription.current_period_end)
                                    : "—"}
                            </dd>
                        </div>
                        <div className="flex flex-col gap-1">
                            <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                Fin de la prueba
                            </dt>
                            <dd className="text-foreground">
                                {subscription.trial_end ? formatDateTime(subscription.trial_end) : "—"}
                            </dd>
                        </div>
                        <div className="flex flex-col gap-1">
                            <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                Cancelada el
                            </dt>
                            <dd className="text-foreground">
                                {subscription.canceled_at ? formatDateTime(subscription.canceled_at) : "—"}
                            </dd>
                        </div>
                    </dl>
                )}
            </CardContent>
        </Card>
    );
};

export default SubscriptionSummary;
