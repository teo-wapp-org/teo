# Política de accesos del equipo — Teo (#59)

> Principios obligatorios: **mínimo privilegio**, **cuentas individuales** (nunca compartir contraseñas) y **2FA obligatorio** en todas las herramientas.

---

## 1. Requisitos obligatorios de seguridad
1. **2FA (autenticación de dos factores)** activado con app autenticadora o llave de seguridad (evitar SMS si es posible) en:
   * GitHub (`teo-wapp-org` — activar *Require two-factor authentication for everyone in the organization*)
   * Vercel (`teo-6a57`)
   * Supabase (`teo-dev` / producción)
   * Meta Business Manager / Meta for Developers
   * OpenAI / Anthropic / Google Cloud / Resend
   * Correo corporativo (`@soyteo.app`) y gestor de contraseñas del equipo
2. **Prohibido** commitear tokens, `.env.local` o llaves privadas. Los tokens CLI viven únicamente en el Llavero (macOS) o `~/.config/teo/` con permisos `600` (Linux).

---

## 2. Matriz de roles por herramienta

| Herramienta | Fundadores / Owner | Responsable técnico | Desarrollador | Soporte / Operaciones |
|---|---|---|---|---|
| **GitHub (`teo-wapp-org`)** | Owner | Owner / Admin | Write (PR obligatorio a `main`) | Read / Triage (solo Issues y Projects) |
| **Vercel (`teo-6a57`)** | Owner | Owner / Developer | Developer (solo Preview) | Sin acceso |
| **Supabase** | Owner | Admin / Developer | Developer (solo `dev` cuando exista `#50`) | Sin acceso directo |
| **Panel `/admin` de Teo** | Superadmin | Superadmin | Sin acceso en prod | Rol **`soporte` (solo lectura)** |
| **Meta Business Manager** | Admin | Admin | Sin acceso | Sin acceso |
| **OpenAI / Resend / Google Cloud** | Owner / Billing | Admin | Sin acceso | Sin acceso |
| **Correo / Herramienta de tickets** | Admin | Usuario | Usuario | Agente / Admin |

---

## 3. Procedimiento de alta de accesos (Onboarding)
- [ ] Verificar correo corporativo y activación de 2FA antes de otorgar permisos.
- [ ] Asignar el rol exacto de la matriz según el puesto (nunca *Admin* "por mientras").
- [ ] Registrar fecha, persona, rol y aprobador en el inventario de accesos.
- [ ] Si es rol técnico: configurar tokens locales con `./scripts/supa-set-token` y `./scripts/vc-set-token`.

## 4. Procedimiento de baja o cambio de rol (Offboarding — mismo día, ≤ 2 horas)
- [ ] Revocar acceso a **GitHub**, **Vercel**, **Supabase** y **panel `/admin`** (eliminar de `/admin/equipo`).
- [ ] Revocar acceso a **Meta Business**, **OpenAI**, **Resend**, **Google Cloud** y correo corporativo.
- [ ] **Rotar** cualquier secreto compartido al que haya tenido acceso (especialmente `SUPABASE_SERVICE_ROLE_KEY`, tokens de CLI, `TEO_CRON_SECRET`, `WHATSAPP_SEND_SECRET` y API keys en `/admin/configuracion`).
- [ ] Confirmar en `/admin/auditoria` que no queden sesiones o cambios pendientes.
