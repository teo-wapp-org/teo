# Onboarding de Personas — Teo (`#85`)

> Checklist estructurado por rol para que cualquier integrante nuevo sea productivo desde su **Día 1**, con accesos mínimos necesarios, **2FA obligatorio** y sin fricción operativa.

---

## 1. Antes del Día 1 (Pre-onboarding · Fundador / Admin)

- [ ] Contrato firmado (con cláusula de confidencialidad y cesión de IP) + formulario fiscal (**W-8BEN** si es contratista internacional para la LLC, o alta laboral local si aplica).
- [ ] Cuenta de correo corporativo creada (ej. `nombre@soyteo.app`) y agregada a los canales internos del equipo.
- [ ] Preparar la matriz de accesos mínimos según rol (principio de menor privilegio de `docs/seguridad/politica-accesos.md`).

### Matriz de accesos por rol (2FA obligatorio en todas las cuentas)
| Herramienta | Responsable Técnico | Soporte / Operaciones | Comercial / Ventas |
|---|---|---|---|
| Correo `@soyteo.app` + Google Workspace | ✓ (2FA) | ✓ (2FA) | ✓ (2FA) |
| Panel `/admin` de Teo | `superadmin` | `soporte` *(solo lectura)* | Sin acceso (usa org demo) |
| GitHub `teo-wapp-org/teo` + Project #2 | `Write` / `Maintain` (2FA) | `Read` (opcional) | Sin acceso |
| Supabase (`teo-dev` / `teo-prod`) | `Developer` / `Admin` (2FA) | Sin acceso | Sin acceso |
| Vercel (`teo`) | `Member` / `Developer` (2FA) | Sin acceso | Sin acceso |
| Sentry (alertas y errores) | `Admin` / `Member` (2FA) | Solo lectura (opcional) | Sin acceso |
| CRM (HubSpot / Sheets) + `docs/ventas/` | Sin acceso | Lectura | `Editor` |
| Buzón de soporte + WhatsApp soporte | Solo incidencias P0 | `Operador` | Sin acceso |

---

## 2. Día 1 — Para TODOS los roles (2–3 horas)

- [ ] Activar **2FA (autenticación de dos factores)** en el correo corporativo y en todas las plataformas asignadas.
- [ ] Configurar gestor de contraseñas (Bitwarden / 1Password) — **nunca guardar contraseñas en texto plano ni enviarlas por WhatsApp**.
- [ ] Leer y aceptar `docs/equipo/politicas-internas-y-contratacion.md` (confidencialidad, seguridad y uso seguro de IA).
- [ ] Lectura guiada del producto:
  1. `FICHA_TECNICA.md` (secciones §1–§7, §16 y §17.1).
  2. `TEO_Brand_Kit_v1.0/` (solo lectura: identidad, tono de marca y paleta oficial).
  3. Centro de Ayuda en `https://soyteo.app/ayuda`.
- [ ] Crear un comercio de prueba en entorno `dev`, cargar 3 productos y hacer 1 venta de punta a punta en el **Simulador**.

---

## 3. Checklist específico — Responsable Técnico (`#83`, `#91`)

### Día 1–2: Entorno local y verificación
- [ ] Clonar `https://github.com/teo-wapp-org/teo` y leer completos:
  - `CLAUDE.md` (reglas inviolables de RLS, seguridad y marca).
  - `docs/tecnico/proceso-desarrollo.md`, `despliegue-migraciones-rollback.md`, `mapa-functions-crons-secretos.md` y `guia-traspaso-y-deuda.md`.
- [ ] Configurar `web/.env.local` desde `web/.env.example` (claves de `teo-dev` únicamente, nunca `service_role` en Next).
- [ ] Configurar tokens locales CLI con `./scripts/supa-set-token` y `./scripts/vc-set-token` (se guardan en Llavero macOS o `~/.config/teo/` con permisos `600`).
- [ ] Ejecutar y verificar todo en verde:
  - `cd web && npm install && npm run lint && npm run typecheck && npm test && npm run build`
  - `node evals/run-evals.mjs --provider fake`
  - `deno test` en `supabase/functions/` (si Deno está instalado localmente).

### Semana 1: Primera contribución real
- [ ] Hacer un primer PR pequeño (ej. mejora de test o issue de esfuerzo bajo en Project #2) pasando CI completo y revisión.
- [ ] Recorrer los 5 runbooks de `docs/operaciones/runbooks-incidentes.md` y verificar alertas en `/admin/salud` y `/admin/metricas`.

---

## 4. Checklist específico — Soporte / Operaciones y Comercial

### Soporte / Operaciones
- [ ] Leer `docs/soporte/procedimientos-soporte.md`, `docs/soporte/onboarding-asistido.md`, `docs/operaciones/rutina-operativa.md` y `docs/operaciones/ciclo-vida-comercios.md`.
- [ ] Verificar acceso de solo lectura a `/admin` (rol `soporte`), `/admin/metricas` y `/admin/salud`.
- [ ] Practicar 1 sesión completa de onboarding asistido (30 min) y 1 revisión de 10 conversaciones (`docs/qa/revision-semanal-y-movil.md`).

### Comercial / Ventas
- [ ] Leer `docs/ventas/icp-y-rubros.md`, `programa-piloto.md`, `proceso-ventas-crm.md`, `alianzas-comerciales.md` y revisar `docs/marketing/Teo_Deck_Ventas.pdf` y `Teo_One_Pager.pdf`.
- [ ] Verificar acceso al CRM y a la organización demo en el Simulador con 3 rubros precargados.
- [ ] Completar 2 ensayos de demo de 15 minutos con el fundador antes de la primera reunión con prospectos reales.

---

## 5. Checklist de salida (Offboarding — mismo día de terminación)

Si una persona deja el equipo, ejecutar **el mismo día**:
- [ ] Revocar acceso en `/admin/equipo`, GitHub (`teo-wapp-org`), Vercel, Supabase, Sentry, Google Workspace y CRM.
- [ ] Rotar cualquier secreto compartido al que hubiera tenido acceso directo (`docs/seguridad/politica-accesos.md`).
- [ ] Verificar entrega de documentación, PRs pendientes y archivo de cuentas del CRM.
