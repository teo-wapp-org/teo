import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock, FileText, Receipt } from "lucide-react";
import { ReadOnlyNotice } from "@/components/forms/fields";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requirePlatformAdmin } from "@/lib/auth";
import {
  BILLING_PAYMENT_STATUS_LABELS,
  BILLING_PROVIDER_LABELS,
  type BillingProviderId,
} from "@/lib/billing";
import { formatDate, formatMoney, formatNumber } from "@/lib/format";
import { SUBSCRIPTION_LABELS } from "@/lib/schemas/admin";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { BillingReviewButtons } from "./review-buttons";

export const metadata = { title: "Pagos y suscripciones · Admin" };

const STATUS_TABS = ["pendiente", "aprobado", "rechazado"] as const;
type StatusTab = (typeof STATUS_TABS)[number];

type BillingPaymentRow = {
  id: string;
  invoice_number: string | null;
  org_id: string;
  kind: string;
  plan_id: string | null;
  extra_messages: number;
  provider: string;
  amount_usd: number;
  reference: string;
  details: Record<string, unknown> | null;
  status: string;
  rejection_reason: string | null;
  created_at: string;
  reviewed_at: string | null;
  org: { name: string; slug: string } | null;
  plan: { name: string } | null;
};

function renderPaymentDetails(provider: string, details: Record<string, unknown> | null) {
  if (!details || typeof details !== "object") return null;
  const parts: string[] = [];
  if (provider === "pago_movil") {
    if (details.bank) parts.push(`Banco: ${String(details.bank)}`);
    if (details.phone) parts.push(`Tel: ${String(details.phone)}`);
    if (details.amount_bs) parts.push(`Bs ${Number(details.amount_bs).toLocaleString("es-VE")}`);
    if (details.bcv_rate) parts.push(`BCV: ${String(details.bcv_rate)}`);
  } else if (details.sender) {
    parts.push(`Remitente: ${String(details.sender)}`);
  }
  if (details.notes) parts.push(String(details.notes));
  return parts.length ? parts.join(" · ") : null;
}

