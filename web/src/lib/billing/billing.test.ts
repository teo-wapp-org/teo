import { describe, expect, it } from "vitest";
import {
  DEFAULT_BILLING_CONFIG,
  OrgBillingProfileSchema,
  ReportPaymentSchema,
  computeQuotaBanner,
  fallbackInvoiceNumber,
  getManualBillingAdapter,
  parseBillingConfig,
} from "./index";

describe("billing (#33, #34, #37)", () => {
  it("parseBillingConfig usa defaults seguros y normaliza valores válidos", () => {
    expect(parseBillingConfig(null)).toEqual(DEFAULT_BILLING_CONFIG);
    const cfg = parseBillingConfig({
      pago_movil_enabled: true,
      pago_movil_bank: "Banesco",
      pago_movil_phone: "0414-1234567",
      pago_movil_id: "V-12345678",
      extra_pack_messages: 1000,
      extra_pack_price_usd: 15,
    });
    expect(cfg.pago_movil_bank).toBe("Banesco");
    expect(cfg.extra_pack_messages).toBe(1000);
    expect(cfg.extra_pack_price_usd).toBe(15);
  });

  it("valida reporte de Pago Móvil exigiendo banco, teléfono, Bs y tasa BCV", () => {
    const bad = ReportPaymentSchema.safeParse({
      kind: "subscription",
      plan_id: "negocio",
      provider: "pago_movil",
      amount_usd: "20",
      reference: "12345678",
    });
    expect(bad.success).toBe(false);

    const ok = ReportPaymentSchema.parse({
      kind: "subscription",
      plan_id: "negocio",
      provider: "pago_movil",
      amount_usd: "20",
      reference: "99887766",
      pm_bank: "Mercantil",
      pm_phone: "0412-5551234",
      pm_amount_bs: "1020,50",
      pm_bcv_rate: "51.02",
    });
    const details = getManualBillingAdapter("pago_movil").buildDetails(ok);
    expect(details).toMatchObject({
      bank: "Mercantil",
      phone: "0412-5551234",
      amount_bs: 1020.5,
      bcv_rate: 51.02,
    });
  });

  it("permite reportar paquete extra sin plan_id usando Zelle o Binance", () => {
    const ok = ReportPaymentSchema.parse({
      kind: "extra_pack",
      provider: "binance",
      amount_usd: "9",
      reference: "TX-ABC-999",
      sender: "comercio@mail.com",
    });
    expect(ok.kind).toBe("extra_pack");
    expect(ok.plan_id).toBeNull();
  });

  it("computeQuotaBanner genera alertas al 80 %, 100 %, past_due y trial por vencer", () => {
    expect(
      computeQuotaBanner({
        used: 500,
        planQuota: 1000,
        extraMessages: 0,
        subscriptionStatus: "active",
        trialEndsAt: null,
      }),
    ).toBeNull();

    const warn80 = computeQuotaBanner({
      used: 850,
      planQuota: 1000,
      extraMessages: 0,
      subscriptionStatus: "active",
      trialEndsAt: null,
    });
    expect(warn80?.code).toBe("quota_80");
    expect(warn80?.severity).toBe("warn");

    // Con paquete extra de 500 mensajes, 850/1500 = 57 % -> sin alerta
    expect(
      computeQuotaBanner({
        used: 850,
        planQuota: 1000,
        extraMessages: 500,
        subscriptionStatus: "active",
        trialEndsAt: null,
      }),
    ).toBeNull();

    const full = computeQuotaBanner({
      used: 1000,
      planQuota: 1000,
      extraMessages: 0,
      subscriptionStatus: "active",
      trialEndsAt: null,
    });
    expect(full?.code).toBe("quota_100");
    expect(full?.severity).toBe("critical");

    const pastDue = computeQuotaBanner({
      used: 10,
      planQuota: 1000,
      extraMessages: 0,
      subscriptionStatus: "past_due",
      trialEndsAt: null,
    });
    expect(pastDue?.code).toBe("past_due");

    const trial = computeQuotaBanner({
      used: 10,
      planQuota: 3000,
      extraMessages: 0,
      subscriptionStatus: "trial",
      trialEndsAt: "2026-12-16T12:00:00.000Z",
      now: new Date("2026-12-14T12:00:00.000Z"),
    });
    expect(trial?.code).toBe("trial_expiring");
  });

  it("valida datos fiscales del comercio y genera número de factura determinístico (#35)", () => {
    const ok = OrgBillingProfileSchema.parse({
      billing_legal_name: "  Inversiones Café C.A.  ",
      billing_tax_id: "J-40123456-7",
      billing_address: "Caracas, Venezuela",
      billing_email: "admin@cafe.ve",
    });
    expect(ok).toEqual({
      billing_legal_name: "Inversiones Café C.A.",
      billing_tax_id: "J-40123456-7",
      billing_address: "Caracas, Venezuela",
      billing_email: "admin@cafe.ve",
    });

    const empty = OrgBillingProfileSchema.parse({
      billing_legal_name: "",
      billing_tax_id: "  ",
      billing_address: "",
      billing_email: "",
    });
    expect(empty).toEqual({
      billing_legal_name: null,
      billing_tax_id: null,
      billing_address: null,
      billing_email: null,
    });

    expect(OrgBillingProfileSchema.safeParse({ billing_email: "no-es-correo" }).success).toBe(false);

    expect(
      fallbackInvoiceNumber("ab12cd34-5678-4000-8000-000000000001", "2026-12-15T14:00:00Z"),
    ).toBe("TEO-202612-AB12CD");
  });
});
