import { assert, assertEquals, assertRejects } from "@std/assert";
import type { AiSettings } from "../config.ts";
import { TOOL_DEFS } from "../agent/tools.ts";
import { isStrictCompatible, OpenAIProvider, parseResponse, toOpenAIMessages } from "./openai.ts";
import { createProvider, keySecretFor, modelFamily } from "./provider.ts";
import { type LlmMessage, textOf, toolUsesOf } from "./types.ts";

type Call = { url: string; body: Record<string, unknown>; auth: string | null };

function fakeFetch(responses: (Response | (() => Response) | Error)[]) {
  const calls: Call[] = [];
  const f = ((url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), body: JSON.parse(String(init?.body ?? "{}")), auth: new Headers(init?.headers).get("authorization") });
    const r = responses.shift();
    if (!r) return Promise.reject(new Error("sin respuesta preparada"));
    if (r instanceof Error) return Promise.reject(r);
    return Promise.resolve(typeof r === "function" ? r() : r);
  }) as typeof fetch;
  return { f, calls };
}

const completion = (message: Record<string, unknown>, finish = "stop", usage = { prompt_tokens: 1200, completion_tokens: 40, prompt_tokens_details: { cached_tokens: 1024 } }) =>
  Response.json({ model: "gpt-5-2026-01-01", choices: [{ index: 0, message: { role: "assistant", ...message }, finish_reason: finish }], usage });

Deno.test("openai: las herramientas del agente cumplen el modo strict", () => {
  for (const t of TOOL_DEFS) assert(isStrictCompatible(t.input_schema), `herramienta ${t.name} no es strict`);
  assert(!isStrictCompatible({ type: "object", properties: { a: { type: "string" } }, required: [], additionalProperties: false }));
  assert(!isStrictCompatible({ type: "object", properties: {}, required: [] }));
});

Deno.test("openai: convierte system, texto, tool_use y tool_result al formato de OpenAI", () => {
  const msgs: LlmMessage[] = [
    { role: "user", content: "¿Tienen tortas?" },
    {
      role: "assistant",
      content: [
        { type: "thinking", thinking: "x", signature: "s" },
        { type: "text", text: "Déjame ver." },
        { type: "tool_use", id: "call_1", name: "buscar_productos", input: { query: "torta", categoria: null, precio_max: null } },
      ],
    },
    { role: "user", content: [{ type: "tool_result", tool_use_id: "call_1", content: '{"items":[]}' }, { type: "tool_result", tool_use_id: "call_2", content: "falló", is_error: true }] },
    { role: "system", content: "Hora actual: 10:00" },
  ];
  const out = toOpenAIMessages([{ text: "Eres Teo." }, { text: "Catálogo…", cache: true }], msgs);
  assertEquals(out[0], { role: "system", content: "Eres Teo.\n\nCatálogo…" });
  assertEquals(out[1], { role: "user", content: "¿Tienen tortas?" });
  assertEquals(out[2], {
    role: "assistant",
    content: "Déjame ver.",
    tool_calls: [{ id: "call_1", type: "function", function: { name: "buscar_productos", arguments: '{"query":"torta","categoria":null,"precio_max":null}' } }],
  });
  assertEquals(out[3], { role: "tool", tool_call_id: "call_1", content: '{"items":[]}' });
  assertEquals(out[4], { role: "tool", tool_call_id: "call_2", content: "ERROR: falló" });
  assertEquals(out[5], { role: "system", content: "Hora actual: 10:00" });
  assertEquals(out.length, 6);
});

Deno.test("openai: un assistant solo con thinking (historial de Claude) se descarta", () => {
  const out = toOpenAIMessages([], [{ role: "assistant", content: [{ type: "thinking", thinking: "x" }] }, { role: "user", content: "hola" }]);
  assertEquals(out, [{ role: "user", content: "hola" }]);
});

