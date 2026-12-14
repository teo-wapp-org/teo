# Alianzas Comerciales — Teo (`#70`)

> Estrategia y kits listos para activar canales multiplicadores que traigan comercios calificados con bajo costo de adquisición: **peiGo (`D-15`)**, **programa de referidos (agencias y contadores)** y **cámaras/gremios de comercio en Ecuador**.

---

## 1. Alianza e integración potencial con peiGo (`D-15`)

### Por qué es estratégica
Hoy en Fase 1 la confirmación de pago es manual (`pago_por_confirmar` → operador valida el comprobante). Integrar o aliarse con **peiGo** (billetera digital en Ecuador, Banco Guayaquil) resuelve el mayor cuello de botella de Fase 2: **cobro y conciliación automática dentro del flujo de WhatsApp**, además de abrir distribución hacia comercios que ya usan peiGo.

### Propuesta de valor mutua
| Qué gana peiGo | Qué gana Teo |
|---|---|
| Más transacciones recurrentes de comercios que cobran por WhatsApp (hoy se fugan a transferencia manual). | Diferenciador único en Ecuador: confirmación automática de pagos (`confirmado` sin revisión manual) en Fase 2. |
| Valor agregado tangible para su base de comercios afiliados (vender 24/7 con IA). | Canal de distribución pre-calificado con comercios que ya cobran digitalmente. |

### Preguntas clave para la primera reunión con peiGo
1. **Técnicas (API / Webhooks):** ¿Disponen de API para generar links/QR de cobro por pedido con `order_id` y webhook de confirmación en tiempo real? ¿Cuál es el proceso de alta en sandbox y certificación?
2. **Comerciales:** ¿Comisión para el comercio vs transferencia? ¿Posibilidad de co-marketing (newsletter/notificación a comercios peiGo con beneficio de 30 días en Teo)?
3. **Cumplimiento:** ¿Requisitos legales/RUC de Teo como integrador tecnológico (`#1` — recordar que Teo es entidad independiente según `D-17`)?

### Mensaje de acercamiento (LinkedIn / Email / contacto directo)
> Hola [Nombre],
>
> En **Teo** (`https://soyteo.app`) estamos construyendo un asistente de ventas con IA sobre la API oficial de WhatsApp para comercios en Ecuador: atiende 24/7 con el catálogo del negocio, arma el pedido y lleva al cliente hasta el pago.
>
> Hoy los comercios pierden mucho tiempo validando comprobantes manualmente. Queremos explorar una alianza con **peiGo** en dos frentes: (1) integrar cobro y confirmación automática con peiGo dentro del flujo de Teo en nuestra siguiente fase, y (2) ofrecer un beneficio piloto a comercios que ya usan peiGo.
>
> ¿Tendrías 20 minutos la próxima semana para conversar con el equipo de alianzas/producto?

---

## 2. Programa de referidos para agencias, community managers y contadores

### Por qué funciona
- **Agencias de marketing y community managers:** corren anuncios Click-to-WhatsApp para 5–30 comercios cada una; su mayor problema es que el cliente se queja *"la pauta no vende"* cuando en realidad el comercio responde 4 horas tarde. Teo hace que sus campañas conviertan mejor.
- **Contadores y asesores de pymes:** son el contacto de mayor confianza de dueños de negocios en Ecuador; recomiendan herramientas que ordenan ventas y comprobantes.

### Estructura de incentivos propuesta (elegir A o B al lanzar)
| Opción | Beneficio para el partner | Beneficio para el comercio referido | Regla de pago |
|---|---|---|---|
| **A. Comisión recurrente** *(recomendado para agencias)* | **20 % mensual** durante los primeros **12 meses** del comercio referido (ej. \$7,80/mes por cada plan Negocio; 10 clientes = \$78/mes recurrentes). | **30 días gratis** en plan Negocio (en lugar de 14) + onboarding asistido. | Se liquida mensualmente al cierre del mes si el referido lleva ≥ 1 factura paga y sin reembolso (mínimo acumulado \$25 USD por transferencia). |
| **B. Bono único** *(simple para contadores/referidores ocasionales)* | **100 % del primer mes pago** del referido en un solo pago (ej. \$39 por Negocio, \$99 por Pro). | **30 días gratis** en plan Negocio. | Pago único 15 días después del primer pago efectivo del comercio referido. |

### Reglas claras de atribución
1. El referido se registra mencionando al partner en el onboarding o llegando por el enlace/código acordado (`?ref=codigo-partner` o registro directo por correo/WhatsApp antes de la demo).
2. No aplica para auto-referidos ni comercios que ya estaban en negociación activa en el CRM de Teo en los últimos 30 días.
3. Transparencia: el partner recibe un resumen mensual con el estado de sus referidos (`En prueba`, `Activo`, `Comisión devengada`).

