# Protección de Datos, Contratos Base y Checklist Legal — Teo (`#3`, `#4`, `#5`, `#6`, `#7`, `#117`)

> Documentación operativa de privacidad (RAT, derechos de titulares, brechas), borradores de contratos base (NDA y cesión de IP) y checklist exacto para la revisión con abogado antes de salir a producción.

---

## 1. Registro de Actividades de Tratamiento (RAT) (`#4`)

Teo actúa como **Encargado del Tratamiento** (*Data Processor*) respecto de los clientes finales de cada comercio, y el comercio actúa como **Responsable** (*Data Controller*).

| Actividad | Datos tratados | Finalidad | Base / legitimación | Retención | Subencargados (EE. UU.) |
|---|---|---|---|---|---|
| **Atención comercial por WhatsApp** | Teléfono (`wa_id`), nombre de perfil, mensajes de chat, dirección de entrega, pedidos | Responder consultas, armar pedidos y pasar el caso al comercio | Ejecución de servicio contratado por el comercio + mensaje iniciado por el cliente | Configurable por comercio (`message_retention_days`, por defecto 365 d; purga diaria por cron) | Supabase (DB/Storage), Meta (WhatsApp Cloud API), OpenAI / Google Gemini / Anthropic (procesamiento IA) |
| **Verificación de comprobantes** | Imagen/PDF del comprobante, monto, banco, fecha y referencia | Permitir que el comercio confirme pagos manualmente | Ejecución de pedido solicitado por el cliente | Bucket privado Storage + misma retención / borrado a pedido | Supabase Storage, proveedor IA activo |
| **Cuentas de usuarios del comercio** | Nombre, correo, rol, auditoría de acceso | Autenticación, acceso al panel y seguridad | Contrato SaaS (`/terminos`) | Mientras la cuenta esté activa + plazo legal contable | Supabase Auth, Vercel, Resend, Sentry (sin PII) |
| **Cobros y facturación SaaS** | Razón social/RIF, referencia de pago, monto USD/Bs | Activar suscripciones y cumplir contabilidad LLC | Contrato SaaS + obligación legal fiscal | 7 años (obligación fiscal IRS) | Supabase, banco / pasarela |

### Procedimiento de derechos de titulares (acceso, rectificación, eliminación)
1. **Cliente final de un comercio:** el comercio (Responsable) atiende directamente desde `/app/[org]/clientes/[id]` usando los botones **Exportar datos (JSON/CSV)** y **Anonimizar / eliminar datos** (borra mensajes, datos personales y comprobantes en Storage dejando constancia en `org_audit_log`).
2. **Comercio completo:** solicita a `legal@soyteo.app`; el equipo Teo exporta en JSON desde `/admin/comercios/[id]/export` y ejecuta el borrado definitivo (`docs/operaciones/ciclo-vida-comercios.md`) en un plazo máximo de **15 días hábiles**.

### Procedimiento ante brechas de seguridad
1. **Detección y contención (< 1 hora):** revocar credenciales afectadas, aislar servicio y revisar logs (`docs/operaciones/runbooks-incidentes.md`).
2. **Evaluación de alcance (< 24 horas):** determinar qué `org_id` y qué categorías de datos estuvieron expuestos.
3. **Notificación (< 72 horas):** informar por escrito a los comercios afectados con: qué ocurrió, datos comprometidos, medidas tomadas y acciones recomendadas para sus usuarios.

---

## 2. Borrador de NDA (Acuerdo de Confidencialidad) (`#5`)

> *Borrador base para colaboradores, contratistas y posibles aliados. Revisar con abogado.*

