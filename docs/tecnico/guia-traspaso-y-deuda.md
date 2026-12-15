# Guía de sesiones de traspaso y deuda técnica conocida (#94)

> Agenda estructurada en **3 sesiones de 60 minutos** (grabar cada sesión y guardar el enlace en el repositorio interno del equipo) + inventario transparente de deuda técnica actual.

---

## 1. Agenda de sesiones de traspaso

### Sesión 1 (60 min) — Arquitectura y flujo de un mensaje de WhatsApp de punta a punta
* **Objetivo:** entender cómo entra un mensaje real de Meta, cómo se procesa y cómo llega la respuesta al cliente y al panel.
* **Recorrido de código:**
  1. `supabase/functions/whatsapp-webhook/` y `_shared/whatsapp/signature.ts` + `parse.ts`: verificación HMAC, idempotencia por `wamid`, actualización de estados y encolado en `pgmq` (`20261121001000_cola_inbound.sql`).
  2. `supabase/migrations/20261121030000_agent_runner.sql` + `supabase/functions/agent-runner/`: `pg_cron` cada 10 s, debounce por conversación y lock para evitar carreras.
  3. `supabase/migrations/20261121040000_whatsapp.sql` + `supabase/functions/whatsapp-send/`: trigger saliente, verificación de ventana de 24 h, lectura de token por comercio en Vault y envío por Graph API.
  4. `web/src/components/operacion/` y `web/src/lib/supabase/use-realtime.ts`: actualización en vivo del Kanban y del chat del caso.
* **Demo en vivo:** simular un mensaje con `./scripts/wa-simulate` y seguirlo en logs hasta el tablero.

### Sesión 2 (60 min) — Agente IA (prompt, herramientas, proveedores y guardrails)
* **Objetivo:** saber cómo ajustar el comportamiento de Teo sin romper seguridad ni precisión de precios.
* **Recorrido de código:**
  1. `supabase/functions/_shared/agent/prompt.ts` y `context.ts`: prompt cacheable y carga de contexto del comercio (negocio, catálogo, tiendas, horarios, pagos).
  2. `supabase/functions/_shared/agent/tools.ts` y `cases.ts`: las 11 herramientas estrictas, validación de precios/totales en el backend y transiciones de la máquina de estados del caso.
  3. `supabase/functions/_shared/llm/`: abstracción `provider.ts`, `openai.ts`, `anthropic.ts` y `fake.ts`.
  4. `supabase/functions/agent/` y `web/src/app/app/[org]/simulador/`: simulador y respuestas sugeridas.
  5. Tests unitarios: `./scripts/test-functions` (`deno test`).

### Sesión 3 (60 min) — Panel `/admin`, configuración de plataforma, RLS y CI/CD
* **Objetivo:** operar la plataforma en producción y mantener las reglas de seguridad.
* **Recorrido de código:**
  1. `supabase/migrations/20261121060000_config_plataforma.sql` y `20261203000000_openai_proveedor.sql`: `platform_settings` vs. `platform_secrets` en Vault y `public_platform_config()`.
  2. `web/src/app/admin/` y `supabase/functions/admin-ops/`: gestión de comercios, planes, roles (`superadmin` vs. `soporte`), pruebas de conexión y auditoría.
  3. `supabase/tests/rls_*.sql` y `./scripts/test-db`: cómo se garantiza aislamiento total entre comercios.
  4. `.github/workflows/ci.yml`, `web/e2e/` y `docs/tecnico/despliegue-migraciones-rollback.md`.

---

## 2. Lista de deuda técnica conocida (diciembre 2026)

| Área | Deuda conocida | Issue relacionado | Impacto / Cuándo resolver |
|---|---|---|---|
| **Ambientes** | Hoy producción (`soyteo.app`) y desarrollo comparten el proyecto `teo-dev` en Supabase; faltan ambientes separados `dev` y `prod`. | `#46`, `#50` | Alto antes de escalar clientes pagos. |
| **Visión del agente** | El agente aún no lee imágenes de comprobantes de transferencia; solo las guarda para revisión manual. | `#20` | Fase 1 · Piloto. |
| **Observabilidad** | No hay Sentry ni alertas automáticas ante fallos de Edge Functions o caídas de `pg_cron`; falta pantalla de salud sobre `agent_runs` en `/admin`. | `#52`, `#53`, `#54` | Fase 1 · Piloto. |
| **Evals automatizados** | Los tests de Deno validan lógica y mocks, pero falta suite de 30+ conversaciones doradas contra LLM real en CI. | `#27`, `#28` | Fase 1 · Piloto. |
| **CI E2E** | El workflow `.github/workflows/ci.yml` solo corre Playwright si los secretos de Supabase están cargados en GitHub Actions; falta proteger `main`. | `#47` | Fase 0 · Antes del piloto. |
| **Cobros y cupos** | Los planes y límites existen en BD, pero falta integrar la pasarela de pago, facturación SRI y alertas/bloqueo suave a modo copiloto por cupo mensual. | `#31`–`#35` | Fase 1 · Piloto. |
| **LOPDP self-service** | Faltan botones en el panel para exportar y anonimizar/eliminar los datos de un contacto final en un clic. | `#40` | Fase 1 · Piloto. |
| **Notificaciones** | Hay badge de atención en el sidebar, pero faltan notificaciones push web / correo al operador cuando un caso requiere atención. | `#39` | Fase 1 · Piloto. |
| **Pruebas móviles** | Validar teclado virtual de iOS Safari y Android Chrome en el chat del caso y formularios largos. | `#30` | Fase 1 · Piloto. |
| **Scripts WA en Linux** | `scripts/wa-simulate` aún lee secretos con `security` (macOS); conviene homologarlo al esquema `~/.config/teo/` igual que `supa` y `vc`. | — | Bajo (solo uso local en Linux). |
