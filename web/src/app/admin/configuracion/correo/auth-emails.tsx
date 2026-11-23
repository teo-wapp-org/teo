"use client";

import { useEffect, useState, useTransition } from "react";
import { CircleAlert, CircleCheck, Loader2, Mail, Languages } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { applyAuthEmails, getAuthConfig, type AuthConfigState } from "../actions";

/** Estado y acciones de los correos de Supabase Auth (plantillas en español y SMTP de Resend). */
export function AuthEmailsPanel({ canEdit, hasToken, hasResend, hasSender }: { canEdit: boolean; hasToken: boolean; hasResend: boolean; hasSender: boolean }) {
  const [state, setState] = useState<AuthConfigState | null>(null);
  const [loading, startLoad] = useTransition();
  const [saving, startSave] = useTransition();

  useEffect(() => {
    if (hasToken) startLoad(async () => setState(await getAuthConfig()));
  }, [hasToken]);

  if (!hasToken) {
    return (
      <p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
        Guarda el token de administración de Supabase (Configuración → Registro) para aplicar estos ajustes.
      </p>
    );
  }

  const apply = (input: { templates?: boolean; smtp?: boolean }, ok: string) =>
    startSave(async () => {
      const r = await applyAuthEmails(input);
      if (r.ok) {
        toast.success(ok);
        setState(r);
      } else toast.error(r.detail ?? "No pudimos aplicar los cambios.");
    });

  return (
    <div className="space-y-4" aria-busy={loading}>
      {loading && !state && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
          <Loader2 className="size-4 animate-spin" aria-hidden /> Consultando Supabase Auth…
        </p>
      )}
      {state && !state.ok && (
        <p role="alert" className="flex items-start gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive-foreground">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden /> No pudimos leer la configuración de Auth. {state.detail}
        </p>
      )}
      {state?.ok && (
        <ul className="space-y-2 text-sm" aria-label="Estado de los correos de Auth">
          <Status ok={!!state.templates_es} yes="Plantillas en español con la marca de Teo" no="Plantillas por defecto de Supabase (en inglés)" />
          <Status
            ok={!!state.smtp_configured}
            yes={`Envío con ${state.smtp_host ?? "SMTP propio"}${state.email_rate_limit ? ` · hasta ${state.email_rate_limit} correos por hora` : ""}`}
            no="Envío con el SMTP de Supabase (máx. 2 correos por hora, solo para pruebas)"
          />
        </ul>
      )}
      {canEdit && (
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" disabled={saving} onClick={() => apply({ templates: true }, "Aplicamos las plantillas en español.")}>
            {saving ? <Loader2 className="animate-spin" data-icon="inline-start" /> : <Languages aria-hidden data-icon="inline-start" />}
            Aplicar plantillas en español
          </Button>
          <Button
            type="button"
            variant="cta"
            disabled={saving || !hasResend || !hasSender}
            title={!hasResend || !hasSender ? "Guarda la API key de Resend y el correo del remitente primero" : undefined}
            onClick={() => apply({ templates: true, smtp: true }, "Auth ahora envía sus correos con Resend.")}
          >
            <Mail aria-hidden data-icon="inline-start" /> Enviar correos de Auth con Resend
          </Button>
        </div>
      )}
      {canEdit && (!hasResend || !hasSender) && (
        <p className="text-xs text-muted-foreground">Para usar Resend, guarda arriba el remitente (de un dominio verificado) y la API key.</p>
      )}
    </div>
  );
}

function Status({ ok, yes, no }: { ok: boolean; yes: string; no: string }) {
  return (
    <li className="flex items-start gap-2">
      {ok ? <CircleCheck className="mt-0.5 size-4 shrink-0 text-success-foreground" aria-hidden /> : <CircleAlert className="mt-0.5 size-4 shrink-0 text-warning-foreground" aria-hidden />}
      <span>{ok ? yes : no}</span>
    </li>
  );
}
