import { Link, useLocation, useSearchParams } from "react-router-dom";

import { Button } from "@components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@components/ui/field";
import { Input } from "@components/ui/input";
import { useFormHook } from "@hooks/index";
import { mapErrors } from "@shared/utils/forms.utils";

import { useConfirmPasswordReset, useRequestPasswordReset } from "../../hooks/passwordReset";
import {
    PasswordResetConfirmFormValidationSchema,
    PasswordResetRequestValidationSchema,
    type PasswordResetConfirmFormType,
} from "../../schemas/input/passwordReset.schemas";

const ResetPassword: React.FC = () => {
    const location = useLocation();
    const [searchParams] = useSearchParams();

    const emailFromPreviousStep =
        (location.state as { email?: string } | null)?.email ?? searchParams.get("email") ?? "";

    const { confirmPasswordReset, isConfirming } = useConfirmPasswordReset();
    const { requestPasswordReset, isRequesting } = useRequestPasswordReset();

    const form = useFormHook(PasswordResetConfirmFormValidationSchema, {
        mode: "onChange",
        defaultValues: { email: emailFromPreviousStep },
    });

    const onSubmit = (data: PasswordResetConfirmFormType) => {
        confirmPasswordReset(
            { email: data.email, code: data.code, new_password: data.new_password },
            { onError: (error) => mapErrors({ form, error }) },
        );
    };

    const requestNewCode = () => {
        const parsed = PasswordResetRequestValidationSchema.safeParse({ email: form.watch("email") });
        if (!parsed.success) {
            form.setError("email", { message: parsed.error.issues[0]?.message });
            return;
        }
        requestPasswordReset(parsed.data);
    };

    return (
        <div className="min-w-dvw min-h-dvh flex items-center justify-center">
            <form onSubmit={form.handleSubmit(onSubmit)} className="w-full max-w-sm rounded-xl border border-border p-6 sm:p-8">
                <FieldGroup>
                    <div className="flex flex-col gap-1.5">
                        <h1 className="text-lg font-semibold text-foreground">Nueva contraseña</h1>
                        <p className="text-sm text-muted-foreground">
                            Ingresá el código que te enviamos por correo y elegí una nueva contraseña.
                        </p>
                    </div>
                    <Field data-invalid={Boolean(form.errors?.email)}>
                        <FieldLabel htmlFor="reset-password-email">Email</FieldLabel>
                        <Input
                            id="reset-password-email"
                            type="email"
                            autoComplete="email"
                            placeholder="tu@email.com"
                            aria-invalid={Boolean(form.errors?.email)}
                            {...form.register("email")}
                        />
                        <FieldError errors={Boolean(form.errors?.email) ? [{ message: form.errors?.email?.message }] : undefined} />
                    </Field>
                    <Field data-invalid={Boolean(form.errors?.code)}>
                        <FieldLabel htmlFor="reset-password-code">Código de 6 dígitos</FieldLabel>
                        <Input
                            id="reset-password-code"
                            type="text"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            maxLength={6}
                            placeholder="000000"
                            aria-invalid={Boolean(form.errors?.code)}
                            {...form.register("code", {
                                onChange: (e) => {
                                    // El código puede empezar con ceros: se conserva como texto.
                                    e.target.value = e.target.value.replace(/[^0-9]/g, "");
                                },
                            })}
                        />
                        <FieldError errors={Boolean(form.errors?.code) ? [{ message: form.errors?.code?.message }] : undefined} />
                    </Field>
                    <Field data-invalid={Boolean(form.errors?.new_password)}>
                        <FieldLabel htmlFor="reset-password-new-password">Nueva contraseña</FieldLabel>
                        <Input
                            id="reset-password-new-password"
                            type="password"
                            autoComplete="new-password"
                            aria-invalid={Boolean(form.errors?.new_password)}
                            {...form.register("new_password")}
                        />
                        <FieldError
                            errors={
                                Boolean(form.errors?.new_password)
                                    ? [{ message: form.errors?.new_password?.message }]
                                    : undefined
                            }
                        />
                    </Field>
                    <Field data-invalid={Boolean(form.errors?.confirm_password)}>
                        <FieldLabel htmlFor="reset-password-confirm-password">Confirmar contraseña</FieldLabel>
                        <Input
                            id="reset-password-confirm-password"
                            type="password"
                            autoComplete="new-password"
                            aria-invalid={Boolean(form.errors?.confirm_password)}
                            {...form.register("confirm_password")}
                        />
                        <FieldError
                            errors={
                                Boolean(form.errors?.confirm_password)
                                    ? [{ message: form.errors?.confirm_password?.message }]
                                    : undefined
                            }
                        />
                    </Field>
                    <Field>
                        <Button
                            type="submit"
                            className="cursor-pointer h-10"
                            disabled={form.isSubmitting || !form.isValid || isConfirming}
                        >
                            {isConfirming ? "Guardando..." : "Cambiar contraseña"}
                        </Button>
                    </Field>
                    <FieldDescription>
                        <button
                            type="button"
                            onClick={requestNewCode}
                            disabled={isRequesting}
                            className="cursor-pointer underline underline-offset-4 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {isRequesting ? "Enviando código..." : "Pedir un código nuevo"}
                        </button>
                    </FieldDescription>
                    <FieldDescription>
                        Si pedís un código nuevo, el anterior deja de funcionar. Solo se permiten 5 intentos
                        fallidos por código.
                    </FieldDescription>
                    <FieldDescription className="text-center">
                        <Link to="/login" className="underline underline-offset-4">
                            Volver a iniciar sesión
                        </Link>
                    </FieldDescription>
                </FieldGroup>
            </form>
        </div>
    );
};

export default ResetPassword;