export default async function AdminPagosPage({ searchParams }: PageProps<"/admin/pagos">) {
  const role = await requirePlatformAdmin();
  const canEdit = role === "superadmin";
  const sp = await searchParams;
  const tab: StatusTab = STATUS_TABS.includes(sp.estado as StatusTab) ? (sp.estado as StatusTab) : "pendiente";

  const supabase = await createClient();
  const [paymentsRes, watchSubsRes] = await Promise.all([
    supabase
      .from("billing_payments")
      .select(
        "id, invoice_number, org_id, kind, plan_id, extra_messages, provider, amount_usd, reference, details, status, rejection_reason, created_at, reviewed_at, org:organizations(name, slug), plan:plans(name)",
      )
      .eq("status", tab)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("subscriptions")
      .select("org_id, plan_id, status, trial_ends_at, current_period_end, org:organizations(name, slug), plan:plans(name)")
      .in("status", ["trial", "past_due"])
      .order("updated_at", { ascending: false })
      .limit(100),
  ]);

  // Si la tabla billing_payments aún no fue migrada en este proyecto remoto, degradar sin romper la página.
  const tableMissing = Boolean(paymentsRes.error);
  const rows = (paymentsRes.data ?? []) as unknown as BillingPaymentRow[];
  const watchSubs = (watchSubsRes.data ?? []) as unknown as Array<{
    org_id: string;
    plan_id: string;
    status: "trial" | "past_due";
    trial_ends_at: string | null;
    current_period_end: string;
    org: { name: string; slug: string } | null;
    plan: { name: string } | null;
  }>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Pagos y cobranza</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Bandeja de validación de pagos reportados (Pago Móvil, Zelle, Binance) y seguimiento de pruebas/morosos.
          </p>
        </div>
        <Link
          href="/admin/configuracion/cobros"
          className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2 text-sm font-medium hover:bg-muted"
        >
          <Receipt className="size-4" aria-hidden /> Configurar datos de cobro
        </Link>
      </div>

      {!canEdit && <ReadOnlyNotice>Tu rol es de soporte: puedes revisar los pagos reportados, pero solo un superadmin puede aprobar o rechazar.</ReadOnlyNotice>}

      {tableMissing && (
        <div role="alert" className="rounded-xl border border-warning/40 bg-warning/15 px-4 py-3 text-sm text-warning-foreground">
          La tabla <code>billing_payments</code> aún no está aplicada en la base de datos conectada. Ejecuta la migración{" "}
          <code>20261214120000_cobros_suscripciones.sql</code> para activar esta bandeja.
        </div>
      )}

      {/* Filtros de estado */}
      <div className="flex items-center gap-1 rounded-xl border border-border bg-card p-1 w-fit">
        {STATUS_TABS.map((st) => (
          <Link
            key={st}
            href={`/admin/pagos?estado=${st}`}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
              tab === st ? "bg-navy text-navy-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {BILLING_PAYMENT_STATUS_LABELS[st]}
          </Link>
        ))}
      </div>

      {/* Tabla de pagos reportados */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            Pagos — {BILLING_PAYMENT_STATUS_LABELS[tab]} ({rows.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {rows.length === 0 ? (
            <p className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
              <CheckCircle2 className="size-4 text-success-foreground" aria-hidden /> No hay pagos en estado “{BILLING_PAYMENT_STATUS_LABELS[tab]}”.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Comercio</TableHead>
                    <TableHead>Concepto</TableHead>
                    <TableHead>Medio y detalle</TableHead>
                    <TableHead className="text-right">Monto USD</TableHead>
                    <TableHead className="text-right">Acción</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((p) => {
                    const detailText = renderPaymentDetails(p.provider, p.details);
                    return (
                      <TableRow key={p.id}>
                        <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                          {formatDate(p.created_at, { withTime: true })}
                        </TableCell>
                        <TableCell className="font-medium">
                          <Link href={`/admin/comercios/${p.org_id}`} className="hover:underline">
                            {p.org?.name ?? p.org_id.slice(0, 8)}
                          </Link>
                        </TableCell>
                        <TableCell className="text-sm">
                          {p.kind === "extra_pack" ? (
                            <Badge variant="secondary">+{formatNumber(p.extra_messages)} mensajes extra</Badge>
                          ) : (
                            <span>Plan {p.plan?.name ?? p.plan_id}</span>
                          )}
                        </TableCell>
                        <TableCell className="max-w-sm">
                          <p className="text-sm font-medium">
                            {BILLING_PROVIDER_LABELS[p.provider as BillingProviderId] ?? p.provider} · Ref.{" "}
                            <span className="font-mono text-xs">{p.reference}</span>
                          </p>
                          {detailText && <p className="mt-0.5 text-xs text-muted-foreground">{detailText}</p>}
                          {p.rejection_reason && (
                            <p className="mt-0.5 text-xs text-destructive-foreground">Motivo: {p.rejection_reason}</p>
                          )}
                        </TableCell>
                        <TableCell className="text-right font-semibold tabular-nums">{formatMoney(Number(p.amount_usd))}</TableCell>
                        <TableCell className="text-right">
                          {p.status === "pendiente" && canEdit ? (
                            <BillingReviewButtons paymentId={p.id} />
                          ) : p.status === "aprobado" ? (
                            <Link
                              href={`/admin/pagos/${p.id}/factura`}
                              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                            >
                              <FileText className="size-3.5" aria-hidden />
                              {p.invoice_number ?? "Factura / PDF"}
                            </Link>
                          ) : (
                            <Badge variant="outline">
                              {BILLING_PAYMENT_STATUS_LABELS[p.status as StatusTab] ?? p.status}
                            </Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Comercios en prueba y morosos (#37) */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Clock className="size-4 text-muted-foreground" aria-hidden />
            Comercios en prueba y con pago pendiente ({watchSubs.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {watchSubs.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">No hay comercios en prueba ni morosos en este momento.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Comercio</TableHead>
                    <TableHead>Plan</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead>Vence</TableHead>
                    <TableHead className="text-right">Ficha</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {watchSubs.map((s) => (
                    <TableRow key={s.org_id}>
                      <TableCell className="font-medium">{s.org?.name ?? s.org_id.slice(0, 8)}</TableCell>
                      <TableCell>{s.plan?.name ?? s.plan_id}</TableCell>
                      <TableCell>
                        {s.status === "past_due" ? (
                          <Badge variant="destructive" className="gap-1">
                            <AlertTriangle className="size-3" aria-hidden /> {SUBSCRIPTION_LABELS.past_due}
                          </Badge>
                        ) : (
                          <Badge variant="secondary">{SUBSCRIPTION_LABELS.trial}</Badge>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                        {formatDate(s.status === "trial" && s.trial_ends_at ? s.trial_ends_at : s.current_period_end)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Link href={`/admin/comercios/${s.org_id}`} className="text-sm font-medium text-primary hover:underline">
                          Gestionar
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
