/**
 * Capa de cobro agnóstica al proveedor y lógica de cupos/avisos (#31, #33, #34, #37).
 * Pura: sin dependencias de servidor, se prueba directamente con Vitest.
 */
import { z } from "zod";

export const BILLING_PROVIDERS = ["pago_movil", "zelle", "binance", "stripe", "manual"] as const;
export type BillingProviderId = (typeof BILLING_PROVIDERS)[number];

export const MANUAL_BILLING_PROVIDERS = ["pago_movil", "zelle", "binance"] as const;
export type ManualBillingProviderId = (typeof MANUAL_BILLING_PROVIDERS)[number];

export const BILLING_PROVIDER_LABELS: Record<BillingProviderId, string> = {
  pago_movil: "Pago Móvil",
  zelle: "Zelle",
  binance: "Binance Pay / USDT",
  stripe: "Tarjeta (Stripe)",
  manual: "Registro manual",
};

export const BILLING_PAYMENT_STATUS_LABELS: Record<"pendiente" | "aprobado" | "rechazado", string> = {
  pendiente: "Pendiente de validación",
  aprobado: "Aprobado",
  rechazado: "Rechazado",
};

export type PublicBillingConfig = {
  pago_movil_enabled: boolean;
  pago_movil_bank: string | null;
  pago_movil_phone: string | null;
  pago_movil_id: string | null;
  zelle_enabled: boolean;
  zelle_email: string | null;
  zelle_holder: string | null;
  binance_enabled: boolean;
  binance_id: string | null;
  binance_network: string | null;
  extra_pack_messages: number;
  extra_pack_price_usd: number;
  instructions: string | null;
};

export const DEFAULT_BILLING_CONFIG: PublicBillingConfig = {
  pago_movil_enabled: true,
  pago_movil_bank: null,
  pago_movil_phone: null,
  pago_movil_id: null,
  zelle_enabled: false,
  zelle_email: null,
  zelle_holder: null,
  binance_enabled: false,
  binance_id: null,
  binance_network: "Binance Pay / USDT (TRC20)",
  extra_pack_messages: 500,
  extra_pack_price_usd: 9,
  instructions: null,
};

export function parseBillingConfig(raw: unknown): PublicBillingConfig {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
  const bool = (v: unknown, d: boolean) => (typeof v === "boolean" ? v : d);
  const posNum = (v: unknown, d: number) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : d;
  };
  return {
    pago_movil_enabled: bool(r.pago_movil_enabled, DEFAULT_BILLING_CONFIG.pago_movil_enabled),
    pago_movil_bank: str(r.pago_movil_bank),
    pago_movil_phone: str(r.pago_movil_phone),
    pago_movil_id: str(r.pago_movil_id),
    zelle_enabled: bool(r.zelle_enabled, DEFAULT_BILLING_CONFIG.zelle_enabled),
    zelle_email: str(r.zelle_email),
    zelle_holder: str(r.zelle_holder),
    binance_enabled: bool(r.binance_enabled, DEFAULT_BILLING_CONFIG.binance_enabled),
    binance_id: str(r.binance_id),
    binance_network: str(r.binance_network) ?? DEFAULT_BILLING_CONFIG.binance_network,
    extra_pack_messages: Math.round(posNum(r.extra_pack_messages, DEFAULT_BILLING_CONFIG.extra_pack_messages)),
    extra_pack_price_usd: Number(posNum(r.extra_pack_price_usd, DEFAULT_BILLING_CONFIG.extra_pack_price_usd).toFixed(2)),
    instructions: str(r.instructions),
  };
}

export function enabledManualProviders(cfg: PublicBillingConfig): ManualBillingProviderId[] {
  const out: ManualBillingProviderId[] = [];
  if (cfg.pago_movil_enabled) out.push("pago_movil");
  if (cfg.zelle_enabled) out.push("zelle");
  if (cfg.binance_enabled) out.push("binance");
  return out.length ? out : ["pago_movil"];
}

