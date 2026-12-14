/**
 * Cálculo puro de métricas de negocio y KPIs de producto (§16) para `/admin/metricas` (#78).
 * Sin dependencias de servidor: se prueba directamente con Vitest.
 */
import { percentile, runEscalated } from "./agent-health";

export type BusinessOrgRow = {
  id: string;
  name: string;
  slug: string;
  status: string;
  created_at: string;
};

export type BusinessPlanRow = {
  id: string;
  name: string;
  price_usd_month: number;
};

export type BusinessSubRow = {
  org_id: string;
  plan_id: string;
  status: "trial" | "active" | "past_due" | "canceled";
  trial_ends_at: string | null;
  updated_at: string;
};

export type BusinessWaRow = {
  org_id: string;
  status: string;
  quality_rating: string | null;
  display_phone_number: string | null;
};

export type BusinessCaseRow = {
  id: string;
  org_id: string;
  type: string;
  status: string;
  assignee_id: string | null;
  opened_at: string;
};

export type BusinessOrderRow = {
  org_id: string;
  status: string;
  total: number;
};

export type BusinessPaymentRow = {
  org_id: string;
  status: string;
  created_at: string;
  reviewed_at: string | null;
};

export type BusinessRunRow = {
  case_id: string | null;
  kind: string;
  latency_ms: number | null;
  tools: unknown;
};

export const PRODUCT_KPI_TARGETS = {
  conversionRate: 0.25,
  reachPaymentRate: 0.4,
  autonomyRate: 0.6,
  firstResponseP95Ms: 15_000,
  paymentConfirmMaxMin: 120,
} as const;

const REACHED_PAYMENT = new Set(["esperando_pago", "pago_por_confirmar", "confirmado", "cerrado_ganado"]);
const WON_SALE = new Set(["confirmado", "cerrado_ganado"]);
const CLOSED_CASE = new Set(["confirmado", "cerrado_ganado", "cerrado_perdido", "resuelto"]);
const PAID_ORDER = new Set(["confirmado", "pagado"]);

export type PlanBreakdownRow = {
  planId: string;
  planName: string;
  priceUsd: number;
  activeCount: number;
  trialCount: number;
  pastDueCount: number;
  canceledCount: number;
  mrrUsd: number;
};

export type OperationalAlert = {
  orgId: string;
  orgName: string;
  kind: "wa_degraded" | "past_due" | "trial_expiring";
  detail: string;
};

export type BusinessMetricsSummary = {
  mrrUsd: number;
  arrUsd: number;
  potentialTrialMrrUsd: number;
  totalOrgs: number;
  activeOrgs: number;
  suspendedOrgs: number;
  activePaidSubs: number;
  trialSubs: number;
  pastDueSubs: number;
  canceledSubsPeriod: number;
  churnRate: number;
  activatedOrgs: number;
  activationRate: number;
  gmvPeriodUsd: number;
  kpis: {
    saleCases: number;
    wonSales: number;
    conversionRate: number;
    reachPaymentCount: number;
    reachPaymentRate: number;
    closedCases: number;
    autonomousCases: number;
    autonomyRate: number;
    firstResponseP95Ms: number;
    reviewedPayments: number;
    avgPaymentConfirmMin: number;
  };
  byPlan: PlanBreakdownRow[];
  alerts: OperationalAlert[];
};

