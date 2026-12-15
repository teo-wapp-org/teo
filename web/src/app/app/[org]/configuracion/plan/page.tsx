import Link from "next/link";
import { AlertTriangle, CheckCircle2, CreditCard, FileText } from "lucide-react";
import { Section } from "@/components/forms/fields";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireOrg } from "@/lib/auth";
import {
  BILLING_PAYMENT_STATUS_LABELS,
  BILLING_PROVIDER_LABELS,
  computeQuotaBanner,
  type BillingProviderId,
} from "@/lib/billing";
import { getPublicConfig } from "@/lib/data/public-config";
import { formatDate, formatMoney, formatNumber } from "@/lib/format";
import { canEditConfig } from "@/lib/org-editor";
import { SUBSCRIPTION_LABELS } from "@/lib/schemas/admin";
import { createClient } from "@/lib/supabase/server";
import { BillingProfileForm } from "./billing-profile-form";
import { ReportPaymentForm } from "./report-payment-form";

export const metadata = { title: "Mi plan · Configuración" };

export default async function MiPlanPage({ params }: PageProps<"/app/[org]/configuracion/plan">) {
  const { org: slug } = await params;
  const ctx = await requireOrg(slug);
  const canEdit = canEditConfig(ctx);
  const supabase = await createClient();

  const [subRes, usageRes, plansRes, paymentsRes, orgBillingRes, pub] = await Promise.all([
    supabase
      .from("subscriptions")
      .select("plan_id, status, trial_ends_at, current_period_start, current_period_end, plan:plans(id, name, price_usd_month, teo_messages_month)")
      .eq("org_id", ctx.org.id)
      .maybeSingle(),
    supabase
      .from("usage_counters")
      .select("period_start, teo_messages, extra_messages")
      .eq("org_id", ctx.org.id)
      .order("period_start", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("plans")
      .select("id, name, price_usd_month, teo_messages_month, highlighted")
      .eq("active", true)
      .order("sort_order"),
    supabase
      .from("billing_payments")
      .select("id, invoice_number, kind, plan_id, extra_messages, provider, amount_usd, reference, status, rejection_reason, created_at, plan:plans(name)")
      .eq("org_id", ctx.org.id)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("organizations")
      .select("billing_legal_name, billing_tax_id, billing_address, billing_email")
      .eq("id", ctx.org.id)
      .maybeSingle(),
    getPublicConfig(),
  ]);

  const sub = subRes.data;
  const plan = sub?.plan as unknown as { id: string; name: string; price_usd_month: number; teo_messages_month: number } | null;
  const used = Number(usageRes.data?.teo_messages ?? 0);
  const extra = Number(usageRes.data?.extra_messages ?? 0);
  const planQuota = plan?.teo_messages_month ?? 100;
  const totalLimit = planQuota + extra;
  const pct = totalLimit > 0 ? Math.min(100, Math.round((used / totalLimit) * 100)) : 0;

  const banner = computeQuotaBanner({
    used,
    planQuota,
    extraMessages: extra,
    subscriptionStatus: (sub?.status as "trial" | "active" | "past_due" | "canceled" | undefined) ?? null,
    trialEndsAt: sub?.trial_ends_at ?? null,
  });

  const activePlans = (plansRes.data ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    price_usd_month: Number(p.price_usd_month),
    teo_messages_month: p.teo_messages_month,
    highlighted: p.highlighted,
  }));

  const payments = (paymentsRes.data ?? []) as unknown as Array<{
    id: string;
    invoice_number: string | null;
    kind: string;
    plan_id: string | null;
    extra_messages: number;
    provider: string;
    amount_usd: number;
    reference: string;
    status: "pendiente" | "aprobado" | "rechazado";
    rejection_reason: string | null;
    created_at: string;
    plan: { name: string } | null;
  }>;

  const billingProfile = orgBillingRes.data ?? {
    billing_legal_name: null,
    billing_tax_id: null,
    billing_address: null,
    billing_email: null,
  };

  return (
    <div className="space-y-6">
      {banner && (
        <div
          role="alert"
          className={
            banner.severity === "critical"
              ? "flex items-start gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive-foreground"
              : "flex items-start gap-3 rounded-2xl border border-warning/40 bg-warning/15 p-4 text-sm text-warning-foreground"
          }
        >
          <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden />
          <div>
            <p className="font-semibold">{banner.title}</p>
            <p className="mt-0.5 opacity-90">{banner.detail}</p>
          </div>
        </div>
      )}

      {/* Resumen del plan y consumo */}
      <Section
        title="Tu suscripción actual"
        description="Solo cuentan las respuestas generadas por Teo. Los mensajes de tus clientes y de tu equipo son gratis."
      >
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <CreditCard className="size-4 text-muted-foreground" aria-hidden />
              <span className="font-heading text-xl font-bold">{plan?.name ?? "Gratis"}</span>
              {sub && (
                <Badge variant={sub.status === "past_due" ? "destructive" : "secondary"}>
                  {SUBSCRIPTION_LABELS[sub.status]}
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              {plan ? `${formatMoney(Number(plan.price_usd_month))}/mes · ${formatNumber(planQuota)} mensajes de Teo` : "Plan básico sin costo"}
            </p>
            {sub?.status === "trial" && sub.trial_ends_at && (
              <p className="text-xs text-muted-foreground">Prueba activa hasta el {formatDate(sub.trial_ends_at)}.</p>
            )}
            {sub?.status === "active" && sub.current_period_end && (
              <p className="text-xs text-muted-foreground">Período actual hasta el {formatDate(sub.current_period_end)}.</p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-medium">Uso del período</span>
              <span className="tabular-nums font-semibold">
                {formatNumber(used)} / {formatNumber(totalLimit)} ({pct} %)
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
              <div
                className={pct >= 100 ? "h-full bg-destructive" : pct >= 80 ? "h-full bg-warning" : "h-full bg-primary"}
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              {extra > 0 ? `Incluye +${formatNumber(extra)} mensajes de paquetes extra. ` : ""}
              Si llegas al 100 %, tu WhatsApp nunca se corta: Teo pasa a modo copiloto.
            </p>
          </div>
        </div>
      </Section>

      {/* Formulario reportar pago */}
      <ReportPaymentForm
        slug={slug}
        plans={activePlans}
        currentPlanId={sub?.plan_id ?? null}
        billing={pub.billing}
        canEdit={canEdit}
      />

      {/* Datos de facturación (#35) */}
      <BillingProfileForm slug={slug} initial={billingProfile} canEdit={canEdit} />

      {/* Historial de pagos reportados */}
      <Section title="Historial de pagos reportados" description="Estado de validación y recibos/facturas descargables de tus pagos.">
        {payments.length === 0 ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <CheckCircle2 className="size-4" aria-hidden /> Aún no has reportado pagos.
          </p>
        ) : (
          <div className="-mx-4 overflow-x-auto sm:mx-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Concepto</TableHead>
                  <TableHead>Medio y referencia</TableHead>
                  <TableHead className="text-right">Monto</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Recibo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                      {formatDate(p.created_at, { withTime: true })}
                    </TableCell>
                    <TableCell className="text-sm">
                      {p.kind === "extra_pack" ? `+${formatNumber(p.extra_messages)} mensajes extra` : `Plan ${p.plan?.name ?? p.plan_id}`}
                    </TableCell>
                    <TableCell className="text-sm">
                      {BILLING_PROVIDER_LABELS[p.provider as BillingProviderId] ?? p.provider} ·{" "}
                      <span className="font-mono text-xs">{p.reference}</span>
                      {p.rejection_reason && (
                        <p className="text-xs text-destructive-foreground">Motivo: {p.rejection_reason}</p>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">{formatMoney(Number(p.amount_usd))}</TableCell>
                    <TableCell>
                      <Badge variant={p.status === "aprobado" ? "secondary" : p.status === "rechazado" ? "destructive" : "outline"}>
                        {BILLING_PAYMENT_STATUS_LABELS[p.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      {p.status === "aprobado" ? (
                        <Link
                          href={`/app/${slug}/configuracion/plan/factura/${p.id}`}
                          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                        >
                          <FileText className="size-3.5" aria-hidden />
                          {p.invoice_number ?? "Factura / PDF"}
                        </Link>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Section>
    </div>
  );
}
