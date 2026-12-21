import { Link } from "react-router-dom";

import type { PlanResponseSchema } from "@billing/schemas/output/plan";
import type { ErrorResponseType } from "../schemas/output/responses.schemas";
import { isPlanRequiredError } from "../utils/errors.utils";
import { buildPlanGateCopy } from "../utils/gates.utils";
import { buttonVariants } from "./ui/button";

interface PlanGateEmptyStateProps {
    error: ErrorResponseType | null | undefined;
    featureName: string;
    featureKey?: string;
    plan?: PlanResponseSchema | null;
}

const PlanGateEmptyState: React.FC<PlanGateEmptyStateProps> = ({
    error,
    featureName,
    featureKey,
    plan,
}) => {
    if (!isPlanRequiredError(error)) return null;

    const copy = buildPlanGateCopy(error, featureName, { plan, featureKey });
    const planContext = copy.currentPlanLabel
        ? `Plan actual: ${copy.currentPlanLabel}`
        : null;
    const featureContext = copy.featureIncluded === null
        ? null
        : copy.featureIncluded
            ? "Funcionalidad incluida en tu plan"
            : "Funcionalidad no incluida en tu plan";
    const context = [planContext, featureContext].filter(Boolean).join(" · ");

    return (
        <div
            role="status"
            className="mx-auto flex max-w-lg flex-col items-center gap-3 rounded-xl border border-border bg-card p-6 text-center"
        >
            <p className="font-medium text-foreground">{copy.title}</p>
            <p className="text-sm text-muted-foreground">{copy.message}</p>
            {context && <p className="text-xs text-muted-foreground">{context}</p>}
            <Link to={copy.to} className={buttonVariants({ size: "sm" })}>
                {copy.actionLabel}
            </Link>
        </div>
    );
};

export default PlanGateEmptyState;
