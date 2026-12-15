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

## 4. Resultados registrados (línea base 2026-12-15)

| Prueba | Objetivo | Volumen / Concurrencia | Resultado HTTP | Latencia p50 | Latencia p95 | Máx. | Throughput | Estado |
|---|---|---|---:|---:|---:|---:|---:|---|
| Autoprueba local HMAC + idempotencia | `scripts/load-test-webhook.mjs --self-test` | 40 req / 10 conc (25 % dup) | 40/40 `200` (10 dup filtrados) | 8 ms | 41 ms | 41 ms | 539.7 req/s | ✅ |
| Carga `/api/health` (Vercel Prod + DB ping) | `https://soyteo.app/api/health` | 60 req / 15 conc | 60/60 `200` (0 % err) | 99 ms | 997 ms | 1.132 ms | 39.8 req/s | ✅ |
| Carga `/api/health` (ráfaga alta) | `https://soyteo.app/api/health` | 100 req / 20 conc | 100/100 `200` (0 % err) | 101 ms | 1.008 ms | 1.062 ms | 67.4 req/s | ✅ |
| Defensa de borde `whatsapp-webhook` (firmas inválidas) | `teo-dev` Edge Function | 60 req / 15 conc | 60/60 `401` (0 `5xx`) | 114 ms | 1.498 ms | 1.506 ms | 32.2 req/s | ✅ |

**Observaciones:**
- El arranque en frío (*cold start*) + primera lectura de Vault en Edge Functions ronda `~1.5 s`, mientras que en caliente responde en `114 ms` sin saturación ni errores `5xx`.
- Pendiente para cerrar `#58` al 100 %: ejecutar el **Escenario B** (ráfaga firmada con el `WHATSAPP_APP_SECRET` real de Meta tras cargar la app de Meta en `/admin/configuracion/whatsapp`) y medir p95 extremo a extremo con `agent-runner` + proveedor IA real.
