// Proveedor OpenAI vía Chat Completions (fetch directo, sin SDK: menos dependencias y testeable con
// un fetch inyectado). Traduce el contrato de types.ts (forma de la Messages API de Anthropic) a la
// forma de OpenAI y de vuelta:
//   - system (bloques) → un mensaje "system" al inicio; los "system" a mitad de conversación se conservan.
//   - assistant: texto + tool_use → content + tool_calls; bloques opacos (thinking de Claude) se descartan.
//   - user: tool_result → mensajes "tool" (van justo después del assistant con tool_calls); el texto, después.
//   - herramientas: function calling con strict cuando el schema lo permite (todo required + sin extras).
//   - jsonSchema → response_format json_schema.
//   - finish_reason: stop→end_turn, tool_calls→tool_use, length→max_tokens, content_filter/refusal→refusal.
// Prompt caching: automático en OpenAI para prefijos ≥1024 tokens (el orden tools → system → historial
// ya lo favorece). Uso: input = prompt − cached (misma semántica que Anthropic).
import type { LlmBlock, LlmMessage, LlmProvider, LlmRequest, LlmResponse, LlmTask, LlmTool } from "./types.ts";

type Effort = "low" | "medium" | "high";

export type OpenAIConfig = {
  apiKey: string;
  providerName?: string;
  agentModel?: string;
  cheapModel?: string;
  effort?: Effort;
  timeoutMs?: number;
  baseUrl?: string;
  fetch?: typeof fetch;
  /** Reintentos ante 429/5xx/red (con espera exponencial corta). */
  maxRetries?: number;
};

// gpt-5 / gpt-5-mini / gpt-5-nano se retiran el 2026-12-11 (reemplazos oficiales: gpt-6.2-sol, gpt-6.1-terra, gpt-6-luna).
// Terra: buen uso de herramientas a $1/$5 por M; Luna: tareas cortas a $0,10/$0,50 por M.
export const DEFAULT_OPENAI_AGENT_MODEL = "gpt-6.1-terra";
export const DEFAULT_OPENAI_CHEAP_MODEL = "gpt-6-luna";

// Gemini (endpoint compatible con OpenAI Chat Completions, #104)
export const GEMINI_OPENAI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai";
export const DEFAULT_GEMINI_AGENT_MODEL = "gemini-2.5-flash";
export const DEFAULT_GEMINI_CHEAP_MODEL = "gemini-2.5-flash-lite";

/** Modelos de razonamiento: aceptan reasoning_effort y no aceptan temperature. */
export const isReasoningModel = (m: string) => /^(gpt-([5-9]|\d\d)|o\d)/i.test(m);

type OaToolCall = { id: string; type: "function"; function: { name: string; arguments: string } };
type OaUserPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string; detail?: "low" | "high" | "auto" } };
type OaMessage =
  | { role: "system"; content: string }
  | { role: "user"; content: string | OaUserPart[] }
  | { role: "assistant"; content: string | null; tool_calls?: OaToolCall[] }
  | { role: "tool"; tool_call_id: string; content: string };

/** strict de OpenAI exige: todo objeto con additionalProperties:false y todas sus propiedades en required. */
export function isStrictCompatible(schema: unknown): boolean {
  if (!schema || typeof schema !== "object") return true;
  const s = schema as Record<string, unknown>;
  const types = Array.isArray(s.type) ? s.type : [s.type];
  if (types.includes("object")) {
    const props = (s.properties ?? {}) as Record<string, unknown>;
    const req = new Set((s.required as string[] | undefined) ?? []);
    if (s.additionalProperties !== false) return false;
    if (Object.keys(props).some((k) => !req.has(k))) return false;
    if (!Object.values(props).every(isStrictCompatible)) return false;
  }
  if (s.items && !isStrictCompatible(s.items)) return false;
  for (const k of ["anyOf", "oneOf", "allOf"]) {
    const arr = s[k];
    if (Array.isArray(arr) && !arr.every(isStrictCompatible)) return false;
  }
  return true;
}

const textFrom = (content: string | LlmBlock[]): string =>
  typeof content === "string"
    ? content
    : content.filter((b) => b.type === "text").map((b) => (b as { text: string }).text).join("\n");

