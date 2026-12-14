import { describe, expect, it } from "vitest";
import { computeBusinessMetrics } from "./business-metrics";

describe("business-metrics (#78)", () => {
  it("calcula MRR, ARR, churn, activación, KPIs §16 y alertas operativas", () => {
    const now = new Date("2026-12-14T18:00:00.000Z");
    const res = computeBusinessMetrics({
      now,
      periodSinceIso: "2026-11-14T18:00:00.000Z",
      orgs: [
        { id: "o1", name: "Café Sol", slug: "cafe-sol", status: "activo", created_at: "2026-11-01T00:00:00Z" },
        { id: "o2", name: "Moda EC", slug: "moda-ec", status: "activo", created_at: "2026-11-10T00:00:00Z" },
        { id: "o3", name: "Tech Store", slug: "tech-store", status: "onboarding", created_at: "2026-12-02T00:00:00Z" },
        { id: "o4", name: "Baja SA", slug: "baja-sa", status: "suspendido", created_at: "2026-10-01T00:00:00Z" },
      ],
      plans: [
        { id: "gratis", name: "Gratis", price_usd_month: 0 },
        { id: "negocio", name: "Negocio", price_usd_month: 39 },
        { id: "pro", name: "Pro", price_usd_month: 99 },
      ],
      subs: [
        { org_id: "o1", plan_id: "negocio", status: "active", trial_ends_at: null, updated_at: "2026-12-01T00:00:00Z" },
        { org_id: "o2", plan_id: "pro", status: "past_due", trial_ends_at: null, updated_at: "2026-12-05T00:00:00Z" },
        { org_id: "o3", plan_id: "negocio", status: "trial", trial_ends_at: "2026-12-16T18:00:00.000Z", updated_at: "2026-12-02T00:00:00Z" },
        { org_id: "o4", plan_id: "negocio", status: "canceled", trial_ends_at: null, updated_at: "2026-12-10T00:00:00Z" },
      ],
      waAccounts: [
        { org_id: "o1", status: "conectado", quality_rating: "GREEN", display_phone_number: "+593991" },
        { org_id: "o2", status: "conectado", quality_rating: "YELLOW", display_phone_number: "+593992" },
      ],
      orders: [
        { org_id: "o1", status: "confirmado", total: 45 },
        { org_id: "o2", status: "borrador", total: 100 },
      ],
      cases: [
        { id: "c1", org_id: "o1", type: "venta", status: "confirmado", assignee_id: null, opened_at: "2026-12-10T00:00:00Z" },
        { id: "c2", org_id: "o1", type: "venta", status: "esperando_pago", assignee_id: null, opened_at: "2026-12-11T00:00:00Z" },
        { id: "c3", org_id: "o1", type: "venta", status: "cerrado_perdido", assignee_id: "u1", opened_at: "2026-12-12T00:00:00Z" },
        { id: "c4", org_id: "o1", type: "consulta", status: "resuelto", assignee_id: null, opened_at: "2026-12-13T00:00:00Z" },
      ],
      payments: [
        { org_id: "o1", status: "confirmado", created_at: "2026-12-10T10:00:00Z", reviewed_at: "2026-12-10T10:30:00Z" },
      ],
      runs: [
        { case_id: "c1", kind: "reply", latency_ms: 2500, tools: ["buscar_productos"] },
        { case_id: "c4", kind: "reply", latency_ms: 4000, tools: [] },
      ],
    });

    expect(res.mrrUsd).toBe(39);
    expect(res.arrUsd).toBe(468);
    expect(res.potentialTrialMrrUsd).toBe(39);
    expect(res.activePaidSubs).toBe(1);
    expect(res.canceledSubsPeriod).toBe(1);
    expect(res.churnRate).toBeCloseTo(0.5, 4);
    expect(res.activatedOrgs).toBe(1);
    expect(res.activationRate).toBeCloseTo(0.25, 4);
    expect(res.gmvPeriodUsd).toBe(45);

    expect(res.kpis.conversionRate).toBeCloseTo(1 / 3, 4);
    expect(res.kpis.reachPaymentRate).toBeCloseTo(2 / 3, 4);
    expect(res.kpis.autonomyRate).toBeCloseTo(2 / 3, 4);
    expect(res.kpis.firstResponseP95Ms).toBe(4000);
    expect(res.kpis.avgPaymentConfirmMin).toBe(30);

    // 3 alertas: past_due (o2), trial_expiring (o3), wa_degraded (o2)
    expect(res.alerts.map((a) => a.kind).sort()).toEqual(["past_due", "trial_expiring", "wa_degraded"]);
  });
});
