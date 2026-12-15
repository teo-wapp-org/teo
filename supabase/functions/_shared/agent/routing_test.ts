import { assertEquals } from "jsr:@std/assert@1";
import { selectTurnTask } from "./routing.ts";
import type { HistoryMessage } from "./prompt.ts";

const msg = (body: string, overrides: Partial<HistoryMessage> = {}): HistoryMessage => ({
  direction: "in",
  author: "cliente",
  type: "text",
  body,
  media_path: null,
  ...overrides,
});

Deno.test("routing: desactivado siempre usa el modelo principal (agent)", () => {
  assertEquals(
    selectTurnTask({ routingEnabled: false, rows: [msg("Hola, qué horario tienen?")], caseStatus: "en_conversacion", hasOrder: false }),
    { task: "agent", reason: "routing_disabled" },
  );
});

Deno.test("routing: usa modelo económico (cheap) para saludos y consultas cortas", () => {
  assertEquals(
    selectTurnTask({ routingEnabled: true, rows: [msg("Buenas tardes, dónde están ubicados?")], caseStatus: "en_conversacion", hasOrder: false }),
    { task: "cheap", reason: "simple_query" },
  );
});

Deno.test("routing: escala a modelo potente (agent) ante pedidos, pagos, reclamos, media o historial largo", () => {
  assertEquals(
    selectTurnTask({ routingEnabled: true, rows: [msg("Quiero hacer un pedido y pagar por Pago Móvil")], caseStatus: "en_conversacion", hasOrder: false }).task,
    "agent",
  );
  assertEquals(
    selectTurnTask({ routingEnabled: true, rows: [msg("Tengo un reclamo con mi entrega")], caseStatus: "en_conversacion", hasOrder: false }).task,
    "agent",
  );
  assertEquals(
    selectTurnTask({ routingEnabled: true, rows: [msg("", { type: "image", media_path: "org/c/1.jpg" })], caseStatus: "en_conversacion", hasOrder: false }),
    { task: "agent", reason: "inbound_media" },
  );
  assertEquals(
    selectTurnTask({ routingEnabled: true, rows: [msg("Ok gracias")], caseStatus: "esperando_pago", hasOrder: false }),
    { task: "agent", reason: "status:esperando_pago" },
  );
  assertEquals(
    selectTurnTask({ routingEnabled: true, rows: [msg("Sí")], caseStatus: "en_conversacion", hasOrder: true }),
    { task: "agent", reason: "active_order" },
  );
});
