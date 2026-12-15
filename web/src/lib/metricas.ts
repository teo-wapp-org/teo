/** Cálculo de KPIs (FICHA §16). Puro: recibe filas ya filtradas por comercio y rango. */
import { OPEN_STATUSES, CLOSED_STATUSES, type CaseStatus, type CaseType } from "./casos";
import { dayKey } from "./format";

export type MetricCase = { id: string; type: CaseType; status: CaseStatus; opened_at: string; closed_at: string | null };
export type MetricEvent = { case_id: string; to_status: CaseStatus | null };
export type MetricPayment = { order_id: string; status: "pendiente" | "confirmado" | "rechazado"; created_at: string; reviewed_at: string | null; total: number | null };
export type MetricSuggestion = { state: "nueva" | "usada" | "editada" | "descartada" };

export type Ratio = { num: number; den: number; ratio: number | null };

export type Kpis = {
  conversaciones: number;
  casos: number;
  casosPorEstado: Record<CaseStatus, number>;
  conversion: Ratio;
  llegadaPago: Ratio;
  autonomia: Ratio;
  usoSugerencias: Ratio;
  ventasConfirmadas: number;
  pagosConfirmados: number;
  tiempoConfirmacionMs: number | null; // mediana
  teoMensajes: number;
  teoCupo: number | null;
};

const PROGRESSION: readonly CaseStatus[] = ["nuevo", "en_conversacion", "cotizacion", "esperando_pago", "pago_por_confirmar", "confirmado", "cerrado_ganado"];

const ratio = (num: number, den: number): Ratio => ({ num, den, ratio: den > 0 ? num / den : null });

/** ¿El caso llegó (alguna vez) al estado `target` o más allá en el embudo de venta? */
export function reached(current: CaseStatus, history: Iterable<CaseStatus>, target: CaseStatus): boolean {
  const t = PROGRESSION.indexOf(target);
  const seen = [current, ...history];
  return seen.some((s) => PROGRESSION.indexOf(s) >= t && PROGRESSION.indexOf(s) >= 0);
}

export function median(values: number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export function computeKpis(input: {
  conversaciones: number;
  cases: MetricCase[];
  events: MetricEvent[];
  /** casos con intervención humana (mensajes de operador) */
  humanCaseIds: Set<string>;
  payments: MetricPayment[];
  suggestions: MetricSuggestion[];
  teoMensajes: number;
  teoCupo: number | null;
}): Kpis {
  const history = new Map<string, CaseStatus[]>();
  for (const e of input.events) {
    if (!e.to_status) continue;
    const list = history.get(e.case_id) ?? [];
    list.push(e.to_status);
    history.set(e.case_id, list);
  }

  const casosPorEstado = Object.fromEntries([...OPEN_STATUSES, ...CLOSED_STATUSES].map((s) => [s, 0])) as Record<CaseStatus, number>;
  for (const c of input.cases) casosPorEstado[c.status] += 1;

  const ventas = input.cases.filter((c) => c.type === "venta");
  const conv = ventas.filter((c) => reached(c.status, history.get(c.id) ?? [], "confirmado")).length;
  const pago = ventas.filter((c) => reached(c.status, history.get(c.id) ?? [], "esperando_pago")).length;

  const cerrados = input.cases.filter((c) => CLOSED_STATUSES.includes(c.status));
  const autonomos = cerrados.filter((c) => !input.humanCaseIds.has(c.id)).length;

  const confirmados = new Map<string, MetricPayment>();
  for (const p of input.payments) if (p.status === "confirmado" && !confirmados.has(p.order_id)) confirmados.set(p.order_id, p);
  const ventasConfirmadas = Math.round([...confirmados.values()].reduce((a, p) => a + (Number(p.total) || 0), 0) * 100) / 100;
  const tiempos = [...confirmados.values()]
    .filter((p) => p.reviewed_at)
    .map((p) => new Date(p.reviewed_at!).getTime() - new Date(p.created_at).getTime())
    .filter((ms) => ms >= 0);

  const mostradas = input.suggestions.length;
  const aprovechadas = input.suggestions.filter((s) => s.state === "usada" || s.state === "editada").length;

  return {
    conversaciones: input.conversaciones,
    casos: input.cases.length,
    casosPorEstado,
    conversion: ratio(conv, ventas.length),
    llegadaPago: ratio(pago, ventas.length),
    autonomia: ratio(autonomos, cerrados.length),
    usoSugerencias: ratio(aprovechadas, mostradas),
    ventasConfirmadas,
    pagosConfirmados: confirmados.size,
    tiempoConfirmacionMs: median(tiempos),
    teoMensajes: input.teoMensajes,
    teoCupo: input.teoCupo,
  };
}

/** Serie diaria (zona Guayaquil) con días vacíos rellenados en 0. */
export function dailySeries(
  days: number,
  rows: { at: string; value?: number }[],
  now = new Date(),
): { day: string; label: string; value: number }[] {
  const buckets = new Map<string, number>();
  for (let i = days - 1; i >= 0; i--) buckets.set(dayKey(new Date(now.getTime() - i * 86_400_000)), 0);
  for (const r of rows) {
    const k = dayKey(r.at);
    if (buckets.has(k)) buckets.set(k, (buckets.get(k) ?? 0) + (r.value ?? 1));
  }
  return [...buckets.entries()].map(([day, value]) => ({ day, label: `${day.slice(8, 10)}/${day.slice(5, 7)}`, value: Math.round(value * 100) / 100 }));
}

export const RANGES = [7, 30, 90] as const;
export type Range = (typeof RANGES)[number];
export function parseRange(v: string | string[] | undefined): Range {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return (RANGES as readonly number[]).includes(n) ? (n as Range) : 30;
}

// ─────────────────────────────────────────────────────────────
// Analítica avanzada: embudo, horas pico, top productos y CSV (#103)
// ─────────────────────────────────────────────────────────────
export type FunnelStage = {
  id: string;
  label: string;
  count: number;
  pct: number;
};

export function computeSalesFunnel(cases: MetricCase[], events: MetricEvent[]): FunnelStage[] {
  const history = new Map<string, CaseStatus[]>();
  for (const e of events) {
    if (!e.to_status) continue;
    const list = history.get(e.case_id) ?? [];
    list.push(e.to_status);
    history.set(e.case_id, list);
  }
  const sales = cases.filter((c) => c.type === "venta");
  const total = sales.length;
  const pctOf = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0);
  const countReached = (target: CaseStatus) =>
    sales.filter((c) => reached(c.status, history.get(c.id) ?? [], target)).length;

  const quoted = countReached("cotizacion");
  const awaitingPay = countReached("esperando_pago");
  const confirmed = countReached("confirmado");

  return [
    { id: "venta", label: "Casos de venta iniciados", count: total, pct: total > 0 ? 100 : 0 },
    { id: "cotizacion", label: "Llegaron a cotización", count: quoted, pct: pctOf(quoted) },
    { id: "esperando_pago", label: "Llegaron a pago", count: awaitingPay, pct: pctOf(awaitingPay) },
    { id: "confirmado", label: "Ventas confirmadas", count: confirmed, pct: pctOf(confirmed) },
  ];
}

