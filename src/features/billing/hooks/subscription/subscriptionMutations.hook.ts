import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";

import { useToast } from "@hooks/index";
import profileQueryKeys from "@auth/hooks/profile/queryKeys";
import type { ErrorResponseType } from "@shared/schemas/output/responses.schemas";
import { notifyApiError } from "@shared/utils/errors.utils";

import subscriptionQueryKeys from "./queryKeys";
import { subscriptionAPI } from "../../services/api";
import type {
    CreateSubscriptionType,
    PlanChangeType,
    UpdatePaymentMethodType,
} from "../../schemas/input/subscription.schemas";

const invalidateBillingState = (queryClient: QueryClient) => {
    queryClient.invalidateQueries({ queryKey: subscriptionQueryKeys.all() });
    queryClient.invalidateQueries({ queryKey: profileQueryKeys.myTenant });
};

export const useChangeSubscriptionPlan = () => {
    const queryClient = useQueryClient();
    const toast = useToast();

    const mutation = useMutation({
        mutationFn: (data: PlanChangeType) => subscriptionAPI.changePlan(data),
        onSuccess: () => {
            invalidateBillingState(queryClient);
            toast.success("Solicitud de cambio de plan enviada");
        },
        onError: (error: ErrorResponseType) => notifyApiError(toast, error),
    });

    return {
        changePlan: mutation.mutate,
        isChangingPlan: mutation.isPending,
        changePlanError: mutation.error,
        changePlanIsSuccess: mutation.isSuccess,
    };
};

export const useActivateSubscription = () => {
    const queryClient = useQueryClient();
    const toast = useToast();

    const mutation = useMutation({
        mutationFn: (data: CreateSubscriptionType) => subscriptionAPI.create(data),
        onSuccess: () => {
            invalidateBillingState(queryClient);
            toast.success("Suscripción activada correctamente");
        },
        onError: (error: ErrorResponseType) => notifyApiError(toast, error),
    });

    return {
        activate: mutation.mutate,
        isActivating: mutation.isPending,
        activateError: mutation.error,
        activateIsSuccess: mutation.isSuccess,
    };
};

export const useCancelSubscription = () => {
    const queryClient = useQueryClient();
    const toast = useToast();

    const mutation = useMutation({
        mutationFn: (subscriptionId: string) => subscriptionAPI.cancel(subscriptionId),
        onSuccess: () => {
            invalidateBillingState(queryClient);
            toast.success("Suscripción cancelada correctamente");
        },
        onError: (error: ErrorResponseType) => notifyApiError(toast, error),
    });

    return {
        cancel: mutation.mutate,
        isCanceling: mutation.isPending,
        cancelError: mutation.error,
        cancelIsSuccess: mutation.isSuccess,
    };
};

export const useUpdatePaymentMethod = () => {
    const queryClient = useQueryClient();
    const toast = useToast();

    const mutation = useMutation({
        mutationFn: ({
            subscriptionId,
            data,
        }: {
            subscriptionId: string;
            data: UpdatePaymentMethodType;
        }) => subscriptionAPI.updatePaymentMethod(subscriptionId, data),
        onSuccess: () => {
            invalidateBillingState(queryClient);
            toast.success("Método de pago actualizado correctamente");
        },
        onError: (error: ErrorResponseType) => notifyApiError(toast, error),
    });

    return {
        updatePaymentMethod: mutation.mutate,
        isUpdatingPaymentMethod: mutation.isPending,
        updatePaymentMethodError: mutation.error,
        updatePaymentMethodIsSuccess: mutation.isSuccess,
    };
};
