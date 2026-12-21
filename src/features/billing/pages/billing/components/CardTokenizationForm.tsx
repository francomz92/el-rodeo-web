import { useState } from "react";

import { CardPayment } from "@mercadopago/sdk-react";

import { ensureMercadoPagoInitialized, getMercadoPagoPublicKey } from "../../../utils/mercadoPago.utils";

interface CardTokenizationFormProps {
    onToken: (cardTokenId: string) => void;
    isSubmitting?: boolean;
    amount?: string;
}

const publicKey = getMercadoPagoPublicKey();
if (publicKey) {
    ensureMercadoPagoInitialized(publicKey);
}

const CardTokenizationForm: React.FC<CardTokenizationFormProps> = ({
    onToken,
    isSubmitting = false,
    amount,
}) => {
    const [brickError, setBrickError] = useState<string | null>(null);

    if (!publicKey) {
        return (
            <div
                role="status"
                className="rounded-lg border border-border bg-muted/60 p-4 text-sm text-muted-foreground"
            >
                <p className="font-semibold text-foreground">Pago no configurado</p>
                <p>
                    Falta configurar la clave pública de Mercado Pago (VITE_MP_PUBLIC_KEY). El
                    formulario de tarjeta está deshabilitado.
                </p>
            </div>
        );
    }

    const numericAmount = Number(amount);
    const brickAmount =
        Number.isFinite(numericAmount) && numericAmount > 0 ? numericAmount : 1;

    return (
        <div className="flex flex-col gap-4">
            {brickError && (
                <div
                    role="alert"
                    className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
                >
                    {brickError}
                </div>
            )}

            {isSubmitting && (
                <p role="status" className="text-sm text-muted-foreground">
                    Procesando...
                </p>
            )}

            <CardPayment
                initialization={{ amount: brickAmount }}
                locale="es-AR"
                onReady={() => setBrickError(null)}
                onError={(error) => {
                    setBrickError(
                        error?.message ||
                            "Mercado Pago rechazó los datos de la tarjeta. Revisalos e intentá de nuevo.",
                    );
                }}
                onSubmit={async (formData) => {
                    if (!formData.token) {
                        setBrickError("No se pudo generar el token de la tarjeta.");
                        return;
                    }
                    setBrickError(null);
                    onToken(formData.token);
                }}
            />
        </div>
    );
};

export default CardTokenizationForm;
