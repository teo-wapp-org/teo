# Ciclo de Vida de Comercios: Alta, Suspensión y Baja (`#80`)

> Procedimiento estándar (soportado en `/admin/comercios/[id]`) para gestionar cada etapa de un comercio: **alta**, **suspensión por impago**, **reactivación**, **exportación de datos** y **baja definitiva con borrado LOPDP**.

---

## 1. Alta y activación de un comercio

1. El comercio se registra en `https://soyteo.app/registro` y recibe automáticamente el plan y días de prueba configurados en `/admin/configuracion/registro` (por defecto: **14 días de plan Negocio**).
2. Estado inicial de la organización: `onboarding`; al completar la configuración pasa a `activo`.
3. Si corresponde a un comercio piloto o acuerdo especial, el superadmin ajusta el plan y `trial_ends_at` en `/admin/comercios/[id]` → **Suscripción** (queda registrado en `/admin/auditoria`).
4. Referencia de acompañamiento: `docs/soporte/onboarding-asistido.md`.

---

## 2. Suspensión por impago y reactivación

### Escala de avisos antes de suspender
| Día tras vencimiento | Estado de suscripción | Acción de operaciones |
|---|---|---|
| **D+1** | `past_due` | Cambiar estado de suscripción a **Pago pendiente** en `/admin/comercios/[id]`. Enviar recordatorio amable por correo y WhatsApp de soporte con enlace/datos de pago. |
| **D+5** | `past_due` | Segundo aviso indicando que el agente automático se pausará en 5 días si no se regulariza. |
| **D+10** | `past_due` + comercio `suspendido` | En `/admin/comercios/[id]`: (1) pausar Teo (**Pausar Teo**) y (2) cambiar el comercio a **Suspendido** (botón `Suspender`). Enviar notificación de suspensión y pasos para reactivar. |

### Qué deja de funcionar al suspender (y qué permanece intacto)
| Componente | Con comercio `suspendido` y Teo pausado |
|---|---|
| **Respuestas automáticas de Teo** | **Detenidas.** El agente no consume cuota ni responde mensajes entrantes. |
| **Panel del comercio** | Restringido para operación normal; el equipo Teo sigue viendo la ficha en `/admin/comercios/[id]`. |
| **Datos históricos (catálogo, clientes, casos, pedidos, comprobantes)** | **Intactos.** Se conservan durante al menos **60 días** antes de programar borrado por inactividad/impago prolongado. |
| **Número de WhatsApp del comercio** | El comercio **no pierde su número**; puede desconectarlo o reactivar su cuenta en cualquier momento. |

### Cómo se reactiva tras regularizar el pago (2 minutos)
1. Verificar el pago en la pasarela o transferencia bancaria.
2. Abrir `/admin/comercios/[id]`:
   - En **Suscripción**: poner estado **`Activa`**, actualizar `Fin del período` al nuevo mes y guardar.
   - Hacer clic en **`Reactivar`** (pasa la organización de `suspendido` a `activo`).
   - En **Teo en este comercio**: hacer clic en **`Activar Teo`** (y confirmar el modo `piloto automático` o `copiloto`).
   - Si corresponde un nuevo ciclo de facturación, usar **`Reiniciar uso del mes`**.
3. Confirmar al comercio por correo/WhatsApp que su cuenta y Teo están activos nuevamente. Todas las acciones quedan auditadas en `/admin/auditoria`.

---

## 3. Exportación de datos del comercio (soportada en `/admin`)

Todo comercio tiene derecho a recibir una copia estructurada de sus datos al cerrar cuenta o cuando lo solicite formalmente (portabilidad / LOPDP).

### Cómo exportar desde `/admin`
1. Ingresar con rol **superadmin** a `/admin/comercios/[id]`.
2. Hacer clic en el botón **`Exportar datos`** (endpoint `GET /admin/comercios/[id]/export`).
3. Se descarga inmediatamente el archivo `teo-comercio-<slug>-<YYYY-MM-DD>.json` con:
   - Perfil de la organización y `business_profile` (políticas, FAQs, tono).
   - Tiendas (`stores`), categorías (`product_categories`), productos (`products`) y métodos de pago (`payment_methods`).
   - Contactos (`contacts`), casos (`cases`), pedidos (`orders`), pagos (`payments`) e historial de mensajes (`messages`, últimos 20.000).
   - **Nunca incluye secretos ni tokens de Vault.**
4. La descarga queda auditada automáticamente en `admin_audit_log` bajo la acción `org.export_data` (con el conteo de registros exportados).
5. Entregar el archivo JSON al dueño verificado del comercio por un canal seguro (enlace temporal o correo verificado del `owner`).

*(Para solicitudes individuales de un cliente final dentro de un comercio activo, el propio comercio usa los botones de exportación JSON/CSV y anonimización LOPDP en `/app/[org]/clientes/[id]`.)*

---

## 4. Baja de cuenta y borrado de datos a pedido (LOPDP)

Cuando el dueño (`owner`) solicita el cierre definitivo de su comercio:

1. **Verificación de identidad:** confirmar por escrito desde el correo registrado como `owner` en `/admin/comercios/[id]`.
2. **Desconexión de integraciones:**
   - Pausar Teo en `/admin/comercios/[id]`.
   - Desconectar las cuentas de WhatsApp del comercio (elimina el token `wa_token_*` de Vault y detiene webhooks).
   - Cancelar la suscripción recurrente en la pasarela de pago (si existe) y marcar estado **`Cancelada`** en `/admin/comercios/[id]`.
3. **Respaldo de portabilidad:** generar el JSON con **`Exportar datos`** (Sección 3) y entregarlo al `owner` antes del borrado.
4. **Suspensión inmediata + ventana de gracia (opcional 7 días):** marcar el comercio como **`Suspendido`** para evitar borrados accidentales, salvo que el cliente pida borrado inmediato por escrito.
5. **Borrado definitivo de datos y archivos:**
   - Eliminar archivos del bucket de Storage asociados al `org_id` (fotos de productos y comprobantes de pago).
   - Ejecutar la eliminación en cascada de la organización en Supabase (conservando únicamente la información contable/facturación que la ley tributaria exija fuera de la base operativa y el registro anónimo de auditoría).
6. **Confirmación de cierre:** enviar correo formal al `owner` confirmando la fecha y hora de eliminación definitiva de los datos en Teo.

---

## 5. Criterio de cierre de `#80`
- [x] Suspensión, reactivación, pausa de Teo y cambio de suscripción operativos en `/admin/comercios/[id]`.
- [x] Exportación JSON auditada del comercio implementada en `GET /admin/comercios/[id]/export` con botón en `/admin/comercios/[id]`.
- [x] Procedimientos de alta, suspensión por impago, reactivación, exportación y baja/borrado LOPDP documentados en este archivo.
