# Perfil de Cliente Ideal (ICP) y Rubros Objetivo — Teo (`#67`)

> Define **a quién le vendemos primero** en Fase 1 (piloto) y Fase 2 (lanzamiento), qué dolores priorizamos, cómo argumentar valor por rubro y cómo validar supuestos entrevistando a 10 comercios reales.
>
> **Mercado inicial:** Ecuador (USD, `America/Guayaquil`). Los argumentos y rangos están redactados para comercios ecuatorianos y son adaptables al piloto en Venezuela (`#112`).

---

## 1. Perfil de Cliente Ideal (ICP)

### ICP Primario (objetivo de piloto y plan Negocio \$39/mes)
| Dimensión | Definición |
|---|---|
| **Tipo de negocio** | Comercio B2C con venta directa por WhatsApp (catálogo repetible o servicios estandarizados). |
| **Tamaño del equipo** | 2 a 15 personas (1 a 4 personas atendiendo WhatsApp de forma compartida o rotativa). |
| **Volumen de chats** | **20 a 150 conversaciones nuevas por día** (600 a 3.500 mensajes de respuesta al mes). |
| **Ticket promedio** | **\$12 a \$120 USD** por pedido (suficiente para que recuperar 1–3 ventas perdidas al mes pague el plan). |
| **Cobro habitual** | Transferencia bancaria (Banco Pichincha, Produbanco, Guayaquil, Pacífico), link de pago o pago contra entrega con envío de comprobante por WhatsApp. |
| **Canales de demanda** | Instagram / TikTok (pauta o contenido que lleva a link de WhatsApp), Google Maps / Google Business Profile y clientes recurrentes. |
| **Decisor de compra** | Dueño / fundador o gerente comercial (toma decisión en 1–2 reuniones si ve valor inmediato). |
| **Dolor principal** | Pierde ventas por responder tarde (en hora pico o fuera de horario), su equipo contesta las mismas preguntas 50 veces al día y los pedidos se pierden en un chat desordenado sin control de pagos. |

### ICP Secundario (entrada por plan Emprende \$19/mes o expansión a Pro \$99/mes)
- **Emprendedor solo en crecimiento (Emprende \$19):** 1 persona hace todo (produce, entrega y atiende WhatsApp); recibe 10–25 chats/día y responde de noche cuando el cliente ya compró en otro lado.
- **Comercio multi-sucursal (Pro \$99):** 3+ tiendas físicas, 5+ operadores, más de 150 chats/día; necesita visibilidad centralizada por caso y métricas por equipo.

### Anti-ICP (a quién NO priorizar en el piloto)
- Negocios con **menos de 5 chats/día** (no perciben urgencia ni ahorro de tiempo).
- Ventas **100 % consultivas a medida sin precios ni rangos** (arquitectura compleja, B2B licitaciones): requieren cotización humana desde el minuto 1.
- Productos restringidos por la política de WhatsApp Commerce de Meta (armas, tabaco/vapes, medicamentos con receta controlada, apuestas, adultos).
- Comercios que buscan **spam / envío masivo en frío** a bases compradas (Teo solo opera sobre WhatsApp Cloud API oficial y responde cuando el cliente escribe).

---

## 2. Rubros prioritarios y argumentos de valor

Elegimos **4 rubros prioritarios** (los mismos 4 rubros cubiertos por la suite de evals en `evals/catalogs.json`) porque concentran la mayor venta diaria por WhatsApp en Ecuador y tienen catálogo estructurable en menos de 30 minutos.

### Rubro 1 — Comida, cafeterías, pastelerías y catering
- **Cuándo duele más:** picos de almuerzo/tarde/fines de semana y pedidos nocturnos para el día siguiente.
- **Preguntas repetitivas:** menú del día, precios, porciones, costo de envío por sector, horarios de cocina y cuenta para transferir.
- **Argumento de valor:** *"Mientras cocinas o atiendes en local, Teo responde en segundos con tu menú actualizado, calcula el total con envío y deja el pedido listo en 'Esperando pago' para que tú solo verifiques la transferencia."*
- **Cálculo rápido de ROI:** si el ticket promedio es \$18 y Teo recupera apenas **3 pedidos perdidos al mes** por respuesta rápida o fuera de horario (\$54 en ventas), el plan Negocio (\$39) se paga solo.
- **Objeción frecuente:** *"A veces se acaba un plato a mitad del día."* → **Respuesta:** marcar un producto sin stock en Teo toma 2 clics desde el celular; Teo deja de ofrecerlo al instante.

