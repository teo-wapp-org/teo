/** Canales de soporte, valores por defecto y SLA por plan (#72). */

export const DEFAULT_SUPPORT_EMAIL = "soporte@soyteo.app";
export const DEFAULT_SUPPORT_HOURS = "Lunes a viernes, 09:00 a 18:00 (hora de Venezuela)";

export type SupportTier = {
  plan: string;
  level: "Email" | "Prioritario" | "Dedicado";
  channels: string;
  responseTime: string;
  notes: string;
};

export const SUPPORT_SLA: SupportTier[] = [
  {
    plan: "Gratis",
    level: "Email",
    channels: "Centro de ayuda y correo",
    responseTime: "Hasta 48 h hábiles",
    notes: "Ideal para dudas de configuración inicial y simulador.",
  },
  {
    plan: "Emprende",
    level: "Email",
    channels: "Centro de ayuda y correo",
    responseTime: "Hasta 24 h hábiles",
    notes: "Seguimiento por correo para catálogo, pagos y WhatsApp.",
  },
  {
    plan: "Negocio",
    level: "Prioritario",
    channels: "Correo y WhatsApp prioritario",
    responseTime: "Hasta 4 h hábiles",
    notes: "Prioridad en cola ante incidentes de operación diaria.",
  },
  {
    plan: "Pro",
    level: "Dedicado",
    channels: "WhatsApp dedicado y correo",
    responseTime: "Hasta 1 h hábil",
    notes: "Atención directa con el equipo y acompañamiento en cambios.",
  },
];

/** Convierte un teléfono de soporte (+593...) en enlace wa.me listo para abrir. */
export function whatsappSupportHref(phone: string | null | undefined, message?: string): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 8) return null;
  const query = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${digits}${query}`;
}
