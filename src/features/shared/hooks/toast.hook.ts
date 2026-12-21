import { toast } from "sonner";

import { Toast } from "@lib/utils/notifications";

import type { ErrorToastOptions } from "../utils/errors.utils";

const useToast = () => {

    return {
        success: Toast.success,
        error: (message: string, options?: ErrorToastOptions) => {
            if (options?.action) {
                toast.error(message, {
                    action: {
                        label: options.action.label,
                        onClick: options.action.onClick,
                    },
                });
                return;
            }
            Toast.error(message);
        },
        warning: Toast.warning,
    }
}

export default useToast;
