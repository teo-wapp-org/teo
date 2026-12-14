import { describe, expect, it } from "vitest";
import {
  estimateRunCostUsd,
  groupByDay,
  groupByOrg,
  percentile,
  runEscalated,
  summarizeRuns,
  type AgentRunRow,
} from "./agent-health";

const makeRun = (over: Partial<AgentRunRow> = {}): AgentRunRow => ({
  id: "r1",
  org_id: "org-1",
  case_id: "case-1",
  kind: "reply",
  model: "gpt-6-luna",
  input_tokens: 1000,
  output_tokens: 200,
  cache_read_tokens: 3000,
  cache_write_tokens: 0,
  latency_ms: 2400,
  tools: [],
  stop_reason: "end_turn",
  error: null,
  created_at: "2026-12-11T16:00:00.000Z",
  ...over,
});

describe("agent-health (#54)", () => {
  it("calcula percentiles y costos estimados correctamente", () => {
    expect(percentile([100, 500, 200, 900, 300], 50)).toBe(300);
    expect(percentile([100, 500, 200, 900, 300], 95)).toBe(900);
    expect(estimateRunCostUsd(makeRun({ model: "fake" }))).toBe(0);
    expect(estimateRunCostUsd(makeRun({ model: "gpt-6-luna", input_tokens: 1_000_000, output_tokens: 0, cache_read_tokens: 0 }))).toBeCloseTo(0.25, 4);
  });

  it("detecta escalamientos y resume umbrales de salud", () => {
    expect(runEscalated([{ name: "escalar_a_humano" }])).toBe(true);
    expect(runEscalated(["buscar_productos"])).toBe(false);

    const summary = summarizeRuns([
      makeRun({ latency_ms: 2000, cache_read_tokens: 3000, input_tokens: 1000 }),
      makeRun({ latency_ms: 16_000, error: "timeout", tools: [{ name: "escalar_a_humano" }] }),
    ]);
    expect(summary.totalRuns).toBe(2);
    expect(summary.errorCount).toBe(1);
    expect(summary.escalationCount).toBe(1);
    expect(summary.p95LatencyMs).toBe(16_000);
    expect(summary.levels.latency).toBe("crit");
    expect(summary.levels.errors).toBe("crit");
    expect(summary.cacheHitRate).toBeCloseTo(0.75, 2);
  });

  it("agrupa por día y por comercio", () => {
    const rows = [
      makeRun({ org_id: "org-a", created_at: "2026-12-11T15:00:00.000Z" }),
      makeRun({ org_id: "org-b", model: "claude-sonnet-5-5", created_at: "2026-12-10T15:00:00.000Z" }),
    ];
    const daily = groupByDay(rows, 3, new Date("2026-12-11T18:00:00.000Z"));
    expect(daily).toHaveLength(3);
    expect(daily.reduce((acc, d) => acc + d.runs, 0)).toBe(2);

    const byOrg = groupByOrg(rows, new Map([
      ["org-a", { name: "Café A", slug: "cafe-a" }],
      ["org-b", { name: "Tienda B", slug: "tienda-b" }],
    ]));
    expect(byOrg[0].orgName).toBe("Tienda B"); // mayor costo primero
    expect(byOrg[1].orgName).toBe("Café A");
  });
});
