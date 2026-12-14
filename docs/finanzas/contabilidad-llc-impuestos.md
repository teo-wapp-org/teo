# Contabilidad y Obligaciones Tributarias de la LLC — Teo (`#88`)

> Guía operativa para mantener al día la contabilidad y las obligaciones fiscales de una **LLC de un solo miembro extranjero (Foreign-Owned Single-Member LLC) registrada en New Mexico, EE. UU.**, incluyendo el registro ordenado de cobros temporales por Pago Móvil (`#32`).
>
> **Nota importante:** esta guía organiza el proceso y el calendario operativo; **no sustituye asesoría fiscal profesional**. Todas las presentaciones ante el IRS y el análisis de residencia fiscal del dueño deben validarse con un CPA/servicio especializado en EE. UU. y un contador local.

---

## 1. Calendario anual de obligaciones (New Mexico Foreign-Owned SMLLC)

| Obligación | Fecha límite | Qué implica | Penalidad / riesgo si se omite |
|---|---|---|---|
| **IRS Form 5472 + Pro Forma Form 1120** | **15 de abril** de cada año *(prórroga Form 7004 hasta el 15 de octubre)* | Declaración informativa obligatoria para toda LLC de un solo miembro extranjero, **incluso si facturó \$0**, reportando aportes del dueño, retiros y transacciones con partes relacionadas. | **\$25.000 USD** por declaración omitida o tardía (riesgo #1 a evitar). |
| **Renovación del Registered Agent (New Mexico)** | Aniversario de constitución de la LLC | Mantener dirección legal y agente registrado activo en New Mexico para recibir notificaciones oficiales. | Pérdida de *Good Standing* / disolución administrativa. |
| **Reporte estatal anual en New Mexico** | **No aplica** *(verificar anualmente)* | New Mexico no exige *Annual Report* ni *Franchise Tax* estatal para LLCs, pero el Registered Agent sí se renueva cada año. | Confirmar que no haya cambios regulatorios anuales. |
| **BOI Report (FinCEN) / cumplimiento vigente** | Según normativa vigente al momento de alta o cambio de dueño | Verificar con el CPA si el reporte BOI aplica según las exenciones vigentes de FinCEN para entidades domésticas/extranjeras. | Multas diarias si llegara a ser exigible. |
| **Declaración de impuestos en el país de residencia del dueño** | Según calendario fiscal local (ej. ISLR en Venezuela) | Declarar los ingresos percibidos / retiros de la LLC conforme a las leyes del país donde reside el dueño. | Multas e intereses locales. |

---

## 2. Registro de ingresos y gastos desde el día 1

Archivo listo para abrir en Google Sheets o Excel: **[libro-ingresos-gastos.csv](./libro-ingresos-gastos.csv)**.

### Regla crítica para cobros temporales por Pago Móvil (`#32`)
Mientras Pago Móvil se reciba de forma temporal en una cuenta personal del dueño antes de tener cuenta empresarial:
1. **Cada cobro se registra el mismo día** en `libro-ingresos-gastos.csv` con:
   - Comercio y `payment_id` de `/admin/pagos`.
   - Número de referencia bancaria, **monto en Bs**, **tasa oficial BCV del día** y **equivalente en USD**.
   - Columna `cuenta = Personal_Temporal_PagoMovil` y `reclasificado_llc = Pendiente`.
2. **Contabilidad para Form 5472 (transacciones con parte relacionada):**
   - El ingreso pertenece a la **LLC** (no es un ingreso informal personal).
   - Al cierre de cada mes, el monto recibido en la cuenta personal se concilia con el contador como **retiro del dueño (*Owner's Draw / Distribution*)** o se compensa contra **gastos de la LLC pagados por el dueño (*Owner Contribution / Expense Reimbursement*)**.
   - **Nunca mezclar sin registro:** conservar captura del comprobante, referencia de `/admin/pagos` y estado de cuenta mensual en una carpeta por mes (`YYYY-MM/`).
3. **Respaldo para el cliente:** entregar recibo/factura de la LLC en USD indicando el monto y referencia del pago recibido (`#35`).

### Carpeta mensual recomendada (Google Drive / nube cifrada)
```text
Finanzas_Teo_LLC/
  2026/
    2026-12/
      01_Facturas_Proveedores/   (Vercel, Supabase, OpenAI/Gemini, dominio, etc.)
      02_Cobros_Comercios/       (comprobantes y export de /admin/pagos)
      03_Estados_Cuenta/         (bancos, Binance, tarjeta corporativa)
      libro_mensual_2026-12.xlsx
```

---

## 3. Checklist para contratar servicio contable (EE. UU. + local)

### Preguntas para elegir CPA / servicio de LLC extranjera (EE. UU.)
- [ ] ¿Incluye preparación y presentación de **Form 5472 + Pro Forma 1120** (vía fax/e-file autorizado) y confirmación de acuse del IRS?
- [ ] ¿Incluye revisión de **transacciones con parte relacionada** (aportes iniciales del fundador, pagos de proveedores con tarjeta personal antes de tener tarjeta corporativa y cobros temporales de Pago Móvil)?
- [ ] ¿Cuánto cuesta el paquete anual (rango típico de servicios especializados: \$400–\$1.200/año) y qué fecha límite piden los libros cerrados (ideal: enero/febrero)?
- [ ] ¿Asesoran sobre la documentación correcta de **retiros del dueño (*Owner's Draw*)** hacia la cuenta personal?

### Preguntas para el contador en el país de residencia del dueño
- [ ] ¿Cómo declarar los retiros de una LLC estadounidense transparente (*disregarded entity*) como persona natural residente?
- [ ] ¿Qué respaldo contable/bancario exige la normativa local mientras los pagos por Pago Móvil entren temporalmente a una cuenta personal?
- [ ] ¿Conviene abrir una entidad/cuenta local para recaudación en bolívares cuando el volumen crezca?

---

## 4. Criterio de cierre de `#88`
- [x] Calendario anual de obligaciones (Form 5472 + 1120 pro forma, Registered Agent New Mexico), protocolo contable para Pago Móvil + retiros del dueño, checklists para contadores y plantilla [libro-ingresos-gastos.csv](./libro-ingresos-gastos.csv) listos.
- [ ] **Acción del dueño:** contratar el contador/servicio de LLC, agendar el recordatorio de **Form 5472 (15 de abril)** y la renovación del Registered Agent, y consultar tributación personal local.
