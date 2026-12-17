// Transcripción automática de notas de voz de WhatsApp (#24, D-07).
// Soporta OpenAI (gpt-4o-mini-transcribe / whisper-1) y Google Gemini (audio inline base64).
// Si el proveedor principal es Anthropic, puede usar la key de Gemini u OpenAI si está en Vault.
import type { LlmProviderName } from "../config.ts";
import type { HistoryMessage } from "./prompt.ts";
import type { AgentDeps } from "./types.ts";

export const MAX_AUDIO_BYTES = 12 * 1024 * 1024; // 12 MB
export const DEFAULT_OPENAI_TRANSCRIBE_MODEL = "gpt-4o-mini-transcribe";
export const DEFAULT_GEMINI_TRANSCRIBE_MODEL = "gemini-2.5-flash";

export type TranscribeResult =
  | { ok: true; text: string; provider: "openai" | "gemini" }
  | { ok: false; reason: string };

export type TranscribeInput = {
  bytes: Uint8Array;
  mime: string;
  provider: LlmProviderName;
  apiKey: string | null;
  geminiModel?: string;
  fetch?: typeof fetch;
};

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function cleanMime(mime: string | null | undefined): string {
  const base = (mime ?? "audio/ogg").split(";")[0].trim().toLowerCase();
  return base || "audio/ogg";
}

function extForAudioMime(mime: string): string {
  if (mime.includes("ogg")) return "ogg";
  if (mime.includes("mpeg") || mime.includes("mp3")) return "mp3";
  if (mime.includes("mp4") || mime.includes("m4a")) return "m4a";
  if (mime.includes("wav")) return "wav";
  if (mime.includes("webm")) return "webm";
  if (mime.includes("amr")) return "amr";
  return "ogg";
}

async function transcribeWithOpenAI(
  bytes: Uint8Array,
  mime: string,
  apiKey: string,
  f: typeof fetch,
): Promise<TranscribeResult> {
  const ext = extForAudioMime(mime);
  const tryModel = async (model: string) => {
    const form = new FormData();
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    form.append("file", new Blob([copy.buffer], { type: mime }), `voice.${ext}`);
    form.append("model", model);
    form.append("language", "es");
    form.append("response_format", "json");
    const res = await f("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
      signal: AbortSignal.timeout(15_000),
    });
    const json = (await res.json().catch(() => ({}))) as { text?: string; error?: { message?: string } };
    if (!res.ok) return { ok: false as const, status: res.status, reason: json.error?.message ?? `HTTP ${res.status}` };
    const text = (json.text ?? "").trim();
    if (!text) return { ok: false as const, status: 200, reason: "empty_transcript" };
    return { ok: true as const, text, provider: "openai" as const };
  };

  try {
    const first = await tryModel(DEFAULT_OPENAI_TRANSCRIBE_MODEL);
    if (first.ok) return { ok: true, text: first.text, provider: "openai" };
    // Si la cuenta no tiene habilitado gpt-4o-mini-transcribe, reintentar con whisper-1
    if (first.status === 400 || first.status === 404) {
      const second = await tryModel("whisper-1");
      if (second.ok) return { ok: true, text: second.text, provider: "openai" };
      return { ok: false, reason: second.reason };
    }
    return { ok: false, reason: first.reason };
  } catch (e) {
    return { ok: false, reason: e instanceof Error ? e.message : String(e) };
  }
}

async function transcribeWithGemini(
  bytes: Uint8Array,
  mime: string,
  apiKey: string,
  model: string,
  f: typeof fetch,
): Promise<TranscribeResult> {
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await f(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              {
                text: "Transcribe exactamente lo que dice esta nota de voz en español. Devuelve solo el texto transcrito, sin encabezados ni explicaciones. Si no hay voz comprensible, responde vacío.",
              },
              {
                inline_data: {
                  mime_type: mime,
                  data: toBase64(bytes),
                },
              },
            ],
          },
        ],
        generationConfig: { temperature: 0, maxOutputTokens: 600 },
      }),
      signal: AbortSignal.timeout(15_000),
    });
    const json = (await res.json().catch(() => ({}))) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      error?: { message?: string };
    };
    if (!res.ok) return { ok: false, reason: json.error?.message ?? `HTTP ${res.status}` };
    const text = (json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join(" ") ?? "").trim();
    if (!text) return { ok: false, reason: "empty_transcript" };
    return { ok: true, text, provider: "gemini" };
  } catch (e) {
    return { ok: false, reason: e instanceof Error ? e.message : String(e) };
  }
}

export async function transcribeAudioBytes(input: TranscribeInput): Promise<TranscribeResult> {
  if (!input.bytes.byteLength) return { ok: false, reason: "empty_audio" };
  if (input.bytes.byteLength > MAX_AUDIO_BYTES) return { ok: false, reason: "audio_too_large" };
  if (!input.apiKey) return { ok: false, reason: "api_key_missing" };
  const f = input.fetch ?? fetch;
  const mime = cleanMime(input.mime);

  if (input.provider === "openai") return await transcribeWithOpenAI(input.bytes, mime, input.apiKey, f);
  if (input.provider === "gemini") {
    return await transcribeWithGemini(input.bytes, mime, input.apiKey, input.geminiModel || DEFAULT_GEMINI_TRANSCRIBE_MODEL, f);
  }
  return { ok: false, reason: `unsupported_provider:${input.provider}` };
}

/**
 * Transcribe notas de voz entrantes pendientes (sin body todavía) en el historial reciente.
 * Guarda la transcripción en `messages.body` para que quede visible en el chat y en turnos futuros.
 */
export async function transcribePendingAudios(
  deps: AgentDeps,
  orgId: string,
  rows: Array<HistoryMessage & { id: string; media_mime?: string | null }>,
): Promise<number> {
  if (deps.voiceTranscriptionEnabled === false || !deps.transcribeAudio) return 0;
  const log = deps.log ?? (() => {});
  // Transcribir como máximo las 3 notas de voz más recientes sin texto por turno (control de latencia y costo).
  const pending = rows
    .filter((r) => r.direction === "in" && r.type === "audio" && r.media_path && !(r.body && r.body.trim()))
    .slice(-3);
  if (!pending.length) return 0;

  let count = 0;
  for (const row of pending) {
    try {
      const storage = deps.db.storage?.from("media");
      if (!storage) continue;
      const { data: blob, error } = await storage.download(row.media_path!);
      if (error || !blob) {
        log("audio_download_failed", { message_id: row.id, error: error?.message ?? "no_blob" });
        continue;
      }
      const bytes = new Uint8Array(await blob.arrayBuffer());
      const res = await deps.transcribeAudio(bytes, row.media_mime || "audio/ogg");
      if (!res.ok) {
        log("audio_transcribe_skipped", { message_id: row.id, reason: res.reason });
        continue;
      }
      const transcript = res.text.slice(0, 2000);
      row.body = transcript;
      await deps.db.from("messages").update({ body: transcript }).eq("org_id", orgId).eq("id", row.id);
      log("audio_transcribed", { message_id: row.id, provider: res.provider, chars: transcript.length });
      count++;
    } catch (e) {
      log("audio_transcribe_error", { message_id: row.id, error: String(e).slice(0, 200) });
    }
  }
  return count;
}
