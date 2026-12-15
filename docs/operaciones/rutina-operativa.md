# Rutina Operativa Diaria, Semanal y Mensual — Teo (`#77`, `#78`)

> Checklist práctico para quien opera la plataforma Teo día a día. Apoyado en los paneles vivos `/admin/metricas`, `/admin/salud` y los runbooks de `docs/operaciones/runbooks-incidentes.md`.

---

## 1. Rutina diaria (10 minutos · 09:00 Ecuador)

- [ ] **Estado general del servicio:** abrir `/api/health` y confirmar `status: "ok"`.
- [ ] **Alertas operativas (`/admin/metricas`):** revisar el bloque **Alertas operativas**:
  - Comercios con WhatsApp en `error` o `quality_rating` en `YELLOW` / `RED` → seguir Runbook #1 (`runbooks-incidentes.md`).
  - Suscripciones en `past_due` → verificar cobro o iniciar protocolo de aviso (`ciclo-vida-comercios.md`).
  - Pruebas (`trial`) que vencen en ≤ 3 días → enviar mensaje de seguimiento comercial.
- [ ] **Salud del agente IA (`/admin/salud?days=7`):**
  - Latencia `p95 < 15 s` y tasa de error `< 2 %`.
  - Revisar la tabla **Últimos errores del agente** (si hay 429/5xx repetidos, evaluar cambio temporal de proveedor en `/admin/configuracion` o pausa global).
  - Revisar la columna **`% del plan`**: si algún comercio supera el **20 %** (badge rojo), revisar si tiene bucles o mensajes excesivos.
- [ ] **Cola del agente (`pgmq`) y envíos salientes:** en Supabase → SQL Editor (si hubo picos de tráfico o errores), comprobar que no haya backlog acumulado en `pgmq.q_inbound` ni mensajes `failed` en masa en `messages`.
- [ ] **Soporte:** revisar el buzón de soporte y responder tickets críticos dentro del SLA (`docs/soporte/procedimientos-soporte.md`).

---

## 2. Rutina semanal (30 minutos · Lunes 10:00 Ecuador)

- [ ] **Métricas de negocio (`/admin/metricas?days=30`):**
  - Registrar MRR activo, altas de prueba, conversiones a pago, bajas (`churn`) y tasa de activación.
  - Revisar los 5 KPIs de producto `§16` (Conversión `> 25 %`, Llegada a pago `> 40 %`, Autonomía `> 60 %`, Primera respuesta `p95 < 15 s`, Confirmación de pago `< 2 h`).
- [ ] **Revisión de calidad de conversaciones:** muestrear 20 conversaciones reales según `docs/qa/revision-semanal-y-movil.md`; anotar hallazgos para prompts, evals (`evals/golden-conversations.json`) o FAQs de comercios piloto.
- [ ] **Tickets de soporte abiertos:** cerrar pendientes > 48 h y convertir dudas repetidas en artículos del Centro de Ayuda (`/ayuda`).
- [ ] **Sincronización comercial:** completar el reporte semanal del embudo (`docs/ventas/proceso-ventas-crm.md`) y verificar seguimientos de comercios en trial/piloto.

---

## 3. Rutina mensual (45 minutos · Día 1 de cada mes)

- [ ] **Conciliación financiera (costos vs ingresos):**
  - Comparar **MRR cobrado** contra las facturas reales de proveedores (Vercel, Supabase, OpenAI/Gemini/Anthropic, Google Places, Resend, Sentry, Meta).
  - Verificar que el **costo de IA promedio sea ≤ 20 % del MRR** y el margen bruto total sea saludable.
- [ ] **Auditoría de seguridad y accesos:** revisar `/admin/auditoria` y la lista de cuentas en `docs/seguridad/politica-accesos.md` (sin usuarios inactivos ni tokens sobrantes).
- [ ] **Renovaciones del mes:** consultar `docs/operaciones/proveedores-y-renovaciones.md` para confirmar que no venza ningún dominio, certificado, tarjeta o límite de gasto.
- [ ] **Respaldos y retención LOPDP:** verificar en Supabase que el job `teo-purge-expired-messages` y los backups automáticos hayan corrido sin errores.

---

## 4. Diccionario de fórmulas de `/admin/metricas` (`#78`)

Todas las métricas del tablero `/admin/metricas` se calculan automáticamente desde Postgres vía `web/src/lib/admin/business-metrics.ts`:

| Métrica | Fórmula exacta | Tabla(s) fuente | Meta `§16` |
|---|---|---|---|
| **MRR activo** | `Σ plan.price_usd_month` para suscripciones con `status = 'active'` | `subscriptions` + `plans` | Crecimiento mensual |
| **ARR estimado** | `MRR activo × 12` | Derivado | — |
| **Pipeline en prueba** | `Σ plan.price_usd_month` para `status = 'trial'` | `subscriptions` + `plans` | — |
| **Churn (período)** | `canceladas_en_período / (activas_pagas + canceladas_en_período)` | `subscriptions` | `< 5 %` mensual |
| **Activación** | `comercios con WhatsApp 'conectado' y ≥ 1 orden confirmada/pagada / total comercios` | `organizations`, `whatsapp_accounts`, `orders` | `≥ 80 %` en piloto |
| **Conversión** | `casos venta en ('confirmado','cerrado_ganado') / total casos 'venta'` | `cases` | `> 25 %` |
| **Llegada a pago** | `casos venta en ('esperando_pago','pago_por_confirmar','confirmado','cerrado_ganado') / total casos 'venta'` | `cases` | `> 40 %` |
| **Autonomía de Teo** | `casos cerrados sin assignee_id y sin tool 'escalar_a_humano' / total casos cerrados` | `cases` + `agent_runs` | `> 60 %` |
| **Primera respuesta (p95)** | Percentil 95 de `latency_ms` en `agent_runs` (`kind = 'reply'`) | `agent_runs` | `< 15 s` |
| **Confirmación de pago** | Promedio de `reviewed_at − created_at` en pagos `confirmado` | `payments` | `< 2 h` |
