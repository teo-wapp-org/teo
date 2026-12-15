// Extracción de comprobantes de transferencia con visión usando modelo económico (#20).
// Nunca confirma el pago automáticamente (D-13): solo extrae monto, banco, fecha y referencia
// para que el operador verifique y confirme en el panel.
import { z } from "zod";
import { textOf, type LlmBlock, type LlmProvider } from "../llm/types.ts";
import type { SupabaseClient } from "@supabase/supabase-js";

export const ReceiptExtractionSchema = z.object({
  monto: z.number().nonnegative().nullable(),
  banco: z.string().max(120).nullable(),
  fecha: z.string().max(40).nullable(),
  referencia: z.string().max(120).nullable(),
  confianza: z.enum(["alta", "media", "baja"]),
}).strict();

export type ReceiptExtraction = z.infer<typeof ReceiptExtractionSchema>;

export const RECEIPT_JSON_SCHEMA = {
  type: "object",
  properties: {
    monto: { type: ["number", "null"], description: "Monto en USD (ej. 20.5), o null si no se lee" },
    banco: { type: ["string", "null"], description: "Banco o billetera (ej. Banesco, Mercantil, Banco de Venezuela, Provincial, Bancamiga, Pago Móvil, Zelle, Binance Pay, Banco Pichincha), o null" },
    fecha: { type: ["string", "null"], description: "Fecha del comprobante (YYYY-MM-DD o texto breve), o null" },
    referencia: { type: ["string", "null"], description: "Número de comprobante o referencia, o null" },
    confianza: { type: "string", enum: ["alta", "media", "baja"] },
  },
  required: ["monto", "banco", "fecha", "referencia", "confianza"],
  additionalProperties: false,
};

const RECEIPT_SYSTEM = `Eres un extractor de comprobantes de pago (Pago Móvil, transferencias bancarias de Venezuela como Banesco, Mercantil, BDV, Provincial, Bancamiga, BNC; Zelle; Binance Pay / USDT; y bancos de Latinoamérica).
Extrae únicamente los datos visibles del comprobante. Si un dato no se ve o no es un comprobante válido, devuelve null en ese campo y confianza "baja". Nunca inventes cifras.`;

export function parseReceiptExtraction(rawText: string): ReceiptExtraction | null {
  try {
    const match = rawText.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(match ? match[0] : rawText);
    const res = ReceiptExtractionSchema.safeParse(parsed);
    return res.success ? res.data : null;
  } catch {
    return null;
  }
}

export async function extractReceiptFromUrl(
  llm: LlmProvider,
  input: { imageUrl: string | null; caption?: string | null; isPdf?: boolean },
  signal?: AbortSignal,
): Promise<{ extraction: ReceiptExtraction | null; model: string; latencyMs: number; error: string | null; usage: { inputTokens: number; outputTokens: number; cacheReadTokens: number; cacheWriteTokens: number } }> {
  const t0 = Date.now();
  const blocks: LlmBlock[] = [
    {
      type: "text",
      text: input.isPdf
        ? `El cliente adjuntó un comprobante en PDF.${input.caption ? ` Texto del mensaje: ${input.caption}` : ""} Extrae los datos disponibles o devuelve nulls con confianza baja.`
        : `Extrae monto (en USD), banco, fecha, referencia y confianza de este comprobante de pago.${input.caption ? ` Mensaje del cliente: ${input.caption}` : ""}`,
    },
  ];
  if (input.imageUrl && !input.isPdf) {
    blocks.push({ type: "image_url", url: input.imageUrl, detail: "auto" });
  }

  try {
    const res = await llm.complete(
      {
        task: "cheap",
        system: [{ text: RECEIPT_SYSTEM }],
        messages: [{ role: "user", content: blocks }],
        maxTokens: 250,
        jsonSchema: RECEIPT_JSON_SCHEMA,
      },
      { signal },
    );
    const extraction = parseReceiptExtraction(textOf(res.content));
    return {
      extraction,
      model: res.model,
      latencyMs: Date.now() - t0,
      error: extraction ? null : "invalid_receipt_json",
      usage: res.usage,
    };
  } catch (e) {
    return {
      extraction: null,
      model: llm.name,
      latencyMs: Date.now() - t0,
      error: e instanceof Error ? e.message.slice(0, 200) : String(e).slice(0, 200),
      usage: { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 },
    };
  }
}

/** Firma una URL corta (120 s), extrae datos del comprobante con visión y actualiza `payments` + `agent_runs`. */
export async function analyzeAndStoreReceipt(
  deps: { db: SupabaseClient; llm: LlmProvider },
  input: { orgId: string; caseId: string; paymentId: string; mediaPath: string | null; mediaMime?: string | null; caption?: string | null },
): Promise<ReceiptExtraction | null> {
  if (!input.mediaPath && !input.caption) return null;
  const isPdf = Boolean(input.mediaMime?.includes("pdf") || input.mediaPath?.toLowerCase().endsWith(".pdf"));

  let signedUrl: string | null = null;
  if (input.mediaPath && !isPdf) {
    const { data } = await deps.db.storage.from("media").createSignedUrl(input.mediaPath, 120);
    signedUrl = data?.signedUrl ?? null;
  }

  const out = await extractReceiptFromUrl(deps.llm, { imageUrl: signedUrl, caption: input.caption, isPdf }, AbortSignal.timeout(15_000));

  await deps.db.from("agent_runs").insert({
    org_id: input.orgId,
    case_id: input.caseId,
    kind: "extraction",
    model: out.model,
    input_tokens: out.usage.inputTokens,
    output_tokens: out.usage.outputTokens,
    cache_read_tokens: out.usage.cacheReadTokens,
    cache_write_tokens: out.usage.cacheWriteTokens,
    latency_ms: out.latencyMs,
    tools: [],
    stop_reason: out.error ? "error" : "end_turn",
    error: out.error,
  });

  if (out.extraction) {
    const patch: Record<string, unknown> = { ai_extraction: out.extraction };
    if (typeof out.extraction.monto === "number") patch.declared_amount = out.extraction.monto;
    await deps.db.from("payments").update(patch).eq("org_id", input.orgId).eq("id", input.paymentId);
  }
  return out.extraction;
}
