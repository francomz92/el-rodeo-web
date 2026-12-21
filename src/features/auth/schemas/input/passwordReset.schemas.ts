import z from "zod";

const emailSchema = z.email("Ingresá un correo electrónico válido");

export const PasswordResetRequestValidationSchema = z.object({
    email: emailSchema,
});

export const PasswordResetConfirmValidationSchema = z.object({
    email: emailSchema,
    code: z.string("Ingresá el código de 6 dígitos").regex(/^\d{6}$/, "El código debe tener 6 dígitos"),
    new_password: z
        .string("Ingresá una contraseña")
        .min(8, "La contraseña debe tener al menos 8 caracteres")
        .max(50, "La contraseña no puede tener más de 50 caracteres"),
});

export const PasswordResetConfirmFormValidationSchema = PasswordResetConfirmValidationSchema.extend({
    confirm_password: z.string("Confirmá la contraseña"),
}).refine((data) => data.new_password === data.confirm_password, {
    error: "Las contraseñas no coinciden",
    path: ["confirm_password"],
});

export type PasswordResetRequestType = z.infer<typeof PasswordResetRequestValidationSchema>;
export type PasswordResetConfirmType = z.infer<typeof PasswordResetConfirmValidationSchema>;
export type PasswordResetConfirmFormType = z.infer<typeof PasswordResetConfirmFormValidationSchema>;
