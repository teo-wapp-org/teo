import { describe, expect, it } from "vitest";
import {
  aggregateSearchInsights,
  aggregateTopProducts,
  buildMetricsCsv,
  computeCustomerCohorts,
  computeKpis,
  computeSalesFunnel,
  dailySeries,
  hourlyHistogram,
  median,
  parseRange,
  reached,
  type MetricCase,
} from "./metricas";

const c = (id: string, p: Partial<MetricCase>): MetricCase => ({ id, type: "venta", status: "nuevo", opened_at: "2026-11-19T15:00:00Z", closed_at: null, ...p });

describe("KPIs", () => {
  it("reached usa historial y estado actual", () => {
    expect(reached("cerrado_perdido", ["esperando_pago"], "esperando_pago")).toBe(true);
    expect(reached("cotizacion", [], "esperando_pago")).toBe(false);
    expect(reached("confirmado", [], "esperando_pago")).toBe(true);
    expect(reached("requiere_atencion", [], "confirmado")).toBe(false);
  });
  it("calcula conversión, llegada a pago, autonomía, ventas y tiempos", () => {
    const k = computeKpis({
      conversaciones: 5,
      cases: [
        c("a", { status: "confirmado" }),
        c("b", { status: "esperando_pago" }),
        c("c", { status: "cotizacion" }),
        c("d", { status: "resuelto", type: "consulta", closed_at: "2026-11-19T16:00:00Z" }),
        c("e", { status: "cerrado_perdido", closed_at: "2026-11-19T16:00:00Z" }),
      ],
      events: [{ case_id: "e", to_status: "esperando_pago" }],
      humanCaseIds: new Set(["e"]),
      payments: [
        { order_id: "o1", status: "confirmado", created_at: "2026-11-19T10:00:00Z", reviewed_at: "2026-11-19T11:00:00Z", total: 25 },
        { order_id: "o1", status: "confirmado", created_at: "2026-11-19T10:00:00Z", reviewed_at: "2026-11-19T11:00:00Z", total: 25 },
        { order_id: "o2", status: "confirmado", created_at: "2026-11-19T10:00:00Z", reviewed_at: "2026-11-19T13:00:00Z", total: 10.5 },
        { order_id: "o3", status: "pendiente", created_at: "2026-11-19T10:00:00Z", reviewed_at: null, total: 99 },
      ],
      suggestions: [{ state: "usada" }, { state: "editada" }, { state: "descartada" }, { state: "nueva" }],
      teoMensajes: 40,
      teoCupo: 100,
    });
    expect(k.casos).toBe(5);
    expect(k.casosPorEstado.confirmado).toBe(1);
    expect(k.conversion).toEqual({ num: 1, den: 4, ratio: 0.25 });
    expect(k.llegadaPago.num).toBe(3); // a, b, e (por historial)
    expect(k.autonomia).toEqual({ num: 1, den: 2, ratio: 0.5 });
    expect(k.ventasConfirmadas).toBe(35.5);
    expect(k.pagosConfirmados).toBe(2);
    expect(k.tiempoConfirmacionMs).toBe(2 * 3600_000);
    expect(k.usoSugerencias.ratio).toBe(0.5);
  });
  it("sin datos devuelve ratios nulos", () => {
    const k = computeKpis({ conversaciones: 0, cases: [], events: [], humanCaseIds: new Set(), payments: [], suggestions: [], teoMensajes: 0, teoCupo: null });
    expect(k.conversion.ratio).toBeNull();
    expect(k.tiempoConfirmacionMs).toBeNull();
  });
  it("mediana, series y rango", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([1, 2, 3, 4])).toBe(2.5);
    const s = dailySeries(3, [{ at: "2026-11-20T15:00:00Z" }, { at: "2026-11-20T16:00:00Z", value: 2 }, { at: "2026-10-01T00:00:00Z" }], new Date("2026-11-20T18:00:00Z"));
    expect(s).toHaveLength(3);
    expect(s[2]).toEqual({ day: "2026-11-20", label: "20/11", value: 3 });
    expect(parseRange("7")).toBe(7);
    expect(parseRange("15")).toBe(30);
    expect(parseRange(undefined)).toBe(30);
  });

  it("analítica avanzada: embudo de ventas, horas pico, top productos y CSV seguro (#103)", () => {
    const cases: MetricCase[] = [
      c("1", { status: "confirmado" }),
      c("2", { status: "esperando_pago" }),
      c("3", { status: "cotizacion" }),
      c("4", { status: "en_conversacion" }),
      c("5", { type: "consulta", status: "resuelto" }),
    ];
    const funnel = computeSalesFunnel(cases, []);
    expect(funnel.map((s) => [s.id, s.count, s.pct])).toEqual([
      ["venta", 4, 100],
      ["cotizacion", 3, 75],
      ["esperando_pago", 2, 50],
      ["confirmado", 1, 25],
    ]);

    const hist = hourlyHistogram(
      ["2026-12-15T14:10:00Z", "2026-12-15T14:45:00Z", "2026-12-15T20:05:00Z"],
      "America/Caracas",
    );
    expect(hist.buckets).toHaveLength(24);
    expect(hist.peakHour).toEqual({ hour: 10, label: "10h", count: 2 });

    const top = aggregateTopProducts([
      { name: "Café Latte", quantity: 2, unit_price: 4.5 },
      { name: "café latte", quantity: 1, unit_price: 4.5 },
      { name: "Croissant", quantity: 3, unit_price: 3 },
    ]);
    expect(top).toEqual([
      { name: "Café Latte", units: 3, revenueUsd: 13.5 },
      { name: "Croissant", units: 3, revenueUsd: 9 },
    ]);

    const k = computeKpis({
      conversaciones: 10,
      cases,
      events: [],
      humanCaseIds: new Set(),
      payments: [{ order_id: "o1", status: "confirmado", created_at: "2026-12-15T10:00:00Z", reviewed_at: "2026-12-15T10:30:00Z", total: 22.5 }],
      suggestions: [],
      teoMensajes: 15,
      teoCupo: 500,
    });
    const csv = buildMetricsCsv({
      orgName: "=FormulaMaliciosa",
      days: 30,
      kpis: k,
      ticketPromedio: 22.5,
      funnel,
      casosPorDia: [{ day: "2026-12-15", value: 5 }],
      ventasPorDia: [{ day: "2026-12-15", value: 22.5 }],
      topProductos: top,
    });
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("'=FormulaMaliciosa");
    expect(csv).toContain("Café Latte,3,13.50");
  });

  it("cohortes, recompra, LTV y productos consultados/no encontrados (#103)", () => {
    const ret = computeCustomerCohorts(
      [
        { contact_id: "c1", total: 20, created_at: "2026-10-15T15:00:00Z" },
        { contact_id: "c1", total: 35, created_at: "2026-11-10T15:00:00Z" },
        { contact_id: "c2", total: 15, created_at: "2026-10-20T15:00:00Z" },
        { contact_id: "c3", total: 50, created_at: "2026-12-05T15:00:00Z" },
      ],
      "America/Caracas",
    );
    expect(ret.totalBuyers).toBe(3);
    expect(ret.repeatBuyers).toBe(1);
    expect(ret.repurchaseRate).toBeCloseTo(1 / 3);
    expect(ret.avgLtvUsd).toBe(40);
    expect(ret.avgOrdersPerBuyer).toBeCloseTo(1.33, 2);
    expect(ret.cohorts).toEqual([
      { month: "2026-10", label: "Oct 2026", newBuyers: 2, repeatBuyers: 1, repeatPct: 50, revenueUsd: 70, ltvUsd: 35 },
      { month: "2026-12", label: "Dic 2026", newBuyers: 1, repeatBuyers: 0, repeatPct: 0, revenueUsd: 50, ltvUsd: 50 },
    ]);

    const insights = aggregateSearchInsights(
      [
        [
          { name: "buscar_productos", ok: true, query: "torta sin gluten", found: 0 },
          { name: "buscar_productos", ok: true, query: "Torta Sin Gluten", found: 0 },
          { name: "ver_producto", ok: true, product: "Café Latte" },
        ],
        [{ name: "buscar_productos", ok: true, query: "cafe", found: 3 }],
      ],
      ["Café Latte", "Croissant"],
    );
    expect(insights.notFound).toEqual([{ term: "torta sin gluten", count: 2 }]);
    expect(insights.mostConsulted[0]).toEqual({ term: "Café Latte", count: 2 });
  });
});
