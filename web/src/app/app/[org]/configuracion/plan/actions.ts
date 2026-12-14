"use server";

import { revalidatePath } from "next/cache";
import { done, fail, zodFail, type ActionState } from "@/lib/action-state";
import { requireOrg, requireUser } from "@/lib/auth";
import { ReportPaymentSchema, getManualBillingAdapter } from "@/lib/billing";
import { getPublicConfig } from "@/lib/data/public-config";
import type { Json } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/server";

export async function reportBillingPaymentAction(slug: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const ctx = await requireOrg(slug);
  if (ctx.impersonating || (ctx.role !== "owner" && ctx.role !== "admin")) {
    return fail("Solo el dueño o un administrador del comercio puede reportar pagos.");
  }

  const input = Object.fromEntries(fd.entries());
  const parsed = ReportPaymentSchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);

  const v = parsed.data;
  const supabase = await createClient();
  let extraMessages = 0;

  if (v.kind === "subscription") {
    const { data: plan } = await supabase.from("plans").select("id, active").eq("id", v.plan_id!).maybeSingle();
    if (!plan || !plan.active) return fail("El plan elegido no está disponible.");
  } else {
    const pub = await getPublicConfig();
    extraMessages = pub.billing.extra_pack_messages;
  }

  const adapter = getManualBillingAdapter(v.provider);
  const details = adapter.buildDetails(v) as Json;

  const { error } = await supabase.from("billing_payments").insert({
    org_id: ctx.org.id,
    submitted_by: user.id,
    kind: v.kind,
    plan_id: v.kind === "subscription" ? v.plan_id : null,
    extra_messages: extraMessages,
    provider: v.provider,
    amount_usd: v.amount_usd,
    reference: v.reference,
    details,
    status: "pendiente",
  });

  if (error) {
    return fail("No pudimos registrar el reporte de pago. Intenta nuevamente en unos segundos.");
  }

  revalidatePath(`/app/${slug}/configuracion/plan`);
  revalidatePath("/admin/pagos");
  return done("¡Listo! Recibimos tu reporte de pago. Nuestro equipo lo validará y activará tu suscripción pronto.");
}
