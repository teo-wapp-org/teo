/**
 * Agregación pura de salud y costos del agente sobre `public.agent_runs` (#54 y #21).
 * Sin dependencias de servidor: se prueba directamente con Vitest.
 */

export type AgentRunRow = {
  id: string;
  org_id: string;
  case_id: string | null;
  kind: string;
  model: string | null;
  input_tokens: number | null;
  output_tokens: number | null;
  cache_read_tokens: number | null;
  cache_write_tokens: number | null;
  latency_ms: number | null;
  tools: unknown;
  stop_reason: string | null;
  error: string | null;
  created_at: string;
};

export type HealthLevel = "ok" | "warn" | "crit";

export const HEALTH_THRESHOLDS = {
  p95WarnMs: 10_000,
  p95CritMs: 15_000,
  errorRateWarn: 0.02,
  errorRateCrit: 0.05,
  escalationWarn: 0.25,
  escalationCrit: 0.4,
  cacheHitWarn: 0.3,
  /** Meta de margen del negocio: el costo de IA no debe superar el 20 % del ingreso del plan (#21). */
  aiCostPctOfPlanAlert: 0.2,
} as const;

type ModelPricing = {
  inputPerM: number;
  outputPerM: number;
  cacheReadPerM: number;
  cacheWritePerM: number;
};

const MODEL_PRICING: Array<{ match: RegExp; price: ModelPricing }> = [
  { match: /^fake/i, price: { inputPerM: 0, outputPerM: 0, cacheReadPerM: 0, cacheWritePerM: 0 } },
  { match: /gpt-6-luna|luna/i, price: { inputPerM: 0.1, outputPerM: 0.5, cacheReadPerM: 0.025, cacheWritePerM: 0.1 } },
  { match: /gpt-6\.1-terra|terra/i, price: { inputPerM: 1.0, outputPerM: 5.0, cacheReadPerM: 0.25, cacheWritePerM: 1.0 } },
  { match: /gemini.*flash-lite/i, price: { inputPerM: 0.075, outputPerM: 0.3, cacheReadPerM: 0.01875, cacheWritePerM: 0.075 } },
  { match: /gemini.*flash/i, price: { inputPerM: 0.15, outputPerM: 0.6, cacheReadPerM: 0.0375, cacheWritePerM: 0.15 } },
  { match: /gemini.*pro/i, price: { inputPerM: 1.25, outputPerM: 5.0, cacheReadPerM: 0.3125, cacheWritePerM: 1.25 } },
  { match: /gpt-5-nano|gpt-5-mini|\bmini\b|\bnano\b/i, price: { inputPerM: 0.25, outputPerM: 1.5, cacheReadPerM: 0.03, cacheWritePerM: 0.25 } },
  { match: /gpt-5|gpt-4o/i, price: { inputPerM: 2.0, outputPerM: 8.0, cacheReadPerM: 0.5, cacheWritePerM: 2.0 } },
  { match: /haiku/i, price: { inputPerM: 0.8, outputPerM: 4.0, cacheReadPerM: 0.08, cacheWritePerM: 1.0 } },
  { match: /sonnet/i, price: { inputPerM: 3.0, outputPerM: 15.0, cacheReadPerM: 0.3, cacheWritePerM: 3.75 } },
  { match: /opus/i, price: { inputPerM: 15.0, outputPerM: 75.0, cacheReadPerM: 1.5, cacheWritePerM: 18.75 } },
];

const FALLBACK_PRICE: ModelPricing = { inputPerM: 2.0, outputPerM: 8.0, cacheReadPerM: 0.5, cacheWritePerM: 2.0 };

export function estimateRunCostUsd(run: Pick<AgentRunRow, "model" | "input_tokens" | "output_tokens" | "cache_read_tokens" | "cache_write_tokens">): number {
  const model = run.model ?? "";
  const price = MODEL_PRICING.find((m) => m.match.test(model))?.price ?? FALLBACK_PRICE;
  const inTok = Math.max(0, run.input_tokens ?? 0);
  const outTok = Math.max(0, run.output_tokens ?? 0);
  const readTok = Math.max(0, run.cache_read_tokens ?? 0);
  const writeTok = Math.max(0, run.cache_write_tokens ?? 0);
  return (
    (inTok * price.inputPerM +
      outTok * price.outputPerM +
      readTok * price.cacheReadPerM +
      writeTok * price.cacheWritePerM) /
    1_000_000
  );
}

export function percentile(values: number[], p: number): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, idx)];
}

export function runEscalated(tools: unknown): boolean {
  if (!Array.isArray(tools)) return false;
  return tools.some((t) => {
    if (typeof t === "string") return t === "escalar_a_humano";
    if (t && typeof t === "object" && "name" in t) return (t as { name?: unknown }).name === "escalar_a_humano";
    return false;
  });
}

export type HealthSummary = {
  totalRuns: number;
  replyRuns: number;
  errorCount: number;
  errorRate: number;
  escalationCount: number;
  escalationRate: number;
  p50LatencyMs: number;
  p95LatencyMs: number;
  cacheHitRate: number;
  estimatedCostUsd: number;
  avgCostPerRunUsd: number;
  levels: {
    latency: HealthLevel;
    errors: HealthLevel;
    escalation: HealthLevel;
    cache: HealthLevel;
  };
};

export type DailyHealthPoint = {
  day: string;
  label: string;
  runs: number;
  errors: number;
  p95LatencyMs: number;
  costUsd: number;
};

export type OrgMeta = {
  name: string;
  slug: string;
  planName?: string | null;
  planPriceUsd?: number | null;
};

