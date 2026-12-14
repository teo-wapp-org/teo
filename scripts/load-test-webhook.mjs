#!/usr/bin/env node
/**
 * Prueba de carga e idempotencia para `whatsapp-webhook` (#58).
 *
 * Envía N mensajes firmados (HMAC SHA-256) distribuidos entre M conversaciones simuladas,
 * incluye ráfagas de `wamid` duplicados para validar idempotencia y reporta p50/p95/max.
 *
 * Uso:
 *   WA_WEBHOOK_URL=https://<ref>.supabase.co/functions/v1/whatsapp-webhook \
 *   WA_APP_SECRET=<meta_app_secret> \
 *   WA_PHONE_ID=<phone_number_id_qa> \
 *   node scripts/load-test-webhook.mjs --messages 30 --conversations 10 --concurrency 5 --duplicates 5
 *
 * Modo sin red (valida firma y planificación):
 *   node scripts/load-test-webhook.mjs --dry-run
 */
import crypto from "node:crypto";

function arg(name, fallback) {
  const idx = process.argv.indexOf(`--${name}`);
  if (idx === -1) return fallback;
  return process.argv[idx + 1] ?? fallback;
}

const dryRun = process.argv.includes("--dry-run");
const totalMessages = Number(arg("messages", "20"));
const conversations = Number(arg("conversations", "5"));
const concurrency = Math.max(1, Number(arg("concurrency", "5")));
const duplicateCount = Number(arg("duplicates", "4"));

const url = process.env.WA_WEBHOOK_URL || "https://example.supabase.co/functions/v1/whatsapp-webhook";
const secret = process.env.WA_APP_SECRET || (dryRun ? "dry-run-secret" : "");
const phoneId = process.env.WA_PHONE_ID || (dryRun ? "100000000000001" : "");

if (!dryRun && (!process.env.WA_WEBHOOK_URL || !secret || !phoneId)) {
  console.error("Faltan variables: WA_WEBHOOK_URL, WA_APP_SECRET y WA_PHONE_ID (o usa --dry-run).");
  process.exit(1);
}

function buildPayload(wamid, fromPhone, text) {
  return JSON.stringify({
    object: "whatsapp_business_account",
    entry: [
      {
        id: "WABA_QA_LOAD",
        changes: [
          {
            field: "messages",
            value: {
              messaging_product: "whatsapp",
              metadata: { display_phone_number: "+593990000000", phone_number_id: phoneId },
              contacts: [{ profile: { name: `Cliente QA ${fromPhone.slice(-4)}` }, wa_id: fromPhone }],
              messages: [
                {
                  from: fromPhone,
                  id: wamid,
                  timestamp: String(Math.floor(Date.now() / 1000)),
                  type: "text",
                  text: { body: text },
                },
              ],
            },
          },
        ],
      },
    ],
  });
}

function sign(body) {
  return `sha256=${crypto.createHmac("sha256", secret).update(body).digest("hex")}`;
}

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[idx];
}

const runId = crypto.randomBytes(4).toString("hex");
const tasks = [];
for (let i = 0; i < totalMessages; i++) {
  const convIdx = i % conversations;
  const fromPhone = `59399${String(1000000 + convIdx).slice(-7)}`;
  const wamid = `wamid.QA_${runId}_${i}`;
  tasks.push({ wamid, fromPhone, text: `Prueba de carga #${i + 1}: ¿tienen disponibilidad hoy?`, duplicate: false });
}
for (let d = 0; d < Math.min(duplicateCount, tasks.length); d++) {
  tasks.push({ ...tasks[d], duplicate: true });
}

if (dryRun) {
  const sample = buildPayload(tasks[0].wamid, tasks[0].fromPhone, tasks[0].text);
  const sig = sign(sample);
  console.log(JSON.stringify({ mode: "dry-run", planned: tasks.length, unique: totalMessages, duplicates: tasks.length - totalMessages, concurrency, sampleSignaturePrefix: sig.slice(0, 18) }, null, 2));
  process.exit(0);
}

const latencies = [];
const statuses = {};
let errors = 0;
let cursor = 0;

async function worker() {
  while (cursor < tasks.length) {
    const t = tasks[cursor++];
    const body = buildPayload(t.wamid, t.fromPhone, t.text);
    const sig = sign(body);
    const t0 = performance.now();
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Hub-Signature-256": sig,
        },
        body,
        signal: AbortSignal.timeout(15_000),
      });
      const dt = Math.round(performance.now() - t0);
      latencies.push(dt);
      statuses[res.status] = (statuses[res.status] ?? 0) + 1;
      if (!res.ok) errors++;
    } catch {
      errors++;
      statuses.network_error = (statuses.network_error ?? 0) + 1;
    }
  }
}

const started = performance.now();
await Promise.all(Array.from({ length: concurrency }, () => worker()));
const elapsedMs = Math.round(performance.now() - started);
latencies.sort((a, b) => a - b);

console.log(
  JSON.stringify(
    {
      runId,
      totalRequests: tasks.length,
      uniqueWamids: totalMessages,
      duplicateWamids: tasks.length - totalMessages,
      conversations,
      concurrency,
      elapsedMs,
      statuses,
      errors,
      webhookLatencyMs: {
        p50: percentile(latencies, 50),
        p95: percentile(latencies, 95),
        max: latencies.at(-1) ?? 0,
      },
    },
    null,
    2,
  ),
);
process.exit(errors > 0 ? 1 : 0);
