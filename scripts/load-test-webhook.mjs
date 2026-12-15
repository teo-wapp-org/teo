#!/usr/bin/env node
/**
 * Suite reproducible de pruebas de carga para el webhook de WhatsApp y /api/health (#58).
 * Cero dependencias externas (solo módulos estándar de Node 20+).
 *
 * Uso:
 *   node scripts/load-test-webhook.mjs --self-test
 *   node scripts/load-test-webhook.mjs --url https://<ref>.supabase.co/functions/v1/whatsapp-webhook \
 *     --secret <WHATSAPP_APP_SECRET> --phone-id 000000000000 --total 100 --concurrency 15 --duplicates 20
 *   node scripts/load-test-webhook.mjs --mode health --url https://soyteo.app/api/health --total 60 --concurrency 10
 */
import crypto from "node:crypto";
import http from "node:http";
import { performance } from "node:perf_hooks";

function parseArgs(argv) {
  const opts = {
    mode: "webhook",
    url: process.env.WA_WEBHOOK_URL || "",
    secret: process.env.WA_APP_SECRET || "",
    phoneId: "000000000000",
    total: 50,
    concurrency: 10,
    duplicates: 15,
    maxP95Ms: 1500,
    maxErrorPct: 1,
    selfTest: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    if (a === "--self-test") opts.selfTest = true;
    else if (a === "--mode") opts.mode = next();
    else if (a === "--url") opts.url = next();
    else if (a === "--secret") opts.secret = next();
    else if (a === "--phone-id") opts.phoneId = next();
    else if (a === "--total") opts.total = Math.max(1, Number(next()));
    else if (a === "--concurrency") opts.concurrency = Math.max(1, Number(next()));
    else if (a === "--duplicates") opts.duplicates = Math.min(90, Math.max(0, Number(next())));
    else if (a === "--max-p95-ms") opts.maxP95Ms = Math.max(100, Number(next()));
    else if (a === "--max-error-pct") opts.maxErrorPct = Math.max(0, Number(next()));
  }
  return opts;
}

export function signPayload(rawBody, secret) {
  const digest = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  return `sha256=${digest}`;
}