### Rubro 2 — Tiendas de ropa, calzado, accesorios y cosmética
- **Cuándo duele más:** después de publicar un Reel/pauta en Instagram a las 20:00–23:00, cuando llegan 40 mensajes preguntando *"¿precio?"*, *"¿talla M?"*, *"¿hacen envíos a Quito/Guayaquil?"*.
- **Preguntas repetitivas:** disponibilidad por talla/color, fotos reales, tabla de medidas, costo de envío nacional (Servientrega/motorizado) y políticas de cambio.
- **Argumento de valor:** *"Cada dólar que inviertes en pauta de Instagram se pierde si contestas al día siguiente. Teo atiende en 10 segundos a las 11 de la noche, muestra fotos y variantes con stock real y envía tus datos de pago."*
- **Cálculo rápido de ROI:** con ticket promedio de \$35–\$50, **1 o 2 prendas salvadas por semana** multiplican por 5× el costo de Teo.
- **Objeción frecuente:** *"Mis clientes quieren ver varias fotos y preguntar por tallas."* → **Respuesta:** Teo maneja variantes por talla/color, envía fotos del catálogo y nunca confirma una talla sin stock.

### Rubro 3 — Tecnología, celulares, accesorios y repuestos
- **Cuándo duele más:** clientes comparando precios y compatibilidad en 3 tiendas a la vez por WhatsApp; el primero que responde con precio exacto y stock gana la venta.
- **Preguntas repetitivas:** precio en efectivo vs transferencia, garantía, compatibilidad de modelos, disponibilidad por sucursal y retiro en tienda.
- **Argumento de valor:** *"El cliente de tecnología escribe a tres locales al mismo tiempo. Teo responde primero con el precio exacto de tu catálogo (nunca inventa ni da descuentos sin permiso), indica en qué sucursal hay stock y deriva a un técnico solo cuando hace falta."*
- **Cálculo rápido de ROI:** ticket promedio de \$45–\$250; **una sola venta cerrada por velocidad** cubre varios meses de suscripción.
- **Objeción frecuente:** *"¿Qué pasa si pregunta algo técnico muy específico o un daño?"* → **Respuesta:** Teo detecta consultas fuera de catálogo o reclamos y escala el caso automáticamente a *Requiere atención* con un resumen para el operador.

### Rubro 4 — Servicios locales (estética, barberías, veterinarias, academias, clínicas privadas)
- **Cuándo duele más:** el profesional está atendiendo un cliente presencial y no puede contestar WhatsApp durante horas.
- **Preguntas repetitivas:** lista de servicios y precios base, ubicación/parqueadero, horarios por sede, requisitos previos y anticipo para reservar.
- **Argumento de valor:** *"Atiende a tu cliente en cabina sin dejar enfriar al que escribe por WhatsApp. Teo informa servicios, precios y horarios, pre-califica lo que necesita y te deja el caso ordenado en el Kanban para confirmar la cita o el anticipo."*
- **Cálculo rápido de ROI:** ticket promedio de \$25–\$80; evitar 2 citas perdidas al mes paga el servicio y ahorra 1–2 horas diarias de chat.
- **Objeción frecuente:** *"En salud o estética hay temas delicados."* → **Respuesta:** se configuran reglas estrictas para que cualquier consulta clínica/médica escale de inmediato a un humano y nunca dé recomendaciones médicas.

---

## 3. Canales de llegada priorizados

