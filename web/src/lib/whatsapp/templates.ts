/**
 * Plantillas de WhatsApp (Meta Templates) para ventana > 24 h (#97).
 * Puro: sin dependencias de servidor, se prueba directamente con Vitest.
 */
import { z } from "zod";

export const TEMPLATE_CATEGORIES = ["UTILITY", "MARKETING", "AUTHENTICATION"] as const;
export type TemplateCategory = (typeof TEMPLATE_CATEGORIES)[number];

export const TEMPLATE_STATUSES = ["APPROVED", "PENDING", "REJECTED", "PAUSED"] as const;
export type TemplateStatus = (typeof TEMPLATE_STATUSES)[number];

export const TEMPLATE_LANGUAGES = ["es", "es_MX", "es_AR", "es_ES", "en_US"] as const;

export const TEMPLATE_CATEGORY_LABEL: Record<TemplateCategory, string> = {
  UTILITY: "Utilidad",
  MARKETING: "Marketing",
  AUTHENTICATION: "Autenticación",
};

export const TEMPLATE_STATUS_LABEL: Record<TemplateStatus, string> = {
  APPROVED: "Aprobada",
  PENDING: "En revisión",
  REJECTED: "Rechazada",
  PAUSED: "Pausada",
};

export type WhatsappTemplateLite = {
  id: string;
  name: string;
  language: string;
  category: string;
  status: string;
  body_text: string;
  variables_count: number;
};

export const TEMPLATE_PRESETS: Array<{
  label: string;
  name: string;
  language: string;
  category: TemplateCategory;
  body_text: string;
}> = [
  {
    label: "Seguimiento de pedido",
    name: "seguimiento_pedido",
    language: "es",
    category: "UTILITY",
    body_text: "Hola {{1}}, te escribimos para dar seguimiento a tu pedido #{{2}}. Responde este mensaje si deseas confirmar o ajustar algún detalle.",
  },
  {
    label: "Recordatorio de pago",
    name: "recordatorio_pago_pendiente",
    language: "es",
    category: "UTILITY",
    body_text: "Hola {{1}}, tu pedido #{{2}} sigue reservado. Envíanos el comprobante de pago por aquí cuando estés listo para procesarlo.",
  },
  {
    label: "Pedido enviado",
    name: "pedido_en_camino",
    language: "es",
    category: "UTILITY",
    body_text: "Hola {{1}}, ¡tu pedido #{{2}} ya va en camino! Cualquier duda sobre la entrega respóndenos por este chat.",
  },
];

/** Detecta el índice máximo de variable posicional {{1}}..{{10}} en el cuerpo de la plantilla. */
export function extractTemplateVarCount(bodyText: string): number {
  let max = 0;
  for (const m of bodyText.matchAll(/\{\{(\d{1,2})\}\}/g)) {
    const n = Number(m[1]);
    if (Number.isInteger(n) && n >= 1 && n <= 10 && n > max) max = n;
  }
  return max;
}

/** Reemplaza {{1}}, {{2}}... con los valores ingresados para previsualización y registro en chat. */
export function renderTemplateBody(bodyText: string, params: string[]): string {
  return bodyText.replace(/\{\{(\d{1,2})\}\}/g, (match, rawIdx) => {
    const idx = Number(rawIdx) - 1;
    const val = params[idx]?.trim();
    return val ? val : match;
  });
}

/** Construye el payload `messages.payload` exacto que espera `whatsapp-send` (outbound.ts). */
export function buildTemplatePayload(
  template: { name: string; language: string },
  params: string[],
): {
  template: {
    name: string;
    language: string;
    components?: Array<{ type: "body"; parameters: Array<{ type: "text"; text: string }> }>;
  };
} {
  const cleanParams = params.map((p) => p.trim()).filter((p) => p.length > 0);
  return {
    template: {
      name: template.name,
      language: template.language,
      ...(cleanParams.length
        ? {
            components: [
              {
                type: "body" as const,
                parameters: cleanParams.map((text) => ({ type: "text" as const, text: text.slice(0, 200) })),
              },
            ],
          }
        : {}),
    },
  };
}

export const WhatsappTemplateSchema = z.object({
  name: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{2,64}$/, "Usa solo minúsculas, números y guión bajo (ej. seguimiento_pedido)"),
  language: z.enum(TEMPLATE_LANGUAGES, { message: "Elige un idioma válido" }),
  category: z.enum(TEMPLATE_CATEGORIES, { message: "Elige una categoría válida" }),
  status: z.enum(TEMPLATE_STATUSES, { message: "Elige un estado válido" }).default("APPROVED"),
  body_text: z
    .string()
    .trim()
    .min(5, "El texto de la plantilla es muy corto")
    .max(1024, "Máximo 1.024 caracteres"),
});

export type WhatsappTemplateInput = z.infer<typeof WhatsappTemplateSchema>;
