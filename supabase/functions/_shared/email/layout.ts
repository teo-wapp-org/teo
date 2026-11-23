// Plantilla HTML de los correos de Teo (marca: Azul Teo, Verde Inteligente, Blanco Nube).
// Tablas e estilos en línea para que se vea bien en Gmail, Outlook y Apple Mail.
// Los valores dinámicos se escapan con esc(); los marcadores de Go ({{ .X }}) de las plantillas de Auth pasan tal cual.

export const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

export type EmailContent = {
  /** Texto de vista previa (preheader). */
  preview: string;
  title: string;
  /** Párrafos ya escapados (pueden traer <strong>). */
  paragraphs: string[];
  cta?: { label: string; url: string };
  /** Texto pequeño bajo el botón (ya escapado). */
  footnote?: string;
  /** Base para el logo, p. ej. https://teo.app o {{ .SiteURL }}. */
  siteUrl: string;
};

export function renderEmail(c: EmailContent): string {
  const p = c.paragraphs
    .map((t) => `<p style="margin:0 0 16px;font-size:16px;line-height:24px;color:#0B1F3A;">${t}</p>`)
    .join("");
  const cta = c.cta
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;"><tr><td style="border-radius:12px;background:#00D97E;">
<a href="${c.cta.url}" style="display:inline-block;padding:14px 28px;font-size:16px;font-weight:700;color:#0B1F3A;text-decoration:none;border-radius:12px;">${c.cta.label}</a>
</td></tr></table>
<p style="margin:0 0 16px;font-size:13px;line-height:20px;color:#586679;">Si el botón no funciona, copia este enlace en tu navegador:<br><a href="${c.cta.url}" style="color:#1D4ED8;word-break:break-all;">${c.cta.url}</a></p>`
    : "";
  const foot = c.footnote ? `<p style="margin:0;font-size:13px;line-height:20px;color:#586679;">${c.footnote}</p>` : "";
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${c.title}</title></head>
<body style="margin:0;padding:0;background:#F5F8FC;font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif;">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;">${c.preview}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5F8FC;padding:24px 12px;"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #E2E8F0;">
<tr><td style="background:#0B1F3A;padding:20px 28px;"><img src="${c.siteUrl}/brand/logo-oscuro.png" alt="Teo" height="32" style="display:block;height:32px;width:auto;border:0;"></td></tr>
<tr><td style="padding:32px 28px 28px;">
<h1 style="margin:0 0 16px;font-family:'Plus Jakarta Sans',Inter,Helvetica,Arial,sans-serif;font-size:24px;line-height:32px;color:#0B1F3A;">${c.title}</h1>
${p}${cta}${foot}
</td></tr>
<tr><td style="padding:16px 28px;background:#F5F8FC;font-size:12px;line-height:18px;color:#586679;">Teo · Tus conversaciones. Tus clientes. Todo bajo control.</td></tr>
</table></td></tr></table></body></html>`;
}

/** Versión de texto plano (clientes sin HTML y filtros de spam). */
export function renderText(c: Omit<EmailContent, "siteUrl">): string {
  const strip = (s: string) => s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  return [c.title, "", ...c.paragraphs.map(strip), ...(c.cta ? ["", `${c.cta.label}: ${c.cta.url}`] : []), ...(c.footnote ? ["", strip(c.footnote)] : [])].join("\n");
}
