"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { done, fail, type ActionState } from "@/lib/action-state";
import { translateAdminError } from "@/lib/admin/labels";
import { requireSuperadmin } from "@/lib/admin/server";

const ReviewSchema = z.object({
  paymentId: z.uuid("Pago inválido"),
  decision: z.enum(["aprobado", "rechazado"]),
  reason: z.string().trim().max(300).optional(),
});

export async function reviewBillingPaymentAction(input: {
  paymentId: string;
  decision: "aprobado" | "rechazado";
  reason?: string;
}): Promise<ActionState> {
  const sa = await requireSuperadmin();
  if (sa.error) return fail(sa.error);

  const parsed = ReviewSchema.safeParse(input);
  if (!parsed.success) return fail("Datos inválidos para revisar el pago.");

  const { error } = await sa.supabase.rpc("admin_review_billing_payment", {
    p_payment_id: parsed.data.paymentId,
    p_decision: parsed.data.decision,
    p_reason: parsed.data.reason || undefined,
  });

  if (error) return fail(translateAdminError(error, "No pudimos actualizar el pago."));

  revalidatePath("/admin/pagos");
  revalidatePath("/admin/metricas");
  revalidatePath("/admin");
  return done(parsed.data.decision === "aprobado" ? "Pago aprobado y acreditado al comercio." : "Pago marcado como rechazado.");
}
