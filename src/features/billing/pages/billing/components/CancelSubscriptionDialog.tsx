import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@components/ui/dialog";
import { Button } from "@components/ui/button";
import { WaveSpinner } from "@components/index";

import type { SubscriptionResponseSchema } from "@billing/schemas/output/subscription";

interface CancelSubscriptionDialogProps {
    subscription: SubscriptionResponseSchema | null;
    isCanceling: boolean;
    onConfirm: (subscriptionId: string) => void;
    onClose: () => void;
}

const CancelSubscriptionDialog: React.FC<CancelSubscriptionDialogProps> = ({
    subscription,
    isCanceling,
    onConfirm,
    onClose,
}) => {
    const handleConfirm = () => {
        if (!subscription) return;
        onConfirm(subscription.id);
    };

    return (
        <Dialog open={Boolean(subscription)} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-w-md">
                {isCanceling && <WaveSpinner />}
                <DialogHeader>
                    <DialogTitle>Cancelar suscripción</DialogTitle>
                    <DialogDescription>
                        Al confirmar, la suscripción se marca como cancelada de inmediato.
                    </DialogDescription>
                </DialogHeader>
                <p className="text-sm leading-relaxed text-muted-foreground">
                    Las funcionalidades con plan dejan de estar disponibles en el acto: la
                    cancelación no espera al fin del período actual. El plan contratado no se
                    modifica automáticamente.
                </p>
                <DialogFooter>
                    <Button type="button" variant="outline" onClick={onClose} disabled={isCanceling}>
                        Volver
                    </Button>
                    <Button type="button" variant="destructive" onClick={handleConfirm} disabled={isCanceling}>
                        Confirmar cancelación
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default CancelSubscriptionDialog;
