/**
 * Cálculo puro de tasa de cambio USD → Bs (BCV, respaldo manual y tasa propia por comercio, #115).
 * Sin dependencias de servidor: se prueba directamente con Vitest.
 */
import { z } from "zod";

export const EXCHANGE_RATE_MODES = ["bcv", "custom", "usd_only"] as const;
export type ExchangeRateMode = (typeof EXCHANGE_RATE_MODES)[number];

export const EXCHANGE_RATE_MODE_LABELS: Record<ExchangeRateMode, string> = {
  bcv: "Tasa oficial BCV (automática)",
  custom: "Tasa propia del comercio",
  usd_only: "Solo USD (sin equivalente en bolívares)",
};

export type ExchangeRateConfig = {
  bcv_rate: number | null;
  manual_rate: number | null;
  use_manual: boolean;
  source: string;
  updated_at: string | null;
};

export const DEFAULT_EXCHANGE_RATE_SOURCE = "https://ve.dolarapi.com/v1/dolares/oficial";

export const DEFAULT_EXCHANGE_RATE_CONFIG: ExchangeRateConfig = {
  bcv_rate: null,
  manual_rate: null,
  use_manual: false,
  source: DEFAULT_EXCHANGE_RATE_SOURCE,
  updated_at: null,
};

export function parseExchangeRateConfig(raw: unknown): ExchangeRateConfig {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const posNum = (v: unknown) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? Number(n.toFixed(4)) : null;
  };
  const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
  return {
    bcv_rate: posNum(r.bcv_rate),
    manual_rate: posNum(r.manual_rate),
    use_manual: typeof r.use_manual === "boolean" ? r.use_manual : false,
    source: str(r.source) ?? DEFAULT_EXCHANGE_RATE_SOURCE,
    updated_at: str(r.updated_at),
  };
}

export type ResolvedRate = {
  rate: number;
  source: "bcv" | "manual" | "custom";
};

/** Resuelve la tasa global de plataforma (si la fuente BCV falla, cae en la tasa manual). */
export function effectivePlatformRate(cfg: ExchangeRateConfig): ResolvedRate | null {
  if (cfg.use_manual && cfg.manual_rate && cfg.manual_rate > 0) {
    return { rate: cfg.manual_rate, source: "manual" };
  }
  if (cfg.bcv_rate && cfg.bcv_rate > 0) {
    return { rate: cfg.bcv_rate, source: "bcv" };
  }
  if (cfg.manual_rate && cfg.manual_rate > 0) {
    return { rate: cfg.manual_rate, source: "manual" };
  }
  return null;
}

/** Resuelve la tasa activa para un comercio concreto. */
export function resolveOrgExchangeRate(
  mode: string | null | undefined,
  customRate: number | null | undefined,
  platformCfg: ExchangeRateConfig,
): ResolvedRate | null {
  if (mode === "usd_only") return null;
  if (mode === "custom" && customRate && Number.isFinite(customRate) && customRate > 0) {
    return { rate: Number(customRate.toFixed(4)), source: "custom" };
  }
  return effectivePlatformRate(platformCfg);
}

/** Convierte un monto en USD a bolívares redondeado a 2 decimales. */
export function usdToBolivares(amountUsd: number, rate: number): number {
  if (!Number.isFinite(amountUsd) || !Number.isFinite(rate) || rate <= 0) return 0;
  return Math.round(amountUsd * rate * 100) / 100;
}

export const OrgExchangeRateSchema = z
  .object({
    exchange_rate_mode: z.enum(EXCHANGE_RATE_MODES, { message: "Elige cómo calcular bolívares" }),
    custom_exchange_rate: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v ? Number(v.replace(",", ".")) : null))
      .refine((v) => v === null || (Number.isFinite(v) && v > 0 && v <= 1_000_000), "Ingresa una tasa válida mayor a 0"),
  })
  .superRefine((v, ctx) => {
    if (v.exchange_rate_mode === "custom" && v.custom_exchange_rate == null) {
      ctx.addIssue({ code: "custom", path: ["custom_exchange_rate"], message: "Indica tu tasa propia en Bs por USD" });
    }
  });
