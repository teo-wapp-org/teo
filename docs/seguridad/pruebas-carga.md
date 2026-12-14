# Pruebas de carga del webhook y del agente (#58)

> Objetivo: validar que un pico de mensajes entrantes no pierde mensajes, no genera respuestas duplicadas y mantiene la latencia p95 de primera respuesta por debajo de **15 segundos**.

---

## 1. Arquitectura de concurrencia actual (`agent-runner`)
* **Cola:** `pgmq` (`enqueue_inbound` / `read_inbound`), disparada por `pg_cron` (`teo-agent-runner`) cada **10 segundos**.
* **Concurrencia por invocación:** `DEFAULT_CONCURRENCY = 3` conversaciones en paralelo por lote (`supabase/functions/agent-runner/app.ts`), con `BUDGET_MS = 40_000` ms y `VT_SECONDS = 90` s.
* **Protección contra duplicados:**
  1. `whatsapp-webhook` aplica idempotencia estricta por `wamid` único.
  2. `agent-runner` reclama un lease exclusivo por conversación (`claim_conversation`) antes de invocar al LLM y lo libera en `finally`.
* **Capacidad estimada por worker:** con un tiempo medio de turno LLM de 3–5 s y concurrencia 3, un solo ciclo procesa ~18–25 conversaciones distintas por minuto; si una conversación recibe varios mensajes rápidos durante el debounce, se agrupan en un solo turno.

---

## 2. Cómo ejecutar la prueba de carga (contra un comercio QA)

### Validación sin red (`--dry-run`)
```bash
node scripts/load-test-webhook.mjs --dry-run
```

### Carga real contra el webhook (usar siempre un comercio QA con proveedor `fake` o cuota controlada)
```bash
WA_WEBHOOK_URL="https://mczghfseqbccbkwepzrs.supabase.co/functions/v1/whatsapp-webhook" \
WA_APP_SECRET="<meta_app_secret>" \
WA_PHONE_ID="<phone_number_id_de_comercio_qa>" \
node scripts/load-test-webhook.mjs --messages 30 --conversations 10 --concurrency 5 --duplicates 6
```

---

## 3. Verificación de idempotencia y latencia p95 en SQL
Tras esperar ~30 segundos a que `agent-runner` vacíe la cola, ejecuta estas consultas en Supabase SQL Editor (reemplazando `<runId>` por el que imprimió el script):

```sql
-- 1. Cero duplicados por wamid (debe devolver 0 filas)
select external_id, count(*)
from public.messages
where external_id like 'wamid.QA_<runId>_%'
group by external_id
having count(*) > 1;

-- 2. Latencia p50 y p95 de primera respuesta (meta p95 < 15 s)
with first_in as (
  select conversation_id, min(created_at) as in_at
  from public.messages
  where external_id like 'wamid.QA_<runId>_%' and direction = 'in'
  group by conversation_id
),
first_out as (
  select m.conversation_id, min(m.created_at) as out_at
  from public.messages m
  join first_in i on i.conversation_id = m.conversation_id
  where m.direction = 'out' and m.created_at >= i.in_at
  group by m.conversation_id
)
select
  count(*) as conversaciones_respondidas,
  round(percentile_cont(0.50) within group (order by extract(epoch from (o.out_at - i.in_at)))::numeric, 2) as p50_seg,
  round(percentile_cont(0.95) within group (order by extract(epoch from (o.out_at - i.in_at)))::numeric, 2) as p95_seg,
  round(max(extract(epoch from (o.out_at - i.in_at)))::numeric, 2) as max_seg
from first_in i
join first_out o on o.conversation_id = i.conversation_id;
```

## 4. Criterios de aprobación
* **Webhook:** `errors = 0`, 100 % HTTP `200`, `p95 < 1.500 ms`.
* **Idempotencia:** 0 mensajes duplicados pese al envío concurrente de `wamid` repetidos.
* **Agente:** `p95_seg < 15` s y 0 conversaciones perdidas. Si p95 supera 15 s bajo carga real con OpenAI/Anthropic, subir `DEFAULT_CONCURRENCY` de `3` a `5` en `supabase/functions/agent-runner/app.ts` y redesplegar `agent-runner`.