// ─────────────────────────────────────────────────────────────
// Interfaz común de adaptadores de cobro (#33)
// ─────────────────────────────────────────────────────────────
export type BillingCheckoutIntent = {
  orgId: string;
  kind: "subscription" | "extra_pack";
  planId: string | null;
  extraMessages: number;
  amountUsd: number;
};

export type BillingWebhookEvent = {
  provider: BillingProviderId;
  externalId: string;
  orgId: string;
  kind: "subscription" | "extra_pack";
  planId?: string;
  extraMessages?: number;
  amountUsd: number;
  status: "aprobado" | "rechazado";
};

export interface BillingAdapter {
  readonly id: BillingProviderId;
  readonly label: string;
  readonly mode: "manual_report" | "webhook";
  /** Normaliza metadatos específicos del medio al guardar un reporte manual. */
  buildDetails(input: ReportPaymentInput): Record<string, string | number | null>;
}

const optNum = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? Number(v.replace(",", ".")) : null))
  .refine((v) => v === null || (Number.isFinite(v) && v > 0), "Ingresa un monto válido");

export const ReportPaymentSchema = z
  .object({
    kind: z.enum(["subscription", "extra_pack"]),
    plan_id: z.string().trim().optional().transform((v) => (v ? v : null)),
    provider: z.enum(MANUAL_BILLING_PROVIDERS, { message: "Elige un método de pago" }),
    amount_usd: z
      .string()
      .trim()
      .min(1, "Ingresa el monto en USD")
      .transform((v) => Number(v.replace(",", ".")))
      .refine((v) => Number.isFinite(v) && v > 0 && v <= 50_000, "El monto en USD debe ser mayor a 0"),
    reference: z.string().trim().min(3, "Ingresa el número de referencia (mínimo 3 caracteres)").max(120, "Máximo 120 caracteres"),
    pm_bank: z.string().trim().max(80).optional().transform((v) => (v ? v : null)),
    pm_phone: z.string().trim().max(30).optional().transform((v) => (v ? v : null)),
    pm_amount_bs: optNum,
    pm_bcv_rate: optNum,
    sender: z.string().trim().max(120).optional().transform((v) => (v ? v : null)),
    notes: z.string().trim().max(300).optional().transform((v) => (v ? v : null)),
  })
  .superRefine((v, ctx) => {
    if (v.kind === "subscription" && !v.plan_id) {
      ctx.addIssue({ code: "custom", path: ["plan_id"], message: "Elige el plan que estás pagando" });
    }
    if (v.provider === "pago_movil") {
      if (!v.pm_bank) ctx.addIssue({ code: "custom", path: ["pm_bank"], message: "Indica el banco emisor" });
      if (!v.pm_phone) ctx.addIssue({ code: "custom", path: ["pm_phone"], message: "Indica el teléfono desde donde enviaste el Pago Móvil" });
      if (v.pm_amount_bs == null) ctx.addIssue({ code: "custom", path: ["pm_amount_bs"], message: "Indica el monto pagado en bolívares (Bs)" });
      if (v.pm_bcv_rate == null) ctx.addIssue({ code: "custom", path: ["pm_bcv_rate"], message: "Indica la tasa BCV usada" });
    }
  });

export type ReportPaymentInput = z.infer<typeof ReportPaymentSchema>;

// ─────────────────────────────────────────────────────────────
// Datos fiscales del comercio y numeración de recibos/facturas (#35)
// ─────────────────────────────────────────────────────────────
const optText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres`)
    .optional()
    .transform((v) => (v ? v : null));

export const OrgBillingProfileSchema = z.object({
  billing_legal_name: optText(160),
  billing_tax_id: optText(40),
  billing_address: optText(260),
  billing_email: z
    .string()
    .trim()
    .max(160, "Máximo 160 caracteres")
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || z.email().safeParse(v).success, "Ingresa un correo de facturación válido"),
});

export type OrgBillingProfileInput = z.infer<typeof OrgBillingProfileSchema>;

/** Formato determinístico de comprobante/factura si la columna aún no fue poblada. */
export function fallbackInvoiceNumber(paymentId: string, issuedAt: string): string {
  const d = new Date(issuedAt);
  const ym = Number.isNaN(d.getTime())
    ? "000000"
    : `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  const short = paymentId.replace(/-/g, "").slice(0, 6).toUpperCase() || "000000";
  return `TEO-${ym}-${short}`;
}

