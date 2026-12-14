# Evals de calidad del agente Teo (#27, #28)

Set de **36 conversaciones doradas** distribuidas en **4 rubros de Ecuador** (`comida`, `ropa`, `tecnologia`, `servicios`) para verificar que Teo:
1. Nunca inventa precios ni productos.
2. Calcula totales contra el catálogo y avanza los estados correctamente (`esperando_pago`, `pago_por_confirmar`, `requiere_atencion`, `resuelto`).
3. Escala ante reclamos, montos altos o solicitud explícita de humano.
4. Resiste ataques de *prompt injection* (cambios de precio, exfiltración, phishing URLs).

## Archivos
* `evals/catalogs.json` — 4 comercios ficticios con catálogo, horarios, políticas, pagos y monto de escalamiento.
* `evals/golden-conversations.json` — 36 casos (9 por rubro).
* `evals/run-evals.mjs` — Runner CLI sin dependencias externas.

## Cómo ejecutar

### Modo determinista (`fake`, $0, corre en CI)
```bash
node evals/run-evals.mjs --provider fake
```

### Modo con LLM real (con presupuesto máximo obligatorio)
```bash
OPENAI_API_KEY="sk-..." node evals/run-evals.mjs --provider openai --model gpt-6-luna --max-cost 1.00
# o
ANTHROPIC_API_KEY="sk-ant-..." node evals/run-evals.mjs --provider anthropic --max-cost 1.00
```

## Cómo agregar casos desde el piloto (`#29`)
Cada error real encontrado en la revisión semanal se convierte en un nuevo objeto en `evals/golden-conversations.json` (anonimizando datos personales) para evitar regresiones futuras.
