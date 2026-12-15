import type { Metadata } from "next";
import Link from "next/link";
import { Download } from "lucide-react";
import { StatusDot } from "@/components/operacion/bits";
import { DailyColumns } from "@/components/operacion/metric-charts";
import { buttonVariants } from "@/components/ui/button";
import { requireOrg } from "@/lib/auth";
import { CLOSED_STATUSES, OPEN_STATUSES, STATUS_LABEL } from "@/lib/casos";
import { getMetricas } from "@/lib/data/metricas";
import { formatDuration, formatMoney, formatNumber, formatPercent } from "@/lib/format";
import { parseRange, RANGES, type Ratio } from "@/lib/metricas";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Métricas" };

function Tile({ label, value, hint, id, goal }: { label: string; value: string; hint?: string; id: string; goal?: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-heading text-2xl font-bold tabular-nums" data-testid={`kpi-${id}`}>{value}</dd>
      {(hint || goal) && (
        <dd className="mt-0.5 text-xs text-muted-foreground">
          {hint}
          {hint && goal ? " · " : ""}
          {goal && <span>meta {goal}</span>}
        </dd>
      )}
    </div>
  );
}

const ratioHint = (r: Ratio, unit: string) => (r.den ? `${r.num} de ${r.den} ${unit}` : `sin ${unit} en el rango`);

