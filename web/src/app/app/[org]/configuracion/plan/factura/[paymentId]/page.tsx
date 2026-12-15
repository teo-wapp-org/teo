import { notFound } from "next/navigation";
import { z } from "zod";
import { InvoiceDocument } from "@/components/billing/invoice-document";
import { requireOrg } from "@/lib/auth";
import { getPublicConfig } from "@/lib/data/public-config";
import { createClient } from "@/lib/supabase/server";
import { DEFAULT_SUPPORT_EMAIL } from "@/lib/support";

export const metadata = { title: "Recibo / Factura · Mi plan" };

export default async function MerchantInvoicePage({
  params,
}: PageProps<"/app/[org]/configuracion/plan/factura/[paymentId]">) {
  const { org: slug, paymentId } = await params;
  if (!z.uuid().safeParse(paymentId).success) notFound();

  const ctx = await requireOrg(slug);
  const supabase = await createClient();

  const [payRes, orgRes, pub] = await Promise.all([
    supabase
      .from("billing_payments")
      .select(
        "id, invoice_number, kind, plan_id, extra_messages, provider, amount_usd, reference, details, status, created_at, reviewed_at, plan:plans(name)",
      )
      .eq("id", paymentId)
      .eq("org_id", ctx.org.id)
      .eq("status", "aprobado")
      .maybeSingle(),
    supabase
      .from("organizations")
      .select("name, slug, billing_legal_name, billing_tax_id, billing_address, billing_email")
      .eq("id", ctx.org.id)
      .maybeSingle(),
    getPublicConfig(),
  ]);

  if (!payRes.data || !orgRes.data) notFound();

  const p = payRes.data;
  const plan = p.plan as unknown as { name: string } | null;

  return (
    <InvoiceDocument
      backHref={`/app/${slug}/configuracion/plan`}
      backLabel="Volver a Mi plan"
      supportEmail={pub.support_email ?? DEFAULT_SUPPORT_EMAIL}
      payment={{
        id: p.id,
        invoice_number: p.invoice_number,
        kind: p.kind,
        plan_id: p.plan_id,
        plan_name: plan?.name ?? null,
        extra_messages: p.extra_messages,
        provider: p.provider,
        amount_usd: Number(p.amount_usd),
        reference: p.reference,
        details: (p.details as Record<string, unknown> | null) ?? null,
        created_at: p.created_at,
        reviewed_at: p.reviewed_at,
      }}
      org={orgRes.data}
    />
  );
}
