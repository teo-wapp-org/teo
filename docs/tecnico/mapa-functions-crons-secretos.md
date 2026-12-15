# Mapa de Edge Functions, Crons y Secretos (#93)

> Referencia rápida de los componentes de backend en Supabase (`teo-dev` / producción). **Aquí solo figuran nombres y propósitos, nunca valores reales.**

---

## 1. Edge Functions (`supabase/functions/`)

| Función | JWT Supabase | Invocada por | Propósito |
|---|---|---|---|
| `whatsapp-webhook` | No (`verify_jwt: false`, valida firma HMAC `X-Hub-Signature-256`) | Meta WhatsApp Cloud API | Verifica reto GET de Meta, ingesta idempotente por `wamid`, actualiza statuses y encola en `pgmq`. |
| `agent-runner` | No (`verify_jwt: false`, valida `TEO_CRON_SECRET`) | `pg_cron` (`teo-agent-runner`) | Consume la cola `pgmq` con debounce/lock, ejecuta el agente IA (`_shared/agent`) y guarda respuesta/cambios de caso. |
| `whatsapp-send` | No (`verify_jwt: false`, valida `WHATSAPP_SEND_SECRET`) | Trigger SQL / `pg_cron` (`whatsapp-send-sweep`) | Envía mensajes salientes por Graph API respetando la ventana de 24 h usando el token del comercio en Vault. |
| `agent` | Sí (`verify_jwt: true`) | Panel web (`/simulador`, `/casos`) | Ejecuta turnos en el **Simulador** y genera **respuestas sugeridas** para operadores. |
| `admin-ops` | Sí (`verify_jwt: true`, solo `superadmin`) | Panel `/admin/configuracion` | Pruebas de conexión (Anthropic, OpenAI, Gemini, Google Places, Meta, Resend) y actualización de Auth/SMTP vía Management API. |
| `places` | Sí (`verify_jwt: true`) | Panel comercio (`/tiendas/nueva`) | Proxy autenticado hacia Google Places para buscar e importar datos de tiendas. |
| `whatsapp-connect` | Sí (`verify_jwt: true`) | Panel comercio (`/configuracion/whatsapp`) | Intercambia el código de Embedded Signup de Meta por token y registra la cuenta WhatsApp en Vault. |
| `team-invite` | Sí (`verify_jwt: true`) | Panel comercio (`/configuracion/equipo`) | Envía correos de invitación al equipo mediante Resend con enlaces a `SITE_URL/invitacion/[token]`. |

### Código compartido (`supabase/functions/_shared/`)
* `agent/` — Prompt cacheable, 11 herramientas con validación de precios/stock en backend, `runAgentTurn`, sugerencias y horarios.
* `llm/` — Proveedores intercambiables: `anthropic.ts`, `openai.ts`, `fake.ts` (pruebas) y selector `provider.ts`.
* `whatsapp/` — Cliente Graph API, verificación HMAC, parser de webhooks, envío y fixtures.
* `email/` — Plantillas HTML en español para Auth e invitaciones.

---

## 2. Trabajos programados (`pg_cron` en Postgres)

| Job `pg_cron` | Frecuencia | Función SQL | Propósito |
|---|---|---|---|
| `teo-agent-runner` | Cada `10 seconds` | `public.invoke_agent_runner()` | Llama por `pg_net` a `agent-runner` para procesar mensajes encolados en `pgmq`. |
| `whatsapp-send-sweep` | Cada `1 minute` (`* * * * *`) | `public.whatsapp_send_sweep()` | Reintenta o barre mensajes salientes pendientes hacia `whatsapp-send`. |
| `teo-expire-payments` | Cada `15 minutes` (`*/15 * * * *`) | `public.expire_stale_payments()` | Vence automáticamente casos en `esperando_pago` sin comprobante tras el plazo configurado. |

---

## 3. Mapa de secretos (solo nombres)

### A. Secretos de plataforma en Vault (gestionados desde `/admin/configuracion`)
Guardados en `vault.secrets` con prefijo `platform:<nombre>`; `public.platform_secrets` solo guarda metadatos (`last4`, quién, cuándo).

| Nombre | Uso |
|---|---|
| `anthropic_api_key` | API key de Anthropic (Claude) si el proveedor IA es `anthropic`. |
| `openai_api_key` | API key de OpenAI (`gpt-6.1-terra` / `gpt-6-luna`) si el proveedor IA es `openai`. |
| `gemini_api_key` | API key de Google Gemini (`gemini-2.5-flash` / `gemini-2.5-flash-lite`) si el proveedor IA es `gemini`. |
| `google_places_api_key` | API key de Google Places usada por `places`. |
| `meta_app_secret` | App Secret de Meta para validar firmas HMAC en `whatsapp-webhook` y Embedded Signup. |
| `whatsapp_verify_token` | Token de verificación GET del webhook de Meta. |
| `resend_api_key` | API key de Resend para invitaciones (`team-invite`) y SMTP de Auth. |
| `supabase_management_token` | Token `sbp_...` usado por `admin-ops` para actualizar plantillas y SMTP en Supabase Auth. |

### B. Secretos por comercio en Vault
* `wa_token_<whatsapp_account_id>` — Token de WhatsApp Cloud API de cada comercio (creado/eliminado por RPCs de `20261121040000_whatsapp.sql`).

### C. Secretos internos de infraestructura (Vault + Edge Functions env)
| Vault (`vault.secrets`) | Edge Functions (`supabase secrets`) | Uso |
|---|---|---|
| `teo_agent_runner_url` | — | URL interna de la Edge Function `agent-runner`. |
| `teo_cron_secret` | `TEO_CRON_SECRET` | Secreto compartido entre `pg_cron` y `agent-runner`. |
| `whatsapp_send_url` | — | URL interna de la Edge Function `whatsapp-send`. |
| `whatsapp_send_secret` | `WHATSAPP_SEND_SECRET` | Secreto compartido entre triggers/`pg_cron` y `whatsapp-send`. |
| — | `SITE_URL` | URL pública (`https://soyteo.app`) usada por `team-invite`. |
| — | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Inyectados automáticamente por Supabase Edge Runtime. |

### D. Variables de entorno en Vercel (`web/`)
| Variable | Sensible | Entornos | Uso |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | No | Dev, Preview, Prod | URL del proyecto Supabase. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | No | Dev, Preview, Prod | Clave pública (todo pasa por RLS). |
| `NEXT_PUBLIC_SITE_URL` | No | Prod (`https://soyteo.app`) | URL canónica, SEO, sitemap y callbacks. |
| `NEXT_PUBLIC_ANALYTICS_DOMAIN` *(opcional)* | No | Prod | Dominio para analítica (solo carga tras consentimiento). |
| `SUPABASE_SERVICE_ROLE_KEY` | **Sí** | Solo CI/E2E (nunca en runtime de Next) | Creación/limpieza de usuarios QA en Playwright. |

### E. Tokens locales de CLI (nunca en el repo)
* macOS Llavero / Linux `~/.config/teo/` (permisos `600`):
  * `teo-supabase-access-token` (`./scripts/supa-set-token`)
  * `teo-vercel-token` (`./scripts/vc-set-token`)
  * `teo-wa-app-secret` / `teo-wa-verify-token` (para `./scripts/wa-simulate`)
