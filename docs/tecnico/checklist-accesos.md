# Checklist de accesos del responsable técnico (#92)

> Todos los accesos administrativos deben llevar **2FA (autenticación de dos factores)** obligatorio. Nunca compartir contraseñas en texto plano ni reutilizar cuentas personales de otros proyectos.

---

## 1. Cuentas principales de ingeniería
- [ ] **GitHub (`teo-wapp-org`):** rol **Owner** (o mínimo **Admin** en `teo-wapp-org/teo` + permisos de Projects y Secrets de CI). 2FA activo.
- [ ] **Vercel (team `teo-6a57` / proyecto `teo`):** rol **Owner / Member con despliegue y variables de entorno**. 2FA activo.
- [ ] **Supabase (organización `teo-dev` / `mczghfseqbccbkwepzrs`):** rol **Owner / Admin** + contraseña de Postgres guardada en gestor de contraseñas. 2FA activo.

## 2. Proveedores externos y dominio
- [ ] **Dominio (`soyteo.app`):** gestión DNS y renovación en Vercel Domains (o registrador corporativo).
- [ ] **Meta Business Manager / Meta for Developers:** rol administrador de la app de WhatsApp de Teo.
- [ ] **OpenAI (y/o Anthropic):** acceso de administrador a la organización corporativa, facturación y límites de gasto.
- [ ] **Resend:** acceso a dominio verificado (`soyteo.app`), API keys y logs de entrega de correos.
- [ ] **Google Cloud:** acceso al proyecto de Google Places API (con restricción de cuota y facturación).

## 3. Acceso dentro de la aplicación Teo (`/admin`)
- [ ] Cuenta creada en `https://soyteo.app` con correo corporativo.
- [ ] Promovido a **Superadmin** desde `/admin/equipo` o con `./scripts/make-superadmin <email>`.
- [ ] Verificado acceso de lectura/escritura a `/admin/configuracion` y `/admin/auditoria`.

## 4. Configuración local de CLI (Llavero macOS o `~/.config/teo/` en Linux)
- [ ] Guardar token de Supabase (`sbp_...`):
  ```bash
  ./scripts/supa-set-token sbp_xxx
  ./scripts/supa link --project-ref mczghfseqbccbkwepzrs
  ```
- [ ] Guardar token de Vercel (scope del team de Teo):
  ```bash
  ./scripts/vc-set-token <token>
  cd web && ../scripts/vc link
  ```
- [ ] Crear `web/.env.local` desde `web/.env.example` y levantar `npm run dev` en `http://localhost:3000`.

---

## 5. Prueba de aceptación del traspaso (criterio de cierre de `#92`)
El responsable técnico debe completar **sin ayuda externa**:
- [ ] Hacer un despliegue real a producción (PR a `main` → Vercel `Ready` → `./scripts/smoke`).
- [ ] Aplicar una migración SQL con `./scripts/supa db push` y pasar `./scripts/test-db`.
- [ ] Modificar y guardar una configuración desde `/admin/configuracion` y verificar su registro en `/admin/auditoria`.