export function toOpenAIMessages(system: LlmRequest["system"], messages: LlmMessage[]): OaMessage[] {
  const out: OaMessage[] = [];
  const sys = system.map((b) => b.text).filter(Boolean).join("\n\n");
  if (sys) out.push({ role: "system", content: sys });

  for (const m of messages) {
    if (m.role === "system") {
      out.push({ role: "system", content: m.content });
      continue;
    }
    if (m.role === "assistant") {
      if (typeof m.content === "string") {
        out.push({ role: "assistant", content: m.content });
        continue;
      }
      const text = textFrom(m.content);
      const calls: OaToolCall[] = m.content
        .filter((b) => b.type === "tool_use")
        .map((b) => {
          const t = b as { id: string; name: string; input: unknown };
          return { id: t.id, type: "function", function: { name: t.name, arguments: JSON.stringify(t.input ?? {}) } };
        });
      if (!text && !calls.length) continue; // solo bloques opacos (thinking)
      out.push({ role: "assistant", content: text || null, ...(calls.length ? { tool_calls: calls } : {}) });
      continue;
    }
    // user
    if (typeof m.content === "string") {
      out.push({ role: "user", content: m.content });
      continue;
    }
    for (const b of m.content) {
      if (b.type === "tool_result") {
        const r = b as { tool_use_id: string; content: string; is_error?: boolean };
        out.push({ role: "tool", tool_call_id: r.tool_use_id, content: r.is_error ? `ERROR: ${r.content}` : r.content });
      }
    }
    const images = m.content.filter((b) => b.type === "image_url") as Array<{ type: "image_url"; url: string; detail?: "low" | "high" | "auto" }>;
    const text = textFrom(m.content);
    if (images.length) {
      const parts: OaUserPart[] = [];
      if (text) parts.push({ type: "text", text });
      for (const img of images) {
        parts.push({ type: "image_url", image_url: { url: img.url, ...(img.detail ? { detail: img.detail } : {}) } });
      }
      out.push({ role: "user", content: parts });
    } else if (text) {
      out.push({ role: "user", content: text });
    }
  }
  return out;
}

export function toOpenAITools(tools: LlmTool[], includeStrict = true) {
  return tools.map((t) => ({
    type: "function" as const,
    function: includeStrict
      ? { name: t.name, description: t.description, parameters: t.input_schema, strict: isStrictCompatible(t.input_schema) }
      : { name: t.name, description: t.description, parameters: t.input_schema },
  }));
}

const STOP: Record<string, string> = { stop: "end_turn", tool_calls: "tool_use", function_call: "tool_use", length: "max_tokens", content_filter: "refusal" };

export class OpenAIError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export class OpenAIProvider implements LlmProvider {
  readonly name: string;
  private cfg: Required<Omit<OpenAIConfig, "apiKey" | "fetch" | "providerName">> & { apiKey: string; fetch: typeof fetch };

  constructor(cfg: OpenAIConfig) {
    this.name = cfg.providerName ?? "openai";
    this.cfg = {
      apiKey: cfg.apiKey,
      agentModel: cfg.agentModel ?? DEFAULT_OPENAI_AGENT_MODEL,
      cheapModel: cfg.cheapModel ?? DEFAULT_OPENAI_CHEAP_MODEL,
      effort: cfg.effort ?? "low",
      timeoutMs: cfg.timeoutMs ?? 60_000,
      baseUrl: (cfg.baseUrl ?? "https://api.openai.com/v1").replace(/\/$/, ""),
      fetch: cfg.fetch ?? fetch,
      maxRetries: cfg.maxRetries ?? 2,
    };
  }

  modelFor(task: LlmTask): string {
    return task === "cheap" ? this.cfg.cheapModel : this.cfg.agentModel;
  }

  buildBody(req: LlmRequest): Record<string, unknown> {
    const model = this.modelFor(req.task);
    const isGemini = this.name === "gemini";
    const body: Record<string, unknown> = {
      model,
      messages: toOpenAIMessages(req.system, req.messages),
      ...(isGemini ? { max_tokens: req.maxTokens ?? 8_192 } : { max_completion_tokens: req.maxTokens ?? 16_000 }),
    };
    if (isReasoningModel(model)) body.reasoning_effort = req.task === "agent" ? this.cfg.effort : "low";
    if (req.tools?.length) {
      body.tools = toOpenAITools(req.tools, !isGemini);
      body.tool_choice = "auto";
      if (!isGemini) body.parallel_tool_calls = true;
    }
    if (req.jsonSchema) {
      body.response_format = {
        type: "json_schema",
        json_schema: isGemini
          ? { name: "respuesta", schema: req.jsonSchema }
          : { name: "respuesta", schema: req.jsonSchema, strict: isStrictCompatible(req.jsonSchema) },
      };
    }
    return body;
  }

