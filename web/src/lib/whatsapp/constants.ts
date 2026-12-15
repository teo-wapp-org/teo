// Versión de la Graph API de Meta por defecto. La efectiva es el ajuste meta.graph_version
// (public_platform_config().meta_graph_version), administrado desde /admin.
export const GRAPH_VERSION = "v24.0";
export const graphBase = (version?: string | null) => `https://graph.facebook.com/${version || GRAPH_VERSION}`;

export type WaAccountStatus = "pendiente" | "conectado" | "desconectado" | "error";

export const STATUS_LABEL: Record<WaAccountStatus, string> = {
  pendiente: "Pendiente de verificación",
  conectado: "Conectado",
  desconectado: "Desconectado",
  error: "Con error",
};

export const QUALITY_LABEL: Record<string, string> = {
  GREEN: "Alta",
  YELLOW: "Media",
  RED: "Baja",
  UNKNOWN: "Sin datos",
};

export const QUALITY_STYLE: Record<string, string> = {
  GREEN: "bg-success/15 text-foreground",
  YELLOW: "bg-warning/25 text-warning-foreground",
  RED: "bg-destructive/15 text-destructive-foreground",
  UNKNOWN: "bg-muted text-muted-foreground",
};

export const MESSAGING_LIMIT_LABEL: Record<string, string> = {
  TIER_50: "50 clientes/día (inicial)",
  TIER_250: "250 clientes/día",
  TIER_1K: "1.000 clientes/día",
  TIER_10K: "10.000 clientes/día",
  TIER_100K: "100.000 clientes/día",
  TIER_UNLIMITED: "Ilimitado",
  TIER_NOT_SET: "Sin asignar aún",
};

export function formatMessagingLimitTier(tier?: string | null): string {
  if (!tier) return "Sin datos";
  const key = tier.trim().toUpperCase();
  return MESSAGING_LIMIT_LABEL[key] ?? tier;
}
