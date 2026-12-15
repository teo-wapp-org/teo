# Onboarding asistido de comercios nuevos — Teo (#75)

> Objetivo: acompañar a cada comercio nuevo desde su registro hasta su **primera venta real por WhatsApp**, en menos de 30 minutos de configuración inicial y con seguimiento estructurado a los **días 1, 7 y 30**.

---

## 1. Preparación antes de la sesión (5 min antes)
- [ ] Confirmar que el comercio ya creó su cuenta en `https://soyteo.app/registro` (o crearla al inicio de la llamada).
- [ ] Pedirle por WhatsApp/correo antes de la llamada:
  * Lista de 10–20 productos principales con precios en USD (Excel, CSV o foto del menú).
  * Datos de cuenta bancaria para transferencias y tarifas de envío.
  * Acceso a su cuenta de Facebook (Meta Business) y al teléfono del número de WhatsApp.

---

## 2. Guion y checklist de la sesión de 30 minutos

| Bloque | Tiempo | Qué hacer en pantalla con el dueño | Checklist |
|---|---|---|---|
| **1. Bienvenida y negocio** | 00:00 – 05:00 | Explicar cómo funciona Teo (nunca inventa, siempre puede tomar el chat). Completar **Configuración → Negocio** y crear tienda (importando desde Google Places si aplica). | [ ] Perfil, horarios y políticas guardados |
| **2. Catálogo y pagos** | 05:00 – 15:00 | Cargar primeros productos (manual o **Catálogo → Importar**) con al menos 1 foto y variantes clave. Cargar datos de transferencia y envío en **Configuración → Formas de pago**. | [ ] ≥ 5 productos activos + pagos configurados |
| **3. Prueba en el Simulador** | 15:00 – 22:00 | Abrir **Simulador** y probar 3 consultas reales: (1) precio/disponibilidad, (2) pedido con envío hasta datos de pago, (3) pregunta fuera de catálogo para ver que no inventa. Ajustar tono en **Configuración → Teo** si hace falta. | [ ] Dueño valida respuestas en simulador |
| **4. Conexión WhatsApp y Kanban** | 22:00 – 28:00 | Conectar número en **Configuración → WhatsApp**. Recomendar iniciar los primeros 2–3 días en **modo copiloto** (o automático supervisado). Mostrar cómo mover casos en **Casos (Kanban)** y confirmar un pago. | [ ] WhatsApp conectado (o cita agendada si falta verificación Meta) |
| **5. Cierre** | 28:00 – 30:00 | Compartir enlace del Centro de Ayuda (`soyteo.app/ayuda`), canal de soporte y confirmar revisión del día 1 y día 7. | [ ] Próximo seguimiento agendado |

---

## 3. Protocolo de seguimiento (Días 1, 7 y 30)

### Día 1 (24 horas después de la sesión)
* **Revisar antes en `/admin` (impersonación solo lectura):** ¿entraron mensajes? ¿hay casos en *Requiere atención*? ¿respondió Teo sin errores?
* **Mensaje sugerido:**
  > ¡Hola [Nombre]! ¿Cómo te fue en tu primer día con Teo en **[Comercio]**? Revisé que todo esté funcionando bien. ¿Notaste alguna respuesta que quieras afinar en el catálogo o el tono?

### Día 7 — Hito: ¿primera venta cerrada?
* **Revisar antes en `/admin`:** total de conversaciones, casos que llegaron a *Esperando pago* / *Venta cerrada*, tiempo de respuesta y consumo de cupo.
* **Si YA cerró su primera venta:**
  > ¡Felicidades [Nombre]! Vimos que ya cerraste ventas con Teo en esta primera semana 🎉 Si arrancaste en modo copiloto y ya te sientes cómodo, podemos pasar a piloto automático en tus horarios clave. ¿Cómo sientes a Teo hasta ahora?
* **Si AÚN NO cerró ventas:**
  > ¡Hola [Nombre]! Cumplimos una semana con **[Comercio]** en Teo. Vi que aún no hemos cerrado la primera venta en el tablero: ¿te parece una llamada rápida de 10 minutos para revisar las conversaciones y ajustar catálogo o respuestas?

### Día 30 — Consolidación y encuesta
* **Revisar antes en `/admin`:** métricas del primer mes (conversaciones atendidas, ventas cerradas, uso del cupo vs. plan).
* **Mensaje sugerido:**
  > ¡Hola [Nombre]! Ya cumpliste tu primer mes con Teo en **[Comercio]** 🙌 En este mes atendiste [X] conversaciones desde el panel. ¿Nos ayudas con esta encuesta de 1 minuto para seguir mejorando? [enlace encuesta]
  *(Si tuvo excelentes resultados en el piloto, pedir autorización para un testimonio breve — plantilla en `docs/marketing/guion-video-demo.md`.)*

---

## 4. Encuesta de satisfacción (CSAT / NPS — 4 preguntas)

> Lista para crear en Google Forms / Tally o enviar directo por WhatsApp al día 30.

1. **CSAT (1 a 5):** ¿Qué tan satisfecho estás con Teo para atender tu WhatsApp? *(1 = Muy insatisfecho · 5 = Muy satisfecho)*
2. **Onboarding (1 a 5):** ¿Qué tan fácil fue configurar tu negocio y empezar a usar Teo?
3. **NPS (0 a 10):** ¿Qué tan probable es que recomiendes Teo a otro dueño de negocio?
4. **Abierta (opcional):** ¿Qué es lo que más te ha servido hasta ahora y qué mejorarías primero?
