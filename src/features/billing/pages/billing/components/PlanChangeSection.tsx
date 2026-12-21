import { useState } from "react";

import { Button } from "@components/ui/button";
import { Card, CardContent, CardHeader } from "@components/ui/card";
import { SelectInput } from "@components/index";

import type { PlanType } from "@billing/schemas/output/plan";
import type { SubscriptionResponseSchema } from "@billing/schemas/output/subscription";
import { useChangeSubscriptionPlan } from "@billing/hooks/subscription";
import {
    classifyPlanChangeOutcome,
    type PlanChangeOutcome,
} from "@billing/utils/planChange.utils";

type PaidPlanType = Exclude<PlanType, "free">;

const PLAN_OPTIONS: Record<string, string> = {
    Pro: "pro",
    Enterprise: "enterprise",
};

interface PlanChangeSectionProps {
    subscription: SubscriptionResponseSchema;
    planType: PlanType | null;
    onRefetch: () => void;
}

const PlanChangeSection: React.FC<PlanChangeSectionProps> = ({
    subscription,
    planType,
    onRefetch,
}) => {
    const { changePlan, isChangingPlan } = useChangeSubscriptionPlan();
    const [selectedPlan, setSelectedPlan] = useState<PaidPlanType>(
        planType === "enterprise" ? "enterprise" : "pro",
    );
    const [outcome, setOutcome] = useState<PlanChangeOutcome | null>(null);

    const handlePlanChange = (value: string) => {
        if (value === "pro" || value === "enterprise") {
            setSelectedPlan(value);
        }
    };

    const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setOutcome(null);
        changePlan(
            { plan_type: selectedPlan },
            {
                onSuccess: (response) => {
                    const result = classifyPlanChangeOutcome(response);
                    setOutcome(result);
                    if (result.outcome === "checkout") {
                        window.location.assign(result.checkoutUrl);
                        return;
                    }
                    onRefetch();
                },
            },
        );
    };

    return (
        <Card className="p-0">
            <CardHeader className="gap-2 px-6 pt-4 pb-4 border-b border-border">
                <h2 className="text-base font-medium text-card-foreground">Cambiar de plan</h2>
            </CardHeader>
            <CardContent className="p-6 flex flex-col gap-4">
                <p className="text-sm text-muted-foreground">
                    Solo las suscripciones activas pueden cambiar de plan. Los upgrades se pagan en
                    Mercado Pago; los downgrades se aplican al final del período actual.
                </p>
                <form className="flex flex-col gap-4" onSubmit={onSubmit}>
                    <div className="flex flex-col gap-1.5">
                        <label className="text-sm font-medium text-foreground">Plan destino</label>
                        <SelectInput
                            value={selectedPlan}
                            onValueChange={handlePlanChange}
                            options={PLAN_OPTIONS}
                        />
                    </div>
                    <div>
                        <Button
                            type="submit"
                            className="rounded-lg cursor-pointer h-10"
                            disabled={isChangingPlan || subscription.status !== "active"}
                        >
                            {isChangingPlan ? "Procesando..." : "Cambiar plan"}
                        </Button>
                    </div>
                </form>

                {outcome?.outcome === "checkout" && (
                    <p role="status" className="text-sm text-muted-foreground">
                        Redirigiendo al checkout de Mercado Pago...
                    </p>
                )}

                {outcome?.outcome === "warnings" && (
                    <div
                        role="status"
                        className="rounded-lg border border-border bg-muted/60 p-4 text-sm"
                    >
                        <p className="font-semibold text-foreground">
                            El cambio de plan se aplicará al final del período actual.
                        </p>
                        <p className="mt-1 text-muted-foreground">
                            Superarás estos límites mientras el plan actual siga vigente:
                        </p>
                        <ul className="mt-2 list-disc pl-5 text-muted-foreground">
                            {outcome.quotaWarnings.map((warning) => (
                                <li key={warning.resource}>
                                    {warning.resource}: uso actual {warning.current_usage}, límite{" "}
                                    {warning.limit}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {outcome?.outcome === "noop" && (
                    <p role="status" className="text-sm text-muted-foreground">
                        No se realizaron cambios en el plan.
                    </p>
                )}
            </CardContent>
        </Card>
    );
};

export default PlanChangeSection;
