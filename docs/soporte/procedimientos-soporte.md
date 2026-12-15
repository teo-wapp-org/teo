# Procedimientos internos de soporte — Teo (#74)

> Guía operativa para el equipo de soporte durante el piloto y operación diaria.

---

## 1. Registro de tickets y herramienta recomendada
* **Para el piloto (esfuerzo bajo, $0):** usar el buzón `soporte@soyteo.app` conectado a una herramienta gratuita con tickets por correo (recomendado: **Freshdesk Free** o **HelpScout / Zoho Desk Free**, o en etapa muy temprana un tablero simple con etiquetas por comercio).
* **Regla de oro:** toda consulta que llega por WhatsApp o correo debe quedar registrada como ticket con:
  1. **Comercio (`slug`)** y plan (`Gratis`, `Emprende`, `Negocio`, `Pro`).
  2. **Severidad:**
     * `S1 · Crítico` — WhatsApp caído o Teo respondiendo precios incorrectos (respuesta inmediata).
     * `S2 · Alto` — Error al importar catálogo, conectar número o confirmar pagos.
     * `S3 · Normal` — Dudas de uso, ajustes de tono o sugerencias.
  3. **Estado:** `Nuevo` → `En análisis` → `Esperando comercio` / `Escalado a técnico` → `Resuelto`.

### SLA objetivo por plan (horario L–V, 09:00–18:00 `America/Guayaquil`)
| Plan | Nivel | Primera respuesta |
|---|---|---|
| Gratis | Email | ≤ 48 h hábiles |
| Emprende | Email | ≤ 24 h hábiles |
| Negocio | Prioritario | ≤ 4 h hábiles |
| Pro | Dedicado | ≤ 1 h hábil |

---

## 2. Uso del rol `soporte` en `/admin` e impersonación en solo lectura
El rol `soporte` en `/admin` es **estrictamente de solo lectura** (no puede alterar planes, secretos ni configuraciones).

### Cómo diagnosticar un comercio sin tocar nada
1. Entra a `/admin` y selecciona el comercio desde la lista o el selector superior.
2. Verifica primero en la ficha del comercio:
   * Estado (`onboarding`, `activo`, `suspendido`).
   * Plan asignado y consumo mensual de mensajes.
   * Estado de conexión de WhatsApp.
3. Haz clic en **Ver panel del comercio** para entrar en **impersonación en solo lectura** (aparecerá la barra amarilla: *“Estás viendo [Comercio] como equipo Teo (solo lectura)”*).
4. Revisa lo necesario (catálogo, horarios, formas de pago, casos en Kanban o historial del chat) sin modificar datos.
5. Si se requiere un cambio administrativo (suspender, cambiar plan o tocar secretos), escálalo a un **Superadmin**.

---

## 3. Respuestas predefinidas (macros)

### Macro 1 — Acuse de recibo inicial
> ¡Hola [Nombre]! Recibimos tu consulta sobre **[Comercio]**. Ya la estamos revisando y te respondemos en breve. Si tienes una captura de pantalla o el número de caso, compártenosla por aquí para agilizar.

### Macro 2 — Teo no responde a un mensaje
> Revisamos tu panel y te recomiendo confirmar 3 puntos rápidos:
> 1. En **Configuración → WhatsApp**, que el estado aparezca como **Conectado**.
> 2. En **Configuración → Teo**, que el asistente esté activo (no pausado).
> 3. Dentro del caso puntual, que no esté cambiado a modo **Humano**.
> Aquí tienes la guía paso a paso: `https://soyteo.app/ayuda/errores-comunes-whatsapp`

### Macro 3 — Importar catálogo desde Excel/CSV
> Puedes cargar tu catálogo masivamente desde **Catálogo → Importar** con un archivo `.xlsx` o `.csv`. Asegúrate de que los precios sean numéricos en USD (ej. `18.50`) sin símbolos ni texto adicional. Guía completa: `https://soyteo.app/ayuda/importar-catalogo-csv-excel`

### Macro 4 — Cupo de mensajes agotado
> Al llegar al 100 % de mensajes de tu plan, tu WhatsApp **no se corta**: Teo pasa automáticamente a **modo copiloto** (te sugiere qué responder y tú envías). Si deseas volver a respuestas automáticas antes del próximo ciclo, podemos subir tu plan o añadir un paquete extra.

### Macro 5 — Ventana de 24 horas de WhatsApp
> Meta permite enviar mensajes libres dentro de las **24 horas** siguientes al último mensaje de tu cliente. Pasado ese tiempo, el envío queda bloqueado por política oficial de WhatsApp hasta que el cliente vuelva a escribir. Más detalles: `https://soyteo.app/ayuda/ventana-24-horas-whatsapp`

### Macro 6 — Escalamiento a técnico (aviso al comercio)
> Gracias por la información. Ya escalamos tu caso a nuestro equipo técnico con todos los detalles de **[Comercio]**. Te avisamos apenas tengamos la solución o una actualización.

### Macro 7 — Cierre de ticket
> ¡Genial que ya quedó resuelto! Marcamos esta consulta como cerrada. Si necesitas algo más para tu comercio, escríbenos cuando quieras.

---

## 4. Plantilla de escalamiento a técnico (información mínima obligatoria)
Antes de pasar un incidente a desarrollo, completar siempre todos estos campos:

```markdown
## Escalamiento técnico
- **Comercio (nombre y slug):** [Ej. Café Ñandú / cafe-nandu]
- **Plan y severidad:** [Ej. Negocio · S1]
- **Número de caso (si aplica):** [Ej. Caso #42]
- **ID de mensaje WhatsApp (`wamid`, si aplica):** [wamid.HBg...]
- **Fecha y hora exacta (Ecuador):** [YYYY-MM-DD HH:MM]
- **Qué esperaba el comercio vs. qué ocurrió:** [2–3 líneas claras]
- **Pasos para reproducir:** [1, 2, 3]
- **Verificado en impersonación (/admin):** [Sí/No + hallazgo]
- **Captura / evidencia adjunta:** [enlace o imagen]
```
