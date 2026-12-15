# Proceso de Ventas y CRM — Teo (`#69`)

> Embudo comercial repetible para llevar a un comercio desde el primer contacto hasta su suscripción activa sin perder oportunidades en chats sueltos. Complementa al deck en `docs/marketing/Teo_Deck_Ventas.pdf` y al one-pager en `docs/marketing/Teo_One_Pager.pdf`.

---

## 1. Elección de CRM y configuración inicial

### Comparativa rápida para la etapa actual
| Opción | Costo | Cuándo elegirla |
|---|---|---|
| **HubSpot CRM Free** *(recomendado)* | \$0 (ilimitado en contactos y 1 embudo) | Mejor opción desde el día 1: tablero Kanban de negocios, historial de correos, recordatorios de seguimiento y reportes semanales sin costo. |
| **Google Sheets / Notion** *(plantilla incluida)* | \$0 | Útil solo para los primeros 15–20 prospectos del piloto si todavía no quieres configurar HubSpot. |
| **Pipedrive** | Desde ~\$14/usuario/mes | Cuando haya 2+ vendedores dedicados y > 100 oportunidades activas/mes. |

**Plantilla lista para importar:** [crm-embudo-plantilla.csv](./crm-embudo-plantilla.csv) incluye todas las columnas recomendadas (`comercio`, `contacto`, `rubro`, `ciudad`, `canal_origen`, `whatsapp`, `email`, `chats_dia_est`, `etapa`, `plan_objetivo`, `mrr_usd`, `proximo_paso`, `fecha_proximo_paso`, `motivo_perdida`, `notas`) para abrir directo en Google Sheets o importar a HubSpot.

---

## 2. Etapas del embudo (7 etapas)

| # | Etapa | Criterio de entrada | Acción requerida | SLA de seguimiento | Prob. cierre |
|---|---|---|---|---|---:|
| 1 | **Prospecto** | Comercio cumple ICP (ver `icp-y-rubros.md`) y tenemos contacto. | Enviar primer mensaje personalizado (WhatsApp / IG / Email). | < 24 h | 5 % |
| 2 | **Contactado** | Primer mensaje enviado; esperando respuesta o calificación. | Secuencia de seguimiento días 1, 3, 7 y 14. | 2–4 días | 10 % |
| 3 | **Demo agendada** | Reunión de 15 min confirmada en calendario. | Enviar recordatorio 24 h y 2 h antes + pedir 3 productos de ejemplo. | 24 h / 2 h antes | 30 % |
| 4 | **Demo realizada** | Vio a Teo funcionando (idealmente con sus propios productos en el simulador). | Crear cuenta en `soyteo.app/registro` y agendar onboarding asistido. | < 24 h | 50 % |
| 5 | **Trial / Piloto activo** | Cuenta creada con catálogo inicial y prueba en simulador o WhatsApp conectado. | Seguimiento en días 1, 7 y 12 (o reuniones semanales si es piloto). | Día 1, 7, 12 | 70 % |
| 6 | **Ganado (Plan pago)** | Suscripción activa (Emprende \$19 / Negocio \$39 / Pro \$99). | Traspasar a seguimiento de soporte/retención (día 30). | Día 30 | 100 % |
| 7 | **Perdido** | Descartó o sin respuesta tras 4 seguimientos. | Registrar **motivo de pérdida obligatorio** y programar re-contacto en 60–90 días si aplica. | 60–90 días | 0 % |

**Motivos de pérdida estandarizados** (elegir siempre uno): `Sin volumen suficiente`, `Precio`, `Miedo a perder número / Meta`, `No tiene tiempo para configurar`, `Ya usa otra herramienta`, `No responde`, `Rubro fuera de ICP`.

---

## 3. Guion de demo en vivo (15 minutos)

> **Preparación (5 min antes):** pedir al prospecto su Instagram o 3 productos con precio antes de la llamada y tenerlos cargados en una organización demo o listos para crear en vivo en el Simulador (`/app/[org]/simulador`).

### Minutos 0–2 · Contexto (escuchar primero)
- *"Antes de mostrarte Teo, cuéntame rápido: ¿cuántos chats te entran al día y qué es lo que más te quita tiempo en WhatsApp?"*
- Anotar su dolor #1 (ej. *"me escriben de noche"*, *"me piden precios todo el día"*, *"se pierden los comprobantes"*).

### Minutos 2–7 · El momento "¡wow!" en el Simulador
- Abrir `/app/[org]/simulador` y mostrar a Teo atendiendo a un cliente con **los productos del prospecto**:
  1. Pregunta de precio y stock → Teo responde en segundos con el dato exacto del catálogo.
  2. Pregunta por un producto agotado o fuera de catálogo → Teo **no inventa**, ofrece alternativa o escala.
  3. Cliente confirma pedido → Teo calcula el total en el backend con envío, envía los datos de transferencia y mueve el caso a **Esperando pago**.

