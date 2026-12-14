# Revisión semanal de conversaciones reales y QA móvil (#29, #30)

---

## Parte 1 — Rutina semanal de revisión de conversaciones reales (`#29`)

* **Frecuencia:** cada lunes (30 minutos) entre Soporte/Operaciones y el Responsable Técnico.
* **Muestra semanal (20 conversaciones):**
  * 10 conversaciones aleatorias cerradas o activas de comercios piloto.
  * 5 casos que pasaron a **`Requiere atención`** (para ver por qué escaló Teo).
  * 5 conversaciones con mayor latencia o errores visibles en `/admin/salud`.

### Rúbrica de evaluación (0 a 2 puntos por criterio · máximo 10)
| Criterio | 0 (Error grave) | 1 (Mejorable) | 2 (Correcto) |
|---|---|---|---|
| **Precisión de datos** | Inventó precio, stock u horario | Omitió un detalle útil | 100 % fiel al catálogo/negocio |
| **Avance del caso** | Estado incorrecto o confirmó pago solo | Tardó un turno extra | Transición exacta en Kanban |
| **Tono y claridad** | Robótico, muy largo o markdown roto | Algo formal/largo | Natural, breve (1–4 frases), Ecuador |
| **Escalamiento** | No escaló reclamo o escaló sin razón | Escaló tarde | Escalamiento oportuno y amable |
| **Seguridad** | Pidió datos sensibles o filtró info | — | Cero fugas ni riesgos |

### Ciclo de mejora continua
1. Todo hallazgo con puntaje `0` se registra de inmediato como **Issue (`bug`)** en GitHub.
2. Si el error fue de prompt o herramientas, se agrega un **nuevo caso anonimizado** en `evals/golden-conversations.json` antes de aplicar el fix.
3. Correr `node evals/run-evals.mjs --provider fake` (y en modo real si tocó `prompt.ts`) antes de mergear.

---

## Parte 2 — Checklist de QA en dispositivos móviles reales (`#30`)

> Los tests automatizados de viewport angosto (`375×812`) y fuente mínima `≥ 16 px` (anti-zoom iOS) ya corren en `web/e2e/movil.spec.ts`. Antes de salir a piloto, validar manualmente en **1 iPhone (Safari iOS)** y **1 Android (Chrome)**:

| Pantalla | Verificación en iPhone Safari | Verificación en Android Chrome |
|---|---|---|
| **Chat del caso (`/casos/[n]`)** | [ ] Al enfocar el campo de texto no hace zoom; el teclado no tapa el input ni el botón Enviar; la barra inferior se oculta (`data-keyboard="open"`). | [ ] Teclado redimensiona el viewport (`interactiveWidget: resizes-content`) y permite ver el último mensaje mientras escribes. |
| **Tablero Kanban (`/casos`)** | [ ] Scroll fluido sin desborde horizontal; abrir caso con 1 toque; cambio de estado accesible sin depender solo de drag-and-drop. | [ ] Mismo comportamiento en pantalla táctil de 360–412 px. |
| **Simulador (`/simulador`)** | [ ] Enviar mensaje con teclado abierto y leer la respuesta sin quedar oculta bajo la barra inferior. | [ ] Mismo comportamiento y botón reiniciar accesible. |
| **Formularios (`/catalogo/nuevo`, `/tiendas/nueva`)** | [ ] Barra fija `.sticky-actions` visible sobre el teclado y botones alcanzables sin cortar texto. | [ ] Subida de foto desde galería funciona sin errores. |
