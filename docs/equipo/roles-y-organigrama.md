# Roles, Organigrama y Plan de Contrataciones — Teo (`#82`)

> Define **quién hace qué** en cada etapa de Teo, quién es dueño de cada épica del tablero de GitHub Project #2 y cuándo incorporar cada rol según la tracción de ingresos (`docs/finanzas/presupuesto-punto-equilibrio.md`).

---

## 1. Organigrama evolutivo

### Etapa 1 — Piloto (0 a 15 comercios pagos · Equipo núcleo de 2 personas)
```text
                  ┌─────────────────────────────┐
                  │   Fundador / Dirección      │
                  │ (Producto, Legal, Finanzas, │
                  │  Ventas piloto y Alianzas)  │
                  └──────────────┬──────────────┘
                                 │
                  ┌──────────────▼──────────────┐
                  │   Responsable Técnico (#83) │
                  │ (Full-stack Next + Supabase │
                  │  + Agente IA + Seguridad)   │
                  └─────────────────────────────┘
```

### Etapa 2 — Lanzamiento (15 a 50 comercios pagos · Equipo de 3–4 personas)
```text
                  ┌─────────────────────────────┐
                  │   Fundador / Dirección      │
                  │ (Estrategia, Alianzas,      │
                  │  Finanzas y Producto)       │
                  └───────┬─────────────┬───────┘
                          │             │
        ┌─────────────────▼───┐     ┌───▼───────────────────────┐
        │ Responsable Técnico │     │ Soporte / Customer Success │
        │ (Arquitectura, IA,  │     │ & Onboarding (#84)         │
        │  Infra, Calidad)    │     └─────────────┬─────────────┘
        └─────────────────────┘                   │
                                    ┌─────────────▼─────────────┐
                                    │ Ejecutivo Comercial (#84) │
                                    │ (Prospección, Demos, CRM) │
                                    └───────────────────────────┘
```

---

## 2. Descripción de responsabilidades por rol

| Rol | Dedicación inicial | Responsabilidades clave | Indicadores de éxito (KPIs) |
|---|---|---|---|
| **Fundador / Dirección** | Tiempo completo / parcial dedicado | Estrategia de producto, constitución LLC y cumplimiento legal/OFAC, cierre de primeros 5–10 comercios, alianzas (peiGo, agencias, cámaras), finanzas y aprobaciones de gasto. | MRR, comercios piloto activos, alianzas firmadas, cumplimiento fiscal al día. |
| **Responsable Técnico (`#83`)** | Medio tiempo o tiempo completo (contratista) | Propiedad técnica del repo (`web/`, `supabase/`, `evals/`), estabilidad de webhook/agente IA, despliegues y rollback, seguridad/RLS, costo y latencia IA (`/admin/salud`), integración de Meta/pasarelas. | Uptime `> 99,5 %`, p95 `< 15 s`, 0 brechas RLS, costo IA `≤ 20 %` del plan, evals en verde. |
| **Soporte y Customer Success (`#84`)** | Medio tiempo (Etapa 2) | Onboarding asistido de 30 min (`docs/soporte/onboarding-asistido.md`), soporte diario bajo SLA, validación de pagos en `/admin/pagos` (o escala a superadmin), revisión semanal de conversaciones y reducción de churn. | Activación `≥ 80 %`, primera respuesta soporte `< 2 h`, churn `< 5 %`. |
| **Ejecutivo Comercial (`#84`)** | Medio tiempo + comisión (Etapa 2) | Prospección diaria (IG, Meta Ad Library, Google Maps), demos de 15 min en el simulador, gestión disciplinada del CRM (`docs/ventas/proceso-ventas-crm.md`) y seguimiento de trials. | Demos/semana, tasa Demo → Trial `≥ 45 %`, comercios pagos nuevos/mes. |
| **Marketing / Contenido** *(freelance en Etapa 2)* | Por entregable / proyecto | Producción de Reels, carruseles y casos de éxito del piloto (`docs/marketing/redes-sociales-y-contenido.md`), gestión de pauta Click-to-WhatsApp. | Leads calificados/mes, costo por demo agendada. |

---

## 3. Mapa de dueños por épica de GitHub Project #2

| Épica | Área | Dueño en Etapa 1 (Piloto) | Dueño en Etapa 2 (Lanzamiento) |
|---|---|---|---|
| `#1` Empresa (LLC) y marco legal | Legal | Fundador | Fundador |
| `#9` WhatsApp oficial: Meta Business y Tech Provider | Técnica | Fundador + Resp. Técnico | Resp. Técnico |
| `#17` Agente IA en producción (calidad, visión, costos) | Técnica | Resp. Técnico | Resp. Técnico |
| `#26` Calidad, evals y QA | Técnica | Resp. Técnico | Resp. Técnico |
| `#31` Cobro a comercios: suscripciones, cupos y facturación | Técnica / Finanzas | Fundador + Resp. Técnico | Resp. Técnico + Finanzas |
| `#38` Funcionalidades pendientes del producto | Producto / Técnica | Resp. Técnico | Resp. Técnico |
| `#44` Infraestructura y cuentas de producción | Infraestructura | Fundador + Resp. Técnico | Resp. Técnico |
| `#51` Observabilidad y alertas | Técnica | Resp. Técnico | Resp. Técnico |
| `#56` Seguridad pre-piloto | Seguridad | Resp. Técnico | Resp. Técnico |
| `#60` Marca, web y marketing | Marketing | Fundador | Marketing (freelance) + Fundador |
| `#66` Ventas y programa piloto | Comercial | Fundador | Comercial + Fundador |
| `#71` Soporte y éxito del cliente | Soporte | Fundador | Soporte / CS |
| `#76` Operación del negocio | Operaciones | Fundador | Soporte / Operaciones |
| `#81` Equipo y personas | RRHH | Fundador | Fundador |
| `#87` Administración y finanzas | Finanzas | Fundador + CPA | Fundador + CPA |
| `#91` Traspaso y continuidad técnica | Técnica | Resp. Técnico | Resp. Técnico |
| `#105` Coexistencia WhatsApp Business | Técnica | Resp. Técnico | Resp. Técnico |
| `#112` Mercado Venezuela: adaptar el producto | Producto / Técnica | Fundador + Resp. Técnico | Resp. Técnico + Comercial |

---

## 4. Plan de contrataciones por hitos de tracción

Regla financiera (`docs/finanzas/presupuesto-punto-equilibrio.md`): **contratar solo al cumplir el hito de validación/MRR** para proteger el runway.

| Orden | Rol | Cuándo abrir la vacante | Modalidad sugerida |
|---:|---|---|---|
| **1** | **Responsable Técnico (`#83`)** | Inmediato (pre-piloto / piloto) | Contratista internacional (LLC + W-8BEN) o parcial con opción a tiempo completo. |
| **2** | **Soporte / Onboarding (`#84`)** | Al llegar a **10–15 comercios activos** (o > 10 h/semana del fundador en soporte) | Medio tiempo remoto; escala a tiempo completo a los 40 comercios. |
| **3** | **Ejecutivo Comercial (`#84`)** | Tras validar conversión en el piloto (≥ 2 comercios pagos y guion validado) | Base baja + comisión atractiva por comercio activo (ej. 100 % del 1er mes o 15 % recurrente 6 meses). |
| **4** | **Contenido / Pauta (freelance)** | Al tener los primeros 2 casos de éxito con números reales del piloto | Por paquete mensual de piezas + pauta controlada. |
