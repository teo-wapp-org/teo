# Proceso de desarrollo del equipo — Teo (#95)

> Flujo estándar para pasar de commits directos a `main` a un proceso ordenado con revisión, pruebas automáticas y trazabilidad en el tablero de GitHub.

---

## 1. Ramas y Pull Requests
1. **`main` protegida:** nunca hacer push directo a `main` (activar Branch Protection en GitHub en `#47`: PR obligatorio, mínimo 1 aprobación, CI en verde).
2. **Convención de ramas:**
   * `feat/<issue>-descripcion-corta` (ej. `feat/54-panel-salud-agente`)
   * `fix/<issue>-descripcion-corta` (ej. `fix/30-teclado-ios-chat`)
   * `chore/<issue>-descripcion-corta` (ej. `chore/93-docs-tecnicas`)
3. **Pull Request pequeño y enfocado:**
   * Completar la plantilla `.github/PULL_REQUEST_TEMPLATE.md`.
   * Enlazar el issue con `Closes #<n>` (o `Refs #<n>` si es avance parcial).
   * Esperar revisión de al menos 1 persona y checks de `.github/workflows/ci.yml` en verde antes de hacer **Squash and merge**.

---

## 2. Definición de “Terminado” (Definition of Done)
Una historia pasa a **Done** solo cuando cumple todo lo aplicable:
- [ ] Código revisado y mergeado a `main` por Pull Request.
- [ ] **Web:** `cd web && npm run lint && npm run typecheck && npm test && npm run build` en verde.
- [ ] **Base de datos (si hubo migración):** `./scripts/supa db push`, `./scripts/test-db` (RLS en verde) y `web/src/lib/database.types.ts` regenerado.
- [ ] **Edge Functions (si hubo cambios):** `./scripts/test-functions` en verde y función desplegada.
- [ ] **Seguridad:** sin políticas `USING (true)`, Server Actions validan sesión/membresía/`org_id`, sin secretos en el repo.
- [ ] **Documentación:** `FICHA_TECNICA.md` §18 (si hubo decisión) y §20 (registro de cambios) actualizados.
- [ ] **Producción verificada:** despliegue `Ready` en Vercel y `./scripts/smoke https://soyteo.app` en verde.

---

## 3. Uso del tablero oficial (`Teo · Hoja de ruta al 100 %`)
Tablero enlazado al repo: `https://github.com/orgs/teo-wapp-org/projects/2`

* **Estados:**
  * `Todo` — Pendiente de iniciar.
  * `In Progress` — Alguien está trabajando activamente (siempre debe tener **Assignee**).
  * `Done` — Cumple la Definición de Terminado y está cerrado.
* **Prioridades:**
  * `P0 · Bloqueante` — Impide salir a piloto o bloquea producción; se atiende primero.
  * `P1 · Alta` — Requerido para el piloto / fase actual.
  * `P2 · Media` — Lanzamiento público o mejora importante.
  * `P3 · Baja` — Crecimiento futuro.
* **Reglas de higiene semanal:**
  * Máximo 2 historias `In Progress` por persona a la vez.
  * Si una historia lleva > 48 h bloqueada por un tercero, dejar comentario explicando qué falta y etiquetarla.
  * Cerrar una **Épica** únicamente cuando todos sus sub-issues estén cerrados.
