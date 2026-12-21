import { Cat } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Button } from "@components/ui/button";
import { BILLING_ROUTE } from "@shared/utils/errors.utils";

const SidebarPromo = () => {
  const navigate = useNavigate();

  return (
    <div className="space-y-3 rounded-xl border border-sidebar-border bg-sidebar-accent p-4 text-center text-sidebar-accent-foreground">
      <div className="mx-auto grid size-14 place-items-center rounded-xl bg-sidebar-primary/15">
        <Cat className="size-7 text-sidebar-primary" />
      </div>
      <div className="space-y-0.5">
        <p className="text-sm font-semibold">Obten Pro</p>
        <p className="text-xs text-muted-foreground">Desbloquea tus límites</p>
      </div>
      <Button size="sm" onClick={() => navigate(BILLING_ROUTE)}>Suscribirse</Button>
    </div>
  );
}

export default SidebarPromo;
