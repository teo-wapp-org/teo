# Programa Piloto de Teo — 3 a 5 Comercios (`#68`)

> Guía operativa completa para reclutar, incorporar, acompañar durante **4 semanas** y medir el éxito de los primeros **3 a 5 comercios piloto** (`FICHA_TECNICA.md §16, D-14`).
>
> **Regla de arranque:** todo comercio piloto comienza en **modo copiloto** (1–2 semanas) y pasa a **piloto automático** solo cuando dueño y equipo Teo validan la calidad de respuestas.

---

## 1. Criterios de selección de los 3–5 comercios

Para que el piloto valide de verdad a Teo (y no solo un caso aislado), seleccionar **al menos 3 rubros distintos** del ICP (`docs/ventas/icp-y-rubros.md`):

| Criterio | Requisito mínimo | Por qué importa |
|---|---|---|
| **Diversidad de rubro** | Ideal: 1 comida/cafetería, 1 ropa/retail, 1 tecnología/accesorios, 1 servicios (y 1 comercio adicional multi-tienda o alto volumen). | Prueba variantes, envíos, horarios, pagos y escalamientos reales. |
| **Volumen mínimo** | ≥ 15 conversaciones/día por WhatsApp (ideal 25–80/día). | Genera datos estadísticamente útiles en 4 semanas. |
| **Catálogo estructurable** | 15 a 300 productos/servicios con precios claros en USD. | Permite completar el onboarding en < 30 minutos. |
| **Compromiso del dueño** | Disposición a asistir a 1 sesión de onboarding (30 min) + 4 reuniones semanales (20 min) y confirmar pagos en el panel. | Sin uso real del Kanban no se pueden medir KPIs de conversión. |
| **Número WhatsApp listo** | Número apto para WhatsApp Cloud API (o número secundario/coexistencia según fase de `#105`). | Evita trabas operativas en el día 1. |

### Matriz de selección rápida (puntaje 1–5 por columna)
| Comercio | Rubro | Chats/día | Catálogo listo | Compromiso dueño | WhatsApp listo | Total (/25) | Decisión |
|---|---|---:|---:|---:|---:|---:|---|
| Ejemplo: Café Sol | Comida | 4 | 5 | 5 | 4 | 18 | Seleccionado |
| | | | | | | | |

---

## 2. Cronograma del piloto (4 semanas)

### Semana 0 — Selección y onboarding asistido (Días -3 a 0)
- [ ] Firmar el **Acuerdo de Programa Piloto** (Sección 3).
- [ ] Crear cuenta en `https://soyteo.app/registro` y asignar plan **Negocio** en `/admin/comercios/[id]` con vigencia de 30 días sin costo.
- [ ] Ejecutar el guion de **onboarding asistido de 30 min** (`docs/soporte/onboarding-asistido.md`):
  - Perfil del negocio, tiendas (Google Places si aplica) y horarios reales.
  - Catálogo (carga inicial o CSV/Excel) + al menos 1 foto por producto estrella.
  - Formas de pago, política de envío/cambios y 5–10 FAQs frecuentes.
  - Probar **5 escenarios en el Simulador** (`/app/[org]/simulador`): consulta de precio, producto agotado, pedido completo con envío, fuera de horario y pedido de hablar con humano.
- [ ] Conectar WhatsApp y dejar a Teo inicialmente en **modo copiloto** (sugerencias activas, envío manual del operador).

### Semanas 1 y 2 — Fase Copiloto (validación controlada)
- **Objetivo:** calibrar catálogo, tono, políticas y reglas de escalamiento sin riesgo ante clientes reales.
- **Acciones:**
  - El equipo del comercio usa el Kanban y las **respuestas sugeridas por Teo**.
  - Revisión diaria los primeros 3 días y reunión semanal #1 y #2 (20 min).
  - Ajustar FAQs, descripciones de productos y umbrales de escalamiento con base en conversaciones reales (`docs/qa/revision-semanal-y-movil.md`).
- **Criterio para pasar a piloto automático (fin de semana 2):**
  - Uso o edición ligera de sugerencias `> 50 %`.
  - **0 incidentes** de precio inventado o confirmación errónea de pago.
  - Aprobación explícita del dueño del comercio.

