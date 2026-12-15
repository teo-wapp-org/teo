import { notFound } from "next/navigation";
import { z } from "zod";
import { InvoiceDocument } from "@/components/billing/invoice-document";
import { requirePlatformAdmin } from "@/lib/auth";
import { getPublicConfig } from "@/lib/data/public-config";
import { createClient } from "@/lib/supabase/server";
import { DEFAULT_SUPPORT_EMAIL } from "@/lib/support";

export const metadata = { title: "Recibo / Factura · Admin" };

export default async function AdminInvoicePage({
  params,
}: PageProps<"/admin/pagos/[paymentId]/factura">) {
  const { paymentId } = await params;
  if (!z.uuid().safeParse(paymentId).success) notFound();

  await requirePlatformAdmin();
  const supabase = await createClient();

  const [payRes, pub] = await Promise.all([
    supabase
      .from("billing_payments")
      .select(
        "id, invoice_number, kind, plan_id, extra_messages, provider, amount_usd, reference, details, status, created_at, reviewed_at, plan:plans(name), org:organizations(name, slug, billing_legal_name, billing_tax_id, billing_address, billing_email)",
      )
      .eq("id", paymentId)
      .eq("status", "aprobado")
      .maybeSingle(),
    getPublicConfig(),
  ]);

  if (!payRes.data) notFound();

  const p = payRes.data;
  const plan = p.plan as unknown as { name: string } | null;
  const org = p.org as unknown as {
    name: string;
    slug: string;
    billing_legal_name: string | null;
    billing_tax_id: string | null;
    billing_address: string | null;
    billing_email: string | null;
  } | null;

  if (!org) notFound();

  return (
    <InvoiceDocument
      backHref="/admin/pagos?estado=aprobado"
      backLabel="Volver a Pagos aprobados"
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
      org={org}
    />
  );
}
