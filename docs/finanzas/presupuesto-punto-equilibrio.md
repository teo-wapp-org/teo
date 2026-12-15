# Presupuesto, Punto de Equilibrio y Runway — Teo (`#89`)

> Modelo financiero base de Teo para conocer exactamente **cuántos comercios se necesitan para cubrir costos fijos, costos variables de IA y operación**, comparando la propuesta de precios v1 (`FICHA_TECNICA.md §17.1`) y la propuesta piloto Venezuela (`#36`).
>
> **Hoja editable de 12 meses:** [modelo-financiero-12m.csv](./modelo-financiero-12m.csv) (importable a Google Sheets / Excel).

---

## 1. Costos fijos mensuales (USD)

### Etapa A — Operación Lean (Piloto · fundadores sin sueldo fijo aún)
| Concepto | Costo mensual (USD) | Frecuencia real |
|---|---:|---|
| **Vercel Pro** (1 asiento, obligatorio para uso comercial) | \$20,00 | Mensual |
| **Supabase Pro** (proyecto producción) | \$25,00 | Mensual |
| **Dominio `soyteo.app`** (prorrateo anual ~\$20/año) | \$1,67 | Anual (3 dic) |
| **Resend / Sentry / GitHub / HubSpot CRM** (tiers gratuitos iniciales) | \$0,00 | Mensual |
| **Subtotal infraestructura fija** | **\$46,67** | |
| **Reserva cumplimiento LLC** (Registered Agent ~\$120/año + Form 5472/CPA ~\$600/año) | \$60,00 | Anual (prorrateo) |
| **Total costos fijos Etapa A (Infra + LLC)** | **\$106,67 / mes** | |

### Etapa B — Operación Lanzamiento (+ apoyo comercial/soporte y herramientas)
| Concepto | Costo mensual (USD) |
|---|---:|
| Infraestructura + reserva LLC (Etapa A) | \$106,67 |
| Resend Pro (si > 3.000 correos/mes) + herramientas/pauta inicial | \$150,00 |
| Soporte / ventas medio tiempo (1 persona) | \$500,00 |
| **Total costos fijos Etapa B** | **\$756,67 / mes** |

### Etapa C — Operación con equipo base (+ desarrollo / ventas tiempo completo)
| Concepto | Costo mensual (USD) |
|---|---:|
| Infraestructura ampliada + LLC + herramientas | \$300,00 |
| Equipo base (desarrollo + ventas/soporte) | \$2.200,00 |
| **Total costos fijos Etapa C** | **\$2.500,00 / mes** |

---

## 2. Costos variables por comercio (Unit Economics)

### Costo estimado de IA por mensaje de Teo (con prompt caching y ventana acotada `#22`)
Supuesto promedio por turno del agente (`runAgentTurn`): ~2.500 tokens de entrada (70 % cacheados) + ~250 tokens de salida.

| Proveedor / Modelo | Precio lista (in / out por 1M) | Costo aprox. / turno | 1.000 msgs | 2.500 msgs | 3.000 msgs |
|---|---:|---:|---:|---:|---:|
| **OpenAI `gpt-6-luna`** *(económico)* | \$0,10 / \$0,50 | ~\$0,00025 | \$0,25 | \$0,63 | \$0,75 |
| **Google `gemini-2.5-flash-lite`** | \$0,075 / \$0,30 | ~\$0,00018 | \$0,18 | \$0,45 | \$0,54 |
| **Google `gemini-2.5-flash`** | \$0,15 / \$0,60 | ~\$0,00035 | \$0,35 | \$0,88 | \$1,05 |
| **OpenAI `gpt-6.1-terra`** *(premium)* | \$1,00 / \$5,00 | ~\$0,00250 | \$2,50 | \$6,25 | \$7,50 |

> **Meta de margen (`§17.1` y `/admin/salud`):** el costo de IA nunca debe superar el **20 %** del precio del plan. Con `gpt-6-luna` o `gemini-2.5-flash`, el costo real queda por debajo del **5 %** del plan Negocio — dejando margen amplio para visión en comprobantes y picos de uso.

### Margen de contribución neto por comercio activo (plan gancho **Negocio**)
Asumiendo un uso promedio del **65 % del cupo**, modelo económico (`gpt-6-luna` / `gemini-2.5-flash`) + lectura de comprobantes + ~3 % de fricción de cobro/comisión (promedio entre Pago Móvil/Binance/pasarela):

