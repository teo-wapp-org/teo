# Políticas Internas, Seguridad y Esquema de Contratación — Teo (`#86`)

> Reglas claras de convivencia, confidencialidad, seguridad de la información, uso de IA y cumplimiento administrativo para todo el equipo de Teo.

---

## 1. Confidencialidad y seguridad de la información

1. **Datos de comercios y sus clientes:** las conversaciones de WhatsApp, teléfonos, comprobantes de pago y catálogos pertenecen a cada comercio. Solo se consultan cuando es estrictamente necesario para soporte o debugging autorizado.
2. **Prohibido compartir credenciales por chat:** claves API, tokens, contraseñas o archivos `.env` nunca se envían por WhatsApp, Slack ni correo; se administran exclusivamente en Supabase Vault y el gestor de contraseñas del equipo.
3. **2FA obligatorio y dispositivos protegidos:** toda cuenta de trabajo requiere 2FA activo, bloqueo automático de pantalla y disco cifrado en el computador de trabajo.
4. **Propiedad intelectual:** todo código, prompt, plantilla, diseño o documento producido para Teo es propiedad de la empresa y no puede reutilizarse en proyectos de terceros sin autorización escrita.
5. **Reporte inmediato de incidentes:** ante sospecha de fuga de clave, pérdida de dispositivo o error de acceso, avisar al fundador/responsable técnico en menos de 1 hora para ejecutar los runbooks (`docs/operaciones/runbooks-incidentes.md`).

---

## 2. Política de uso de herramientas de IA por el equipo

Teo fomenta el uso de herramientas de IA para programar, redactar y analizar más rápido, bajo **4 reglas inviolables**:
- **Nunca pegar datos personales reales (PII) ni comprobantes de clientes** (nombres, teléfonos, cédulas, fotos de transferencias) en chats públicos de IA con entrenamiento activado. Usar datos ficticios o anonimizados.
- **Nunca pegar secretos ni tokens** (`sk-...`, `AIza...`, `sbp_...`, `service_role`, tokens de WhatsApp) en ningún prompt.
- **Revisión humana obligatoria:** el autor es 100 % responsable de todo código, texto legal o respuesta a clientes asistida por IA (debe pasar lint, tests y revisión de criterios).
- **Respeto a licencias:** no copiar código propietario de terceros ni repositorios de referencia sin autorización (ver `D-00` en `FICHA_TECNICA.md`).

---

## 3. Horarios, comunicación y forma de trabajo

- **Modalidad:** 100 % remota y orientada a resultados, con núcleo de coincidencia en horario laboral **Lunes a Viernes, 09:00 a 18:00 (`America/Caracas` / UTC-4)** para soporte, demos y coordinación.
- **Comunicación asíncrona por defecto:**
  - Tareas técnicas y producto → **GitHub Issues / Project #2** (estado siempre actualizado).
  - Incidentes urgentes (P0/P1) → canal directo inmediato + registro posterior en el runbook.
  - Reunión semanal breve (30 min, lunes): repaso de métricas (`/admin/metricas`, `/admin/salud`), prioridades de la semana y bloqueos.
- **Transparencia:** avisar con anticipación cualquier ausencia planificada y dejar respaldo en el equipo si se cubre soporte o guardia técnica.

---

## 4. Remuneración, comisiones y beneficios

- **Moneda de referencia:** **USD** (pagos mensuales o quincenales según contrato, contra factura o recibo de honorarios).
- **Esquema comercial (ventas):** base acordada + comisión sobre **comercios pagos efectivos** (liquidada tras validar el primer pago del comercio en `/admin/pagos`, sin retroactivos por reembolsos o bajas en el mismo mes).
- **Revisiones de compensación:** revisión semestral ligada a hitos de MRR y desempeño medible por KPIs del rol.
- **Beneficios iniciales:** trabajo 100 % remoto, horario flexible fuera de ventanas de soporte/demos y presupuesto anual de formación/herramientas técnicas una vez alcanzada la Etapa B de rentabilidad.

---

## 5. Cumplimiento laboral, contratistas y nómina

Dependiendo de la modalidad en que opere la entidad contratante, se aplica el esquema correspondiente (siempre validado con contador):

### A. Contratistas internacionales contratados por la LLC en EE. UU. *(esquema principal en Fase 1)*
- Contrato de prestación de servicios (*Independent Contractor Agreement* con IP + NDA).
- Recolección y archivo del formulario **IRS W-8BEN** (persona natural no estadounidense) antes del primer pago.
- Pago en USD contra invoice/recibo mensual del contratista, registrado en `docs/finanzas/libro-ingresos-gastos.csv`.
- Cada contratista es responsable de sus obligaciones fiscales y seguridad social en su país de residencia.

### B. Relación laboral local (si se contrata bajo entidad ecuatoriana o venezolana en el futuro)
- **Si opera en Ecuador:** contrato registrado en el SUT (Ministerio del Trabajo), **afiliación al IESS desde el día 1**, pago puntual de roles mensuales, décimo tercer/cuarto sueldo y fondos de reserva según el Código de Trabajo.
- **Si opera con entidad local en Venezuela:** cumplimiento de LOTTT, IVSS, FAOV, INCES y recibos de pago conforme a asesoría laboral local.

---

## 6. Criterio de cierre de `#86`
- [x] Políticas de confidencialidad, seguridad de la información, uso seguro de IA, horarios, remuneración y lineamientos de contratación/nómina publicados en este documento.
- [ ] **Acción administrativa del equipo:** formalizar la adopción con la firma del primer contratista o empleado y activar el esquema de nómina/IESS o W-8BEN correspondiente al iniciar contrataciones.
