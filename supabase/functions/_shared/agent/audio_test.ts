import { assertEquals } from "jsr:@std/assert@1";
import { MAX_AUDIO_BYTES, transcribeAudioBytes } from "./audio.ts";

Deno.test("audio: transcribe con OpenAI (gpt-4o-mini-transcribe)", async () => {
  let calledUrl = "";
  const fetchMock = ((url: string) => {
    calledUrl = String(url);
    return Promise.resolve(Response.json({ text: "Hola, quiero dos hamburguesas para hoy" }));
  }) as typeof fetch;

  const res = await transcribeAudioBytes({
    bytes: new Uint8Array([1, 2, 3, 4]),
    mime: "audio/ogg; codecs=opus",
    provider: "openai",
    apiKey: "sk-proj-test",
    fetch: fetchMock,
  });
  assertEquals(calledUrl, "https://api.openai.com/v1/audio/transcriptions");
  assertEquals(res, { ok: true, text: "Hola, quiero dos hamburguesas para hoy", provider: "openai" });
});

Deno.test("audio: transcribe con Google Gemini usando inline_data base64", async () => {
  let bodyStr = "";
  const fetchMock = ((_url: string, init?: RequestInit) => {
    bodyStr = String(init?.body ?? "");
    return Promise.resolve(
      Response.json({
        candidates: [{ content: { parts: [{ text: "Cuánto cuesta el envío a Chacao?" }] } }],
      }),
    );
  }) as typeof fetch;

  const res = await transcribeAudioBytes({
    bytes: new Uint8Array([72, 105]),
    mime: "audio/ogg",
    provider: "gemini",
    apiKey: "AIza-test",
    fetch: fetchMock,
  });
  assertEquals(res, { ok: true, text: "Cuánto cuesta el envío a Chacao?", provider: "gemini" });
  assertEquals(bodyStr.includes("inline_data"), true);
});

Deno.test("audio: rechaza archivos vacíos, muy grandes o sin key sin lanzar excepción", async () => {
  assertEquals(
    await transcribeAudioBytes({ bytes: new Uint8Array(), mime: "audio/ogg", provider: "openai", apiKey: "k" }),
    { ok: false, reason: "empty_audio" },
  );
  assertEquals(
    await transcribeAudioBytes({
      bytes: new Uint8Array(MAX_AUDIO_BYTES + 1),
      mime: "audio/ogg",
      provider: "openai",
      apiKey: "k",
    }),
    { ok: false, reason: "audio_too_large" },
  );
  assertEquals(
    await transcribeAudioBytes({ bytes: new Uint8Array([1]), mime: "audio/ogg", provider: "openai", apiKey: null }),
    { ok: false, reason: "api_key_missing" },
  );
});
