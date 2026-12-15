# Guía de despliegue, migraciones y rollback (#93)

> Guía corta para pasar cambios a producción (`https://soyteo.app`) de forma segura y reversible.

---

## 1. Orden seguro de despliegue
Cuando un cambio toca **base de datos, Edge Functions y frontend**, aplica siempre en este orden:

1. **Migraciones SQL (hacia adelante y compatibles):**
   ```bash
   ./scripts/supa db push
   ./scripts/test-db          # pruebas SQL de RLS (todo se revierte en transacción)
   ```
2. **Regenerar tipos de TypeScript (si cambió el esquema `public`):**
   ```bash
   ./scripts/supa gen types typescript --linked --schema public > web/src/lib/database.types.ts
   ```
3. **Edge Functions (si cambiaron `supabase/functions/`):**
   ```bash
   ./scripts/test-functions
   ./scripts/supa functions deploy <nombre-funcion>
   ```
   *(Recuerda: `whatsapp-webhook`, `whatsapp-send` y `agent-runner` llevan `--no-verify-jwt` porque usan firma HMAC o secreto propio en cabecera; revisa su configuración en `supabase/config.toml` o el deploy actual).*
4. **Validación web local:**
   ```bash
   cd web && npm run lint && npm run typecheck && npm test && npm run build
   ```
5. **Despliegue web (Vercel):**
   * Merge del PR a `main` → **Vercel despliega automáticamente** desde Root Directory `web`.
   * Ver estado del despliegue: `./scripts/vc ls`.
6. **Verificación post-despliegue:**
   ```bash
   ./scripts/smoke https://soyteo.app
   ```

---

## 2. Reglas para migraciones SQL
* Crear siempre un archivo nuevo en `supabase/migrations/YYYYMMDDHHMMSS_descripcion.sql`. **Nunca editar migraciones ya aplicadas en producción.**
* Mantener compatibilidad hacia atrás durante el despliegue (*expand → deploy code → contract*): no borrar ni renombrar columnas que la versión anterior de `web/` o de las Edge Functions todavía lee.
* Toda tabla nueva debe activar `ENABLE ROW LEVEL SECURITY`, definir políticas por membresía (nunca `USING (true)`) y añadir su test en `supabase/tests/`.

---

## 3. Rollback (si algo falla en producción)

### Frontend (Vercel — < 1 minuto)
1. Lista despliegues recientes: `./scripts/vc ls`
2. Promueve el último despliegue `Ready` anterior desde Vercel Dashboard (**Deployments → ⋯ → Instant Rollback**) o revierte el commit en `main`:
   ```bash
   git revert <commit-sha> && git push origin main
   ```

### Edge Functions
1. Haz `git checkout <commit-sano> -- supabase/functions/<funcion>` (o en una rama de hotfix).
2. Redespliega solo la función afectada:
   ```bash
   ./scripts/supa functions deploy <funcion>
   ```

### Base de datos (Supabase)
* Supabase no revierte migraciones automáticamente. Para deshacer un cambio de esquema:
  1. Crea una **nueva migración compensatoria** (ej. restaurar la definición anterior de una función RPC o columna) y aplícala con `./scripts/supa db push`.
  2. Ante corrupción de datos o incidente grave, usar **Point-in-Time Recovery / Backup** de Supabase Pro (`#46`).

### Interruptor de emergencia del agente IA
Si el agente IA empieza a responder mal o falla el proveedor LLM:
* Entra a `/admin/configuracion` → desactiva el **interruptor global del agente** (los mensajes entrantes siguen llegando al panel y tu equipo responde manualmente sin cortar WhatsApp).