### Semanas 3 y 4 — Fase Piloto Automático (operación real)
- **Objetivo:** medir autonomía real, conversión, velocidad y costo de IA por comercio.
- **Acciones:**
  - Activar respuesta automática de Teo (en horario completo o comenzando fuera de horario + luego 24/7).
  - Monitorear diariamente `/admin/salud` (latencia p95, tasa de error, escalamiento y costo de IA vs precio del plan).
  - Reuniones semanales #3 y #4 (20 min).
  - Al cierre de la semana 4: presentar el **Informe Final del Piloto** (Sección 5), pedir testimonio/caso de éxito y activar transición al plan pago (con beneficio de adoptante temprano).

---

## 3. Borrador de Acuerdo de Programa Piloto

> *Texto operativo listo para convertir a PDF / Google Docs y firmar (físico o digital) con cada comercio piloto. Revisar con asesor legal una vez constituida la empresa (`#1`).*

```markdown
ACUERDO DE PARTICIPACIÓN EN EL PROGRAMA PILOTO DE TEO

En [Ciudad], Ecuador, a [día] de [mes] de [año], acuerdan:

1. PARTES
- EL PROVEEDOR: Equipo Teo (en adelante "Teo", sitio web https://soyteo.app),
  representado por [Nombre y cédula].
- EL COMERCIO PILOTO: [Razón social / Nombre comercial], con RUC/Cédula [número],
  representado por [Nombre] (en adelante "el Comercio").

2. OBJETO Y DURACIÓN
Teo otorga al Comercio acceso al Programa Piloto de la plataforma Teo (plan Negocio:
hasta 3.000 mensajes respondidos por Teo al mes, hasta 5 usuarios, 3 tiendas, catálogo,
Kanban y lectura de comprobantes con IA) durante cuatro (4) semanas calendario desde la
fecha de activación de WhatsApp, sin costo de suscripción durante el piloto.

3. COMPROMISOS DE TEO
a) Realizar una sesión de configuración asistida (30 min) para cargar catálogo, tiendas,
   horarios, políticas y conectar WhatsApp.
b) Acompañar el arranque en modo copiloto (semanas 1–2) y activar el modo automático
   (semanas 3–4) únicamente con aprobación del Comercio.
c) Brindar soporte prioritario vía canal acordado durante el piloto y realizar una
   reunión semanal de 20 minutos para revisar métricas y ajustar el asistente.
d) Tratar los datos de clientes del Comercio en calidad de encargado del tratamiento,
   conforme a la LOPDP de Ecuador y la Política de Privacidad publicada en
   https://soyteo.app/privacidad.

4. COMPROMISOS DEL COMERCIO
a) Mantener actualizado su catálogo, precios, stock y horarios durante las 4 semanas.
b) Utilizar el panel de Teo para gestionar sus conversaciones y confirmar pagos
   manualmente (Teo nunca confirma transferencias sin aprobación humana).
c) Participar en las 4 reuniones semanales de seguimiento (20 minutos) y compartir
   retroalimentación honesta sobre errores, mejoras y resultados.
d) Cumplir las políticas de comercio de WhatsApp Business (no ofrecer productos
   restringidos ni realizar envíos masivos sin consentimiento).

5. CASO DE ÉXITO Y CONFIDENCIALIDAD (OPCIONAL)
[ ] El Comercio autoriza a Teo a usar su nombre comercial, logo y resultados
    agregados (sin datos personales de clientes) como caso de éxito.
[ ] El Comercio prefiere mantenerse anónimo (ej. "Tienda de ropa en Guayaquil").

6. CONTINUIDAD AL FINALIZAR EL PILOTO
Al completar las 4 semanas, el Comercio no tiene obligación de permanencia: puede
cancelar sin penalidad, continuar en el plan Gratis o pasar a un plan pago con un
beneficio de adoptante temprano de [30 % de descuento durante los primeros 6 meses /
2 meses gratis en plan anual].

Firmas:
_____________________________            _____________________________
Por Teo                                  Por el Comercio Piloto
Nombre:                                  Nombre:
Fecha:                                   Fecha:
```

