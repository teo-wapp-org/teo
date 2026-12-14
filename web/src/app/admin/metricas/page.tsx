import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock, Coins, DollarSign, TrendingDown, TrendingUp, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requirePlatformAdmin } from "@/lib/auth";
import {
  PRODUCT_KPI_TARGETS,
  computeBusinessMetrics,
  type BusinessCaseRow,
  type BusinessOrderRow,
  type BusinessOrgRow,
  type BusinessPaymentRow,
  type BusinessPlanRow,
  type BusinessRunRow,
  type BusinessSubRow,
  type BusinessWaRow,
} from "@/lib/admin/business-metrics";
import { formatMoney, formatNumber } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata = { title: "Métricas de negocio · Admin" };

const RANGES = [7, 30, 90] as const;

const fmtPct = (v: number) => `${(v * 100).toFixed(1)} %`;
const fmtMs = (ms: number) => (ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${ms} ms`);
const fmtMin = (m: number) => (m >= 60 ? `${(m / 60).toFixed(1)} h` : `${m} min`);

function targetBadge(ok: boolean, hasData: boolean) {
  if (!hasData) return <Badge variant="outline">Sin datos</Badge>;
  return ok ? (
    <Badge className="bg-success/20 text-success-foreground">En meta</Badge>
  ) : (
    <Badge className="bg-warning/25 text-warning-foreground">Bajo meta</Badge>
  );
}

async function loadBusinessMetricsData(days: number) {
  const now = new Date();
  const sinceIso = new Date(now.getTime() - days * 86_400_000).toISOString();
  const supabase = await createClient();

  const [orgs, plans, subs, wa, cases, orders, payments, runs] = await Promise.all([
    supabase.from("organizations").select("id, name, slug, status, created_at").limit(5000),
    supabase.from("plans").select("id, name, price_usd_month").order("sort_order"),
    supabase.from("subscriptions").select("org_id, plan_id, status, trial_ends_at, updated_at").limit(5000),
    supabase.from("whatsapp_accounts").select("org_id, status, quality_rating, display_phone_number").limit(5000),
    supabase.from("cases").select("id, org_id, type, status, assignee_id, opened_at").gte("opened_at", sinceIso).limit(10000),
    supabase.from("orders").select("org_id, status, total").gte("created_at", sinceIso).limit(10000),
    supabase.from("payments").select("org_id, status, created_at, reviewed_at").gte("created_at", sinceIso).limit(10000),
    supabase.from("agent_runs").select("case_id, kind, latency_ms, tools").gte("created_at", sinceIso).limit(10000),
  ]);

  return computeBusinessMetrics({
    orgs: (orgs.data ?? []) as BusinessOrgRow[],
    plans: (plans.data ?? []) as BusinessPlanRow[],
    subs: (subs.data ?? []) as BusinessSubRow[],
    waAccounts: (wa.data ?? []) as BusinessWaRow[],
    cases: (cases.data ?? []) as BusinessCaseRow[],
    orders: (orders.data ?? []) as BusinessOrderRow[],
    payments: (payments.data ?? []) as BusinessPaymentRow[],
    runs: (runs.data ?? []) as BusinessRunRow[],
    periodSinceIso: sinceIso,
    now,
  });
}

export default async function AdminBusinessMetricsPage({ searchParams }: PageProps<"/admin/metricas">) {
  await requirePlatformAdmin();
  const params = await searchParams;
  const rawDays = Number(params.days);
  const days = RANGES.includes(rawDays as (typeof RANGES)[number]) ? (rawDays as (typeof RANGES)[number]) : 30;
  const m = await loadBusinessMetricsData(days);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Métricas del negocio</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            MRR, churn, activación y KPIs de producto de la ficha técnica (§16) actualizados en vivo.
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-xl border border-border bg-card p-1">
          {RANGES.map((r) => (
            <Link
              key={r}
              href={`/admin/metricas?days=${r}`}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                days === r ? "bg-navy text-navy-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {r} días
            </Link>
          ))}
        </div>
      </div>

      {/* Ingresos y suscripciones */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">MRR activo</CardTitle>
            <DollarSign className="size-4 text-muted-foreground" aria-hidden />
          </CardHeader>
          <CardContent className="space-y-1">
            <p className="text-2xl font-bold">{formatMoney(m.mrrUsd)}</p>
            <p className="text-xs text-muted-foreground">
              ARR: {formatMoney(m.arrUsd)} · {m.activePaidSubs} suscripciones pagas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Pipeline en prueba</CardTitle>
            <Coins className="size-4 text-muted-foreground" aria-hidden />
          </CardHeader>
          <CardContent className="space-y-1">
            <p className="text-2xl font-bold">{formatMoney(m.potentialTrialMrrUsd)}</p>
            <p className="text-xs text-muted-foreground">
              {m.trialSubs} en prueba · {m.pastDueSubs} con pago pendiente
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Churn ({days} d)</CardTitle>
            <TrendingDown className="size-4 text-muted-foreground" aria-hidden />
          </CardHeader>
          <CardContent className="space-y-1">
            <p className="text-2xl font-bold">{fmtPct(m.churnRate)}</p>
            <p className="text-xs text-muted-foreground">
              {m.canceledSubsPeriod} bajas · {m.suspendedOrgs} suspendidos
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Activación ({days} d)</CardTitle>
            <Users className="size-4 text-muted-foreground" aria-hidden />
          </CardHeader>
          <CardContent className="space-y-1">
            <p className="text-2xl font-bold">{fmtPct(m.activationRate)}</p>
            <p className="text-xs text-muted-foreground">
              {m.activatedOrgs} de {m.totalOrgs} con WhatsApp + ≥ 1 venta ({formatMoney(m.gmvPeriodUsd)} GMV)
            </p>
          </CardContent>
        </Card>
      </div>

      {/* KPIs de producto §16 */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold">KPIs de producto (§16 · últimos {days} días)</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">Conversión</CardTitle>
              <TrendingUp className="size-4 text-muted-foreground" aria-hidden />
            </CardHeader>
            <CardContent className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-2xl font-bold">{fmtPct(m.kpis.conversionRate)}</p>
                {targetBadge(m.kpis.conversionRate >= PRODUCT_KPI_TARGETS.conversionRate, m.kpis.saleCases > 0)}
              </div>
              <p className="text-xs text-muted-foreground">
                {formatNumber(m.kpis.wonSales)} / {formatNumber(m.kpis.saleCases)} ventas · meta &gt; 25 %
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">Llegada a pago</CardTitle>
              <TrendingUp className="size-4 text-muted-foreground" aria-hidden />
            </CardHeader>
            <CardContent className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-2xl font-bold">{fmtPct(m.kpis.reachPaymentRate)}</p>
                {targetBadge(m.kpis.reachPaymentRate >= PRODUCT_KPI_TARGETS.reachPaymentRate, m.kpis.saleCases > 0)}
              </div>
              <p className="text-xs text-muted-foreground">
                {formatNumber(m.kpis.reachPaymentCount)} casos · meta &gt; 40 %
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">Autonomía de Teo</CardTitle>
              <CheckCircle2 className="size-4 text-muted-foreground" aria-hidden />
            </CardHeader>
            <CardContent className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-2xl font-bold">{fmtPct(m.kpis.autonomyRate)}</p>
                {targetBadge(m.kpis.autonomyRate >= PRODUCT_KPI_TARGETS.autonomyRate, m.kpis.closedCases > 0)}
              </div>
              <p className="text-xs text-muted-foreground">
                {formatNumber(m.kpis.autonomousCases)} / {formatNumber(m.kpis.closedCases)} cerrados · meta &gt; 60 %
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">Primera respuesta (p95)</CardTitle>
              <Clock className="size-4 text-muted-foreground" aria-hidden />
            </CardHeader>
            <CardContent className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-2xl font-bold">{fmtMs(m.kpis.firstResponseP95Ms)}</p>
                {targetBadge(
                  m.kpis.firstResponseP95Ms <= PRODUCT_KPI_TARGETS.firstResponseP95Ms,
                  m.kpis.firstResponseP95Ms > 0,
                )}
              </div>
              <p className="text-xs text-muted-foreground">Meta &lt; 15 s (desde agent_runs)</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">Confirmación de pago</CardTitle>
              <Clock className="size-4 text-muted-foreground" aria-hidden />
            </CardHeader>
            <CardContent className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-2xl font-bold">{fmtMin(m.kpis.avgPaymentConfirmMin)}</p>
                {targetBadge(
                  m.kpis.avgPaymentConfirmMin <= PRODUCT_KPI_TARGETS.paymentConfirmMaxMin,
                  m.kpis.reviewedPayments > 0,
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {formatNumber(m.kpis.reviewedPayments)} pagos revisados · meta &lt; 2 h
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Desglose por plan + alertas operativas */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Suscripciones y MRR por plan</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Plan</TableHead>
                    <TableHead className="text-right">Precio</TableHead>
                    <TableHead className="text-right">Activas</TableHead>
                    <TableHead className="text-right">En prueba</TableHead>
                    <TableHead className="text-right">Impago</TableHead>
                    <TableHead className="text-right">Canceladas</TableHead>
                    <TableHead className="text-right">MRR</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {m.byPlan.map((p) => (
                    <TableRow key={p.planId}>
                      <TableCell className="font-medium">{p.planName}</TableCell>
                      <TableCell className="text-right">{formatMoney(p.priceUsd)}</TableCell>
                      <TableCell className="text-right">{p.activeCount}</TableCell>
                      <TableCell className="text-right">{p.trialCount}</TableCell>
                      <TableCell className="text-right">{p.pastDueCount}</TableCell>
                      <TableCell className="text-right">{p.canceledCount}</TableCell>
                      <TableCell className="text-right font-semibold">{formatMoney(p.mrrUsd)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="size-4 text-warning-foreground" aria-hidden />
              Alertas operativas
            </CardTitle>
          </CardHeader>
          <CardContent>
            {m.alerts.length === 0 ? (
              <p className="flex items-center gap-2 py-4 text-sm text-success-foreground">
                <CheckCircle2 className="size-4" aria-hidden /> Todo en orden: sin números degradados ni pagos vencidos.
              </p>
            ) : (
              <ul className="divide-y divide-border text-sm">
                {m.alerts.map((a, i) => (
                  <li key={`${a.orgId}-${a.kind}-${i}`} className="py-2.5">
                    <Link href={`/admin/comercios/${a.orgId}`} className="font-medium hover:underline">
                      {a.orgName}
                    </Link>
                    <p className="text-xs text-muted-foreground">{a.detail}</p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