### Minutos 7–11 · Control total: Kanban, Comprobantes y Modo Copiloto
- Mostrar `/app/[org]/casos`: explicar columnas (`Nuevo` → `En conversación` → `Esperando pago` → `Pago por confirmar` → `Requiere atención`).
- Destacar **3 garantías de tranquilidad**:
  1. **Siempre puedes arrancar en modo copiloto:** Teo sugiere la respuesta y tú haces clic en enviar hasta tener 100 % confianza.
  2. **Un clic para tomar el chat:** si quieres responder tú, pausas a Teo en ese caso al instante.
  3. **Confirmación manual de pagos:** Teo lee el comprobante para ahorrarte tipeo, pero **tú siempre confirmas la transferencia**.

### Minutos 11–13 · Planes y ROI
- Mostrar los planes en USD (`Gratis \$0`, `Emprende \$19`, **`Negocio \$39 ⭐`**, `Pro \$99`):
  - *"Solo cuentan las respuestas que escribe Teo. Lo que escribe tu cliente y tu equipo es gratis."*
  - Conectar con su ticket: *"Con tu ticket de \$[X], recuperar apenas [2] ventas al mes que hoy se enfriaban fuera de horario ya paga el plan Negocio."*

### Minutos 13–15 · Cierre con siguiente paso concreto
- **Si es piloto:** *"Te reservo uno de los cupos del piloto de 4 semanas sin costo. ¿Te sirve mañana a las [hora] para cargar juntos tu catálogo en 30 minutos?"*
- **Si es lanzamiento:** *"Creemos tu cuenta ahora mismo en `soyteo.app/registro` (14 días gratis del plan Negocio sin tarjeta) y dejamos agendada tu sesión de configuración."*

---

## 4. Manejo de objeciones frecuentes (Top 10)

| # | Objeción del comercio | Respuesta recomendada |
|---|---|---|
| 1 | **"¿Y si la IA inventa precios o da descuentos?"** | *"Imposible en Teo: los precios, stock y totales los calcula nuestro servidor desde tu catálogo real, y además validamos la salida antes de enviarla. Si algo no está en tu catálogo, Teo escala el caso a tu equipo."* |
| 2 | **"No quiero perder mi número de WhatsApp ni que Meta me bloquee."** | *"Usamos la Cloud API oficial de Meta, cero bots piratas. Teo solo responde cuando el cliente te escribe (nunca envía spam) y trabajamos sobre tu número comercial oficial."* |
| 3 | **"Mis clientes prefieren hablar con una persona, no con un robot."** | *"Totalmente de acuerdo: por eso Teo no tiene menús de 'presiona 1, presiona 2'. Responde natural con el tono de tu marca y, si el cliente pide hablar con alguien o hay un reclamo, pasa el chat a tu equipo con todo el contexto."* |
| 4 | **"El plan Negocio (\$39) me parece caro."** | *"Equivale a \$1,30 al día — mucho menos que una persona en turno nocturno. Además solo pagas por las respuestas de Teo y tienes Emprende desde \$19 o 14 días gratis para comprobar si te genera más ventas antes de pagar."* |
| 5 | **"Ya uso respuestas rápidas y etiquetas de WhatsApp Business."** | *"Las respuestas rápidas siguen necesitando que estés pegado al celular a las 10 p.m. Teo contesta solo en segundos, arma el pedido con envío y ordena el tablero automáticamente."* |
| 6 | **"No tengo tiempo para cargar 200 productos."** | *"Puedes subir tu lista en Excel o CSV en 2 minutos, importar tus sucursales desde Google Maps, y además te acompañamos en una sesión de 30 minutos para dejarlo listo contigo."* |
| 7 | **"Mis precios o stock cambian todos los días."** | *"Desde el panel en tu celular activas o pausas cualquier producto en dos toques y Teo se actualiza al instante."* |
| 8 | **"¿Qué pasa si un mes se me acaban los mensajes?"** | *"Tu WhatsApp nunca se corta ni pierdes conversaciones. Te avisamos al 80 % y al 100 %, y al llegar al límite Teo pasa a modo copiloto para que tú sigas atendiendo sin interrupción."* |
| 9 | **"¿Y la privacidad de mis clientes?"** | *"Cada comercio tiene sus datos completamente aislados, credenciales cifradas y herramientas LOPDP para exportar o anonimizar un contacto si te lo pide."* |
| 10 | **"Déjame pensarlo y te escribo la próxima semana."** | *"Claro, sin compromiso. ¿Qué te parece si dejamos tu cuenta gratis abierta hoy con 3 productos para que tú mismo pruebes a Teo desde el simulador cuando tengas 5 minutos, y conversamos el jueves?"* |

---

## 5. Prospección: listas, mensajes y cadencia