Deno.test("openai: parseResponse mapea texto, tool_calls, finish_reason, refusal y uso (input sin caché)", () => {
  const tool = parseResponse({
    model: "gpt-5",
    choices: [{ message: { content: null, tool_calls: [{ id: "c1", type: "function", function: { name: "ver_producto", arguments: '{"producto_id":"p1"}' } }] }, finish_reason: "tool_calls" }],
    usage: { prompt_tokens: 2000, completion_tokens: 10, prompt_tokens_details: { cached_tokens: 1500 } },
  });
  assertEquals(tool.stopReason, "tool_use");
  assertEquals(toolUsesOf(tool.content), [{ type: "tool_use", id: "c1", name: "ver_producto", input: { producto_id: "p1" } }]);
  assertEquals(tool.usage, { inputTokens: 500, outputTokens: 10, cacheReadTokens: 1500, cacheWriteTokens: 0 });

  assertEquals(parseResponse({ choices: [{ message: { content: "Hola" }, finish_reason: "stop" }] }).stopReason, "end_turn");
  assertEquals(parseResponse({ choices: [{ message: { content: "Ho" }, finish_reason: "length" }] }).stopReason, "max_tokens");
  assertEquals(parseResponse({ choices: [{ message: { content: null, refusal: "No puedo" }, finish_reason: "stop" }] }).stopReason, "refusal");
  assertEquals(parseResponse({ choices: [{ message: { content: "" }, finish_reason: "content_filter" }] }).stopReason, "refusal");
  // argumentos inválidos no revientan: llegan crudos y la validación de la herramienta los rechaza
  const bad = parseResponse({ choices: [{ message: { tool_calls: [{ id: "c", function: { name: "x", arguments: "{no json" } }] }, finish_reason: "tool_calls" }] });
  assertEquals(toolUsesOf(bad.content)[0].input, { _raw: "{no json" });
});

Deno.test("openai: request del agente con herramientas strict, effort y modelo; ciclo completo de una herramienta", async () => {
  const { f, calls } = fakeFetch([
    completion({ content: null, tool_calls: [{ id: "call_9", type: "function", function: { name: "buscar_productos", arguments: '{"query":"torta","categoria":null,"precio_max":null}' } }] }, "tool_calls"),
    completion({ content: "Tenemos torta de chocolate a $12." }),
  ]);
  const llm = new OpenAIProvider({ apiKey: "sk-test", agentModel: "gpt-5", cheapModel: "gpt-5-mini", effort: "medium", fetch: f, maxRetries: 0 });
  const system = [{ text: "Eres Teo." }];
  const convo: LlmMessage[] = [{ role: "user", content: "¿Tienen tortas?" }];

  const r1 = await llm.complete({ task: "agent", system, tools: TOOL_DEFS, messages: convo });
  assertEquals(r1.stopReason, "tool_use");
  const b1 = calls[0].body;
  assertEquals(calls[0].url, "https://api.openai.com/v1/chat/completions");
  assertEquals(calls[0].auth, "Bearer sk-test");
  assertEquals(b1.model, "gpt-5");
  assertEquals(b1.reasoning_effort, "medium");
  assertEquals(b1.tool_choice, "auto");
  assert(!("temperature" in b1));
  const tools = b1.tools as { function: { name: string; strict: boolean } }[];
  assertEquals(tools.length, TOOL_DEFS.length);
  assert(tools.every((t) => t.function.strict));

  // el agente agrega la respuesta y el resultado de la herramienta, como en run.ts
  convo.push({ role: "assistant", content: r1.content });
  const call = toolUsesOf(r1.content)[0];
  convo.push({ role: "user", content: [{ type: "tool_result", tool_use_id: call.id, content: '{"items":[{"nombre":"Torta de chocolate","precio":12}]}' }] });
  const r2 = await llm.complete({ task: "agent", system, tools: TOOL_DEFS, messages: convo });
  assertEquals(textOf(r2.content), "Tenemos torta de chocolate a $12.");
  assertEquals(r2.stopReason, "end_turn");
  const sent = calls[1].body.messages as { role: string; tool_call_id?: string; tool_calls?: unknown[] }[];
  assertEquals(sent.map((m) => m.role), ["system", "user", "assistant", "tool"]);
  assertEquals(sent[3].tool_call_id, "call_9");
});

Deno.test("openai: tareas baratas usan el modelo económico; jsonSchema → response_format", async () => {
  const { f, calls } = fakeFetch([completion({ content: '{"sugerencias":[]}' })]);
  const llm = new OpenAIProvider({ apiKey: "k", agentModel: "gpt-5", cheapModel: "gpt-5-mini", fetch: f, maxRetries: 0 });
  const schema = { type: "object", properties: { sugerencias: { type: "array", items: { type: "string" } } }, required: ["sugerencias"], additionalProperties: false };
  await llm.complete({ task: "cheap", system: [], messages: [{ role: "user", content: "x" }], jsonSchema: schema, maxTokens: 500 });
  const b = calls[0].body;
  assertEquals(b.model, "gpt-5-mini");
  assertEquals(b.reasoning_effort, "low");
  assertEquals(b.max_completion_tokens, 500);
  assertEquals(b.response_format, { type: "json_schema", json_schema: { name: "respuesta", schema, strict: true } });
  assert(!("tools" in b));
});

Deno.test("openai: modelos no razonadores no reciben reasoning_effort", () => {
  const llm = new OpenAIProvider({ apiKey: "k", agentModel: "gpt-4.1" });
  assert(!("reasoning_effort" in llm.buildBody({ task: "agent", system: [], messages: [{ role: "user", content: "x" }] })));
});

