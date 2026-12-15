"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { reviewBillingPaymentAction } from "./actions";

export function BillingReviewButtons({ paymentId }: { paymentId: string }) {
  const [pending, start] = useTransition();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");

  function submit(decision: "aprobado" | "rechazado") {
    start(async () => {
      const res = await reviewBillingPaymentAction({
        paymentId,
        decision,
        reason: decision === "rechazado" ? reason : undefined,
      });
      if (res.ok) {
        toast.success(res.message ?? "Pago actualizado.");
        setRejecting(false);
        setReason("");
      } else {
        toast.error(res.error ?? "No pudimos actualizar el pago.");
      }
    });
  }

  if (rejecting) {
    return (
      <div className="flex flex-col gap-2 sm:items-end">
        <input
          type="text"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Motivo del rechazo (ej. referencia no encontrada)"
          maxLength={200}
          className="h-8 w-full min-w-52 rounded-lg border border-input bg-background px-2.5 text-xs focus-visible:outline-2 focus-visible:outline-ring"
        />
        <div className="flex gap-1.5">
          <Button type="button" size="sm" variant="destructive" disabled={pending} onClick={() => submit("rechazado")}>
            {pending && <Loader2 className="animate-spin" data-icon="inline-start" />}
            Confirmar rechazo
          </Button>
          <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={() => setRejecting(false)}>
            Cancelar
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-end gap-1.5">
      <Button type="button" size="sm" variant="cta" disabled={pending} onClick={() => submit("aprobado")}>
        {pending ? <Loader2 className="animate-spin" data-icon="inline-start" /> : <Check aria-hidden data-icon="inline-start" />}
        Aprobar
      </Button>
      <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => setRejecting(true)}>
        <X aria-hidden data-icon="inline-start" />
        Rechazar
      </Button>
    </div>
  );
}
