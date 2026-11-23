// Plantillas en español de Supabase Auth (se aplican desde /admin → Configuración → Correo).
// Usan token_hash: el enlace funciona aunque el correo se abra en otro dispositivo (ver web/src/app/auth/callback).
import { renderEmail } from "./layout.ts";

const SITE = "{{ .SiteURL }}";
const link = (type: string, next: string) => `${SITE}/auth/callback?token_hash={{ .TokenHash }}&amp;type=${type}&amp;next=${next}`;
const IGNORE = "Si no fuiste tú, puedes ignorar este correo.";

export type AuthTemplateKey = "confirmation" | "recovery" | "magic_link" | "email_change" | "invite" | "reauthentication";

export const AUTH_TEMPLATES: Record<AuthTemplateKey, { subject: string; content: string }> = {
  confirmation: {
    subject: "Confirma tu correo para empezar con Teo",
    content: renderEmail({
      siteUrl: SITE,
      preview: "Un clic y empiezas a vender por WhatsApp con Teo.",
      title: "¡Bienvenido a Teo!",
      paragraphs: ["Confirma tu correo para activar tu cuenta y configurar tu negocio."],
      cta: { label: "Confirmar mi correo", url: link("signup", "/onboarding") },
      footnote: `El enlace vence en 24 horas. ${IGNORE}`,
    }),
  },
  recovery: {
    subject: "Crea una nueva contraseña para Teo",
    content: renderEmail({
      siteUrl: SITE,
      preview: "Recibimos un pedido para cambiar tu contraseña.",
      title: "Crea una nueva contraseña",
      paragraphs: ["Recibimos un pedido para cambiar la contraseña de tu cuenta <strong>{{ .Email }}</strong>."],
      cta: { label: "Crear contraseña nueva", url: link("recovery", "/restablecer") },
      footnote: `El enlace vence en 1 hora y se puede usar una sola vez. ${IGNORE}`,
    }),
  },
  magic_link: {
    subject: "Tu enlace para entrar a Teo",
    content: renderEmail({
      siteUrl: SITE,
      preview: "Entra a tu panel con un clic.",
      title: "Entra a Teo",
      paragraphs: ["Usa este enlace para entrar a tu panel. Solo funciona una vez."],
      cta: { label: "Entrar a mi panel", url: link("magiclink", "/app") },
      footnote: IGNORE,
    }),
  },
  email_change: {
    subject: "Confirma tu nuevo correo en Teo",
    content: renderEmail({
      siteUrl: SITE,
      preview: "Confirma el cambio de correo de tu cuenta.",
      title: "Confirma tu nuevo correo",
      paragraphs: ["Pediste cambiar el correo de tu cuenta de <strong>{{ .Email }}</strong> a <strong>{{ .NewEmail }}</strong>."],
      cta: { label: "Confirmar el cambio", url: link("email_change", "/cuenta") },
      footnote: IGNORE,
    }),
  },
  invite: {
    subject: "Te invitaron a Teo",
    content: renderEmail({
      siteUrl: SITE,
      preview: "Crea tu contraseña para entrar.",
      title: "Te invitaron a Teo",
      paragraphs: ["Crea tu contraseña para entrar al panel."],
      cta: { label: "Crear mi contraseña", url: link("invite", "/restablecer") },
      footnote: IGNORE,
    }),
  },
  reauthentication: {
    subject: "Tu código de confirmación de Teo",
    content: renderEmail({
      siteUrl: SITE,
      preview: "Tu código para confirmar la operación.",
      title: "Confirma que eres tú",
      paragraphs: ["Ingresa este código en Teo para continuar:", '<strong style="font-size:28px;letter-spacing:6px;">{{ .Token }}</strong>'],
      footnote: IGNORE,
    }),
  },
};

/** Campos para PATCH /v1/projects/{ref}/config/auth. */
export function authTemplatePatch(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, t] of Object.entries(AUTH_TEMPLATES)) {
    out[`mailer_subjects_${k}`] = t.subject;
    out[`mailer_templates_${k}_content`] = t.content;
  }
  return out;
}