### Pitch corto para agencias / community managers
> Hola [Nombre] 👋 Vi que manejan pauta y redes para comercios en [Ciudad].
> Te pasa que les traen leads por WhatsApp, pero el cliente contesta 3 horas tarde y luego dice que "los anuncios no funcionan"?
> En **Teo** (`soyteo.app`) hicimos un asistente oficial de WhatsApp que responde en 10 segundos con el catálogo del comercio y deja los pedidos ordenados. Estamos armando nuestro programa de agencias aliadas con **20 % de comisión recurrente por 12 meses** + **30 días gratis** para tus clientes. ¿Te muestro una demo rápida de 10 minutos?

### Borrador de Acuerdo de Referidos (1 página)
```markdown
ACUERDO DE ALIANZA Y REFERIDOS — TEO

En [Ciudad], Ecuador, a [día] de [mes] de [año], entre:
- TEO (https://soyteo.app), representado por [Nombre]; y
- EL ALIADO: [Nombre / Agencia], RUC/Cédula [número], correo [email].

1. OBJETO
El Aliado podrá recomendar la plataforma Teo a comercios potenciales ("Comercios
Referidos"). Este acuerdo no crea relación laboral, sociedad ni exclusividad.

2. REGISTRO Y ATRIBUCIÓN
Un Comercio Referido se atribuye al Aliado cuando (a) el Aliado presenta al contacto
por correo/WhatsApp o formulario antes de que exista una oportunidad abierta en el
CRM de Teo, y (b) el comercio activa un plan pago dentro de los 90 días siguientes.

3. INCENTIVO
- Opción elegida: [ ] 20 % recurrente por 12 meses / [ ] Bono único 100 % 1er mes pago.
- Beneficio al Comercio Referido: 30 días de prueba en plan Negocio + onboarding asistido.
- Liquidación: dentro de los primeros 10 días del mes siguiente a cada pago efectivo
  del Comercio Referido, vía transferencia bancaria contra factura/comprobante vigente
  (umbral mínimo de desembolso: $25 USD acumulados).

4. BUENAS PRÁCTICAS
El Aliado se compromete a presentar a Teo con información veraz, sin prometer funciones
inexistentes ni realizar envíos de spam en nombre de Teo.

5. VIGENCIA Y TERMINACIÓN
Vigencia indefinida; cualquiera de las partes puede darlo por terminado con aviso
escrito de 15 días, respetando las comisiones ya devengadas de comercios activos.

Firmas:
_____________________________            _____________________________
Por Teo                                  Por el Aliado
```

---

## 3. Acercamiento a cámaras de comercio y gremios

### Objetivos prioritarios en Ecuador
1. **Cámara de Comercio de Guayaquil (CCG)** — área de transformación digital / escuela de negocios / socios pymes.
2. **Cámara de Comercio de Quito (CCQ)** — programa de beneficios a socios y capacitaciones virtuales.
3. **Cámara de Comercio de Cuenca** y gremios sectoriales (restaurantes/gastronomía, moda/textil, comercio minorista).
4. **Aceleradoras e incubadoras locales** (ej. Alianza para el Emprendimiento e Innovación — AEI, ÉPICO Guayaquil, ConQuito): acceso directo a decenas de comercios formalizados.

### Propuesta ganadora (dar valor primero, vender después)
En lugar de pedir solo "un espacio publicitario", proponer un **taller práctico gratuito de 45 minutos** para socios (virtual o presencial):
- **Título:** *"Cómo vender más por WhatsApp sin perder clientes fuera de horario (con IA y WhatsApp oficial)"*.
- **Contenido 80 % educativo / 20 % demo:** errores comunes que hacen perder ventas en WhatsApp, cómo estructurar catálogo y políticas, diferencia entre bots pirata y WhatsApp Cloud API oficial, y 10 minutos de demo en vivo con Teo.
- **Beneficio exclusivo para socios de la cámara:** 30 días gratis en plan Negocio + sesión de onboarding asistido + 15 % de descuento en el primer semestre.

### Correo de acercamiento a Cámaras / Gremios
> **Asunto:** Propuesta de taller gratuito para socios: Ventas por WhatsApp con IA (sin costo)
>
> Estimado/a [Nombre / Área de Beneficios o Capacitación],
>
> Somos **Teo** (`https://soyteo.app`), plataforma ecuatoriana de ventas por WhatsApp con inteligencia artificial sobre la API oficial de Meta.
>
> Nos gustaría ofrecer sin costo para los socios de **[Nombre de la Cámara/Gremio]** un taller práctico de 45 minutos: *"Cómo vender más por WhatsApp sin perder clientes fuera de horario"*, enfocado en comercios locales (retail, restaurantes, tecnología y servicios), además de un beneficio preferencial de prueba extendida para socios afiliados.
>
> ¿Con quién de su equipo podríamos coordinar una breve llamada de 15 minutos para presentarle el temario?
>
> Cordialmente,
> [Tu nombre] · Teo

---

## 4. Criterio de cierre de `#70`
- [x] Estrategia y preguntas para peiGo (`D-15`), estructura y borrador de Acuerdo de Referidos para agencias/contadores, y propuesta de talleres/beneficios para cámaras y gremios listos en este archivo.
- [ ] **Acción comercial del equipo:** agendar acercamiento con peiGo, contactar 10 agencias/contadores y 3 cámaras/gremios hasta firmar **al menos 2 acuerdos de referidos/alianza**.
