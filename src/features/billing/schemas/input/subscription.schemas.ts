import z from "zod";

export const PlanTypeSchema = z.enum(["free", "pro", "enterprise"]);

export const PlanChangeValidationSchema = z.object({
    plan_type: PlanTypeSchema,
});

export const CreateSubscriptionValidationSchema = z.object({
    plan_type: PlanTypeSchema,
    card_token_id: z.string().trim().min(1, "Se requiere el token de la tarjeta"),
});

export const UpdatePaymentMethodValidationSchema = z.object({
    card_token_id: z.string().trim().min(1, "Se requiere el token de la tarjeta"),
});

export type PlanChangeType = z.infer<typeof PlanChangeValidationSchema>;
export type CreateSubscriptionType = z.infer<typeof CreateSubscriptionValidationSchema>;
export type UpdatePaymentMethodType = z.infer<typeof UpdatePaymentMethodValidationSchema>;
