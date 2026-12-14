// Selección del proveedor LLM a partir de la configuración de la plataforma (ajuste `ai` en la DB
// y secretos `anthropic_api_key` / `openai_api_key` / `gemini_api_key` en Vault; ver _shared/config.ts).
// Si el ajuste pide un proveedor real pero no hay key, se usa el FakeProvider y se devuelve el error
// para registrarlo en agent_runs.
import type { AiSettings } from "../config.ts";
import { AnthropicProvider, DEFAULT_AGENT_MODEL, DEFAULT_CHEAP_MODEL } from "./anthropic.ts";
import { FakeProvider } from "./fake.ts";
import {
  DEFAULT_GEMINI_AGENT_MODEL,
  DEFAULT_GEMINI_CHEAP_MODEL,
  DEFAULT_OPENAI_AGENT_MODEL,
  DEFAULT_OPENAI_CHEAP_MODEL,
  GEMINI_OPENAI_BASE_URL,
  OpenAIProvider,
} from "./openai.ts";
import type { LlmProvider } from "./types.ts";

export type ProviderSelection = { llm: LlmProvider; error: string | null };

/** Familia de un id de modelo, para no mandarle a un proveedor un modelo del otro. */
export const modelFamily = (m: string): "anthropic" | "openai" | "gemini" | "other" =>
  /^claude/i.test(m)
    ? "anthropic"
    : /^(gpt|o\d|chatgpt)/i.test(m)
      ? "openai"
      : /^gemini/i.test(m)
        ? "gemini"
        : "other";

const pick = (configured: string, provider: "anthropic" | "openai" | "gemini", fallback: string) =>
  modelFamily(configured) === provider ? configured : fallback;

export function createProvider(ai: AiSettings, apiKey: string | null): ProviderSelection {
  if (ai.provider === "anthropic") {
    if (!apiKey) return { llm: new FakeProvider(), error: "anthropic_key_missing" };
    return {
      llm: new AnthropicProvider({
        apiKey,
        agentModel: pick(ai.agentModel, "anthropic", DEFAULT_AGENT_MODEL),
        cheapModel: pick(ai.cheapModel, "anthropic", DEFAULT_CHEAP_MODEL),
        effort: ai.effort,
      }),
      error: null,
    };
  }
  if (ai.provider === "openai") {
    if (!apiKey) return { llm: new FakeProvider(), error: "openai_key_missing" };
    return {
      llm: new OpenAIProvider({
        apiKey,
        agentModel: pick(ai.agentModel, "openai", DEFAULT_OPENAI_AGENT_MODEL),
        cheapModel: pick(ai.cheapModel, "openai", DEFAULT_OPENAI_CHEAP_MODEL),
        effort: ai.effort,
      }),
      error: null,
    };
  }
  if (ai.provider === "gemini") {
    if (!apiKey) return { llm: new FakeProvider(), error: "gemini_key_missing" };
    return {
      llm: new OpenAIProvider({
        apiKey,
        providerName: "gemini",
        baseUrl: GEMINI_OPENAI_BASE_URL,
        agentModel: pick(ai.agentModel, "gemini", DEFAULT_GEMINI_AGENT_MODEL),
        cheapModel: pick(ai.cheapModel, "gemini", DEFAULT_GEMINI_CHEAP_MODEL),
        effort: ai.effort,
      }),
      error: null,
    };
  }
  return { llm: new FakeProvider(), error: null };
}

/** Nombre del secreto de Vault que necesita cada proveedor. */
export const keySecretFor = (provider: string): "anthropic_api_key" | "openai_api_key" | "gemini_api_key" | null =>
  provider === "anthropic"
    ? "anthropic_api_key"
    : provider === "openai"
      ? "openai_api_key"
      : provider === "gemini"
        ? "gemini_api_key"
        : null;
