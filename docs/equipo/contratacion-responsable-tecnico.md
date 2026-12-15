# Contratación del Responsable Técnico — Teo (`#83`)

> Kit listo para publicar vacante, filtrar candidatos, aplicar una **prueba técnica práctica sobre el stack real de Teo** y formalizar la contratación con cesión de propiedad intelectual y NDA.

---

## 1. Descripción del cargo (JD lista para publicar)

**Cargo:** Ingeniero/a Full-Stack Senior / Responsable Técnico (Next.js + Supabase + IA)  
**Modalidad:** 100 % remoto (zona horaria Latinoamérica · `America/Caracas` / `America/Guayaquil` ±2 h)  
**Dedicación:** Medio tiempo (20 h/sem) o Tiempo completo (40 h/sem) — contratación directa con LLC en EE. UU.

### Sobre Teo
Teo (`https://soyteo.app`) es un asistente de ventas con IA sobre la API oficial de WhatsApp Cloud API para comercios en Latinoamérica. Atiende 24/7 con el catálogo real del negocio, calcula pedidos en el backend, lee comprobantes de pago y organiza las conversaciones en un tablero Kanban.

### Qué vas a liderar
- Tomar propiedad técnica del repositorio completo: **Next.js 16 (App Router, React 19, Tailwind 4, TypeScript estricto)** + **Supabase (Postgres 17, RLS multi-tenant, Vault, pgmq, pg_cron, Edge Functions en Deno + Hono)**.
- Mantener y evolucionar el **agente IA conversacional** (OpenAI / Gemini / Anthropic, tool calling estricto, prompt caching, extracción de comprobantes con visión y suite de evals).
- Operar la integración oficial con **WhatsApp Cloud API (Meta)**, webhooks idempotentes y modo coexistencia.
- Asegurar calidad en producción: CI, tests (Vitest, Deno, RLS SQL, Playwright), observabilidad (`/admin/salud`, Sentry) y control de costos de IA.

### Requisitos imprescindibles
- +3 años en producción con **TypeScript, React/Next.js** y **PostgreSQL** (diseño de esquemas, migraciones y políticas **RLS**).
- Experiencia comprobable integrando **APIs de LLMs con tool calling / structured outputs** (OpenAI, Gemini o Anthropic).
- Criterio sólido de seguridad multi-tenant (nunca exponer secretos, validar autorización en cada Server Action/endpoint).
- Autonomía real: sabes leer un error en producción, escribir tests que lo prevengan y comunicar avances claros al negocio.

### Puntos extra
- Experiencia previa con **Supabase Edge Functions (Deno)**, `pgmq`/`pg_cron`, **WhatsApp Cloud API (Meta)** o sistemas de pagos/cobros en Latinoamérica.

---

## 2. Proceso de selección y scorecard (4 pasos · 10 días)

| Paso | Duración | Objetivo | Criterio de pase |
|---|---:|---|---|
| 1. Filtro de portafolio / GitHub | 10 min | Verificar experiencia real en TS + Postgres/Supabase + código limpio. | Al menos 1 proyecto en producción o repo verificable. |
| 2. Entrevista técnica inicial | 30 min | Validar criterio en RLS, debugging de webhooks, latencia de LLMs y comunicación. | Explica claramente cómo evitar fugas multi-tenant y precios inventados por un LLM. |
| 3. Prueba técnica práctica | 3 h (asíncrona) | Evaluar calidad real sobre el código de Teo (ver Sección 3). | Lint + typecheck + tests en verde; código simple, seguro y bien pensado. |
| 4. Revisión en vivo + oferta | 30 min | Recorrer su PR, validar encaje cultural, disponibilidad y condiciones. | Aceptación de términos (IP + NDA). |

### Scorecard rápido (1–5 por criterio · mínimo 18/25 para avanzar)
1. **Calidad TypeScript / Next.js:** código limpio, sin `any` innecesarios, Server Actions seguras.
2. **Postgres y seguridad RLS:** entiende `auth.uid()`, aislamiento por `org_id` y no usar `service_role` en el front.
3. **Criterio con LLMs / IA:** entiende guardrails, costos por token, manejo de errores y timeouts.
4. **Testing y rigor:** escribe tests unitarios útiles y verifica el build antes de entregar.
5. **Comunicación y pragmatismo:** prioriza lo que da valor al comercio sin sobre-ingeniería.

---

## 3. Prueba técnica práctica (sobre el repo de Teo · máx. 3 horas)

> **Entrega:** compartir un acceso temporal de solo lectura al repo (o un paquete zip sin secretos) y pedir un PR/patch acotado que se resuelve en **2–3 horas** con `npm test` y `npm run build` en verde. **No usar producción ni compartir claves reales.**

### Consigna sugerida (elegir 1 de las 2 opciones)
- **Opción A (Backend + Agente):** *"Agrega una regla al agente para que, cuando un cliente pregunte por un producto agotado (`stock = 0`), la herramienta `buscar_productos` devuelva hasta 2 productos alternativos activos de la misma categoría con stock disponible, con tests unitarios que cubran el caso."*
- **Opción B (Full-stack + RLS):** *"En `/app/[org]/clientes`, agrega un filtro por etiqueta (`tags`) y un contador de pedidos confirmados por cliente, garantizando que funcione con RLS por organización, pasando `npm run lint`, `npm run typecheck` y `npm test`."*

### Qué evaluar en la revisión (30 min)
- ¿Respetó las convenciones de `CLAUDE.md` y el sistema de diseño?
- ¿Validó sesión, membresía y `org_id` sin tocar `service_role`?
- ¿Agregó tests puros en Vitest/Deno en lugar de solo probar "a ojo"?
- ¿Su solución es fácil de mantener para el siguiente desarrollador?

---

## 4. Cláusulas obligatorias del contrato (LLC en EE. UU.)

Antes de otorgar accesos a repositorios o cuentas (`docs/tecnico/checklist-accesos.md`), firmar contrato de prestación de servicios (*Independent Contractor Agreement*) con:
- [ ] **Cesión total de propiedad intelectual (*IP Assignment / Work Made for Hire*):** todo código, prompts, diseños, migraciones y documentación creados para Teo pertenecen 100 % a la LLC.
- [ ] **Acuerdo de confidencialidad (NDA):** protección de código fuente, datos de comercios/clientes, claves y estrategia comercial (vigencia mínima 3 años post-terminación).
- [ ] **Devolución / borrado de accesos:** compromiso de revocar tokens locales y borrar copias del repositorio al terminar la relación.
- [ ] **Formulario fiscal W-8BEN** (para contratistas no estadounidenses) archivado para contabilidad de la LLC (`#88`).
- [ ] **Esquema de pago y entregables:** monto mensual/por hora en USD, fecha de corte, período de prueba inicial de 30–60 días y aviso de terminación de 15 días.
