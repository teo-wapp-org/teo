# Accesibilidad WCAG 2.1 AA del panel (`#43`)

Resumen de controles implementados y verificados en el panel de comercio, panel `/admin` y sitio público de Teo.

## 1. Controles automatizados en CI (Vitest)
- **Contraste de color (`web/src/lib/theme-contrast.test.ts` — 58 tests):**
  - Valida contraste ≥ 4.5:1 (texto normal) y ≥ 3:1 (texto grande / controles) en modo claro y oscuro.
  - Garantiza que el verde de marca (`#00D97E`) nunca se use como texto sobre fondos claros; solo como fondo CTA (`#00D97E` + texto `#0B1F3A`).
- **Estructura y navegación (`web/src/lib/a11y.test.ts` — 4 tests):**
  - `lang="es"` en el documento raíz (`RootLayout`).
  - `prefers-reduced-motion: reduce` en `globals.css`.
  - Enlace «Saltar al contenido principal» (`<SkipLink />`) + `<main id="contenido-principal" tabIndex={-1}>` en los 3 layouts principales (comercio, `/admin` y marketing).
  - Kanban con `KeyboardSensor` y anuncios en español (`announcements`) para lectores de pantalla.
  - Chat en vivo con `role="log"` y `aria-live="polite"`.
  - Auditoría estática de `alt` en todas las etiquetas `<img>` e `<Image>`.

## 2. Navegación por teclado en el panel
| Pantalla | Interacción por teclado |
|---|---|
| Cualquier vista | `Tab` al cargar → aparece **Saltar al contenido principal**; `Enter` lleva el foco al `<main>`. |
| Tablero Kanban (`/app/[org]/casos`) | `Tab` hasta una tarjeta → `Espacio` para tomarla → flechas `←/→/↑/↓` para moverla de columna → `Espacio` para soltar o `Esc` para cancelar. |
| Formularios | Cada `<Field>` enlaza `<label htmlFor>` + `aria-invalid` + error `role="alert"` + foco automático en el primer error (`useFormAction`). |
| Móvil (iOS/Android) | Campos de texto a `16px` para evitar zoom involuntario de iOS Safari; `interactiveWidget: "resizes-content"` para que el teclado no tape la caja del chat. |

## 3. Verificación manual antes de lanzamiento
- Probar con VoiceOver (macOS/iOS) o NVDA (Windows): login, mover un caso en Kanban, enviar respuesta en chat, reportar pago en Mi plan y abrir una factura imprimible.
- Ejecutar Lighthouse Accessibility en `/`, `/login`, `/app/[org]/casos` y `/admin` (meta: ≥ 95).
