import { initMercadoPago } from "@mercadopago/sdk-react";

let initializedKey: string | null = null;

export const getMercadoPagoPublicKey = (): string => {
    const key = import.meta.env.VITE_MP_PUBLIC_KEY;
    return typeof key === "string" ? key.trim() : "";
};

/**
 * Initializes the Mercado Pago React SDK once per public key. The SDK loads
 * its own browser script on demand when the first brick mounts.
 */
export const ensureMercadoPagoInitialized = (publicKey: string): void => {
    if (!publicKey || initializedKey === publicKey) return;
    initMercadoPago(publicKey, { locale: "es-AR" });
    initializedKey = publicKey;
};
