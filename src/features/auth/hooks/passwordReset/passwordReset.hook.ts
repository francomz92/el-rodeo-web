import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useToast } from "@hooks/index";
import { notifyApiError } from "@shared/utils/errors.utils";

import { authAPI } from "../../services/api";
import type { ErrorResponseType } from "../../../shared/schemas/output/responses.schemas";
import type {
    PasswordResetConfirmType,
    PasswordResetRequestType,
} from "../../schemas/input/passwordReset.schemas";

export const useRequestPasswordReset = () => {
    const toast = useToast();

    const mutation = useMutation({
        mutationFn: (data: PasswordResetRequestType) => authAPI.requestPasswordReset(data),
        onSuccess: ({ message }) => {
            toast.success(message);
        },
        onError: (error: ErrorResponseType) => notifyApiError(toast, error),
    });

    return {
        requestPasswordReset: mutation.mutate,
        isRequesting: mutation.isPending,
        requestIsSuccess: mutation.isSuccess,
        requestError: mutation.error,
        requestMessage: mutation.data?.message,
    };
};

export const useConfirmPasswordReset = () => {
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const toast = useToast();

    const mutation = useMutation({
        mutationFn: (data: PasswordResetConfirmType) => authAPI.confirmPasswordReset(data),
        onSuccess: ({ message }) => {
            queryClient.clear();
            toast.success(message);
            navigate("/login", { replace: true });
        },
        onError: (error: ErrorResponseType) => notifyApiError(toast, error),
    });

    return {
        confirmPasswordReset: mutation.mutate,
        isConfirming: mutation.isPending,
        confirmError: mutation.error,
    };
};
