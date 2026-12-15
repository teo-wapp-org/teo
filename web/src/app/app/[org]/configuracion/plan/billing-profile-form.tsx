"use client";

import { FileText, Loader2 } from "lucide-react";
import { Field, FormError, Section, TextInput } from "@/components/forms/fields";
import { useFormAction } from "@/components/forms/use-form-action";
import { Button } from "@/components/ui/button";
import { saveOrgBillingProfileAction } from "./actions";

export function BillingProfileForm({
  slug,
  initial,
  canEdit,
}: {
  slug: string;
  initial: {
    billing_legal_name: string | null;
    billing_tax_id: string | null;
    billing_address: string | null;
    billing_email: string | null;
  };
  canEdit: boolean;
}) {
  const boundAction = saveOrgBillingProfileAction.bind(null, slug);
  const h = useFormAction(boundAction, { idPrefix: "bill-" });

  return (
    <form onSubmit={h.onSubmit} noValidate aria-label="Datos de facturación del comercio">
      <fieldset disabled={!canEdit || h.pending} className="space-y-5">
        <Section
          title="Datos de facturación"
          description="Estos datos aparecen en el recibo/factura descargable (PDF) de cada pago aprobado."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field htmlFor={h.fieldId("billing_legal_name")} label="Razón social o nombre legal" error={h.errors.billing_legal_name}>
              <TextInput
                {...h.field("billing_legal_name")}
                maxLength={160}
                defaultValue={initial.billing_legal_name ?? ""}
                placeholder="Ej. Inversiones Café Teo C.A."
              />
            </Field>
            <Field
              htmlFor={h.fieldId("billing_tax_id")}
              label="RIF / ID fiscal"
              hint="RIF (J/V/G), cédula, RUC o Tax ID."
              error={h.errors.billing_tax_id}
            >
              <TextInput
                {...h.field("billing_tax_id")}
                maxLength={40}
                defaultValue={initial.billing_tax_id ?? ""}
                placeholder="Ej. J-40123456-7"
              />
            </Field>
            <Field htmlFor={h.fieldId("billing_email")} label="Correo de facturación" error={h.errors.billing_email}>
              <TextInput
                {...h.field("billing_email")}
                type="email"
                maxLength={160}
                defaultValue={initial.billing_email ?? ""}
                placeholder="Ej. administracion@tucomercio.com"
              />
            </Field>
            <Field htmlFor={h.fieldId("billing_address")} label="Dirección fiscal" error={h.errors.billing_address}>
              <TextInput
                {...h.field("billing_address")}
                maxLength={260}
                defaultValue={initial.billing_address ?? ""}
                placeholder="Ciudad, estado, país"
              />
            </Field>
          </div>

          <FormError error={h.state.ok === false ? h.state.error : undefined} />
          {h.state.ok === true && h.state.message && (
            <p role="status" className="rounded-lg bg-success/15 px-3 py-2 text-sm text-foreground">
              {h.state.message}
            </p>
          )}

          {canEdit && (
            <div className="flex justify-end">
              <Button type="submit" variant="outline" disabled={h.pending}>
                {h.pending ? (
                  <Loader2 className="animate-spin" data-icon="inline-start" />
                ) : (
                  <FileText data-icon="inline-start" aria-hidden />
                )}
                Guardar datos de facturación
              </Button>
            </div>
          )}
        </Section>
      </fieldset>
    </form>
  );
}
