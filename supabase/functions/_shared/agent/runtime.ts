// Ajustes del agente desde la configuración de la plataforma (_shared/config.ts): proveedor LLM y
// su API key (Vault), interruptor global, iteraciones y timeout. Se resuelve en cada turno
// (la config tiene caché de 30 s por isolate), así un cambio en /admin aplica sin redesplegar.
import type { SupabaseClient } from "@supabase/supabase-js";
import { getPlatformSecret, loadPlatformConfig, type RpcClient } from "../config.ts";
import { FakeProvider } from "../llm/fake.ts";
import { createProvider, keySecretFor } from "../llm/provider.ts";
import { transcribeAudioBytes } from "./audio.ts";
import type { AgentDeps, AgentRuntime } from "./types.ts";

/** Aplica `deps.runtime()` (si existe) y devuelve dependencias ya resueltas (sin `runtime`). */
export async function resolveAgentDeps(deps: AgentDeps): Promise<AgentDeps> {
  if (!deps.runtime) return deps;
  const { runtime, ...rest } = deps;
  return { ...rest, ...(await runtime()) };
}

export function platformRuntime(db: RpcClient): () => Promise<AgentRuntime> {
  return async () => {
    const cfg = await loadPlatformConfig(db);
    const secret = keySecretFor(cfg.ai.provider);
    const key = secret ? await getPlatformSecret(db, secret) : null;
    const { llm, error } = createProvider(cfg.ai, key);

    // #24: Para notas de voz, usar el proveedor activo si soporta audio (OpenAI/Gemini);
    // si es Anthropic, aprovechar la key de Gemini u OpenAI si está configurada en Vault.
    let audioProvider: "openai" | "gemini" | null =
      cfg.ai.provider === "openai" || cfg.ai.provider === "gemini" ? cfg.ai.provider : null;
    let audioKey: string | null = audioProvider ? key : null;
    if (cfg.ai.voiceTranscriptionEnabled && !audioKey && cfg.ai.provider !== "fake") {
      const geminiKey = await getPlatformSecret(db, "gemini_api_key");
      if (geminiKey) {
        audioProvider = "gemini";
        audioKey = geminiKey;
      } else {
        const openaiKey = await getPlatformSecret(db, "openai_api_key");
        if (openaiKey) {
          audioProvider = "openai";
          audioKey = openaiKey;
        }
      }
    }

    return {
      llm,
      configError: error,
      aiEnabled: cfg.ai.enabled,
      modelRouting: cfg.ai.routingEnabled,
      voiceTranscriptionEnabled: cfg.ai.voiceTranscriptionEnabled,
      transcribeAudio:
        audioProvider && audioKey
          ? (bytes, mime) =>
              transcribeAudioBytes({
                bytes,
                mime,
                provider: audioProvider!,
                apiKey: audioKey,
                geminiModel: audioProvider === "gemini" ? cfg.ai.cheapModel : undefined,
              })
          : undefined,
      maxToolIterations: cfg.ai.maxToolIterations,
      timeoutMs: cfg.ai.timeoutMs,
    };
  };
}

/** Dependencias de producción del agente: service role + configuración de la plataforma por turno. */
export function platformAgentDeps(db: SupabaseClient, log: AgentDeps["log"]): AgentDeps {
  return {
    db,
    llm: new FakeProvider(), // se reemplaza en cada turno por el proveedor configurado
    runtime: platformRuntime(db),
    now: () => new Date(),
    log,
  };
}
