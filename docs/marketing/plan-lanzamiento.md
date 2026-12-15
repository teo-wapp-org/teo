# Plan de lanzamiento público — Teo (#65)

> **Estado:** borrador operativo listo para aprobar fecha exacta, presupuesto final y oferta con fundadores (depende de completar los bloqueantes de Fase 0 y los primeros casos del piloto en Fase 1).

---

## 1. Prerrequisitos antes de fijar la fecha de lanzamiento (Día D)
- [ ] Empresa constituida (S.A.S. + RUC) y pasarela de pagos activa (`#2`, `#33`).
- [ ] Meta Tech Provider / Embedded Signup operativo (o plan B BSP) (`#13`/`#14`).
- [ ] Al menos **3 comercios piloto** con 2+ semanas en producción y testimonios autorizados (`#68`).
- [ ] Landing optimizada con precios finales, video demo de 2 min y analítica activa (`#62`, `#64`, `#36`).
- [ ] Canales de soporte (`soporte@soyteo.app`, WhatsApp de Teo) y Centro de Ayuda publicados (`#72`, `#73`).

---

## 2. Oferta de lanzamiento
* **Entrada sin fricción:** **14 días gratis** sin tarjeta + acceso inmediato al simulador.
* **Incentivo de lanzamiento (primeros 30 comercios pagos):**
  * **Onboarding asistido gratuito** (sesión 1:1 de 30 min para cargar catálogo y conectar WhatsApp).
  * **Precio fundador:** 2 meses gratis en pago anual (o 25 % de descuento los primeros 3 meses en mensual).

---

## 3. Cronograma de lanzamiento (4 semanas)

| Etapa | Ventana | Acciones clave |
|---|---|---|
| **Pre-lanzamiento** | T-14 a T-7 | Publicar casos del piloto en la landing; activar píxel/analítica con consentimiento; preparar 6 anuncios (3 videos demo cortos + 3 carruseles por rubro); lista de espera con comercios interesados. |
| **Calentamiento** | T-6 a T-1 | Enviar correo a lista de espera y contactos cercanos; publicar conteo regresivo en IG/TikTok/LI; verificar capacidad de soporte y monitoreo (Sentry + alertas). |
| **Día D y Semana 1** | T0 a T+7 | Lanzamiento oficial en redes, LinkedIn de fundadores, grupos de emprendedores en Ecuador y activación de pauta en Meta Ads (Click-to-WhatsApp + tráfico a `soyteo.app/registro`). Demo en vivo (webinar corto de 20 min el día T+3). |
| **Optimización** | T+8 a T+21 | Cortar anuncios con CPL alto, duplicar los rubros que mejor conviertan, seguimiento personal a registros que no completaron catálogo ni WhatsApp. |

---

## 4. Canales y presupuesto referencial (Mes 1)

| Canal | Enfoque | Presupuesto sugerido (USD/mes) | Meta estimada |
|---|---|---|---|
| **Meta Ads (IG + FB)** | Campañas a comercios en Quito, Guayaquil y Cuenca (segmento dueños de PYMES / retail / gastronomía) | $300 – $600 | 120 – 250 registros |
| **TikTok Ads / Boost orgánico** | Impulsar los 2 Reels de demo con mejor retención orgánica | $100 – $150 | 40 – 80 registros |
| **Orgánico (IG, TT, LI, comunidades)** | Calendario del Mes 1 (`#63`) + publicaciones de fundadores | $0 | 30 – 60 registros |
| **Outreach directo y alianzas** | Demostraciones 1:1 con comercios locales, cámaras/ferias y agencias de marketing | $0 – $100 | 15 – 30 demos |
| **Total sugerido Mes 1** | | **$400 – $850** | **200+ registros** |

*(Escala a validar según runway en `#89`.)*

---

## 5. Metas y seguimiento semanal

### Embudo objetivo (primeros 30 días tras lanzamiento)
1. **Visitas únicas a `soyteo.app`:** 2.500+
2. **Registros creados:** 150 – 200 (conversión objetivo ≥ 6 %)
3. **Comercios activados** (catálogo cargado + prueba en simulador o WhatsApp conectado): ≥ 35 % de los registros (50–70 comercios)
4. **Comercios pagos al finalizar los 14 días:** 15 – 25 comercios (MRR inicial objetivo: **$500 – $1.000 USD**)

### Rutina de revisión semanal (cada lunes, 30 min)
| Indicador | Fuente | Umbral de alerta | Acción si cae por debajo |
|---|---|---|---|
| Visitas y conversión a registro | Analítica web (`soyteo.app`) | < 4 % | Ajustar titular del hero / creatividad del anuncio |
| % que carga catálogo en 24 h | `/admin` (Supabase) | < 35 % | Enviar mensaje de onboarding asistido al día 1 |
| % que conecta WhatsApp en 7 días | `/admin` (Supabase) | < 20 % | Revisar fricción en Embedded Signup / ofrecer llamada |
| Costo por registro (CPL) | Meta Ads Manager | > $5 USD | Rotar creatividades y afinar audiencia por rubro |
| Conversión de prueba a pago | Pasarela + `/admin` | < 15 % | Entrevistar a 5 comercios que no convirtieron |