export type HourBucket = {
  hour: number;
  label: string;
  count: number;
};

export function hourlyHistogram(
  timestamps: string[],
  timeZone = "America/Caracas",
): { buckets: HourBucket[]; peakHour: HourBucket | null } {
  const counts = new Array<number>(24).fill(0);
  let fmt: Intl.DateTimeFormat;
  try {
    fmt = new Intl.DateTimeFormat("en-US", { hour: "2-digit", hour12: false, timeZone });
  } catch {
    fmt = new Intl.DateTimeFormat("en-US", { hour: "2-digit", hour12: false, timeZone: "America/Caracas" });
  }
  for (const ts of timestamps) {
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) continue;
    const raw = Number(fmt.format(d));
    const h = Number.isFinite(raw) ? raw % 24 : 0;
    counts[h] += 1;
  }
  const buckets = counts.map((count, hour) => ({
    hour,
    label: `${String(hour).padStart(2, "0")}h`,
    count,
  }));
  const peak = buckets.reduce<HourBucket | null>((best, b) => (!best || b.count > best.count ? b : best), null);
  return { buckets, peakHour: peak && peak.count > 0 ? peak : null };
}

export type TopProductStat = {
  name: string;
  units: number;
  revenueUsd: number;
};

export function aggregateTopProducts(
  items: Array<{ name: string; quantity: number; unit_price: number }>,
  limit = 8,
): TopProductStat[] {
  const map = new Map<string, TopProductStat>();
  for (const it of items) {
    const name = (it.name ?? "").trim();
    const qty = Number(it.quantity) || 0;
    const price = Number(it.unit_price) || 0;
    if (!name || qty <= 0) continue;
    const key = name.toLowerCase();
    const cur = map.get(key) ?? { name, units: 0, revenueUsd: 0 };
    cur.units += qty;
    cur.revenueUsd = Math.round((cur.revenueUsd + qty * price) * 100) / 100;
    map.set(key, cur);
  }
  return [...map.values()]
    .sort((a, b) => b.revenueUsd - a.revenueUsd || b.units - a.units)
    .slice(0, limit);
}

// ─────────────────────────────────────────────────────────────
// Cohortes, recompra, LTV y productos consultados/no encontrados (#103)
// ─────────────────────────────────────────────────────────────
export type CohortOrder = {
  contact_id: string;
  total: number;
  created_at: string;
};

