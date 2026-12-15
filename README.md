# Teo

Asistente de IA que atiende el WhatsApp de cada comercio, vende y organiza a los clientes por estado (`https://soyteo.app`).

## Arquitectura del repositorio

```text
├── web/                  # Next.js 16 + React 19 + Tailwind 4 + shadcn (landing, /ayuda, /app/[org], /admin)
├── supabase/
│   ├── migrations/       # Esquema Postgres, RLS, pgmq, pg_cron y Vault
│   ├── functions/        # 8 Edge Functions (Deno + Hono) y núcleo compartido (_shared/)
│   └── tests/            # Tests SQL de RLS y dominio
├── scripts/              # Wrappers CLI (supa, vc), pruebas (test-db, test-functions, e2e, smoke) y simulador WA
├── docs/
│   ├── tecnico/          # Despliegue, rollback, mapa de funciones/secretos, accesos, traspaso y proceso
│   ├── soporte/          # Procedimientos internos de soporte y playbook de onboarding asistido
│   └── marketing/        # Redes, deck 16:9, one-pager PDF, guion demo y plan de lanzamiento
├── design-system/teo/    # Tokens y reglas de UI (MASTER.md)
├── TEO_Brand_Kit_v1.0/   # Kit de marca oficial (solo lectura)
└── FICHA_TECNICA.md      # Fuente de verdad de producto, arquitectura y decisiones (§18 y §20)
```

---

## Entorno local

### 1. Variables de entorno (`web/.env.local`)
Copia [`web/.env.example`](web/.env.example) a `web/.env.local` y configura tu instancia de Supabase (local o `teo-dev`):

```bash
cp web/.env.example web/.env.local
```

### 2. Base de datos (elige una opción)
* **Opción A — Supabase local (requiere Docker + CLI `supabase`):**
  ```bash
  supabase start
  ```
* **Opción B — Proyecto remoto (`teo-dev`):**
  ```bash
  ./scripts/supa-set-token sbp_xxx
  ./scripts/supa link --project-ref mczghfseqbccbkwepzrs
  ```

### 3. Aplicación web
```bash
cd web
npm ci
npm run dev       # http://localhost:3000
```

---

## Scripts y pruebas

| Comando | Qué hace |
|---|---|
| `cd web && npm run lint` | ESLint sobre `web/` |
| `cd web && npm run typecheck` | `next typegen && tsc --noEmit` |
| `cd web && npm test` | Tests unitarios (Vitest) |
| `cd web && npm run build` | Build de producción de Next.js |
| `./scripts/test-db` | Tests SQL de RLS en `supabase/tests/*.sql` (con rollback) |
| `./scripts/test-functions` | Tests unitarios de Edge Functions (`deno test`) |
| `./scripts/e2e` | Suite Playwright local (o `./scripts/e2e https://soyteo.app`) |
| `./scripts/smoke` | Smoke test autenticado contra producción |
| `./scripts/supa <cmd>` | Wrapper de Supabase CLI aislado (Llavero macOS o `~/.config/teo/` en Linux) |
| `./scripts/vc <cmd>` | Wrapper de Vercel CLI aislado (`web/` como Root Directory) |
| `./scripts/make-superadmin <email>` | Promueve un usuario a superadmin en `/admin` |
| `./scripts/wa-simulate` | Envía payloads firmados al webhook de WhatsApp |

---

## Guías operativas
* **Despliegue, migraciones y rollback:** [`docs/tecnico/despliegue-migraciones-rollback.md`](docs/tecnico/despliegue-migraciones-rollback.md)
* **Mapa de Edge Functions, crons y secretos:** [`docs/tecnico/mapa-functions-crons-secretos.md`](docs/tecnico/mapa-functions-crons-secretos.md)
* **Checklist de accesos del responsable técnico:** [`docs/tecnico/checklist-accesos.md`](docs/tecnico/checklist-accesos.md)
* **Guía de traspaso y deuda técnica:** [`docs/tecnico/guia-traspaso-y-deuda.md`](docs/tecnico/guia-traspaso-y-deuda.md)
* **Proceso de desarrollo y PRs:** [`docs/tecnico/proceso-desarrollo.md`](docs/tecnico/proceso-desarrollo.md)
* **Soporte y onboarding asistido:** [`docs/soporte/`](docs/soporte/)
* **Marketing y ventas:** [`docs/marketing/`](docs/marketing/)
