# Pruebas de carga del webhook y del agente (`#58`)

Guía operativa para validar estabilidad, idempotencia y latencia bajo ráfagas antes de abrir el piloto y antes de campañas de lanzamiento.

## 1. Objetivos de servicio (SLO)

| Componente | Métrica | Umbral objetivo |
|---|---|---|
| `whatsapp-webhook` (ACK a Meta) | Latencia p95 | `< 1.500 ms` (Meta reintenta si tarda > 5 s) |
| `whatsapp-webhook` | Tasa de error HTTP (≠ 200) | `< 1 %` |
| Idempotencia (`wamid`) | Mensajes duplicados en BD | `0` (25 % de ráfaga con `wamid` repetidos) |
| `agent-runner` (cola `pgmq`) | Latencia extremo a extremo | `p95 < 12 s` con proveedor real |
| `/api/health` | Latencia p95 | `< 500 ms` |

## 2. Script reproducible (`scripts/load-test-webhook.mjs`)

El script no requiere dependencias externas ni Deno (corre con Node 20+).

### Autoprueba local (sin tocar Supabase)
```bash
node scripts/load-test-webhook.mjs --self-test
```

### Escenario A — Ráfaga de ingreso y firma HMAC en `teo-dev` (sin disparar IA)
Usa un `phone_number_id` inexistente (`000000000000`) para medir la capacidad de la Edge Function, validación de firma y `waitUntil` sin ensuciar datos de prueba:
```bash
node scripts/load-test-webhook.mjs \
  --url https://mczghfseqbccbkwepzrs.supabase.co/functions/v1/whatsapp-webhook \
  --secret "$WHATSAPP_APP_SECRET" \
  --phone-id 000000000000 \
  --total 200 --concurrency 20 --duplicates 25
```

### Escenario B — Flujo completo webhook → `pgmq` → `agent-runner` (con proveedor `fake`)
1. En `/admin/configuracion`, verifica que el proveedor esté en **Modo de prueba (`fake`)** para no gastar cuota de LLM.
2. Ejecuta 50 mensajes concurrentes contra el `phone_number_id` del comercio de pruebas (`--duplicates 20`):
```bash
node scripts/load-test-webhook.mjs \
  --url https://mczghfseqbccbkwepzrs.supabase.co/functions/v1/whatsapp-webhook \
  --secret "$WHATSAPP_APP_SECRET" \
  --phone-id "<PHONE_NUMBER_ID_PRUEBA>" \
  --total 50 --concurrency 10 --duplicates 20
```
3. Verifica en SQL que no haya `wamid` duplicados ni mensajes atascados en `pgmq.q_inbound`:
```sql
select wamid, count(*) from public.messages where wamid like 'wamid.load.%' group by wamid having count(*) > 1;
select count(*) as pendientes_cola from pgmq.q_inbound;
select count(*) as corridas, round(avg(latency_ms)) as avg_ms, max(latency_ms) as max_ms,
       count(*) filter (where error is not null) as errores
from public.agent_runs where created_at > now() - interval '15 minutes';
```

### Escenario C — Carga sobre `/api/health` (Vercel)
```bash
node scripts/load-test-webhook.mjs --mode health --url https://soyteo.app/api/health --total 100 --concurrency 20 --max-p95-ms 800
```

## 3. Palancas de mitigación si aparece saturación
- **Subir `ai.debounce_seconds`** (de 4 s a 6–8 s) en `/admin/configuracion` para agrupar ráfagas de mensajes seguidos del mismo cliente en una sola llamada al LLM.
- **Activar `ai.routing_enabled`** (`#23`) para que consultas simples usen el modelo económico y reduzcan latencia y tokens.
- **Ajustar `ai.max_tool_iterations`** (p. ej. 6) y `ai.timeout_ms` (45 s) para evitar turnos colgados.
- **Upgrade a Supabase Pro** (`#46`) antes de superar ~50 comercios activos para ampliar conexiones de Pooler y límites de Edge Functions.
