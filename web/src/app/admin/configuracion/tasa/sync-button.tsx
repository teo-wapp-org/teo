"use client";

import { useTransition } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { syncBcvRateAction } from "../actions";

export function SyncBcvButton({ disabled }: { disabled?: boolean }) {
  const [pending, start] = useTransition();
  return (
    <Button
      type="button"
      variant="outline"
      disabled={disabled || pending}
      onClick={() =>
        start(async () => {
          const res = await syncBcvRateAction();
          if (res.ok) toast.success(res.message ?? "Tasa BCV actualizada.");
          else toast.error(res.error ?? "No se pudo sincronizar la tasa BCV.");
        })
      }
    >
      {pending ? <Loader2 className="animate-spin" data-icon="inline-start" /> : <RefreshCw aria-hidden data-icon="inline-start" />}
      Sincronizar tasa BCV ahora
    </Button>
  );
}
