# Observabilidad, Sentry y Alertas Operativas (#52, #53)

> Guía práctica para activar Sentry (front + Edge Functions) y monitoreo/alertas con esfuerzo mínimo antes del piloto.

---

## 1. Sentry en Next.js y Edge Functions (`#52`)

### Edge Functions (ya preparado en `supabase/functions/_shared/sentry.ts`)
1. Crea la organización de Teo en https://sentry.io y un proyecto **Deno / Node** (`teo-backend`).
2. Carga el DSN como secreto de Supabase Edge Runtime:
   ```bash
   ./scripts/supa secrets set SENTRY_DSN="https://<key>@o<org>.ingest.sentry.io/<proj>" SENTRY_ENVIRONMENT="production"
   ```
3. El helper `captureEdgeError(err, { fn, org_id, case_id, run_id })` ya filtra automáticamente correos, teléfonos de Ecuador (`+5939...` / `09...`) y tokens (`EAA...`, `sk-...`, `sbp_...`, `re_...`) antes de enviar a Sentry.

### Frontend Next.js (`web/`)
1. Crea un proyecto **Next.js** (`teo-web`) en la misma organización de Sentry.
2. Ejecuta el asistente oficial en `web/`:
   ```bash
   cd web && npx @sentry/wizard@latest -i nextjs
   ```
3. Activa `sendDefaultPii: false` y añade `beforeSend` para limpiar correos/teléfonos y adjuntar `org_id` como etiqueta.
4. Carga `NEXT_PUBLIC_SENTRY_DSN` y `SENTRY_AUTH_TOKEN` en Vercel (`Production`).

---

## 2. Monitoreo de disponibilidad y alertas operativas (`#53`)

### A. Disponibilidad (UptimeRobot Free o BetterStack Free — 5 min)
Configura 2 monitores HTTP cada **5 minutos** con alerta por correo y WhatsApp/Telegram al equipo:
1. **Sitio web:** `GET https://soyteo.app/api/health` → espera HTTP `200` y texto `"ok":true`.
2. **Webhook de WhatsApp:** `GET https://mczghfseqbccbkwepzrs.supabase.co/functions/v1/whatsapp-webhook` → espera respuesta activa (HTTP `403` sin token de verificación demuestra que la Edge Function está viva; alerta si da `5xx` o timeout).

### B. Consultas SQL de alerta (ejecutables en chequeo horario o en `/admin/salud`)

| Alerta | Umbral crítico | Consulta SQL de verificación |
|---|---|---|
| **Backlog cola `pgmq`** | > 20 mensajes o mensaje > 2 min en cola | `select count(*), min(enqueued_at) from pgmq.q_inbound;` |
| **Tasa de errores del agente** | > 5 % en la última hora | `select count(*) filter (where error is not null) as errs, count(*) as total from public.agent_runs where created_at > now() - interval '1 hour';` |
| **Fallos de envío Meta (WhatsApp)** | ≥ 3 mensajes `failed` en 15 min | `select count(*) from public.messages where direction = 'out' and status = 'failed' and created_at > now() - interval '15 minutes';` |
| **Gasto diario de IA anormal** | > $15 USD/día (ajustar según clientes activos) | Revisar `/admin/salud?days=7` y configurar **Hard/Soft Usage Limit** directamente en OpenAI / Anthropic Billing. |

### C. Panel interno ya disponible (`/admin/salud`)
* Muestra latencia `p50`/`p95`, tasa de errores, escalamientos, prompt cache hit y costo estimado USD **por día y por comercio** (`#54` y `#21`), con umbrales visibles (`Saludable`, `Atención`, `Crítico`).
