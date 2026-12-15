# Gestión de Proveedores, Costos y Renovaciones — Teo (`#79`)

> Inventario centralizado de proveedores de infraestructura, IA y operación de Teo para evitar vencimientos inesperados, cobros sorpresa o cortes de servicio. **Nunca anotar claves ni tarjetas aquí** (las credenciales viven en el gestor de contraseñas y Supabase Vault).

---

## 1. Inventario de proveedores y costos estimados

| Proveedor | Uso en Teo | Plan actual → Prod | Costo estimado (USD) | Ciclo de cobro | Límite / alerta de gasto |
|---|---|---|---|---|---|
| **Dominio `soyteo.app`** (Vercel Domains) | Dominio principal web, Auth y correos | Registrado en Vercel | ~\$15–\$20 / año | **Anual (3 dic)** | Auto-renovación ON + recordatorio 30 d antes |
| **Vercel** (`teo`) | Hosting Next.js 16 (landing, panel comercio, `/admin`) | Hobby (dev) → **Pro (obligatorio para uso comercial)** | \$20 / asiento / mes | Mensual | Spend Management en Vercel (\$50/mes tope inicial) |
| **Supabase** (`teo-dev` / `teo-prod`) | Postgres, Auth, Storage, Vault, Realtime, Edge Functions, `pg_cron` | Free (dev) → **Pro (prod)** | \$25 / mes base | Mensual | Spend cap activado en proyecto prod |
| **OpenAI** *(o Google Gemini / Anthropic)* | Agente IA conversacional + lectura de comprobantes | Pay-as-you-go (API) | Variable (~10–20 % del MRR) | Prepago / mensual | Hard limit mensual en consola (ej. \$50 piloto → ajustar con MRR) + alerta al 70 % |
| **Google Cloud (Places API New)** | Importación de tiendas y horarios en onboarding | Pay-as-you-go (crédito \$200/mes) | \$0 en piloto | Mensual | Presupuesto GCP con alerta a \$10, \$25 y \$50 |
| **Meta (WhatsApp Cloud API)** | Mensajería oficial por WhatsApp | Pago por plantillas fuera de 24 h (servicio 24 h = \$0) | \$0 en Fase 1 (servicio) | Mensual (si hay plantillas) | Revisar facturación en Meta Business Manager |
| **Resend** | Correos de Auth en español + invitaciones de equipo | Free (3.000/mes) → Pro (\$20/mes si > 3.000) | \$0 inicial | Mensual | Alerta al 80 % de cuota mensual |
| **Sentry** | Monitoreo de errores web y Edge Functions | Developer (Free, 5k eventos/mes) | \$0 inicial | Mensual | Quota guard activado (sin sobrecargos) |
| **GitHub** (`teo-wapp-org`) | Repositorio, Actions CI, evals, Project #2 | Free / Team | \$0 inicial | Mensual | Revisar minutos de GitHub Actions |
| **HubSpot CRM** | Embudo comercial (`#69`) | Free | \$0 | — | Revisar si se requiere plan pago al crecer equipo |

### Costo base fijo estimado para operar en producción (piloto / lanzamiento)
- **Mínimo comercial:** Vercel Pro (\$20) + Supabase Pro (\$25) + prorrateo dominio (~\$1,70) ≈ **\$46,70/mes** + consumo variable de IA.
- **Punto de equilibrio operativo (infraestructura):** con **2 comercios en plan Negocio (\$39)** (\$78 MRR) se cubre la infraestructura fija base.

---

## 2. Calendario de renovaciones y alertas preventivas

### Regla de alertas (cargar en Google Calendar compartido de operaciones)
Para cada renovación anual o cambio de fase, crear **3 recordatorios automáticos**:
1. **T-30 días:** verificar vigencia del método de pago y confirmar si seguimos en el mismo plan.
2. **T-15 días:** revisar uso real del último período (evitar renovar asientos o complementos que no se usan).
3. **T-7 días:** confirmación final de cobro/renovación y verificación de comprobante para contabilidad.

### Hitos del calendario
| Fecha / Frecuencia | Ítem | Responsable | Acción |
|---|---|---|---|
| **3 de diciembre (anual)** | Renovación dominio **`soyteo.app`** en Vercel | Fundador / Admin | Confirmar auto-renovación, DNS intactos y factura descargada. |
| **Día 1 de cada mes** | Cierre de facturas mensuales (Vercel, Supabase, IA, Google, Resend) | Operaciones / Finanzas | Descargar comprobantes y cruzar contra MRR en `/admin/metricas`. |
| **Día 15 de cada mes** | Revisión de consumo IA + créditos | Operaciones | Revisar `/admin/salud?days=30` y consolas de OpenAI/Gemini/Anthropic. |
| **Trimestral (ene, abr, jul, oct)** | Revisión trimestral de costos y proveedores | Fundadores | Completar la plantilla de la Sección 3. |

---

## 3. Plantilla de revisión trimestral de costos

```markdown
## Revisión trimestral de costos — Q[1/2/3/4] [Año]

- **MRR al cierre del trimestre:** $[USD] ([N] comercios pagos)
- **Costo fijo de infraestructura / mes:** $[USD] ([%] del MRR)
- **Costo variable de IA / mes:** $[USD] ([%] del MRR · meta ≤ 20 %)
- **Costo variable de otros (Places, Resend, Meta) / mes:** $[USD]
- **Margen bruto estimado:** [%]

### Decisiones de optimización
- ¿Algún proveedor superó el presupuesto? (sí/no + causa)
- ¿Conviene cambiar modelo por defecto (OpenAI vs Gemini vs Anthropic) según evals y costo?
- ¿Renovaciones próximas en los siguientes 90 días?
- Acciones para el próximo trimestre:
```

---

## 4. Criterio de cierre de `#79`
- [x] Inventario de proveedores, costos estimados, límites de gasto, calendario de renovaciones y plantilla trimestral listos en este documento.
- [ ] **Acción operativa del equipo:** cargar los recordatorios del calendario (en especial el **3 de diciembre** para `soyteo.app` y los límites de gasto en consolas de nube/IA) en la cuenta operativa del equipo.