export function buildWebhookPayload({ phoneId, wamid, waId, text }) {
  return JSON.stringify({
    object: "whatsapp_business_account",
    entry: [
      {
        id: "WABA_LOAD_TEST",
        changes: [
          {
            field: "messages",
            value: {
              messaging_product: "whatsapp",
              metadata: {
                display_phone_number: "+58 412 000 0000",
                phone_number_id: phoneId,
              },
              contacts: [{ profile: { name: "Cliente Carga" }, wa_id: waId }],
              messages: [
                {
                  from: waId,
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

export function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[idx];
}

async function runLoad(opts) {
  const runId = crypto.randomBytes(4).toString("hex");
  const tasks = [];
  const dupCount = Math.floor((opts.total * opts.duplicates) / 100);
  const uniqueCount = Math.max(1, opts.total - dupCount);
  const wamids = Array.from({ length: uniqueCount }, (_, i) => `wamid.load.${runId}.${i}`);

  for (let i = 0; i < opts.total; i++) {
    const wamid = i < uniqueCount ? wamids[i] : wamids[i % uniqueCount];
    const waId = `58414${String(1000000 + (i % 20)).slice(-7)}`;
    tasks.push({ i, wamid, waId, isDup: i >= uniqueCount });
  }

  const latencies = [];
  const statusCounts = new Map();
  let networkErrors = 0;
  let cursor = 0;
  const tStart = performance.now();

  async function worker() {
    while (true) {
      const idx = cursor++;
      if (idx >= tasks.length) return;
      const t = tasks[idx];
      const t0 = performance.now();
      try {
        let res;
        if (opts.mode === "health") {
          res = await fetch(opts.url, { method: "GET", signal: AbortSignal.timeout(10_000) });
        } else {
          const body = buildWebhookPayload({
            phoneId: opts.phoneId,
            wamid: t.wamid,
            waId: t.waId,
            text: `Prueba de carga #${t.i + 1}: Hola, precio del producto?`,
          });
          const sig = signPayload(body, opts.secret);
          res = await fetch(opts.url, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Hub-Signature-256": sig,
            },
            body,
            signal: AbortSignal.timeout(10_000),
          });
        }
        await res.arrayBuffer();
        const ms = performance.now() - t0;
        latencies.push(ms);
        statusCounts.set(res.status, (statusCounts.get(res.status) ?? 0) + 1);
      } catch {
        latencies.push(performance.now() - t0);
        networkErrors++;
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(opts.concurrency, tasks.length) }, () => worker()));
  const elapsedSec = Math.max(0.001, (performance.now() - tStart) / 1000);

  latencies.sort((a, b) => a - b);
  const okCount = statusCounts.get(200) ?? 0;
  const errCount = opts.total - okCount;
  const errPct = (errCount / opts.total) * 100;
  const p50 = Math.round(percentile(latencies, 50));
  const p95 = Math.round(percentile(latencies, 95));
  const p99 = Math.round(percentile(latencies, 99));
  const max = Math.round(latencies[latencies.length - 1] ?? 0);
  const rps = (opts.total / elapsedSec).toFixed(1);
  const pass = errPct <= opts.maxErrorPct && p95 <= opts.maxP95Ms;

  return {
    total: opts.total,
    concurrency: opts.concurrency,
    duplicates: dupCount,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    rps: Number(rps),
    okCount,
    errCount,
    networkErrors,
    errPct: Number(errPct.toFixed(2)),
    statusCounts: Object.fromEntries(statusCounts),
    p50,
    p95,
    p99,
    max,
    slo: { maxP95Ms: opts.maxP95Ms, maxErrorPct: opts.maxErrorPct, pass },
  };
}

async function runSelfTest() {
  const secret = "test-secret-load-suite";
  const seenWamids = new Set();
  let duplicatesSeen = 0;

  const server = http.createServer((req, res) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      const expected = signPayload(raw, secret);
      const got = req.headers["x-hub-signature-256"];
      if (got !== expected) {
        res.writeHead(401, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "invalid_signature" }));
        return;
      }
      const parsed = JSON.parse(raw);
      const wamid = parsed.entry?.[0]?.changes?.[0]?.value?.messages?.[0]?.id;
      if (seenWamids.has(wamid)) duplicatesSeen++;
      else seenWamids.add(wamid);
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: true }));
    });
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  const url = `http://127.0.0.1:${addr.port}/whatsapp-webhook`;
  try {
    const report = await runLoad({
      mode: "webhook",
      url,
      secret,
      phoneId: "1234567890",
      total: 40,
      concurrency: 10,
      duplicates: 25,
      maxP95Ms: 500,
      maxErrorPct: 0,
    });
    if (!report.slo.pass || duplicatesSeen !== 10 || seenWamids.size !== 30) {
      console.error("Self-test FAILED:", { report, duplicatesSeen, uniqueSeen: seenWamids.size });
      process.exitCode = 1;
    } else {
      console.log(
        `Self-test OK: ${report.okCount}/${report.total} (200), duplicados=${duplicatesSeen}, p50=${report.p50}ms, p95=${report.p95}ms, rps=${report.rps}`,
      );
    }
  } finally {
    server.close();
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.selfTest) return runSelfTest();

  if (!opts.url) {
    console.error("Falta --url (o variable WA_WEBHOOK_URL). Ejemplo: node scripts/load-test-webhook.mjs --self-test");
    process.exit(1);
  }
  if (opts.mode === "webhook" && !opts.secret) {
    console.error("Falta --secret (o variable WA_APP_SECRET) para firmar X-Hub-Signature-256.");
    process.exit(1);
  }

  const report = await runLoad(opts);
  console.log(JSON.stringify(report, null, 2));
  if (!report.slo.pass) {
    console.error("SLO NO CUMPLIDO:", report.slo);
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