export type OrgHealthRow = {
  orgId: string;
  orgName: string;
  orgSlug: string;
  planName: string | null;
  planPriceUsd: number | null;
  runs: number;
  errors: number;
  errorRate: number;
  escalationRate: number;
  p95LatencyMs: number;
  cacheHitRate: number;
  costUsd: number;
  avgCostUsd: number;
  costPctOfPlan: number | null;
  overBudget: boolean;
};

export function summarizeRuns(rows: AgentRunRow[]): HealthSummary {
  const totalRuns = rows.length;
  const replyRuns = rows.filter((r) => r.kind === "reply").length;
  const errorCount = rows.filter((r) => Boolean(r.error)).length;
  const escalationCount = rows.filter((r) => runEscalated(r.tools)).length;
  const latencies = rows.map((r) => r.latency_ms).filter((v): v is number => typeof v === "number" && v >= 0);

  let totalIn = 0;
  let totalRead = 0;
  let totalWrite = 0;
  let estimatedCostUsd = 0;
  for (const r of rows) {
    totalIn += Math.max(0, r.input_tokens ?? 0);
    totalRead += Math.max(0, r.cache_read_tokens ?? 0);
    totalWrite += Math.max(0, r.cache_write_tokens ?? 0);
    estimatedCostUsd += estimateRunCostUsd(r);
  }

  const promptTokens = totalIn + totalRead + totalWrite;
  const errorRate = totalRuns ? errorCount / totalRuns : 0;
  const escalationBase = replyRuns || totalRuns;
  const escalationRate = escalationBase ? escalationCount / escalationBase : 0;
  const cacheHitRate = promptTokens ? totalRead / promptTokens : 0;
  const p50LatencyMs = Math.round(percentile(latencies, 50));
  const p95LatencyMs = Math.round(percentile(latencies, 95));
  const avgCostPerRunUsd = totalRuns ? estimatedCostUsd / totalRuns : 0;

  return {
    totalRuns,
    replyRuns,
    errorCount,
    errorRate,
    escalationCount,
    escalationRate,
    p50LatencyMs,
    p95LatencyMs,
    cacheHitRate,
    estimatedCostUsd,
    avgCostPerRunUsd,
    levels: {
      latency: p95LatencyMs >= HEALTH_THRESHOLDS.p95CritMs ? "crit" : p95LatencyMs >= HEALTH_THRESHOLDS.p95WarnMs ? "warn" : "ok",
      errors: errorRate >= HEALTH_THRESHOLDS.errorRateCrit ? "crit" : errorRate >= HEALTH_THRESHOLDS.errorRateWarn ? "warn" : "ok",
      escalation: escalationRate >= HEALTH_THRESHOLDS.escalationCrit ? "crit" : escalationRate >= HEALTH_THRESHOLDS.escalationWarn ? "warn" : "ok",
      cache: promptTokens > 0 && cacheHitRate < HEALTH_THRESHOLDS.cacheHitWarn ? "warn" : "ok",
    },
  };
}

function dayKeyLocal(iso: string, timeZone = "America/Caracas"): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date(iso));
}

function shortDayLabel(dayKey: string): string {
  const [, m, d] = dayKey.split("-");
  return `${d}/${m}`;
}

export function groupByDay(rows: AgentRunRow[], days: number, now = new Date()): DailyHealthPoint[] {
  const buckets = new Map<string, AgentRunRow[]>();
  for (let i = days - 1; i >= 0; i--) {
    const dt = new Date(now.getTime() - i * 86_400_000);
    buckets.set(dayKeyLocal(dt.toISOString()), []);
  }
  for (const r of rows) {
    const key = dayKeyLocal(r.created_at);
    const list = buckets.get(key);
    if (list) list.push(r);
  }
  return [...buckets.entries()].map(([day, list]) => {
    const s = summarizeRuns(list);
    return {
      day,
      label: shortDayLabel(day),
      runs: s.totalRuns,
      errors: s.errorCount,
      p95LatencyMs: s.p95LatencyMs,
      costUsd: Number(s.estimatedCostUsd.toFixed(4)),
    };
  });
}

export function groupByOrg(
  rows: AgentRunRow[],
  orgMeta: Map<string, OrgMeta>,
): OrgHealthRow[] {
  const map = new Map<string, AgentRunRow[]>();
  for (const r of rows) {
    const list = map.get(r.org_id);
    if (list) list.push(r);
    else map.set(r.org_id, [r]);
  }
  return [...map.entries()]
    .map(([orgId, list]) => {
      const s = summarizeRuns(list);
      const meta = orgMeta.get(orgId);
      const planPriceUsd = meta?.planPriceUsd ?? null;
      const costPctOfPlan = planPriceUsd && planPriceUsd > 0 ? s.estimatedCostUsd / planPriceUsd : null;
      return {
        orgId,
        orgName: meta?.name ?? orgId.slice(0, 8),
        orgSlug: meta?.slug ?? "",
        planName: meta?.planName ?? null,
        planPriceUsd,
        runs: s.totalRuns,
        errors: s.errorCount,
        errorRate: s.errorRate,
        escalationRate: s.escalationRate,
        p95LatencyMs: s.p95LatencyMs,
        cacheHitRate: s.cacheHitRate,
        costUsd: s.estimatedCostUsd,
        avgCostUsd: s.avgCostPerRunUsd,
        costPctOfPlan,
        overBudget: costPctOfPlan !== null && costPctOfPlan > HEALTH_THRESHOLDS.aiCostPctOfPlanAlert,
      };
    })
    .sort((a, b) => b.costUsd - a.costUsd || b.runs - a.runs);
}
