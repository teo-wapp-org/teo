// Enrutamiento inteligente de modelos IA (#23):
// Usa el modelo económico (`cheap`) por defecto para consultas simples (saludos, horarios, preguntas cortas)
// y sube al modelo principal (`agent`) cuando el turno involucra pedidos, pagos, reclamos, media o historial largo.
import type { LlmTask } from "../llm/types.ts";
import type { HistoryMessage } from "./prompt.ts";

export type RouteDecision = {
  task: Extract<LlmTask, "agent" | "cheap">;
  reason: string;
};

const COMPLEX_STATUSES = new Set([
  "cotizacion",
  "esperando_pago",
  "pago_por_confirmar",
  "confirmado",
  "requiere_atencion",
]);

const COMPLEX_INTENT_RE =
  /\b(comprar|pedir|pedido|ordenar|cotiz\w*|factura|reclamo|queja|devoluci[oó]n|reembolso|cancelar|problema|molest\w*|hablar con|asesor|humano|pago\s*m[oó]vil|zelle|binance|transferencia|comprobante|referencia|capture|delivery|env[ií]o|mayorista|descuento|promoci[oó]n|garant[ií]a)\b/i;

export const ROUTING_MAX_SIMPLE_CHARS = 320;
export const ROUTING_MAX_SIMPLE_MESSAGES = 6;

export function selectTurnTask(input: {
  routingEnabled: boolean;
  rows: HistoryMessage[];
  caseStatus: string;
  hasOrder: boolean;
}): RouteDecision {
  if (!input.routingEnabled) {
    return { task: "agent", reason: "routing_disabled" };
  }
  if (input.hasOrder) {
    return { task: "agent", reason: "active_order" };
  }
  if (COMPLEX_STATUSES.has(input.caseStatus)) {
    return { task: "agent", reason: `status:${input.caseStatus}` };
  }
  if (input.rows.length > ROUTING_MAX_SIMPLE_MESSAGES) {
    return { task: "agent", reason: "long_conversation" };
  }

  // Revisar los últimos mensajes entrantes del cliente en este turno
  const recentInbound: HistoryMessage[] = [];
  for (let i = input.rows.length - 1; i >= 0; i--) {
    if (input.rows[i].direction === "out") break;
    recentInbound.push(input.rows[i]);
  }

  if (recentInbound.some((m) => m.type === "image" || m.type === "document" || m.type === "audio")) {
    return { task: "agent", reason: "inbound_media" };
  }

  const combined = recentInbound.map((m) => m.body ?? "").join(" ").trim();
  if (combined.length > ROUTING_MAX_SIMPLE_CHARS) {
    return { task: "agent", reason: "long_message" };
  }
  if (COMPLEX_INTENT_RE.test(combined)) {
    return { task: "agent", reason: "complex_intent" };
  }

  return { task: "cheap", reason: "simple_query" };
}
