# Tarjeta Corporativa y Migración de Proveedores en USD — Teo (`#90`)

> Plan para separar las finanzas personales del fundador de los gastos de la LLC en EE. UU., reemplazar tarjetas personales en todos los proveedores de nube/IA y controlar límites mensuales.

---

## 1. Requisitos y alternativas de tarjeta corporativa (LLC con dueño residente en Venezuela)

Antes de solicitar una cuenta o tarjeta en EE. UU., **confirmar siempre por escrito** que aceptan una **LLC de New Mexico con dueño residente en Venezuela** (como se documentó en `#32`, plataformas como Mercury no aceptan residentes en Venezuela):

1. **Banco / Fintech empresarial en EE. UU. que emita débito/crédito virtual para la LLC** (ej. evaluar Relay, Payoneer Business, Airwallex, bancos tradicionales con apertura presencial/remota autorizada, o soluciones virtuales empresariales compatibles con EIN + pasaporte).
2. **Alternativa puente mientras se aprueba la cuenta bancaria de la LLC:** usar una **tarjeta dedicada exclusivamente a Teo** (sin gastos personales mezclados) y registrar cada cargo mensualmente en [libro-ingresos-gastos.csv](./libro-ingresos-gastos.csv) como *Aporte/Reembolso del dueño* para reportarlo correctamente en el **Form 5472**.

### Requisitos mínimos que debe cumplir la tarjeta corporativa
- Emitida en **USD** a nombre de la LLC (o vinculada a la cuenta de la LLC).
- Soporte de **tarjetas virtuales separadas por proveedor** (ideal: una tarjeta virtual para nube y otra con tope bajo para APIs de IA).
- **Límites de gasto mensuales configurables** y notificaciones en tiempo real por cada cobro.
- Exportación mensual de estados de cuenta en CSV/PDF para contabilidad.

---

## 2. Checklist de migración de proveedores (reemplazar tarjeta personal)

Marcar cada proveedor apenas se actualice el método de pago y se verifique un cobro o autorización exitosa:

| # | Proveedor | Dónde cambiar la tarjeta | Tope sugerido inicial (USD/mes) | Estado |
|---|---|---|---:|---|
| 1 | **Vercel** (plan Pro + dominio `soyteo.app`) | Vercel Dashboard → Team Settings → Billing → Payment Method | \$50 | ☐ Pendiente |
| 2 | **Supabase** (`teo-dev` / `teo-prod`) | Supabase Dashboard → Organization → Billing → Payment Methods | \$60 | ☐ Pendiente |
| 3 | **OpenAI** *(si es proveedor activo)* | platform.openai.com → Settings → Billing → Payment methods + Limits | \$50 (piloto) | ☐ Pendiente |
| 4 | **Google Cloud** (Places API + Gemini API) | console.cloud.google.com → Billing → Payment method + Budgets | \$50 | ☐ Pendiente |
| 5 | **Anthropic** *(si se usa como respaldo)* | console.anthropic.com → Settings → Billing + Monthly limit | \$30 | ☐ Pendiente |
| 6 | **Meta Business Manager** (WhatsApp plantillas) | business.facebook.com → Billing & Payments | \$50 | ☐ Pendiente |
| 7 | **Resend** (cuando supere 3.000 correos/mes) | resend.com → Settings → Billing | \$25 | ☐ Pendiente |
| 8 | **Sentry** (cuando supere el plan Developer) | sentry.io → Settings → Subscription | \$30 | ☐ Pendiente |
| 9 | **GitHub** (`teo-wapp-org`, si pasa a Team/Actions extra) | GitHub Org → Settings → Billing and plans | \$20 | ☐ Pendiente |
| 10 | **Registered Agent / CPA LLC** | Portal del Registered Agent / factura anual | Anual | ☐ Pendiente |

---

## 3. Reglas de límites y conciliación mensual

1. **Separación por riesgo:** usar una tarjeta virtual dedicada a **APIs de consumo variable (OpenAI/Gemini/GCP)** con límite mensual estricto para evitar sorpresas por picos o bucles; usar otra para **suscripciones fijas (Vercel, Supabase, dominio)** para que un tope de IA nunca tumbe la web ni la base de datos.
2. **Conciliación mensual (día 1–3 de cada mes):**
   - Descargar el estado de cuenta de la tarjeta corporativa en PDF/CSV.
   - Cruzar cada línea contra las facturas descargadas en `Finanzas_Teo_LLC/YYYY/YYYY-MM/01_Facturas_Proveedores/`.
   - Registrar todas las líneas en [libro-ingresos-gastos.csv](./libro-ingresos-gastos.csv) y verificar que ningún gasto personal aparezca en la tarjeta de la LLC.
   - Si hubo algún cargo con tarjeta personal durante la transición, registrarlo explícitamente como `Personal_Reembolsable` para liquidarlo y documentarlo en el Form 5472.

---

## 4. Criterio de cierre de `#90`
- [x] Criterios de selección, checklist completo de migración de los 10 proveedores y rutina de límites/conciliación mensual listos.
- [ ] **Acción del dueño:** solicitar y recibir la tarjeta corporativa de la LLC y reemplazar el método de pago en los proveedores marcados arriba.