| Prioridad | Canal | Cómo captar los primeros comercios | Costo |
|---|---|---|---|
| **1 (Piloto)** | **Red directa y referidos de fundadores** | 15–20 dueños conocidos o recomendados en Guayaquil/Quito/Cuenca que ya venden por WhatsApp. | \$0 |
| **2 (Piloto)** | **Prospección en Instagram / Google Maps** | Identificar cuentas locales activas con link a WhatsApp en bio y pauta activa en Meta Ad Library; escribirles probando su tiempo real de respuesta. | \$0 |
| **3 (Lanzamiento)** | **Contenido orgánico + Reels de caso real** | Mostrar el antes/después con números reales del piloto (`docs/marketing/redes-sociales-y-contenido.md`). | Bajo |
| **4 (Lanzamiento)** | **Alianzas (agencias, community managers, cámaras)** | Referidos de quienes ya manejan pauta e Instagram de comercios (`docs/ventas/alianzas-comerciales.md`). | Comisión por cierre |
| **5 (Escala)** | **Pauta paga (Meta Click-to-WhatsApp)** | Anuncios donde el propio **Teo atiende la venta de Teo** por WhatsApp como demo viva. | Variable |

---

## 4. Guion de entrevista de descubrimiento (10 comercios)

**Objetivo:** validar dolores, disposición a pagar y requisitos reales antes de congelar precios o funciones (subtarea de `#67`). Duración: **15 minutos** por llamada, Zoom o presencial. **Regla de oro:** no vender durante los primeros 12 minutos; escuchar hechos pasados, no promesas futuras.

### Bloque 1 — Volumen y operación actual (4 min)
1. *"Cuéntame cómo fue un día normal de esta semana atendiendo WhatsApp: ¿cuántos chats nuevos entraron aproximadamente?"*
2. *"¿Quiénes responden ese WhatsApp y en qué horario? ¿Usan un solo celular o WhatsApp Web?"*
3. *"¿Qué pasa cuando alguien escribe a las 9 de la noche o un domingo?"*

### Bloque 2 — Fricciones y ventas perdidas (5 min)
4. *"¿Cuáles son las 3 preguntas que más te cansan de responder todos los días?"*
5. *"La última vez que se perdió un pedido o se traspapeló un comprobante de transferencia, ¿qué pasó exactamente?"*
6. *"¿Cómo llevas hoy el control de quién ya pagó, quién quedó en transferir y a quién hay que darle seguimiento?"*

### Bloque 3 — Soluciones previas y miedos con IA (4 min)
7. *"¿Has probado antes respuestas rápidas, bots o algún CRM? ¿Qué te funcionó y qué te molestó?"*
8. *"Si un asistente automático respondiera tu WhatsApp, ¿qué es lo que MÁS miedo te daría que haga mal?"* *(escuchar si mencionan precios inventados, tono robótico, perder el número o bloqueos).*

### Bloque 4 — Valor y cierre a demo/piloto (2 min)
9. *"Si una herramienta te ordenara los pedidos por estado, respondiera 24/7 con tu catálogo real y te leyera comprobantes de pago, ¿cuánto te parecería razonable pagar al mes?"*
10. *"Estamos abriendo un piloto gratuito de 4 semanas para 3 a 5 comercios con configuración asistida. ¿Te gustaría ver una prueba de 10 minutos con tus propios productos?"*

### Plantilla de registro de entrevistas (copiar a Notion/Sheets)
| # | Comercio | Rubro | Ciudad | Chats/día | Ticket prom. (USD) | Dolor #1 | Mayor miedo con IA | Disposición a pagar (USD/mes) | ¿Candidato a piloto? |
|---|---|---|---|---:|---:|---|---|---:|---|
| 1 | | | | | | | | | Sí / No |
| 2 | | | | | | | | | Sí / No |
| ... | | | | | | | | | |
| 10 | | | | | | | | | Sí / No |

---

## 5. Criterio de cierre de `#67`
- [x] Documento de ICP, anti-ICP, 4 rubros prioritarios, argumentos de valor, canales y guion de entrevista listos en este archivo.
- [ ] **Acción comercial del equipo:** ejecutar las 10 entrevistas y completar la tabla de hallazgos arriba para ajustar precios/mensajes si algún supuesto cambia.
