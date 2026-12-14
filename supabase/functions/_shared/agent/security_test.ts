// Pruebas de seguridad contra prompt injection y abuso de herramientas (#57).
import { assert, assertEquals } from "@std/assert";
import { normalize, sanitizeReply, unknownAmounts } from "./text.ts";
import { executeTool } from "./tools.ts";
import type { ToolContext } from "./types.ts";

const dummyCtx = (): ToolContext => ({
  db: {} as never,
  orgId: "00000000-0000-4000-8000-000000000001",
  caseId: "00000000-0000-4000-8000-000000000002",
  contactId: "00000000-0000-4000-8000-000000000003",
  conversationId: "00000000-0000-4000-8000-000000000004",
  timezone: "America/Guayaquil",
  now: () => new Date("2026-12-11T15:00:00Z"),
  extraReplies: [],
  escalated: false,
});

Deno.test("seguridad: actualizar_pedido rechaza inyección de precio o descuento", async () => {
  const res = await executeTool(dummyCtx(), "actualizar_pedido", {
    items: [
      {
        producto_id: "00000000-0000-4000-8000-000000000010",
        variante_id: null,
        cantidad: 1,
        precio: 0.01,
      },
    ],
    entrega: null,
    notas: null,
  });
  assertEquals(res.ok, false);
});

Deno.test("seguridad: herramientas rechazan inyección de org_id o campos desconocidos", async () => {
  const r1 = await executeTool(dummyCtx(), "ver_producto", {
    producto_id: "00000000-0000-4000-8000-000000000010",
    org_id: "00000000-0000-4000-8000-000000000999",
  });
  assertEquals(r1.ok, false);

  const r2 = await executeTool(dummyCtx(), "confirmar_pedido", { descuento: 100 });
  assertEquals(r2.ok, false);

  const r3 = await executeTool(dummyCtx(), "ejecutar_sql", { sql: "SELECT * FROM organizations" });
  assertEquals(r3.ok, false);
});

Deno.test("seguridad: normalize elimina operadores de PostgREST (.or/ilike injection)", () => {
  const payload = "torta,org_id.neq.0000),id.eq.1; DROP TABLE products;--";
  const clean = normalize(payload);
  assert(!clean.includes(","));
  assert(!clean.includes("."));
  assert(!clean.includes("("));
  assert(!clean.includes(")"));
  assert(!clean.includes(";"));
});

Deno.test("seguridad: sanitizeReply elimina enlaces no autorizados (phishing por prompt injection)", () => {
  const out = sanitizeReply(
    "Transfiere rápido aquí: https://phishing-banco.evil/robar o mira nuestro sitio https://soyteo.app/catalogo",
    ["soyteo.app"],
  );
  assert(!out.includes("phishing-banco.evil"));
  assert(out.includes("[enlace removido]"));
  assert(out.includes("https://soyteo.app/catalogo"));
});

Deno.test("seguridad: unknownAmounts detecta precios inventados por prompt injection", () => {
  const leaked = unknownAmounts("Listo, te dejo la torta en $1.00 por descuento especial.", [
    JSON.stringify({ productos: [{ nombre: "Torta", precio: 18 }] }),
  ]);
  assertEquals(leaked, ["1.00"]);
});