export type MonthlyCohort = {
  month: string; // YYYY-MM
  label: string;
  newBuyers: number;
  repeatBuyers: number;
  repeatPct: number;
  revenueUsd: number;
  ltvUsd: number;
};

export type CustomerRetentionSummary = {
  totalBuyers: number;
  repeatBuyers: number;
  repurchaseRate: number | null; // 0..1
  avgLtvUsd: number | null;
  avgOrdersPerBuyer: number | null;
  cohorts: MonthlyCohort[];
};

const MONTH_SHORT = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

function monthKey(iso: string, timeZone = "America/Caracas"): string | null {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  try {
    const parts = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", timeZone }).formatToParts(d);
    const y = parts.find((p) => p.type === "year")?.value;
    const m = parts.find((p) => p.type === "month")?.value;
    return y && m ? `${y}-${m}` : null;
  } catch {
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  }
}

function monthLabel(ym: string): string {
  const [y, m] = ym.split("-");
  const idx = Number(m) - 1;
  return idx >= 0 && idx < 12 ? `${MONTH_SHORT[idx]} ${y}` : ym;
}

export function computeCustomerCohorts(
  orders: CohortOrder[],
  timeZone = "America/Caracas",
  maxCohorts = 6,
): CustomerRetentionSummary {
  const byContact = new Map<string, { firstMonth: string; firstTs: number; count: number; revenue: number }>();

  for (const o of orders) {
    if (!o.contact_id) continue;
    const ts = new Date(o.created_at).getTime();
    const ym = monthKey(o.created_at, timeZone);
    if (!ym || Number.isNaN(ts)) continue;
    const amount = Math.max(0, Number(o.total) || 0);
    const cur = byContact.get(o.contact_id);
    if (!cur) {
      byContact.set(o.contact_id, { firstMonth: ym, firstTs: ts, count: 1, revenue: amount });
    } else {
      cur.count += 1;
      cur.revenue += amount;
      if (ts < cur.firstTs) {
        cur.firstTs = ts;
        cur.firstMonth = ym;
      }
    }
  }

  const totalBuyers = byContact.size;
  let repeatBuyers = 0;
  let totalOrders = 0;
  let totalRevenue = 0;
  const cohortMap = new Map<string, { newBuyers: number; repeatBuyers: number; revenue: number }>();

  for (const c of byContact.values()) {
    totalOrders += c.count;
    totalRevenue += c.revenue;
    const isRepeat = c.count >= 2;
    if (isRepeat) repeatBuyers += 1;

    const bucket = cohortMap.get(c.firstMonth) ?? { newBuyers: 0, repeatBuyers: 0, revenue: 0 };
    bucket.newBuyers += 1;
    if (isRepeat) bucket.repeatBuyers += 1;
    bucket.revenue += c.revenue;
    cohortMap.set(c.firstMonth, bucket);
  }

  const cohorts: MonthlyCohort[] = [...cohortMap.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-maxCohorts)
    .map(([month, b]) => ({
      month,
      label: monthLabel(month),
      newBuyers: b.newBuyers,
      repeatBuyers: b.repeatBuyers,
      repeatPct: b.newBuyers > 0 ? Math.round((b.repeatBuyers / b.newBuyers) * 100) : 0,
      revenueUsd: Math.round(b.revenue * 100) / 100,
      ltvUsd: b.newBuyers > 0 ? Math.round((b.revenue / b.newBuyers) * 100) / 100 : 0,
    }));

  return {
    totalBuyers,
    repeatBuyers,
    repurchaseRate: totalBuyers > 0 ? repeatBuyers / totalBuyers : null,
    avgLtvUsd: totalBuyers > 0 ? Math.round((totalRevenue / totalBuyers) * 100) / 100 : null,
    avgOrdersPerBuyer: totalBuyers > 0 ? Math.round((totalOrders / totalBuyers) * 100) / 100 : null,
    cohorts,
  };
}

export type ToolLogEntry = {
  name?: string;
  ok?: boolean;
  query?: string;
  found?: number;
  product?: string;
};

export type SearchInsight = {
  term: string;
  count: number;
};