Deno.test("openai: si el modelo rechaza reasoning_effort, reintenta sin él", async () => {
  const { f, calls } = fakeFetch([
    Response.json({ error: { message: "Unsupported parameter: 'reasoning_effort' is not supported with this model." } }, { status: 400 }),
    completion({ content: "hola" }),
  ]);
  const llm = new OpenAIProvider({ apiKey: "k", agentModel: "gpt-6-luna", fetch: f, maxRetries: 0 });
  assertEquals(textOf((await llm.complete({ task: "agent", system: [], messages: [{ role: "user", content: "x" }] })).content), "hola");
  assertEquals(["reasoning_effort" in calls[0].body, "reasoning_effort" in calls[1].body], [true, false]);
});

Deno.test("openai: reintenta 429/5xx y falla rápido en 4xx", async () => {
  const ok = fakeFetch([new Response("busy", { status: 429 }), Response.json({ error: { message: "boom" } }, { status: 500 }), completion({ content: "listo" })]);
  const llm = new OpenAIProvider({ apiKey: "k", fetch: ok.f, maxRetries: 2 });
  assertEquals(textOf((await llm.complete({ task: "agent", system: [], messages: [{ role: "user", content: "x" }] })).content), "listo");
  assertEquals(ok.calls.length, 3);

  const bad = fakeFetch([Response.json({ error: { message: "Incorrect API key provided" } }, { status: 401 })]);
  const llm2 = new OpenAIProvider({ apiKey: "k", fetch: bad.f, maxRetries: 2 });
  await assertRejects(() => llm2.complete({ task: "agent", system: [], messages: [{ role: "user", content: "x" }] }), Error, "Incorrect API key");
  assertEquals(bad.calls.length, 1);
});

const ai = (provider: AiSettings["provider"], agentModel = "claude-opus-5-5", cheapModel = "claude-haiku-5-5"): AiSettings => ({
  enabled: true,
  provider,
  agentModel,
  cheapModel,
  effort: "low",
  maxToolIterations: 6,
  timeoutMs: 45_000,
  debounceSeconds: 4,
  routingEnabled: false,
  voiceTranscriptionEnabled: true,
});

Deno.test("provider: openai con key, sin key y con modelos de Claude configurados", () => {
  const real = createProvider(ai("openai", "gpt-5.1", "gpt-5-mini"), "sk-x");
  assertEquals([real.llm.name, real.error], ["openai", null]);
  assertEquals((real.llm as OpenAIProvider).modelFor("agent"), "gpt-5.1");

  // si quedaron modelos de Claude en el ajuste, se usan los predeterminados de OpenAI
  const swapped = createProvider(ai("openai"), "sk-x").llm as OpenAIProvider;
  assertEquals([swapped.modelFor("agent"), swapped.modelFor("cheap")], ["gpt-6.1-terra", "gpt-6-luna"]);

  const missing = createProvider(ai("openai"), null);
  assertEquals([missing.llm.name, missing.error], ["fake", "openai_key_missing"]);

  const gem = createProvider(ai("gemini", "gemini-2.5-flash", "gemini-2.5-flash-lite"), "AIza-test");
  assertEquals([gem.llm.name, gem.error], ["gemini", null]);
  assertEquals((gem.llm as OpenAIProvider).modelFor("agent"), "gemini-2.5-flash");
  const gemBody = (gem.llm as OpenAIProvider).buildBody({
    task: "agent",
    system: [{ text: "Eres Teo." }],
    tools: TOOL_DEFS,
    messages: [{ role: "user", content: "hola" }],
  });
  assertEquals(gemBody.max_tokens, 8192);
  assert(!("max_completion_tokens" in gemBody));
  assert(!("parallel_tool_calls" in gemBody));
  assert(!("strict" in (gemBody.tools as { function: Record<string, unknown> }[])[0].function));

  const gemSwapped = createProvider(ai("gemini"), "AIza-test").llm as OpenAIProvider;
  assertEquals([gemSwapped.modelFor("agent"), gemSwapped.modelFor("cheap")], ["gemini-2.5-flash", "gemini-2.5-flash-lite"]);

  const gemMissing = createProvider(ai("gemini"), null);
  assertEquals([gemMissing.llm.name, gemMissing.error], ["fake", "gemini_key_missing"]);

  assertEquals(
    [keySecretFor("openai"), keySecretFor("gemini"), keySecretFor("anthropic"), keySecretFor("fake")],
    ["openai_api_key", "gemini_api_key", "anthropic_api_key", null],
  );
  assertEquals(
    [modelFamily("gpt-5"), modelFamily("o4-mini"), modelFamily("gemini-2.5-flash"), modelFamily("claude-opus-5-5"), modelFamily("x")],
    ["openai", "openai", "gemini", "anthropic", "other"],
  );
});