| Escenario de precio | Precio plan Negocio | Costo IA est. | Fricción cobro (3 %) | Margen contribución / comercio | % Margen bruto |
|---|---:|---:|---:|---:|---:|
| **Propuesta Piloto VE (`#36`: \$12 / \$20 / \$49)** | **\$20,00** | \$1,00 | \$0,60 | **\$18,40** | **92,0 %** |
| **Propuesta v1 (`§17.1`: \$19 / \$39 / \$99)** | **\$39,00** | \$1,50 | \$1,17 | **\$36,33** | **93,2 %** |

*(Con `gpt-6.1-terra` al 65 % del cupo, el costo de IA sube a ~\$4,80 en plan Negocio: sigue siendo viable en \$39 con 84 % de margen, pero en \$20 superaría el 20 % — por eso `#36` propone `gpt-6-luna` o `gemini-2.5-flash` para precios de entrada \$12/\$20/\$49).*

---

## 3. Punto de equilibrio (*Break-even*)

$$\text{Comercios necesarios} = \left\lceil \frac{\text{Costos fijos mensuales}}{\text{Margen de contribución por comercio}} \right\rceil$$

| Meta a cubrir | Costo fijo / mes | Con plan Negocio **\$20** (margen \$18,40) | Con plan Negocio **\$39** (margen \$36,33) |
|---|---:|---:|---:|
| **1. Solo infraestructura** (Vercel + Supabase + dominio) | \$46,67 | **3 comercios** (\$60 MRR) | **2 comercios** (\$78 MRR) |
| **2. Infraestructura + cumplimiento LLC** (Etapa A) | \$106,67 | **6 comercios** (\$120 MRR) | **3 comercios** (\$117 MRR) |
| **3. Operación Lanzamiento** (Etapa B: +soporte/pauta) | \$756,67 | **42 comercios** (\$840 MRR) | **21 comercios** (\$819 MRR) |
| **4. Equipo base completo** (Etapa C) | \$2.500,00 | **136 comercios** (\$2.720 MRR) | **69 comercios** (\$2.691 MRR) |

---

## 4. Proyección de MRR y Runway (12 meses · escenario Base)

Escenario conservador-realista con precio medio **\$25/comercio** (mezcla de Emprende, Negocio y Pro en el piloto Venezuela/Ecuador), churn mensual del **5 %** y transición progresiva de Etapa A → Etapa B al mes 6:

| Mes | Comercios pagos activos | MRR (USD) | Costo variable (USD) | Costo fijo (USD) | Flujo neto mes (USD) | Caja acumulada (con \$1.500 inicial) |
|---:|---:|---:|---:|---:|---:|---:|
| M1 (Piloto) | 0 *(4 pilotos gratis)* | \$0 | \$12 | \$107 | -\$119 | \$1.381 |
| M2 | 3 | \$75 | \$12 | \$107 | -\$44 | \$1.337 |
| M3 | 6 | \$150 | \$18 | \$107 | +\$25 | \$1.362 |
| M4 | 10 | \$250 | \$25 | \$107 | +\$118 | \$1.480 |
| M5 | 15 | \$375 | \$34 | \$107 | +\$234 | \$1.714 |
| M6 | 22 | \$550 | \$46 | \$357 *(+pauta/herr.)* | +\$147 | \$1.861 |
| M9 | 45 | \$1.125 | \$90 | \$757 *(Etapa B)* | +\$278 | \$2.530 |
| M12 | 75 | \$1.875 | \$150 | \$757 *(Etapa B)* | +\$968 | \$4.890 |

### Conclusión de Runway
- Con un capital inicial de **\$1.000–\$1.500 USD** en Etapa A (operación lean), Teo tiene **más de 10 meses de runway incluso con \$0 de ingresos**, y alcanza **punto de equilibrio operativo (Infra + LLC) con solo 3 a 6 comercios pagos** (meses 2–3).
- Regla de disciplina financiera: **no escalar a Etapa B ni Etapa C antes de superar el 70 % de los comercios de punto de equilibrio** de la etapa siguiente.

---

## 5. Criterio de cierre de `#89`
- [x] Costos fijos por etapa, costo variable por comercio (con comparativa de modelos OpenAI/Gemini), punto de equilibrio para ambos esquemas de precio, proyección a 12 meses y hoja editable [modelo-financiero-12m.csv](./modelo-financiero-12m.csv) completos.
