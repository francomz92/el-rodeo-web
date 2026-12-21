import { Link } from "react-router-dom";

import { Button } from "@components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@components/ui/field";
import { Input } from "@components/ui/input";
import { useFormHook } from "@hooks/index";

import { useRequestPasswordReset } from "../../hooks/passwordReset";
import {
    PasswordResetRequestValidationSchema,
    type PasswordResetRequestType,
} from "../../schemas/input/passwordReset.schemas";

const ForgotPassword: React.FC = () => {
    const { requestPasswordReset, isRequesting, requestIsSuccess, requestMessage } = useRequestPasswordReset();

    const form = useFormHook(PasswordResetRequestValidationSchema, { mode: "onChange" });

    const onSubmit = (data: PasswordResetRequestType) => {
        requestPasswordReset({ email: data.email });
    };

    return (
        <div className="min-w-dvw min-h-dvh flex items-center justify-center">
            <form onSubmit={form.handleSubmit(onSubmit)} className="w-full max-w-sm rounded-xl border border-border p-6 sm:p-8">
                <FieldGroup>
                    <div className="flex flex-col gap-1.5">
                        <h1 className="text-lg font-semibold text-foreground">Recuperá tu contraseña</h1>
                        <p className="text-sm text-muted-foreground">
                            Ingresá tu correo y te enviaremos un código de 6 dígitos.
                        </p>
                    </div>
                    <Field data-invalid={Boolean(form.errors?.email)}>
                        <FieldLabel htmlFor="forgot-password-email">Email</FieldLabel>
                        <Input
                            id="forgot-password-email"
                            type="email"
                            autoComplete="email"
                            placeholder="tu@email.com"
                            aria-invalid={Boolean(form.errors?.email)}
                            {...form.register("email")}
                        />
                        <FieldError errors={Boolean(form.errors?.email) ? [{ message: form.errors?.email?.message }] : undefined} />
                    </Field>
                    {requestIsSuccess && requestMessage && (
                        <p role="status" className="text-sm text-muted-foreground">
                            {requestMessage}
                        </p>
                    )}
                    <Field>
                        <Button
                            type="submit"
                            className="cursor-pointer h-10"
                            disabled={form.isSubmitting || !form.isValid || isRequesting}
                        >
                            {isRequesting ? "Enviando..." : "Enviar código"}
                        </Button>
                    </Field>
                    <Link
                        to="/reset-password"
                        state={{ email: form.watch("email") }}
                        className="text-primary text-sm text-center underline-offset-4 hover:underline"
                    >
                        Ya tengo el código
                    </Link>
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

export default ForgotPassword;