export function aggregateSearchInsights(
  runsTools: ToolLogEntry[][],
  quotedItemNames: string[] = [],
  limit = 8,
): { mostConsulted: SearchInsight[]; notFound: SearchInsight[] } {
  const consulted = new Map<string, SearchInsight>();
  const missing = new Map<string, SearchInsight>();

  const bump = (map: Map<string, SearchInsight>, raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    const cur = map.get(key) ?? { term: clean, count: 0 };
    cur.count += 1;
    map.set(key, cur);
  };

  for (const tools of runsTools) {
    if (!Array.isArray(tools)) continue;
    for (const t of tools) {
      if (!t || typeof t !== "object" || t.ok === false) continue;
      if (t.name === "ver_producto" && typeof t.product === "string") {
        bump(consulted, t.product);
      } else if (t.name === "buscar_productos" && typeof t.query === "string") {
        if (t.found === 0) bump(missing, t.query);
        else bump(consulted, t.query);
      }
    }
  }

  for (const name of quotedItemNames) bump(consulted, name);

  const sortDesc = (m: Map<string, SearchInsight>) =>
    [...m.values()].sort((a, b) => b.count - a.count || a.term.localeCompare(b.term)).slice(0, limit);

  return {
    mostConsulted: sortDesc(consulted),
    notFound: sortDesc(missing),
  };
}

function csvCell(v: string | number | null | undefined): string {
  const raw = v == null ? "" : String(v);
  // Prevenir inyección de fórmulas en Excel/Sheets (=, +, -, @)
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function buildMetricsCsv(input: {
  orgName: string;
  days: Range;
  kpis: Kpis;
  ticketPromedio: number | null;
  funnel: FunnelStage[];
  casosPorDia: { day: string; value: number }[];
  ventasPorDia: { day: string; value: number }[];
  topProductos: TopProductStat[];
  retencion?: CustomerRetentionSummary;
  masConsultados?: SearchInsight[];
  noEncontrados?: SearchInsight[];
}): string {
  const lines: string[] = [];
  const row = (...cells: Array<string | number | null | undefined>) => lines.push(cells.map(csvCell).join(","));

  row("Reporte de métricas Teo", input.orgName, `Últimos ${input.days} días`);
  row();
  row("Sección", "Indicador", "Valor");
  row("Resumen", "Conversaciones activas", input.kpis.conversaciones);
  row("Resumen", "Casos abiertos", input.kpis.casos);
  row("Resumen", "Ventas confirmadas (USD)", input.kpis.ventasConfirmadas.toFixed(2));
  row("Resumen", "Pagos confirmados", input.kpis.pagosConfirmados);
  row("Resumen", "Ticket promedio (USD)", input.ticketPromedio != null ? input.ticketPromedio.toFixed(2) : "");
  row("Resumen", "Conversión (%)", input.kpis.conversion.ratio != null ? Math.round(input.kpis.conversion.ratio * 100) : "");
  row("Resumen", "Autonomía de Teo (%)", input.kpis.autonomia.ratio != null ? Math.round(input.kpis.autonomia.ratio * 100) : "");
  if (input.retencion) {
    row("Retención", "Clientes compradores históricos", input.retencion.totalBuyers);
    row("Retención", "Clientes con recompra (>= 2 pedidos)", input.retencion.repeatBuyers);
    row(
      "Retención",
      "Tasa de recompra (%)",
      input.retencion.repurchaseRate != null ? Math.round(input.retencion.repurchaseRate * 100) : "",
    );
    row("Retención", "LTV promedio por cliente (USD)", input.retencion.avgLtvUsd != null ? input.retencion.avgLtvUsd.toFixed(2) : "");
  }

  row();
  row("Embudo de ventas", "Casos", "Porcentaje (%)");
  for (const st of input.funnel) row(st.label, st.count, st.pct);

  row();
  row("Día", "Casos nuevos", "Ventas confirmadas (USD)");
  const salesByDay = new Map(input.ventasPorDia.map((d) => [d.day, d.value]));
  for (const d of input.casosPorDia) {
    row(d.day, d.value, (salesByDay.get(d.day) ?? 0).toFixed(2));
  }

  if (input.topProductos.length) {
    row();
    row("Top productos vendidos", "Unidades vendidas", "Ingresos (USD)");
    for (const p of input.topProductos) row(p.name, p.units, p.revenueUsd.toFixed(2));
  }

  if (input.retencion?.cohorts.length) {
    row();
    row("Cohorte", "Compradores nuevos", "Recompra", "Tasa recompra (%)", "Ingresos (USD)", "LTV (USD)");
    for (const coh of input.retencion.cohorts) {
      row(coh.label, coh.newBuyers, coh.repeatBuyers, coh.repeatPct, coh.revenueUsd.toFixed(2), coh.ltvUsd.toFixed(2));
    }
  }

  if (input.masConsultados?.length) {
    row();
    row("Productos más consultados", "Consultas");
    for (const s of input.masConsultados) row(s.term, s.count);
  }

  if (input.noEncontrados?.length) {
    row();
    row("Búsquedas sin resultado en catálogo", "Veces buscado");
    for (const s of input.noEncontrados) row(s.term, s.count);
  }

  return "\uFEFF" + lines.join("\n") + "\n";
}
