import { describe, expect, it } from "vitest";
import { isAnalyticsAllowed, parseConsent, serializeConsent } from "./consent";

describe("consent", () => {
  it("serializa y parsea elecciones válidas", () => {
    const now = new Date("2026-12-11T15:00:00.000Z");
    const raw = serializeConsent("accepted", now);
    const parsed = parseConsent(raw);
    expect(parsed).toEqual({ choice: "accepted", updatedAt: "2026-12-11T15:00:00.000Z" });
    expect(isAnalyticsAllowed(parsed)).toBe(true);
  });

  it("bloquea analítica si fue rechazada o no hay decisión", () => {
    expect(isAnalyticsAllowed(null)).toBe(false);
    const rejected = parseConsent(serializeConsent("rejected"));
    expect(rejected?.choice).toBe("rejected");
    expect(isAnalyticsAllowed(rejected)).toBe(false);
  });

  it("descarta JSON corrupto o valores desconocidos", () => {
    expect(parseConsent(null)).toBeNull();
    expect(parseConsent("")).toBeNull();
    expect(parseConsent("{")).toBeNull();
    expect(parseConsent(JSON.stringify({ choice: "maybe", updatedAt: "2026-12-11" }))).toBeNull();
    expect(parseConsent(JSON.stringify({ choice: "accepted" }))).toBeNull();
  });
});
