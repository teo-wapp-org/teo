import { describe, expect, it } from "vitest";
import {
  DEFAULT_EXCHANGE_RATE_CONFIG,
  OrgExchangeRateSchema,
  effectivePlatformRate,
  parseExchangeRateConfig,
  resolveOrgExchangeRate,
  usdToBolivares,
} from "./exchange-rate";

describe("exchange-rate (#115)", () => {
  it("resuelve tasa BCV, respaldo manual y tasa propia", () => {
    expect(parseExchangeRateConfig(null)).toEqual(DEFAULT_EXCHANGE_RATE_CONFIG);

    const bcvOnly = parseExchangeRateConfig({ bcv_rate: 51.25, manual_rate: 50, use_manual: false });
    expect(effectivePlatformRate(bcvOnly)).toEqual({ rate: 51.25, source: "bcv" });

    const manualForced = parseExchangeRateConfig({ bcv_rate: 51.25, manual_rate: 52.5, use_manual: true });
    expect(effectivePlatformRate(manualForced)).toEqual({ rate: 52.5, source: "manual" });

    const fallbackManual = parseExchangeRateConfig({ bcv_rate: null, manual_rate: 50.8, use_manual: false });
    expect(effectivePlatformRate(fallbackManual)).toEqual({ rate: 50.8, source: "manual" });

    expect(resolveOrgExchangeRate("usd_only", null, bcvOnly)).toBeNull();
    expect(resolveOrgExchangeRate("custom", 55.5, bcvOnly)).toEqual({ rate: 55.5, source: "custom" });
    expect(resolveOrgExchangeRate("bcv", 55.5, bcvOnly)).toEqual({ rate: 51.25, source: "bcv" });
  });

  it("convierte USD a Bs con precisión de 2 decimales y valida formulario", () => {
    expect(usdToBolivares(20, 51.25)).toBe(1025);
    expect(usdToBolivares(19.99, 51.1234)).toBe(1021.96);

    expect(OrgExchangeRateSchema.safeParse({ exchange_rate_mode: "custom", custom_exchange_rate: "" }).success).toBe(false);
    expect(OrgExchangeRateSchema.parse({ exchange_rate_mode: "custom", custom_exchange_rate: "52,40" })).toEqual({
      exchange_rate_mode: "custom",
      custom_exchange_rate: 52.4,
    });
    expect(OrgExchangeRateSchema.parse({ exchange_rate_mode: "bcv", custom_exchange_rate: "" })).toEqual({
      exchange_rate_mode: "bcv",
      custom_exchange_rate: null,
    });
  });
});
