import Link from "next/link";
import { Activity, AlertTriangle, CheckCircle2, Clock, Coins, Cpu } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requirePlatformAdmin } from "@/lib/auth";
import {
  HEALTH_THRESHOLDS,
  groupByDay,
  groupByOrg,
  summarizeRuns,
  type AgentRunRow,
  type HealthLevel,
  type OrgMeta,
} from "@/lib/admin/agent-health";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { AgentHealthCharts } from "./charts";

export const metadata = { title: "Salud del agente · Admin" };

const RANGES = [7, 14, 30] as const;

function levelBadge(level: HealthLevel) {
  if (level === "crit") return <Badge variant="destructive">Crítico</Badge>;
  if (level === "warn") return <Badge className="bg-warning/25 text-warning-foreground">Atención</Badge>;
  return <Badge className="bg-success/20 text-success-foreground">Saludable</Badge>;
}

const fmtMs = (ms: number) => (ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${ms} ms`);
const fmtPct = (v: number) => `${(v * 100).toFixed(1)} %`;
const fmtUsd = (v: number) => (v > 0 && v < 0.01 ? `$${v.toFixed(4)}` : `$${v.toFixed(2)}`);

async function loadAgentHealthData(days: number) {
  const since = new Date(Date.now() - days * 86_400_000).toISOString();
  const supabase = await createClient();
  const [{ data: runsData }, { data: orgsData }, { data: subsData }, { data: plansData }] = await Promise.all([
    supabase
      .from("agent_runs")
      .select("id, org_id, case_id, kind, model, input_tokens, output_tokens, cache_read_tokens, cache_write_tokens, latency_ms, tools, stop_reason, error, created_at")
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(5000),
    supabase.from("organizations").select("id, name, slug"),
    supabase.from("subscriptions").select("org_id, plan_id"),
    supabase.from("plans").select("id, name, price_usd_month"),
  ]);

  const planById = new Map((plansData ?? []).map((p) => [p.id, { name: p.name, price: Number(p.price_usd_month) }]));
  const subByOrg = new Map((subsData ?? []).map((s) => [s.org_id, planById.get(s.plan_id) ?? null]));
  const orgMap = new Map<string, OrgMeta>(
    (orgsData ?? []).map((o) => {
      const pl = subByOrg.get(o.id);
      return [o.id, { name: o.name, slug: o.slug, planName: pl?.name ?? null, planPriceUsd: pl?.price ?? null }];
    }),
  );

  return {
    rows: (runsData ?? []) as AgentRunRow[],
    orgMap,
  };
}

export default async function AdminAgentHealthPage({ searchParams }: PageProps<"/admin/salud">) {
  await requirePlatformAdmin();
  const params = await searchParams;
  const rawDays = Number(params.days);
  const days = RANGES.includes(rawDays as (typeof RANGES)[number]) ? (rawDays as (typeof RANGES)[number]) : 14;
  const { rows, orgMap } = await loadAgentHealthData(days);
  const summary = summarizeRuns(rows);
  const daily = groupByDay(rows, days);
  const byOrg = groupByOrg(rows, orgMap);
  const recentErrors = rows.filter((r) => Boolean(r.error)).slice(0, 15);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Salud del agente IA</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Latencia p50/p95, errores, escalamiento, cache hit y costo estimado desde <code>agent_runs</code>.
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-xl border border-border bg-card p-1">
          {RANGES.map((r) => (
            <Link
              key={r}
              href={`/admin/salud?days=${r}`}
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

      {/* KPIs con umbrales visibles */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Latencia p95 / p50</CardTitle>
            <Clock className="size-4 text-muted-foreground" aria-hidden />
          </CardHeader>
          <CardContent className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-2xl font-bold">{fmtMs(summary.p95LatencyMs)}</p>
              {levelBadge(summary.levels.latency)}
            </div>
            <p className="text-xs text-muted-foreground">
              p50: {fmtMs(summary.p50LatencyMs)} · meta &lt; {fmtMs(HEALTH_THRESHOLDS.p95CritMs)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Tasa de errores</CardTitle>
            <AlertTriangle className="size-4 text-muted-foreground" aria-hidden />
          </CardHeader>
          <CardContent className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-2xl font-bold">{fmtPct(summary.errorRate)}</p>
              {levelBadge(summary.levels.errors)}
            </div>
            <p className="text-xs text-muted-foreground">
              {summary.errorCount} de {summary.totalRuns} turnos · meta &lt; {fmtPct(HEALTH_THRESHOLDS.errorRateWarn)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Escalamiento a humano</CardTitle>
            <Activity className="size-4 text-muted-foreground" aria-hidden />
          </CardHeader>
          <CardContent className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-2xl font-bold">{fmtPct(summary.escalationRate)}</p>
              {levelBadge(summary.levels.escalation)}
            </div>
            <p className="text-xs text-muted-foreground">
              {summary.escalationCount} escalados · umbral &lt; {fmtPct(HEALTH_THRESHOLDS.escalationWarn)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Prompt cache hit</CardTitle>
            <Cpu className="size-4 text-muted-foreground" aria-hidden />
          </CardHeader>
          <CardContent className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-2xl font-bold">{fmtPct(summary.cacheHitRate)}</p>
              {levelBadge(summary.levels.cache)}
            </div>
            <p className="text-xs text-muted-foreground">
              Meta ≥ {fmtPct(HEALTH_THRESHOLDS.cacheHitWarn)} de tokens cacheados
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Costo estimado ({days} d)</CardTitle>
            <Coins className="size-4 text-muted-foreground" aria-hidden />
          </CardHeader>
          <CardContent className="space-y-1.5">
            <p className="text-2xl font-bold">{fmtUsd(summary.estimatedCostUsd)}</p>
            <p className="text-xs text-muted-foreground">
              Promedio: {fmtUsd(summary.avgCostPerRunUsd)} / turno
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Gráficos diarios */}
      <AgentHealthCharts daily={daily} />

      {/* Desglose por comercio */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Consumo y salud por comercio (últimos {days} días)</CardTitle>
        </CardHeader>
        <CardContent>
          {byOrg.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Aún no hay ejecuciones en <code>agent_runs</code> durante este período.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Comercio</TableHead>
                    <TableHead>Plan</TableHead>
                    <TableHead className="text-right">Turnos</TableHead>
                    <TableHead className="text-right">p95</TableHead>
                    <TableHead className="text-right">Errores</TableHead>
                    <TableHead className="text-right">Escalamiento</TableHead>
                    <TableHead className="text-right">Cache hit</TableHead>
                    <TableHead className="text-right">Costo est.</TableHead>
                    <TableHead className="text-right">% del plan</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {byOrg.map((o) => (
                    <TableRow key={o.orgId}>
                      <TableCell className="font-medium">
                        <Link href={`/admin/comercios/${o.orgId}`} className="hover:underline">
                          {o.orgName}
                        </Link>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {o.planName ? `${o.planName}${o.planPriceUsd ? ` ($${o.planPriceUsd})` : ""}` : "—"}
                      </TableCell>
                      <TableCell className="text-right">{o.runs}</TableCell>
                      <TableCell className="text-right">{fmtMs(o.p95LatencyMs)}</TableCell>
                      <TableCell className="text-right">{o.errors} ({fmtPct(o.errorRate)})</TableCell>
                      <TableCell className="text-right">{fmtPct(o.escalationRate)}</TableCell>
                      <TableCell className="text-right">{fmtPct(o.cacheHitRate)}</TableCell>
                      <TableCell className="text-right font-semibold">{fmtUsd(o.costUsd)}</TableCell>
                      <TableCell className="text-right">
                        {o.costPctOfPlan === null ? (
                          <span className="text-xs text-muted-foreground">—</span>
                        ) : o.overBudget ? (
                          <Badge variant="destructive">{fmtPct(o.costPctOfPlan)} (&gt; 20 %)</Badge>
                        ) : (
                          <span className="text-xs font-medium text-success-foreground">{fmtPct(o.costPctOfPlan)}</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Últimos errores */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Últimos errores del agente</CardTitle>
        </CardHeader>
        <CardContent>
          {recentErrors.length === 0 ? (
            <p className="flex items-center gap-2 py-4 text-sm text-success-foreground">
              <CheckCircle2 className="size-4" aria-hidden /> Sin errores registrados en los últimos {days} días.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Comercio</TableHead>
                    <TableHead>Modelo</TableHead>
                    <TableHead>Error</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentErrors.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        {new Date(r.created_at).toLocaleString("es-EC", { timeZone: "America/Guayaquil" })}
                      </TableCell>
                      <TableCell className="font-medium">{orgMap.get(r.org_id)?.name ?? r.org_id.slice(0, 8)}</TableCell>
                      <TableCell className="text-xs">{r.model ?? "—"}</TableCell>
                      <TableCell className="max-w-md truncate text-xs text-destructive-foreground">{r.error}</TableCell>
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