  async complete(req: LlmRequest, opts?: { signal?: AbortSignal }): Promise<LlmResponse> {
    const built = this.buildBody(req);
    try {
      return await this.send(JSON.stringify(built), opts);
    } catch (e) {
      // Si el modelo no acepta reasoning_effort (no es de razonamiento), se reintenta sin él una vez.
      if (e instanceof OpenAIError && e.status === 400 && "reasoning_effort" in built && /reasoning/i.test(e.message)) {
        const { reasoning_effort: _r, ...rest } = built;
        return await this.send(JSON.stringify(rest), opts);
      }
      throw e;
    }
  }

  private async send(body: string, opts?: { signal?: AbortSignal }): Promise<LlmResponse> {
    let lastErr: unknown;
    for (let attempt = 0; attempt <= this.cfg.maxRetries; attempt++) {
      if (attempt) await new Promise((r) => setTimeout(r, 400 * 2 ** (attempt - 1)));
      if (opts?.signal?.aborted) throw new Error("aborted");
      const timeout = AbortSignal.timeout(this.cfg.timeoutMs);
      const signal = opts?.signal ? AbortSignal.any([opts.signal, timeout]) : timeout;
      let res: Response;
      try {
        res = await this.cfg.fetch(`${this.cfg.baseUrl}/chat/completions`, {
          method: "POST",
          headers: { authorization: `Bearer ${this.cfg.apiKey}`, "content-type": "application/json" },
          body,
          signal,
        });
      } catch (e) {
        lastErr = e;
        if (opts?.signal?.aborted) throw e;
        continue; // error de red o timeout de este intento
      }
      const label = this.name === "gemini" ? "Gemini" : "OpenAI";
      if (res.status === 429 || res.status >= 500) {
        lastErr = new OpenAIError(res.status, await errorMessage(res, label));
        continue;
      }
      if (!res.ok) throw new OpenAIError(res.status, await errorMessage(res, label));
      return parseResponse(await res.json());
    }
    throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
  }
}

async function errorMessage(res: Response, label = "OpenAI"): Promise<string> {
  const raw = await res.text().catch(() => "");
  try {
    const j = JSON.parse(raw);
    return `${label} ${res.status}: ${j?.error?.message ?? raw}`.slice(0, 500);
  } catch {
    return `${label} ${res.status}: ${raw}`.slice(0, 500);
  }
}

// deno-lint-ignore no-explicit-any
export function parseResponse(j: any): LlmResponse {
  const choice = j?.choices?.[0] ?? {};
  const msg = choice.message ?? {};
  const content: LlmBlock[] = [];
  if (typeof msg.content === "string" && msg.content.trim()) content.push({ type: "text", text: msg.content });
  for (const c of (msg.tool_calls ?? []) as OaToolCall[]) {
    let input: unknown = {};
    try {
      input = c.function?.arguments ? JSON.parse(c.function.arguments) : {};
    } catch {
      input = { _raw: c.function?.arguments ?? "" }; // la validación de la herramienta lo rechazará
    }
    content.push({ type: "tool_use", id: c.id, name: c.function?.name ?? "", input });
  }
  const finish = String(choice.finish_reason ?? "stop");
  const stopReason = msg.refusal ? "refusal" : (content.some((b) => b.type === "tool_use") ? "tool_use" : STOP[finish] ?? finish);
  const usage = j?.usage ?? {};
  const cached = usage.prompt_tokens_details?.cached_tokens ?? 0;
  return {
    content,
    stopReason,
    model: String(j?.model ?? ""),
    usage: {
      inputTokens: Math.max(0, (usage.prompt_tokens ?? 0) - cached),
      outputTokens: usage.completion_tokens ?? 0,
      cacheReadTokens: cached,
      cacheWriteTokens: 0,
    },
  };
}
