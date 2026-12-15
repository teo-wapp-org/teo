"use client";

import { useRef, useState, useTransition } from "react";
import { FileText, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Field, FormError, NativeSelect, Textarea, TextInput } from "@/components/forms/fields";
import { useFormAction } from "@/components/forms/use-form-action";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  TEMPLATE_CATEGORIES,
  TEMPLATE_CATEGORY_LABEL,
  TEMPLATE_LANGUAGES,
  TEMPLATE_PRESETS,
  TEMPLATE_STATUS_LABEL,
  TEMPLATE_STATUSES,
  extractTemplateVarCount,
  type TemplateCategory,
  type TemplateStatus,
  type WhatsappTemplateLite,
} from "@/lib/whatsapp/templates";
import { createWhatsappTemplateAction, deleteWhatsappTemplateAction } from "@/app/app/[org]/configuracion/whatsapp/actions";

export function TemplatesManager({
  slug,
  templates,
  canManage,
}: {
  slug: string;
  templates: WhatsappTemplateLite[];
  canManage: boolean;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [name, setName] = useState("");
  const [language, setLanguage] = useState("es");
  const [category, setCategory] = useState<TemplateCategory>("UTILITY");
  const [status, setStatus] = useState<TemplateStatus>("APPROVED");
  const [bodyText, setBodyText] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleting, startDelete] = useTransition();

  const bound = createWhatsappTemplateAction.bind(null, slug);
  const h = useFormAction(bound, {
    idPrefix: "tpl-",
    onSuccess: () => {
      setName("");
      setBodyText("");
      formRef.current?.reset();
    },
  });

  const varsCount = extractTemplateVarCount(bodyText);

  function applyPreset(preset: (typeof TEMPLATE_PRESETS)[number]) {
    setName(preset.name);
    setLanguage(preset.language);
    setCategory(preset.category);
    setStatus("APPROVED");
    setBodyText(preset.body_text);
  }

  function handleDelete(id: string, tplName: string) {
    setDeletingId(id);
    startDelete(async () => {
      const res = await deleteWhatsappTemplateAction(slug, id);
      setDeletingId(null);
      if (!res.ok) toast.error(res.error ?? "No se pudo eliminar.");
      else toast.success(`Plantilla “${tplName}” eliminada.`);
    });
  }

  return (
    <section id="plantillas" aria-labelledby="plantillas-heading" className="space-y-5 rounded-2xl border border-border bg-card p-6">
      <div>
        <h2 id="plantillas-heading" className="flex items-center gap-2 text-xl font-semibold">
          <FileText className="size-5" aria-hidden /> Plantillas de WhatsApp (ventana &gt; 24 h)
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Registra aquí las plantillas aprobadas en tu WhatsApp Manager de Meta (mismo nombre exacto e idioma). Tu equipo
          podrá enviarlas desde cualquier chat cuando hayan pasado más de 24 horas desde el último mensaje del cliente.
        </p>
      </div>

      {templates.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
          Aún no tienes plantillas registradas. Agrega las plantillas aprobadas de Meta abajo para habilitar envíos fuera de la ventana de 24 h.
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border">
          {templates.map((t) => (
            <li key={t.id} className="flex flex-wrap items-start justify-between gap-3 p-3.5 text-sm">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold">{t.name}</span>
                  <Badge variant={t.status === "APPROVED" ? "secondary" : t.status === "REJECTED" ? "destructive" : "outline"}>
                    {TEMPLATE_STATUS_LABEL[t.status as TemplateStatus] ?? t.status}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {TEMPLATE_CATEGORY_LABEL[t.category as TemplateCategory] ?? t.category} · {t.language}
                    {t.variables_count > 0 ? ` · ${t.variables_count} variable${t.variables_count === 1 ? "" : "s"}` : ""}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground whitespace-pre-wrap">{t.body_text}</p>
              </div>
              {canManage && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={`Eliminar plantilla ${t.name}`}
                  disabled={deleting && deletingId === t.id}
                  onClick={() => handleDelete(t.id, t.name)}
                >
                  {deleting && deletingId === t.id ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Trash2 className="size-4" aria-hidden />}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {canManage && (
        <form ref={formRef} onSubmit={h.onSubmit} noValidate className="space-y-4 border-t border-border pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">Registrar plantilla</h3>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-muted-foreground">Ejemplos rápidos:</span>
              {TEMPLATE_PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className="rounded-full border border-border px-2.5 py-0.5 text-xs hover:bg-muted"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <fieldset disabled={h.pending} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                htmlFor={h.fieldId("name")}
                label="Nombre exacto en Meta"
                hint="Solo minúsculas, números y guión bajo (ej. seguimiento_pedido)."
                error={h.errors.name}
              >
                <TextInput
                  {...h.field("name")}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="seguimiento_pedido"
                  maxLength={64}
                  required
                />
              </Field>
              <div className="grid grid-cols-3 gap-2">
                <Field htmlFor={h.fieldId("language")} label="Idioma" error={h.errors.language}>
                  <NativeSelect {...h.field("language")} value={language} onChange={(e) => setLanguage(e.target.value)}>
                    {TEMPLATE_LANGUAGES.map((l) => (
                      <option key={l} value={l}>{l}</option>
                    ))}
                  </NativeSelect>
                </Field>
                <Field htmlFor={h.fieldId("category")} label="Categoría" error={h.errors.category}>
                  <NativeSelect
                    {...h.field("category")}
                    value={category}
                    onChange={(e) => setCategory(e.target.value as TemplateCategory)}
                  >
                    {TEMPLATE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{TEMPLATE_CATEGORY_LABEL[c]}</option>
                    ))}
                  </NativeSelect>
                </Field>
                <Field htmlFor={h.fieldId("status")} label="Estado" error={h.errors.status}>
                  <NativeSelect
                    {...h.field("status")}
                    value={status}
                    onChange={(e) => setStatus(e.target.value as TemplateStatus)}
                  >
                    {TEMPLATE_STATUSES.map((s) => (
                      <option key={s} value={s}>{TEMPLATE_STATUS_LABEL[s]}</option>
                    ))}
                  </NativeSelect>
                </Field>
              </div>
            </div>

            <Field
              htmlFor={h.fieldId("body_text")}
              label="Cuerpo de la plantilla"
              hint={`Usa {{1}}, {{2}}... para variables dinámicas. Detectadas: ${varsCount}.`}
              error={h.errors.body_text}
            >
              <Textarea
                {...h.field("body_text")}
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                rows={3}
                maxLength={1024}
                placeholder="Hola {{1}}, te escribimos sobre tu pedido #{{2}}..."
                required
              />
            </Field>

            <FormError error={h.state.ok === false ? h.state.error : undefined} />
            {h.state.ok === true && h.state.message && (
              <p role="status" className="rounded-lg bg-success/15 px-3 py-2 text-sm text-foreground">
                {h.state.message}
              </p>
            )}

            <div className="flex justify-end">
              <Button type="submit" variant="cta" disabled={h.pending}>
                {h.pending ? <Loader2 className="animate-spin" data-icon="inline-start" /> : <Plus data-icon="inline-start" aria-hidden />}
                Guardar plantilla
              </Button>
            </div>
          </fieldset>
        </form>
      )}
    </section>
  );
}