### Cómo armar listas semanales (meta: 25–30 prospectos nuevos/semana)
1. **Instagram Ecuador:** buscar hashtags locales (`#guayaquil`, `#quito`, `#cuenca`, `#enviosatodoecuador`, `#tiendaonlineecuador`) y revisar negocios con link de WhatsApp en la bio.
2. **Meta Ad Library:** filtrar anuncios activos en Ecuador con botón *"Enviar mensaje de WhatsApp"* — son comercios que **ya invierten en atraer chats** y sienten el dolor de responder lento.
3. **Google Maps:** buscar cafeterías, pastelerías, boutiques, tiendas de celulares y clínicas estéticas con > 30 reseñas y botón de WhatsApp/web.

### Plantillas de primer contacto

**A. WhatsApp / Instagram DM (corta, sin spam):**
> Hola [Nombre] 👋 Vi [Comercio] en Instagram (buenísimos sus [producto]).
> Te escribo rápido porque creamos **Teo**, un asistente oficial para WhatsApp pensado para comercios en Ecuador: responde precios y stock 24/7 con tu catálogo real, arma el pedido y te deja los comprobantes ordenados en un tablero.
> Estamos abriendo 5 cupos de piloto gratuito (4 semanas + configuración asistida). ¿Te gustaría ver una demo de 10 minutos con tus propios productos?

**B. Correo en frío:**
> **Asunto:** Responder tus WhatsApps en 10 segundos (incluso de noche) — [Comercio]
>
> Hola [Nombre],
>
> Vi que en **[Comercio]** atienden pedidos por WhatsApp. Muchos comercios en [Ciudad] nos cuentan lo mismo: la pauta trae mensajes, pero en hora pico o después de las 8 p.m. varios clientes se enfrían esperando precio o datos de transferencia.
>
> Con **Teo** (`https://soyteo.app`), un asistente con IA conectado a la API oficial de WhatsApp responde en segundos usando **solo tu catálogo y tus precios**, calcula el total del pedido y pasa los casos a tu equipo cuando necesitan atención humana.
>
> Puedes probarlo gratis 14 días o en nuestro piloto asistido. ¿Te parece si hacemos una demo de 15 minutos esta semana?
>
> Saludos,
> [Tu nombre] · Teo

### Cadencia de seguimiento (sin resultar pesado)
| Día | Canal | Mensaje corto |
|---|---|---|
| **Día 0** | WhatsApp / IG / Email | Primer contacto personalizado con referencia a un producto real del comercio. |
| **Día 3** | Mismo canal | *"Hola [Nombre], te comparto este resumen de 1 hoja de cómo funciona Teo (`Teo_One_Pager.pdf`). Si quieres te preparo 3 productos tuyos en el simulador para que lo pruebes en 5 minutos."* |
| **Día 7** | Canal alterno | Caso práctico corto: *"Justo esta semana un comercio de [rubro similar] dejó de perder pedidos nocturnos usando el modo copiloto de Teo. ¿Te sirve martes o jueves para verlo?"* |
| **Día 14** | Cierre elegante | *"Hola [Nombre], para no molestarte cierro el seguimiento por ahora. Si más adelante quieres probar Teo gratis, aquí te queda el enlace: `soyteo.app/registro`. ¡Muchos éxitos con [Comercio]!"* |

---

## 6. Metas comerciales y reporte semanal

### Metas sugeridas por fase
| Métrica | Fase 1 · Piloto (Mes 1) | Fase 2 · Lanzamiento (Meses 2–3) | Fase 2 · Tracción (Mes 4–6) |
|---|---:|---:|---:|
| Prospectos contactados / mes | 40 | 100 | 200 |
| Demos realizadas / mes | 10–15 | 25 | 50 |
| Pilotos / Trials activos | 3–5 | 15 | 35 |
| Comercios pagos nuevos / mes | 2–3 (post-piloto) | 5–8 | 12–20 |
| Tasa Demo → Trial/Piloto | ≥ 40 % | ≥ 45 % | ≥ 50 % |
| Tasa Trial → Pago | ≥ 50 % (piloto) | ≥ 30 % | ≥ 35 % |

### Plantilla de reporte semanal comercial (todos los lunes, 15 min)
```markdown
## Reporte comercial semanal — Semana del [DD/MM] al [DD/MM]

- **Prospectos contactados:** [N] (meta: [M])
- **Demos agendadas / realizadas:** [A] / [R]
- **Trials / Pilotos nuevos:** [T]
- **Cierres pagos nuevos:** [C] (+$[USD] MRR)
- **MRR acumulado:** $[USD] ([K] comercios activos)

### Oportunidades calientes (cierre esta semana)
1. [Comercio] — [Etapa] — [Plan] — [Siguiente paso y fecha]

### Principales objeciones o bloqueos escuchados
- ...

### Foco de la próxima semana
- ...
```

---

## 7. Criterio de cierre de `#69`
- [x] Comparativa de CRM, plantilla CSV importable (`crm-embudo-plantilla.csv`), 7 etapas con SLA, guion de demo de 15 min, playbook de 10 objeciones, cadencia de prospección y metas/reporte semanal listos.
- [ ] **Acción comercial del equipo:** crear el espacio en HubSpot CRM Free (o abrir `crm-embudo-plantilla.csv` en Google Sheets) y cargar los primeros 20–40 prospectos reales.
