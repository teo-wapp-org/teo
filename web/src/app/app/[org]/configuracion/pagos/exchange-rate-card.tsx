"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Field, NativeSelect, Section, TextInput } from "@/components/forms/fields";
import { useFormAction } from "@/components/forms/use-form-action";
import { Button } from "@/components/ui/button";
import {
  EXCHANGE_RATE_MODES,
  EXCHANGE_RATE_MODE_LABELS,
  type ExchangeRateMode,
} from "@/lib/exchange-rate";
import { saveOrgExchangeRate } from "../actions";

export function OrgExchangeRateCard({
  slug,
  initialMode,
  initialCustomRate,
  platformRate,
  canEdit,
}: {
  slug: string;
  initialMode: ExchangeRateMode;
  initialCustomRate: number | null;
  platformRate: { rate: number; source: "bcv" | "manual" | "custom" } | null;
  canEdit: boolean;
}) {
  const [mode, setMode] = useState<ExchangeRateMode>(initialMode);
  const h = useFormAction(saveOrgExchangeRate, { idPrefix: "er-" });

  return (
    <form onSubmit={h.onSubmit} noValidate aria-label="Tasa de cambio del comercio">
      <input type="hidden" name="slug" value={slug} />
      <fieldset disabled={!canEdit || h.pending}>
        <Section
          title="Equivalente en bolívares (tasa BCV)"
          description="Cuando está activo, Teo informa a tus clientes el total en USD y su equivalente exacto en Bs, y guarda la tasa usada en cada pedido."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field htmlFor="er-exchange_rate_mode" label="Modo de tasa" error={h.errors.exchange_rate_mode}>
              <NativeSelect
                {...h.field("exchange_rate_mode")}
                value={mode}
                onChange={(e) => setMode(e.target.value as ExchangeRateMode)}
              >
                {EXCHANGE_RATE_MODES.map((m) => (
                  <option key={m} value={m}>
                    {EXCHANGE_RATE_MODE_LABELS[m]}
                  </option>
                ))}
              </NativeSelect>
            </Field>

            {mode === "custom" ? (
              <Field
                htmlFor="er-custom_exchange_rate"
                label="Tu tasa propia (Bs por USD)"
                hint="Teo calculará los bolívares con esta tasa."
                error={h.errors.custom_exchange_rate}
              >
                <TextInput
                  {...h.field("custom_exchange_rate")}
                  type="text"
                  inputMode="decimal"
                  defaultValue={initialCustomRate != null ? String(initialCustomRate) : ""}
                  placeholder="Ej. 52.00"
                />
              </Field>
            ) : (
              <div className="rounded-xl border border-border bg-muted/40 p-3 text-sm">
                <p className="font-medium">
                  {mode === "usd_only"
                    ? "Solo precios en USD"
                    : platformRate
                      ? `Tasa vigente: Bs ${platformRate.rate.toLocaleString("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 4 })} / USD`
                      : "Aún no hay tasa BCV sincronizada"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {mode === "usd_only"
                    ? "Teo no mostrará montos en bolívares."
                    : "Se actualiza automáticamente con la tasa oficial BCV."}
                </p>
              </div>
            )}
          </div>

          {canEdit && (
            <div className="flex justify-end">
              <Button type="submit" variant="cta">
                {h.pending && <Loader2 className="animate-spin" data-icon="inline-start" />}
                Guardar tasa
              </Button>
            </div>
          )}
        </Section>
      </fieldset>
    </form>
  );
}