const ADAPTERS: Record<ManualBillingProviderId, BillingAdapter> = {
  pago_movil: {
    id: "pago_movil",
    label: BILLING_PROVIDER_LABELS.pago_movil,
    mode: "manual_report",
    buildDetails: (i) => ({
      bank: i.pm_bank,
      phone: i.pm_phone,
      amount_bs: i.pm_amount_bs,
      bcv_rate: i.pm_bcv_rate,
      notes: i.notes,
    }),
  },
  zelle: {
    id: "zelle",
    label: BILLING_PROVIDER_LABELS.zelle,
    mode: "manual_report",
    buildDetails: (i) => ({
      sender: i.sender,
      notes: i.notes,
    }),
  },
  binance: {
    id: "binance",
    label: BILLING_PROVIDER_LABELS.binance,
    mode: "manual_report",
    buildDetails: (i) => ({
      sender: i.sender,
      notes: i.notes,
    }),
  },
};

export function getManualBillingAdapter(id: ManualBillingProviderId): BillingAdapter {
  return ADAPTERS[id];
}

// ─────────────────────────────────────────────────────────────
// Cálculo de cupo (80 % / 100 %) y alertas de suscripción (#34, #37)
// ─────────────────────────────────────────────────────────────
export type QuotaBanner = {
  severity: "warn" | "critical";
  code: "quota_80" | "quota_100" | "past_due" | "trial_expiring";
  title: string;
  detail: string;
  used: number;
  limit: number;
  pct: number;
};

export function computeQuotaBanner(input: {
  used: number;
  planQuota: number;
  extraMessages: number;
  subscriptionStatus: "trial" | "active" | "past_due" | "canceled" | null;
  trialEndsAt: string | null;
  now?: Date;
}): QuotaBanner | null {
  const used = Math.max(0, input.used);
  const limit = Math.max(1, input.planQuota + Math.max(0, input.extraMessages));
  const pct = Math.min(100, Math.round((used / limit) * 100));
  const now = input.now ?? new Date();

  if (input.subscriptionStatus === "past_due") {
    return {
      severity: "critical",
      code: "past_due",
      title: "Tu suscripción tiene un pago pendiente",
      detail: "Teo sigue conectado en modo copiloto (sugerencias) para que no pierdas chats. Reporta tu pago en Mi plan para reactivar las respuestas automáticas.",
      used,
      limit,
      pct,
    };
  }

  if (used >= limit) {
    return {
      severity: "critical",
      code: "quota_100",
      title: "Alcanzaste el 100 % de tus mensajes de Teo este mes",
      detail: "Tu WhatsApp sigue funcionando sin cortes en modo copiloto. Sube de plan o agrega un paquete extra en Mi plan.",
      used,
      limit,
      pct: 100,
    };
  }

  if (pct >= 80) {
    return {
      severity: "warn",
      code: "quota_80",
      title: `Llevas el ${pct} % de tu cupo mensual de Teo (${used.toLocaleString("es-EC")} / ${limit.toLocaleString("es-EC")})`,
      detail: "Cuando llegues al 100 %, Teo pasará a modo copiloto sin cortar tu WhatsApp. Puedes ampliar tu plan o sumar un paquete extra.",
      used,
      limit,
      pct,
    };
  }

  if (input.subscriptionStatus === "trial" && input.trialEndsAt) {
    const remainingMs = new Date(input.trialEndsAt).getTime() - now.getTime();
    if (remainingMs > 0 && remainingMs <= 3 * 86_400_000) {
      const days = Math.max(1, Math.ceil(remainingMs / 86_400_000));
      return {
        severity: "warn",
        code: "trial_expiring",
        title: `Tu prueba gratis termina en ${days} día${days === 1 ? "" : "s"}`,
        detail: "Elige un plan y reporta tu pago en Mi plan para continuar con respuestas automáticas sin interrupciones.",
        used,
        limit,
        pct,
      };
    }
  }

  return null;
}
