# Checklist de Infraestructura y Cuentas de Producción — Teo (`#44`: `#45`–`#50`)

> Guía práctica para migrar de planes gratuitos a producción comercial, proteger `main`, rotar credenciales antiguas, configurar correos `@soyteo.app` sin romper Resend y separar `teo-dev` de `teo-prod`.

---

## 1. Vercel Pro (`#45`)
- [ ] En **Vercel Dashboard → Team Settings → Billing**, pasar el team a **Pro (\$20/asiento/mes)** usando la tarjeta corporativa (`#90`).
- [ ] Activar **Spend Management** con límite mensual inicial (ej. \$50/mes) y alertas al 70 % y 90 %.
- [ ] Confirmar en **Domains** que `soyteo.app` es primario, `www.soyteo.app` redirige `308` a `https://soyteo.app` y SSL está activo.
- [ ] Confirmar variables de producción en Vercel (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL=https://soyteo.app`).

---

## 2. Supabase Pro y respaldos (`#46`)
- [ ] En **Supabase Dashboard → Organization → Billing**, pasar a **Pro (\$25/mes)** y dejar **Spend Cap ON** inicialmente para evitar cobros inesperados.
- [ ] Verificar **Backups diarios automáticos** activos en Database → Backups (evaluar **PITR** cuando haya > 15 comercios pagos).
- [ ] **Prueba obligatoria de restauración (1 vez antes del piloto):**
  1. Restaurar un backup reciente a un proyecto temporal o branch.
  2. Verificar conteo de tablas (`organizations`, `cases`, `orders`, `messages`) y políticas RLS.
  3. Anotar fecha, duración y resultado aquí mismo, y borrar el proyecto temporal.

---

## 3. Secretos de CI y protección de `main` en GitHub (`#47`)

`.github/workflows/ci.yml` ya ejecuta `eslint`, `typecheck`, `vitest`, `next build`, tests de **Deno** (Edge Functions) y **Playwright E2E** (cuando existen secretos).

### Secretos a cargar en GitHub → `teo-wapp-org/teo` → Settings → Secrets and variables → Actions
| Secreto | Origen | Uso en CI |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase `teo-dev` | Build Next.js + Playwright E2E |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase `teo-dev` | Build Next.js + Playwright E2E |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase `teo-dev` *(NUNCA prod)* | Crear y limpiar usuarios QA en Playwright E2E |

### Regla de protección de rama `main` (Settings → Branches → Branch protection rules)
- [ ] Marcar **Require a pull request before merging** (1 aprobación cuando haya 2+ devs).
- [ ] Marcar **Require status checks to pass before merging** seleccionando los checks `web` y `edge-functions`.
- [ ] Marcar **Do not allow bypassing the above settings** para evitar pushes rotos directos a `main`.

---

## 4. Inventario y rotación de credenciales (`#48`)

> **Acción inmediata P0:** revocar el token antiguo de Supabase que termina en **`ecb9`** en `supabase.com/dashboard/account/tokens` apenas se confirme que ningún script lo usa.

| Credencial / Token | Dónde vive | Dueño actual → Objetivo | Rotación | Estado |
|---|---|---|---|---|
| **Supabase Access Token (`sbp_...`)** | Llavero / `~/.config/teo/` + Vault `supabase_management_token` | Revocar antiguo `ecb9`; emitir token dedicado de empresa | Cada 90 días | ☐ |
| **Vercel Token (`vcp_...`)** | Llavero / `~/.config/teo/` | Cuenta corporativa en Team Pro | Cada 90 días | ☐ |
| **GitHub PAT (`ghp_...`)** | Llavero / `~/.config/teo/` | Preferir SSH / fine-grained PAT con expiración 30–90 d | Cada 30–90 días | ☐ |
| **OpenAI / Gemini / Anthropic API Key** | Supabase Vault (`/admin/configuracion`) | Organización de la LLC con spend limit mensual | Cada 90 días | ☐ |
| **Meta App Secret + Verify Token** | Supabase Vault (`/admin/configuracion/whatsapp`) | App de la LLC en Meta Business Manager | Al cambio de equipo | ☐ |
| **Resend API Key** | Supabase Vault (`/admin/configuracion/correo`) | Cuenta corporativa de Resend (solo envío en `soyteo.app`) | Cada 90 días | ☐ |
| **Google Places API Key** | Supabase Vault (`/admin/configuracion/google`) | Proyecto GCP de la LLC restringido a Places API (New) | Cada 90 días | ☐ |
| **`TEO_CRON_SECRET` / `WHATSAPP_SEND_SECRET`** | Supabase Secrets + Vault | Generados aleatoriamente (32 bytes) por ambiente | Al cambio de infra | ☐ |

*(Política completa en `docs/seguridad/politica-accesos.md`: rotación trimestral y revocación el mismo día al salir cualquier integrante).*

---

## 5. Correo corporativo `@soyteo.app` sin romper Resend (`#49`)

### Proveedor recomendado
- **Google Workspace Business Starter** (~\$6/usuario/mes: 1 buzón principal `admin@soyteo.app` + alias gratuitos `hola@`, `soporte@`, `ventas@`, `legal@soyteo.app`) o **Zoho Mail** (plan básico desde ~\$1/usuario/mes).

### Regla DNS crítica para no romper Resend
Resend utiliza un **subdominio dedicado de envío** (ej. `send.soyteo.app` con sus propios registros `MX` y `TXT/SPF` + clave `DKIM` `resend._domainkey.soyteo.app`). Por eso:
1. Los registros **`MX` raíz (`@`)** apuntan **solo** a Google Workspace (o Zoho) para recibir correos en `hola@soyteo.app`, `soporte@soyteo.app`, `ventas@soyteo.app`, `legal@soyteo.app`.
2. **NO borrar ni tocar** los registros `send.soyteo.app` ni `resend._domainkey` creados por Resend.
3. En el registro **`TXT` SPF raíz (`@`)**, unificar en **una sola línea** (nunca dos registros SPF):
   - Ejemplo Google Workspace: `v=spf1 include:_spf.google.com ~all`
4. Agregar registro **`DMARC` (`_dmarc.soyteo.app`)**:
   - Arranque monitoreo: `v=DMARC1; p=none; rua=mailto:admin@soyteo.app` → tras 2 semanas sin errores pasar a `p=quarantine`.
5. Verificar en `/admin/configuracion/correo` usando **Probar conexión** y aplicar plantillas en español + SMTP de Resend para Auth.

---

## 6. Separación de ambientes `teo-dev` y `teo-prod` (Fase 2 · `#50`)

Cuando el piloto valide tracción y se abra el lanzamiento público:
1. Crear nuevo proyecto Supabase **`teo-prod`** (región `us-east-1`, plan Pro).
2. Ejecutar `./scripts/supa db push` contra `teo-prod` aplicando todas las migraciones (`supabase/migrations/*`).
3. Desplegar todas las Edge Functions (`whatsapp-webhook`, `whatsapp-send`, `agent`, `agent-runner`, `admin-ops`, `places`, `whatsapp-connect`, `team-invite`) y cargar secretos internos (`TEO_CRON_SECRET`, `WHATSAPP_SEND_SECRET`, `SITE_URL=https://soyteo.app`).
4. En **Vercel → Environment Variables**:
   - **Production** → `NEXT_PUBLIC_SUPABASE_URL` / `PUBLISHABLE_KEY` de **`teo-prod`**.
   - **Preview & Development** → claves de **`teo-dev`** (donde corren Playwright E2E y usuarios QA).
5. Actualizar la Callback URL del webhook de la app Live de Meta hacia `https://<ref-prod>.supabase.co/functions/v1/whatsapp-webhook` y ejecutar smoke test completo antes de migrar comercios piloto.
