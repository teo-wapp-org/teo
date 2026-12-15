// Tests de extracción de comprobantes con visión (#20) con bancos ecuatorianos.
import { assertEquals } from "@std/assert";
import type { LlmProvider, LlmRequest } from "../llm/types.ts";
import { toOpenAIMessages } from "../llm/openai.ts";
import { extractReceiptFromUrl, parseReceiptExtraction } from "./receipt.ts";

function mockVisionProvider(replyJson: string, onReq?: (req: LlmRequest) => void): LlmProvider {
  return {
    name: "openai",
    complete(req) {
      onReq?.(req);
      return Promise.resolve({
        content: [{ type: "text", text: replyJson }],
        stopReason: "end_turn",
        model: "gpt-6-luna",
        usage: { inputTokens: 320, outputTokens: 60, cacheReadTokens: 0, cacheWriteTokens: 0 },
      });
    },
  };
}

Deno.test("receipt: OpenAI serializa bloques image_url multimodales", () => {
  const msgs = toOpenAIMessages(
    [{ text: "Extractor" }],
    [{ role: "user", content: [{ type: "text", text: "Lee el comprobante" }, { type: "image_url", url: "https://signed.example/r.jpg", detail: "auto" }] }],
  );
  assertEquals(msgs.length, 2);
  assertEquals(Array.isArray(msgs[1].content), true);
});

Deno.test("receipt: extrae Banco Pichincha, Banco Guayaquil y Produbanco", async () => {
  const samples = [
    { monto: 20.5, banco: "Banco Pichincha", fecha: "2026-12-13", referencia: "89451230", confianza: "alta" as const },
    { monto: 48.5, banco: "Banco Guayaquil", fecha: "2026-12-13", referencia: "BG-004122", confianza: "alta" as const },
    { monto: 63.0, banco: "Produbanco", fecha: "2026-12-12", referencia: "992011", confianza: "media" as const },
  ];

  for (const s of samples) {
    let seenTask = "";
    const provider = mockVisionProvider(JSON.stringify(s), (req) => { seenTask = req.task; });
    const res = await extractReceiptFromUrl(provider, { imageUrl: "https://signed.example/comp.jpg" });
    assertEquals(seenTask, "cheap");
    assertEquals(res.error, null);
    assertEquals(res.extraction, s);
  }
});

Deno.test("receipt: rechaza JSON inválido o campos extra", () => {
  assertEquals(parseReceiptExtraction("no json"), null);
  assertEquals(parseReceiptExtraction(JSON.stringify({ monto: 10, extra: true })), null);
});
