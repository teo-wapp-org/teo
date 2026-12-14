# Informe de revisión de seguridad pre-piloto — Teo (#57)

* **Fecha:** 2026-12-11
* **Alcance:** migraciones SQL y RLS (`supabase/migrations/`, `supabase/tests/`), Server Actions (`web/src/`), Edge Functions (`supabase/functions/`), manejo de secretos y guardrails contra prompt injection del agente IA.

---

## 1. Resumen ejecutivo

La arquitectura de seguridad base es **sólida**: no se encontraron vulnerabilidades **críticas ni altas**. Todas las tablas tienen RLS habilitado sin políticas `USING (true)`, `web/src/` nunca usa `service_role`, todos los secretos viven en Supabase Vault o variables de Edge Runtime, las Edge Functions públicas validan firma HMAC o secreto en tiempo constante, y las herramientas del agente aplican esquemas Zod estrictos e inyectan `org_id` únicamente desde el servidor.

Se identificaron **2 hallazgos medios** y **2 bajos** (3 de ellos ya corregidos en esta revisión).

---

## 2. Matriz de verificación por superficie

| Área | Estado | Evidencia |
|---|---|---|
| **RLS en Postgres (31 tablas)** | ✅ Aprobado | `ENABLE ROW LEVEL SECURITY` en el 100 % de las tablas (`fundaciones`, `dominio_core`, `agent_locks`, `platform_settings`, `platform_secrets`, `org_invitations`). Cero políticas `USING (true)` o `WITH CHECK (true)`. 7 suites SQL en `supabase/tests/rls_*.sql`. |
| **Aislamiento multi-comercio en Server Actions** | ✅ Aprobado | Todas las acciones de `/app/[org]` validan membresía/rol (`requireOrg`, `requireOrgEditor`, `requireCatalog`, `requireManager`), bloquean explícitamente la impersonación de solo lectura y filtran por `org_id`. Todas las de `/admin` exigen `requireSuperadmin` y registran en `admin_audit_log`. |
| **Cero `service_role` en frontend** | ✅ Aprobado | Búsqueda exhaustiva en `web/src/`: cero referencias a `service_role` / `SUPABASE_SERVICE_ROLE_KEY`. |
| **Edge Functions — Firmas y secretos** | ✅ Aprobado | `whatsapp-webhook` verifica `X-Hub-Signature-256` (HMAC SHA-256 + `timingSafeEqual`); `agent-runner` y `whatsapp-send` comparan secretos con `safeEqual`/`timingSafeEqual`; `admin-ops` valida JWT + `is_superadmin`; `whatsapp-connect` redacta tokens `EAA...` y `app_secret` en logs. |
| **Prompt injection y abuso de herramientas** | ✅ Aprobado | `orgId`/`caseId`/`contactId`/`conversationId` se inyectan en `ToolContext`; 11 herramientas usan Zod `.strict()`; `recalc_order` calcula precios en Postgres; `unknownAmounts()` bloquea montos inventados; `sanitizeReply()` remueve URLs no permitidas; `normalize()` elimina caracteres de control antes de filtros PostgREST. Cubierto con `supabase/functions/_shared/agent/security_test.ts`. |

---

## 3. Hallazgos y acciones tomadas

| ID | Severidad | Componente | Hallazgo | Estado |
|---|---|---|---|---|
| **SEC-01** | Media | `web/src/app/onboarding/actions.ts` | `createOrganization` delegaba la validación de sesión únicamente a la RPC en Postgres en lugar de validar explícitamente al inicio de la Server Action. | **Corregido:** se añadió `await requireUser()` antes de parsear el formulario. |
| **SEC-02** | Media | `supabase/functions/agent-runner/app.ts` | El worker procesaba los mensajes de cada lote en serie (`for ... await`), generando cola bajo picos de tráfico multi-comercio (> 15 s de latencia p95). | **Corregido:** concurrencia acotada (`DEFAULT_CONCURRENCY = 3`) con `Promise.allSettled` manteniendo `claim_conversation` exclusivo por conversación. |
| **SEC-03** | Baja | `web/src/app/(marketing)/page.tsx` | El bloque JSON-LD con `dangerouslySetInnerHTML` no escapaba `<` como `\u003c` (defensa en profundidad frente a cierre prematuro de `<script>`). | **Corregido:** `.replace(/</g, "\\u003c")`. |
| **SEC-04** | Baja | Edge Functions con JWT (`agent`, `places`, `team-invite`, `whatsapp-connect`) | `cors({ origin: "*" })` es amplio. Aunque el riesgo de CSRF es nulo porque exigen `Authorization: Bearer` (no cookies), conviene restringirlo al dominio `SITE_URL` (`https://soyteo.app`) al separar ambientes (`#50`). | **Documentado para Fase 2 (`#50`).** |

---

## 4. Recomendaciones antes de escalar
1. Ejecutar `./scripts/test-db` y `./scripts/test-functions` en cada cambio de BD o agente.
2. Activar Branch Protection en `main` y cargar los secretos E2E en GitHub Actions (`#47`).
3. Considerar un pentest externo ligero tras cerrar los cobros/suscripciones (`#33`) y antes del lanzamiento masivo.