```markdown
ACUERDO DE CONFIDENCIALIDAD (NDA) — [TEO APP LLC]

Entre [TEO APP LLC], sociedad constituida en New Mexico, EE. UU. ("la Empresa"), y
[NOMBRE COMPLETO / RAZÓN SOCIAL], documento [NÚMERO] ("el Receptor"), acuerdan:

1. INFORMACIÓN CONFIDENCIAL
Incluye código fuente, arquitectura, prompts, credenciales, bases de datos, conversaciones
y datos de comercios/clientes, precios internos, métricas y planes comerciales de Teo.

2. OBLIGACIONES DEL RECEPTOR
a) Usar la Información Confidencial únicamente para el propósito acordado con la Empresa.
b) No divulgarla a terceros ni copiarla a cuentas o herramientas de IA públicas.
c) Protegerla con 2FA, contraseñas seguras y medidas equivalentes a las de su propia
   información sensible.
d) Devolver o destruir toda copia al terminar la relación o a solicitud de la Empresa.

3. EXCEPCIONES
No aplica a información de dominio público sin culpa del Receptor ni a divulgación exigida
por orden judicial (con aviso previo a la Empresa si la ley lo permite).

4. VIGENCIA
Este acuerdo rige durante toda la relación comercial/laboral y durante tres (3) años
posteriores a su terminación (indefinido respecto a datos personales de clientes).

Firmas:
_____________________________            _____________________________
Por [TEO APP LLC]                        El Receptor
Fecha:                                   Fecha:
```

---

## 3. Borrador de Cesión de Propiedad Intelectual del Código (`#5`)

```markdown
ACUERDO DE CESIÓN DE PROPIEDAD INTELECTUAL (IP ASSIGNMENT)

[NOMBRE COMPLETO DEL DESARROLLADOR / COLABORADOR] ("el Autor") cede y transfiere de
forma exclusiva, irrevocable, mundial y perpetua a favor de [TEO APP LLC] ("la Empresa")
todos los derechos patrimoniales de propiedad intelectual, derechos de autor, software,
código fuente, migraciones SQL, prompts, interfaces, diseños, documentación y marcas
creados o modificados para el proyecto Teo (repositorio teo-wapp-org/teo) bajo la
modalidad de "Work Made for Hire" o cesión total cuando aquella no aplique.

El Autor declara que el trabajo entregado es original (o basado en software de código
abierto con licencias permisivas compatibles como MIT/Apache-2.0) y no infringe derechos
de terceros ni contiene código copiado de otros proyectos privados.

Firma del Autor: _____________________________   Fecha: ________________
Por [TEO APP LLC]: ___________________________   Fecha: ________________
```

---

## 4. Checklist de cierre legal con abogado (`#3`, `#6`, `#7`, `#117`)

- [ ] **`#3` Textos definitivos `/terminos` y `/privacidad`:** una vez aprobada la LLC (`#2`), actualizar [terminos/page.tsx](../../web/src/app/(marketing)/terminos/page.tsx) y [privacidad/page.tsx](../../web/src/app/(marketing)/privacidad/page.tsx) con el **nombre legal exacto y dirección de la LLC**, ley aplicable (New Mexico, EE. UU.) y política de retención/uso aceptable de WhatsApp. *(Nota: la cláusula de restricciones OFAC ya fue incorporada en `/terminos`).*
- [ ] **`#117` Opinión escrita OFAC (Venezuela):** obtener opinión breve por escrito de abogado especializado en sanciones confirmando alcance SaaS B2B a comercios privados venezolanos y proceso manual de verificación en lista SDN (`sanctionssearch.ofac.treas.gov`) al dar de alta cada comercio.
- [ ] **`#7` Revisión Google Places (`D-08`):** validar que solo se persista `google_place_id` indefinidamente y que dirección/horarios/teléfono se guarden como datos propios confirmados por el comercio (sin caché automático prohibido por Google Maps Platform Terms §3.2.3).
- [ ] **`#6` Registro de marca "Teo":** búsqueda fonética y gráfica en **clases Niza 9** (software), **35** (gestión comercial/ventas) y **42** (SaaS / inteligencia artificial) en el país prioritario (SAPI Venezuela / SENADI Ecuador / USPTO según expansión).