export function computeBusinessMetrics(input: {
  orgs: BusinessOrgRow[];
  plans: BusinessPlanRow[];
  subs: BusinessSubRow[];
  waAccounts: BusinessWaRow[];
  cases: BusinessCaseRow[];
  orders: BusinessOrderRow[];
  payments: BusinessPaymentRow[];
  runs: BusinessRunRow[];
  periodSinceIso: string;
  now?: Date;
}): BusinessMetricsSummary {
  const now = input.now ?? new Date();
  const orgById = new Map(input.orgs.map((o) => [o.id, o]));
  const planById = new Map(input.plans.map((p) => [p.id, p]));

  const planStats = new Map<string, PlanBreakdownRow>(
    input.plans.map((p) => [
      p.id,
      {
        planId: p.id,
        planName: p.name,
        priceUsd: Number(p.price_usd_month) || 0,
        activeCount: 0,
        trialCount: 0,
        pastDueCount: 0,
        canceledCount: 0,
        mrrUsd: 0,
      },
    ]),
  );

  let mrrUsd = 0;
  let potentialTrialMrrUsd = 0;
  let activePaidSubs = 0;
  let trialSubs = 0;
  let pastDueSubs = 0;
  let canceledSubsPeriod = 0;

  const alerts: OperationalAlert[] = [];
  const threeDaysMs = 3 * 86_400_000;

  for (const s of input.subs) {
    const plan = planById.get(s.plan_id);
    const price = Number(plan?.price_usd_month ?? 0);
    const row = planStats.get(s.plan_id);
    const org = orgById.get(s.org_id);
    const orgName = org?.name ?? s.org_id.slice(0, 8);

    if (s.status === "active") {
      mrrUsd += price;
      if (price > 0) activePaidSubs++;
      if (row) {
        row.activeCount++;
        row.mrrUsd += price;
      }
    } else if (s.status === "trial") {
      trialSubs++;
      potentialTrialMrrUsd += price;
      if (row) row.trialCount++;
      if (s.trial_ends_at) {
        const remainingMs = new Date(s.trial_ends_at).getTime() - now.getTime();
        if (remainingMs > 0 && remainingMs <= threeDaysMs) {
          const daysLeft = Math.max(1, Math.ceil(remainingMs / 86_400_000));
          alerts.push({
            orgId: s.org_id,
            orgName,
            kind: "trial_expiring",
            detail: `Prueba termina en ${daysLeft} día${daysLeft === 1 ? "" : "s"}`,
          });
        }
      }
    } else if (s.status === "past_due") {
      pastDueSubs++;
      if (row) row.pastDueCount++;
      alerts.push({
        orgId: s.org_id,
        orgName,
        kind: "past_due",
        detail: `Pago pendiente (${plan?.name ?? s.plan_id})`,
      });
    } else if (s.status === "canceled") {
      if (row) row.canceledCount++;
      if (s.updated_at >= input.periodSinceIso) canceledSubsPeriod++;
    }
  }

  // WhatsApp conectados y alertas de degradación
  const connectedWaOrgs = new Set<string>();
  for (const wa of input.waAccounts) {
    if (wa.status === "conectado") connectedWaOrgs.add(wa.org_id);
    const quality = (wa.quality_rating ?? "").toUpperCase();
    if (wa.status === "error" || quality === "YELLOW" || quality === "RED") {
      const org = orgById.get(wa.org_id);
      alerts.push({
        orgId: wa.org_id,
        orgName: org?.name ?? wa.org_id.slice(0, 8),
        kind: "wa_degraded",
        detail:
          wa.status === "error"
            ? `WhatsApp con error (${wa.display_phone_number ?? "sin número"})`
            : `Calidad WhatsApp ${quality} (${wa.display_phone_number ?? "sin número"})`,
      });
    }
  }

  // Pedidos confirmados / GMV y activación
  const orgsWithSale = new Set<string>();
  let gmvPeriodUsd = 0;
  for (const o of input.orders) {
    if (PAID_ORDER.has(o.status)) {
      orgsWithSale.add(o.org_id);
      gmvPeriodUsd += Number(o.total) || 0;
    }
  }

  let activatedOrgs = 0;
  for (const org of input.orgs) {
    if (connectedWaOrgs.has(org.id) && orgsWithSale.has(org.id)) activatedOrgs++;
  }

  // Casos y autonomía (§16)
  const escalatedCaseIds = new Set<string>();
  const replyLatencies: number[] = [];
  for (const r of input.runs) {
    if (r.case_id && runEscalated(r.tools)) escalatedCaseIds.add(r.case_id);
    if (r.kind === "reply" && typeof r.latency_ms === "number" && r.latency_ms >= 0) {
      replyLatencies.push(r.latency_ms);
    }
  }

  let saleCases = 0;
  let wonSales = 0;
  let reachPaymentCount = 0;
  let closedCases = 0;
  let autonomousCases = 0;

  for (const c of input.cases) {
    if (c.type === "venta") {
      saleCases++;
      if (WON_SALE.has(c.status)) wonSales++;
      if (REACHED_PAYMENT.has(c.status)) reachPaymentCount++;
    }
    if (CLOSED_CASE.has(c.status)) {
      closedCases++;
      if (!c.assignee_id && !escalatedCaseIds.has(c.id)) autonomousCases++;
    }
  }

  // Tiempo de confirmación de pago (§16: < 2 h)
  const confirmMinutes: number[] = [];
  for (const p of input.payments) {
    if (p.status === "confirmado" && p.reviewed_at) {
      const diffMin = (new Date(p.reviewed_at).getTime() - new Date(p.created_at).getTime()) / 60_000;
      if (Number.isFinite(diffMin) && diffMin >= 0) confirmMinutes.push(diffMin);
    }
  }
  const avgPaymentConfirmMin = confirmMinutes.length
    ? Math.round(confirmMinutes.reduce((a, b) => a + b, 0) / confirmMinutes.length)
    : 0;

  const churnBase = activePaidSubs + canceledSubsPeriod;
  const totalOrgs = input.orgs.length;

  return {
    mrrUsd: Number(mrrUsd.toFixed(2)),
    arrUsd: Number((mrrUsd * 12).toFixed(2)),
    potentialTrialMrrUsd: Number(potentialTrialMrrUsd.toFixed(2)),
    totalOrgs,
    activeOrgs: input.orgs.filter((o) => o.status === "activo").length,
    suspendedOrgs: input.orgs.filter((o) => o.status === "suspendido").length,
    activePaidSubs,
    trialSubs,
    pastDueSubs,
    canceledSubsPeriod,
    churnRate: churnBase > 0 ? canceledSubsPeriod / churnBase : 0,
    activatedOrgs,
    activationRate: totalOrgs > 0 ? activatedOrgs / totalOrgs : 0,
    gmvPeriodUsd: Number(gmvPeriodUsd.toFixed(2)),
    kpis: {
      saleCases,
      wonSales,
      conversionRate: saleCases > 0 ? wonSales / saleCases : 0,
      reachPaymentCount,
      reachPaymentRate: saleCases > 0 ? reachPaymentCount / saleCases : 0,
      closedCases,
      autonomousCases,
      autonomyRate: closedCases > 0 ? autonomousCases / closedCases : 0,
      firstResponseP95Ms: Math.round(percentile(replyLatencies, 95)),
      reviewedPayments: confirmMinutes.length,
      avgPaymentConfirmMin,
    },
    byPlan: [...planStats.values()],
    alerts,
  };
}