---

## 4. Agenda de reuniones semanales (20 minutos)

| Minutos | Tema | Preguntas / revisión concreta |
|---|---|---|
| **0–5** | **Pulso del dueño** | ¿Qué fue lo mejor de esta semana con Teo? ¿Hubo alguna respuesta que no te gustó? |
| **5–12** | **Métricas reales** | Revisar en `/app/[org]/metricas` y `/admin/salud`: chats totales, casos que llegaron a pago, ventas confirmadas, autonomía, latencia p95 y tasa de escalamiento. |
| **12–17** | **Ajustes en vivo** | Revisar 3–5 conversaciones escaladas o corregidas → agregar FAQs, ajustar tono o aclarar políticas/precios en el momento. |
| **17–20** | **Siguiente paso** | Definir la acción de la semana (ej. activar fuera de horario, subir fotos faltantes, pasar a automático en semana 3). |

---

## 5. Plantilla de Informe Final del Piloto (KPIs de `FICHA_TECNICA.md §16`)

Completar al finalizar la Semana 4 consolidando todos los comercios piloto:

### A. Resumen de KPIs de producto vs meta
| KPI (`§16`) | Definición | Meta inicial | Comercio 1 | Comercio 2 | Comercio 3 | Promedio piloto | ¿Cumple? |
|---|---|---|---:|---:|---:|---:|---|
| **Conversión** | `confirmado` / casos de venta | **> 25 %** | | | | | ☐ |
| **Llegada a pago** | `esperando_pago` / casos de venta | **> 40 %** | | | | | ☐ |
| **Autonomía de Teo** | cerrados sin intervención humana / cerrados | **> 60 %** | | | | | ☐ |
| **Primera respuesta** | latencia hasta 1er mensaje de Teo | **p95 < 15 s** | | | | | ☐ |
| **Uso de sugerencias** | sugerencias usadas o editadas / mostradas | **> 50 %** | | | | | ☐ |
| **Confirmación de pago** | `pago_por_confirmar` → `confirmado` | **< 2 h** | | | | | ☐ |
| **Activación (7 días)** | WhatsApp conectado y ≥ 1 venta en 7 días | **≥ 80 % comercios** | | | | | ☐ |

### B. Unit economics de IA (`/admin/salud`)
| Comercio | Plan asignado | Mensajes Teo (30 d) | Costo IA estimado (USD) | Costo por mensaje (USD) | % sobre precio del plan (Meta ≤ 20 %) |
|---|---|---:|---:|---:|---:|
| Comercio 1 | Negocio (\$39) | | | | |
| Comercio 2 | Negocio (\$39) | | | | |
| Comercio 3 | Negocio (\$39) | | | | |

### C. Criterio Go / No-Go para Lanzamiento Público (Fase 2)
- [ ] Al menos **3 comercios** completaron las 4 semanas con datos reales.
- [ ] **0 fallos críticos** de seguridad, aislamiento multi-tenant o precios inventados sin escalar.
- [ ] Al menos **2 de los 3 comercios** deciden quedarse en un plan pago al cerrar el piloto.
- [ ] El costo promedio de IA es **≤ 20 %** del ingreso del plan (o se ajustaron modelo/cupos con base en los datos).
- [ ] Se documentaron los **top 5 aprendizajes** y mejoras priorizadas para el backlog.

### D. Aprendizajes y testimonios
- **Qué funcionó mejor:** …
- **Qué frenó ventas o generó fricción:** …
- **Funciones más pedidas (candidatas a Fase 2):** …
- **Testimonio autorizado (cita textual + nombre + comercio):** …

---

## 6. Criterio de cierre de `#68`
- [x] Criterios de selección, cronograma de 4 semanas, Acuerdo de Programa Piloto firmable, agenda semanal y plantilla de Informe Final con KPIs de `§16` listos en este archivo.
- [ ] **Acción operativa del equipo:** ejecutar el piloto con 3–5 comercios reales durante 4 semanas y completar el Informe Final arriba.
