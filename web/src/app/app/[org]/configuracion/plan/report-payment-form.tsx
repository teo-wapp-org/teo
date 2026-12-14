"use client";

import { useRef, useState } from "react";
import { Loader2, Send } from "lucide-react";
import { Field, NativeSelect, Section, TextInput } from "@/components/forms/fields";
import { useFormAction } from "@/components/forms/use-form-action";
import { Button } from "@/components/ui/button";
import {
  BILLING_PROVIDER_LABELS,
  enabledManualProviders,
  type ManualBillingProviderId,
  type PublicBillingConfig,
} from "@/lib/billing";
import { formatMoney, formatNumber } from "@/lib/format";
import { reportBillingPaymentAction } from "./actions";

type PlanOption = {
  id: string;
  name: string;
  price_usd_month: number;
  teo_messages_month: number;
};

export function ReportPaymentForm({
  slug,
  plans,
  currentPlanId,
  billing,
  canEdit,
}: {
  slug: string;
  plans: PlanOption[];
  currentPlanId: string | null;
  billing: PublicBillingConfig;
  canEdit: boolean;
}) {
  const paidPlans = plans.filter((p) => p.price_usd_month > 0);
  const providers = enabledManualProviders(billing);
  const defaultPlan = paidPlans.find((p) => p.id === currentPlanId) ?? paidPlans[0] ?? null;

  const [kind, setKind] = useState<"subscription" | "extra_pack">("subscription");
  const [planId, setPlanId] = useState<string>(defaultPlan?.id ?? "");
  const [provider, setProvider] = useState<ManualBillingProviderId>(providers[0]);

  const selectedPlan = paidPlans.find((p) => p.id === planId) ?? defaultPlan;
  const suggestedUsd = kind === "extra_pack" ? billing.extra_pack_price_usd : (selectedPlan?.price_usd_month ?? 0);

  const formRef = useRef<HTMLFormElement>(null);
  const boundAction = reportBillingPaymentAction.bind(null, slug);
  const h = useFormAction(boundAction, {
    idPrefix: "pay-",
    onSuccess: () => formRef.current?.reset(),
  });

  return (
    <form ref={formRef} onSubmit={h.onSubmit} noValidate aria-label="Reportar pago de suscripción o paquete extra">
      <fieldset disabled={!canEdit || h.pending} className="space-y-5">
        <Section
          title="Reportar pago"
          description="Elige el concepto y el método de pago. Al validarlo, actualizamos tu plan o sumamos tus mensajes extra al instante."
        >
          {/* Concepto */}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field htmlFor="pay-kind" label="¿Qué estás pagando?" error={h.errors.kind}>
              <NativeSelect
                {...h.field("kind")}
                value={kind}
                onChange={(e) => setKind(e.target.value as "subscription" | "extra_pack")}
              >
                <option value="subscription">Activar o renovar plan mensual</option>
                <option value="extra_pack">
                  Paquete extra (+{formatNumber(billing.extra_pack_messages)} mensajes · {formatMoney(billing.extra_pack_price_usd)})
                </option>
              </NativeSelect>
            </Field>

            {kind === "subscription" ? (
              <Field htmlFor="pay-plan_id" label="Plan elegido" error={h.errors.plan_id}>
                <NativeSelect
                  {...h.field("plan_id")}
                  value={planId}
                  onChange={(e) => setPlanId(e.target.value)}
                >
                  {paidPlans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {formatMoney(p.price_usd_month)}/mes ({formatNumber(p.teo_messages_month)} msgs)
                    </option>
                  ))}
                </NativeSelect>
              </Field>
            ) : (
              <div className="rounded-xl border border-border bg-muted/40 p-3 text-sm">
                <p className="font-medium">+{formatNumber(billing.extra_pack_messages)} mensajes de Teo</p>
                <p className="text-xs text-muted-foreground">Se suman inmediatamente al cupo de tu período actual.</p>
              </div>
            )}
          </div>

          {/* Método y datos receptores */}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field htmlFor="pay-provider" label="Método de pago" error={h.errors.provider}>
              <NativeSelect
                {...h.field("provider")}
                value={provider}
                onChange={(e) => setProvider(e.target.value as ManualBillingProviderId)}
              >
                {providers.map((p) => (
                  <option key={p} value={p}>
                    {BILLING_PROVIDER_LABELS[p]}
                  </option>
                ))}
              </NativeSelect>
            </Field>

            <Field
              htmlFor="pay-amount_usd"
              label="Monto en USD"
              hint={suggestedUsd > 0 ? `Monto sugerido: ${formatMoney(suggestedUsd)}` : undefined}
              error={h.errors.amount_usd}
            >
              <TextInput
                key={`${kind}-${planId}`}
                {...h.field("amount_usd")}
                type="text"
                inputMode="decimal"
                defaultValue={suggestedUsd > 0 ? String(suggestedUsd) : ""}
                placeholder="Ej. 39"
              />
            </Field>
          </div>

          {/* Datos de cobro configurados por Teo */}
          <div className="rounded-xl border border-border bg-muted/50 p-4 text-sm space-y-1">
            <p className="font-semibold">Datos para pagar por {BILLING_PROVIDER_LABELS[provider]}</p>
            {provider === "pago_movil" && (
              <p className="text-muted-foreground">
                {billing.pago_movil_bank || billing.pago_movil_phone || billing.pago_movil_id ? (
                  <>
                    Banco: <strong>{billing.pago_movil_bank ?? "—"}</strong> · Teléfono:{" "}
                    <strong>{billing.pago_movil_phone ?? "—"}</strong> · Cédula/RIF:{" "}
                    <strong>{billing.pago_movil_id ?? "—"}</strong>
                  </>
                ) : (
                  "Solicita los datos de Pago Móvil vigentes por soporte antes de transferir."
                )}
              </p>
            )}
            {provider === "zelle" && (
              <p className="text-muted-foreground">
                {billing.zelle_email ? (
                  <>
                    Correo Zelle: <strong>{billing.zelle_email}</strong>
                    {billing.zelle_holder ? (
                      <>
                        {" "}
                        · Titular: <strong>{billing.zelle_holder}</strong>
                      </>
                    ) : null}
                  </>
                ) : (
                  "Solicita el correo de Zelle vigente al equipo de soporte."
                )}
              </p>
            )}
            {provider === "binance" && (
              <p className="text-muted-foreground">
                {billing.binance_id ? (
                  <>
                    Binance Pay / Wallet: <strong>{billing.binance_id}</strong>
                    {billing.binance_network ? ` (${billing.binance_network})` : ""}
                  </>
                ) : (
                  "Solicita el ID de Binance Pay vigente al equipo de soporte."
                )}
              </p>
            )}
            {billing.instructions && <p className="text-xs text-muted-foreground pt-1">{billing.instructions}</p>}
          </div>

          {/* Campos específicos según el proveedor */}
          {provider === "pago_movil" ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field htmlFor="pay-pm_bank" label="Banco emisor" error={h.errors.pm_bank}>
                <TextInput {...h.field("pm_bank")} placeholder="Ej. Banesco, Mercantil, BDV" />
              </Field>
              <Field htmlFor="pay-pm_phone" label="Teléfono desde donde pagaste" error={h.errors.pm_phone}>
                <TextInput {...h.field("pm_phone")} type="tel" placeholder="0414-1234567" />
              </Field>
              <Field htmlFor="pay-pm_amount_bs" label="Monto pagado en Bs" error={h.errors.pm_amount_bs}>
                <TextInput {...h.field("pm_amount_bs")} type="text" inputMode="decimal" placeholder="Ej. 1980,50" />
              </Field>
              <Field htmlFor="pay-pm_bcv_rate" label="Tasa BCV usada" error={h.errors.pm_bcv_rate}>
                <TextInput {...h.field("pm_bcv_rate")} type="text" inputMode="decimal" placeholder="Ej. 50.80" />
              </Field>
            </div>
          ) : (
            <Field htmlFor="pay-sender" label="Nombre o correo del remitente (opcional)" error={h.errors.sender}>
              <TextInput {...h.field("sender")} placeholder="Cuenta o correo desde donde realizaste el envío" />
            </Field>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field htmlFor="pay-reference" label="Número de referencia" error={h.errors.reference}>
              <TextInput {...h.field("reference")} placeholder="Últimos 6–8 dígitos o hash" />
            </Field>
            <Field htmlFor="pay-notes" label="Nota adicional (opcional)" error={h.errors.notes}>
              <TextInput {...h.field("notes")} placeholder="Ej. Pago mes de diciembre" />
            </Field>
          </div>

          {canEdit && (
            <div className="flex justify-end">
              <Button type="submit" variant="cta" size="lg" className="h-10 px-5">
                {h.pending ? <Loader2 className="animate-spin" data-icon="inline-start" /> : <Send aria-hidden data-icon="inline-start" />}
                Enviar reporte de pago
              </Button>
            </div>
          )}
        </Section>
      </fieldset>
    </form>
  );
}