export default async function MetricasPage({ params, searchParams }: PageProps<"/app/[org]/metricas">) {
  const { org: slug } = await params;
  const sp = await searchParams;
  const { org } = await requireOrg(slug);
  const days = parseRange(sp.r);
  const {
    timezone,
    kpis: k,
    casosPorDia,
    ventasPorDia,
    teoMensajesRango,
    funnel,
    porHora,
    horaPico,
    topProductos,
    ticketPromedio,
    retencion,
    masConsultados,
    noEncontrados,
  } = await getMetricas(org.id, days);
  const states = [...OPEN_STATUSES, ...CLOSED_STATUSES];
  const maxState = Math.max(1, ...states.map((s) => k.casosPorEstado[s]));
  const maxHour = Math.max(1, ...porHora.map((h) => h.count));
  const usagePct = k.teoCupo ? Math.min(1, k.teoMensajes / k.teoCupo) : null;

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Métricas</h1>
          <p className="text-sm text-muted-foreground">Cómo vende tu WhatsApp con Teo en los últimos {days} días.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <nav aria-label="Rango de fechas" className="inline-flex rounded-lg bg-muted p-0.5">
            {RANGES.map((r) => (
              <Link
                key={r}
                href={`/app/${org.slug}/metricas?r=${r}`}
                aria-current={r === days ? "page" : undefined}
                className={cn("inline-flex h-7 items-center rounded-md px-3 text-sm font-medium", r === days ? "bg-card shadow-sm" : "text-muted-foreground hover:text-foreground")}
              >
                {r} días
              </Link>
            ))}
          </nav>
          <a
            href={`/app/${org.slug}/metricas/export?r=${days}`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <Download aria-hidden data-icon="inline-start" /> Exportar CSV
          </a>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4" aria-label="Indicadores clave">
        <Tile id="conversaciones" label="Conversaciones activas" value={formatNumber(k.conversaciones)} hint={`${formatNumber(k.casos)} casos abiertos en el rango`} />
        <Tile
          id="ventas"
          label="Ventas confirmadas"
          value={formatMoney(k.ventasConfirmadas)}
          hint={`${k.pagosConfirmados} ${k.pagosConfirmados === 1 ? "pago" : "pagos"}${ticketPromedio != null ? ` · ticket ${formatMoney(ticketPromedio)}` : ""}`}
        />
        <Tile id="conversion" label="Conversión" value={formatPercent(k.conversion.ratio)} hint={ratioHint(k.conversion, "ventas")} goal={"> 25\u00a0%"} />
        <Tile id="llegada-pago" label="Llegada a pago" value={formatPercent(k.llegadaPago.ratio)} hint={ratioHint(k.llegadaPago, "ventas")} goal={"> 40\u00a0%"} />
        <Tile id="autonomia" label="Autonomía de Teo" value={formatPercent(k.autonomia.ratio)} hint={ratioHint(k.autonomia, "cerrados")} goal={"> 60\u00a0%"} />
        <Tile id="confirmacion" label="Confirmación de pago (mediana)" value={k.tiempoConfirmacionMs === null ? "—" : formatDuration(k.tiempoConfirmacionMs)} goal={"< 2\u00a0h"} />
        <Tile id="sugerencias" label="Uso de sugerencias" value={formatPercent(k.usoSugerencias.ratio)} hint={ratioHint(k.usoSugerencias, "sugerencias")} goal={"> 50\u00a0%"} />
        <div className="rounded-xl border border-border bg-card p-4">
          <dt className="text-xs font-medium text-muted-foreground">Mensajes de Teo (periodo del plan)</dt>
          <dd className="mt-1 font-heading text-2xl font-bold tabular-nums" data-testid="kpi-teo">
            {formatNumber(k.teoMensajes)}
            <span className="text-sm font-medium text-muted-foreground"> / {k.teoCupo ? formatNumber(k.teoCupo) : "—"}</span>
          </dd>
          {usagePct !== null && (
            <dd className="mt-2">
              <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="meter" aria-label="Cupo de mensajes usado" aria-valuemin={0} aria-valuemax={k.teoCupo ?? 0} aria-valuenow={k.teoMensajes}>
                <div className={cn("h-full rounded-full", usagePct > 0.9 ? "bg-destructive" : usagePct > 0.75 ? "bg-warning" : "bg-primary")} style={{ width: `${usagePct * 100}%` }} />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{formatNumber(teoMensajesRango)} respuestas en los últimos {days} días</p>
            </dd>
          )}
        </div>
      </dl>

      <div className="grid gap-4 lg:grid-cols-2">
        <DailyColumns id="casos-dia" title="Casos nuevos por día" data={casosPorDia} />
        <DailyColumns id="ventas-dia" title="Ventas confirmadas por día" data={ventasPorDia} money />
      </div>

      {/* Analítica avanzada (#103): Embudo de ventas + Top productos */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section aria-labelledby="embudo-ventas" className="rounded-xl border border-border bg-card p-4">
          <h2 id="embudo-ventas" className="mb-3 text-sm font-semibold">
            Embudo de ventas <span className="font-normal text-muted-foreground">(últimos {days} días)</span>
          </h2>
          <ol className="space-y-3">
            {funnel.map((st) => (
              <li key={st.id} className="space-y-1">
                <div className="flex items-baseline justify-between text-xs">
                  <span className="font-medium">{st.label}</span>
                  <span className="tabular-nums text-muted-foreground">
                    <strong className="text-foreground">{formatNumber(st.count)}</strong> ({st.pct} %)
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${st.pct}%` }} />
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="top-productos" className="rounded-xl border border-border bg-card p-4">
          <h2 id="top-productos" className="mb-3 text-sm font-semibold">
            Productos más vendidos <span className="font-normal text-muted-foreground">(pedidos confirmados/pagados)</span>
          </h2>
          {topProductos.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">Aún no hay pedidos confirmados en este rango.</p>
          ) : (
            <table className="w-full text-sm">
              <caption className="sr-only">Productos más vendidos</caption>
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th scope="col" className="pb-2 font-medium">Producto</th>
                  <th scope="col" className="pb-2 text-right font-medium">Unidades</th>
                  <th scope="col" className="pb-2 text-right font-medium">Ingresos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {topProductos.map((p) => (
                  <tr key={p.name}>
                    <td className="py-2 pr-3 font-medium">{p.name}</td>
                    <td className="py-2 px-2 text-right tabular-nums text-muted-foreground">{formatNumber(p.units)}</td>
                    <td className="py-2 pl-2 text-right font-semibold tabular-nums">{formatMoney(p.revenueUsd)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>

      {/* Recompra, LTV y cohortes mensuales (#103) */}
      <section aria-labelledby="cohortes-recompra" className="rounded-xl border border-border bg-card p-4 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="cohortes-recompra" className="text-sm font-semibold">
            Recompra, LTV y cohortes de clientes <span className="font-normal text-muted-foreground">(pedidos confirmados/pagados)</span>
          </h2>
        </div>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg bg-muted/50 p-3">
            <dt className="text-xs text-muted-foreground">Clientes compradores</dt>
            <dd className="mt-0.5 font-heading text-xl font-bold tabular-nums">{formatNumber(retencion.totalBuyers)}</dd>
          </div>
          <div className="rounded-lg bg-muted/50 p-3">
            <dt className="text-xs text-muted-foreground">Tasa de recompra</dt>
            <dd className="mt-0.5 font-heading text-xl font-bold tabular-nums">{formatPercent(retencion.repurchaseRate)}</dd>
            <dd className="text-[11px] text-muted-foreground">{formatNumber(retencion.repeatBuyers)} con 2+ pedidos</dd>
          </div>
          <div className="rounded-lg bg-muted/50 p-3">
            <dt className="text-xs text-muted-foreground">LTV promedio</dt>
            <dd className="mt-0.5 font-heading text-xl font-bold tabular-nums">
              {retencion.avgLtvUsd != null ? formatMoney(retencion.avgLtvUsd) : "—"}
            </dd>
          </div>
          <div className="rounded-lg bg-muted/50 p-3">
            <dt className="text-xs text-muted-foreground">Pedidos por cliente</dt>
            <dd className="mt-0.5 font-heading text-xl font-bold tabular-nums">
              {retencion.avgOrdersPerBuyer != null ? retencion.avgOrdersPerBuyer.toFixed(2) : "—"}
            </dd>
          </div>
        </dl>
        {retencion.cohorts.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aún no hay suficientes pedidos confirmados para construir cohortes mensuales.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <caption className="sr-only">Cohortes mensuales de compra y recompra</caption>
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th scope="col" className="pb-2 font-medium">Cohorte (1.ª compra)</th>
                  <th scope="col" className="pb-2 text-right font-medium">Compradores</th>
                  <th scope="col" className="pb-2 text-right font-medium">Recompra</th>
                  <th scope="col" className="pb-2 text-right font-medium">Ingresos</th>
                  <th scope="col" className="pb-2 text-right font-medium">LTV</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {retencion.cohorts.map((coh) => (
                  <tr key={coh.month}>
                    <td className="py-2 pr-3 font-medium">{coh.label}</td>
                    <td className="py-2 px-2 text-right tabular-nums">{formatNumber(coh.newBuyers)}</td>
                    <td className="py-2 px-2 text-right tabular-nums text-muted-foreground">
                      {formatNumber(coh.repeatBuyers)} ({coh.repeatPct} %)
                    </td>
                    <td className="py-2 px-2 text-right tabular-nums">{formatMoney(coh.revenueUsd)}</td>
                    <td className="py-2 pl-2 text-right font-semibold tabular-nums">{formatMoney(coh.ltvUsd)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Productos más consultados y búsquedas sin resultado (#103) */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section aria-labelledby="mas-consultados" className="rounded-xl border border-border bg-card p-4">
          <h2 id="mas-consultados" className="mb-3 text-sm font-semibold">
            Productos más consultados <span className="font-normal text-muted-foreground">(últimos {days} días)</span>
          </h2>
          {masConsultados.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">Aún no hay consultas registradas en este rango.</p>
          ) : (
            <ul className="divide-y divide-border/60 text-sm">
              {masConsultados.map((item) => (
                <li key={item.term} className="flex items-center justify-between gap-3 py-2">
                  <span className="truncate font-medium">{item.term}</span>
                  <span className="shrink-0 tabular-nums text-xs text-muted-foreground">
                    {formatNumber(item.count)} {item.count === 1 ? "consulta" : "consultas"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="no-encontrados" className="rounded-xl border border-border bg-card p-4">
          <h2 id="no-encontrados" className="mb-3 text-sm font-semibold">
            Búsquedas sin resultado en catálogo <span className="font-normal text-muted-foreground">(oportunidades)</span>
          </h2>
          {noEncontrados.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">
              Sin búsquedas fallidas registradas en este rango. Cuando los clientes pidan algo que no esté en tu catálogo aparecerá aquí.
            </p>
          ) : (
            <ul className="divide-y divide-border/60 text-sm">
              {noEncontrados.map((item) => (
                <li key={item.term} className="flex items-center justify-between gap-3 py-2">
                  <span className="truncate font-medium">{item.term}</span>
                  <span className="shrink-0 rounded-full bg-warning/20 px-2 py-0.5 text-xs font-medium tabular-nums text-warning-foreground">
                    {formatNumber(item.count)}x
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Horas pico de mensajes entrantes (#103) */}
      <section aria-labelledby="horas-pico" className="rounded-xl border border-border bg-card p-4">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="horas-pico" className="text-sm font-semibold">
            Horas pico de mensajes de clientes <span className="font-normal text-muted-foreground">({timezone})</span>
          </h2>
          <p className="text-xs text-muted-foreground">
            {horaPico
              ? `Hora pico: ${horaPico.label} (${formatNumber(horaPico.count)} mensajes)`
              : "Sin mensajes entrantes en el rango"}
          </p>
        </div>
        <div className="grid grid-cols-12 items-end gap-1 sm:grid-cols-24" role="img" aria-label="Distribución de mensajes por hora del día">
          {porHora.map((h) => {
            const pct = Math.round((h.count / maxHour) * 100);
            const isPeak = horaPico?.hour === h.hour;
            return (
              <div key={h.hour} className="flex flex-col items-center gap-1" title={`${h.label}: ${h.count} mensajes`}>
                <div className="flex h-20 w-full items-end">
                  <div
                    className={cn("w-full rounded-t", isPeak ? "bg-cta" : "bg-chart-3/80")}
                    style={{ height: `${h.count > 0 ? Math.max(8, pct) : 2}%` }}
                  />
                </div>
                <span className="text-[10px] tabular-nums text-muted-foreground">
                  {h.hour % 3 === 0 ? h.label : ""}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="por-estado" className="rounded-xl border border-border bg-card p-4">
        <h2 id="por-estado" className="mb-3 text-sm font-semibold">Casos por estado <span className="font-normal text-muted-foreground">(abiertos en el rango, estado actual)</span></h2>
        <table className="w-full text-sm">
          <caption className="sr-only">Casos por estado</caption>
          <tbody>
            {states.map((s) => (
              <tr key={s} data-testid={`estado-${s}`}>
                <th scope="row" className="w-44 py-1 pr-3 text-left font-normal">
                  <span className="inline-flex items-center gap-2"><StatusDot status={s} />{STATUS_LABEL[s]}</span>
                </th>
                <td className="py-1">
                  <div className="flex items-center gap-2">
                    <div className="h-3 flex-1">
                      <div className="h-full rounded-r bg-chart-3" style={{ width: `${(k.casosPorEstado[s] / maxState) * 100}%`, maxWidth: "100%" }} />
                    </div>
                    <span className="w-8 text-right tabular-nums">{k.casosPorEstado[s]}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
