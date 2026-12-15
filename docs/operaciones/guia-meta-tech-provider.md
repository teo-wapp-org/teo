# Guía Paso a Paso: Meta Business Manager, App Review y Tech Provider (`#9`: `#10`–`#16`)

> Hoja de ruta exacta para conectar Teo como **Tech Provider directo de Meta** con soporte de **Coexistencia (app de WhatsApp Business + Teo en el mismo número)**, incluyendo textos en inglés listos para copiar y pegar en App Review.

---

## Fase A — Crear y verificar Meta Business Manager (`#10`)

1. Crear el Business Manager en `business.facebook.com` usando un correo corporativo (`admin@soyteo.app`).
2. En **Configuración del negocio → Información del negocio**, cargar exactamente los mismos datos de los *Articles of Organization* y de `soyteo.app`:
   - Nombre legal de la LLC, dirección en New Mexico, teléfono de la empresa y sitio web `https://soyteo.app`.
3. **Verificar el dominio `soyteo.app`:**
   - En **Seguridad de la marca → Dominios**, agregar `soyteo.app` y copiar el registro **DNS TXT** (`facebook-domain-verification=...`).
   - Cargar ese TXT en **Vercel → Domains → `soyteo.app` → DNS Records** y verificar.
4. **Enviar Verificación del Negocio:**
   - Subir **Articles of Organization** + **Carta EIN (CP 575 / 147C)** (asegurarse de que el nombre/dirección coincidan con el sitio web).
5. **Seguridad:** agregar al menos **2 administradores** con **2FA obligatorio** activado.

---

## Fase B — App de Meta for Developers y número de prueba (`#11`)

*(Se puede hacer hoy mismo sin esperar la verificación del negocio).*

1. En `developers.facebook.com`, crear una app de tipo **Business** vinculada al Business Manager de Teo y agregar el producto **WhatsApp**.
2. Copiar **App ID** y **App Secret** (`Configuración básica`) y cargarlos en `/admin/configuracion/whatsapp` junto con un **Verify Token** fuerte generado ahí mismo.
3. Configurar el Webhook en Meta:
   - **Callback URL:** `https://mczghfseqbccbkwepzrs.supabase.co/functions/v1/whatsapp-webhook` *(o la URL de `teo-prod` al separar ambientes)*.
   - **Verify Token:** el mismo guardado en `/admin/configuracion/whatsapp`.
   - **Campos a suscribir:**
     - `messages` (mensajes entrantes y estados)
     - `smb_message_echoes` (ecos del celular en coexistencia · `#107`)
     - `smb_app_state_sync` (sincronización de contactos · `#109`)
     - `history` (sincronización de historial · `#109`)
     - `account_update` y `phone_number_quality_update` (estado de coexistencia y calidad · `#110`, `#15`)
4. **Prueba E2E con el número de prueba:** conectar el número de prueba en un comercio QA (`/app/[org]/configuracion/whatsapp` → conexión manual) y validar: texto entrante → respuesta de Teo → imagen/comprobante → mensaje desde el panel → comportamiento fuera de ventana de 24 h.

---

## Fase C — App Review: textos listos para los 3 permisos (`#12`)

Antes de enviar: publicar `https://soyteo.app/privacidad` y `https://soyteo.app/terminos` actualizados con los datos de la LLC, y grabar un **screencast de 2–3 minutos** (sin audio o con subtítulos en inglés) mostrando:
1. Inicio de sesión del comercio en `https://soyteo.app`.
2. Conexión del número de WhatsApp en `/app/[org]/configuracion/whatsapp` (Embedded Signup).
3. Cliente real enviando un mensaje → creación del caso en el Kanban y respuesta automática/humana desde `/app/[org]/casos`.

### Descripciones en inglés listas para App Review
- **`whatsapp_business_management`:**
  > *"Teo is a multi-tenant SaaS platform that allows retail and service businesses to manage their WhatsApp Business customer service and sales. We use `whatsapp_business_management` to subscribe our webhook to the merchant's WhatsApp Business Account during Embedded Signup, retrieve phone number metadata (display phone number, verified name, quality rating), and monitor coexistence status inside the merchant's settings dashboard."*
- **`whatsapp_business_messaging`:**
  > *"Teo uses `whatsapp_business_messaging` to send customer-requested replies (product details, order totals, payment instructions, and operator messages) within the 24-hour customer service window, and to download incoming payment receipt images so merchants can manually verify customer transfers."*
- **`business_management`:**
  > *"Teo uses `business_management` exclusively during the Embedded Signup onboarding flow to identify and link the merchant's WhatsApp Business Account (WABA) to their isolated workspace inside Teo."*

Al aprobarse los 3 permisos: cambiar el interruptor de la app a **Live**.

---

## Fase D — Alta como Tech Provider y Embedded Signup con Coexistencia (`#13`, `#106`)

1. Con la Verificación del Negocio aprobada, completar el **Tech Provider Onboarding** en Meta for Developers (WhatsApp → Quickstart / Become a Tech Provider).
2. En **Facebook Login for Business → Configuraciones**, crear una configuración de **Embedded Signup (v4)** habilitando la variante **WhatsApp Business App Coexistence** (para que los comercios elijan entre conectar su número actual de la app o registrar un número nuevo).
3. Copiar el **`es_config_id`** resultante y guardarlo en `/admin/configuracion/whatsapp`.
4. Probar el flujo real con un comercio piloto (`#111`): conectar un número activo de WhatsApp Business → cliente escribe → Teo responde → dueño escribe desde el celular → aparece como `Comercio (app)` y Teo se pausa → reactivación tras *N* horas.

---

## Fase E — Plan B (BSP) y Calidad del Número (`#14`, `#15`, `#16`)

### Criterio de activación del Plan B (`#14`)
- **Fecha límite sugerida:** si a las **4 semanas** de enviada la Verificación del Negocio / Tech Provider Meta no ha aprobado y hay comercios listos para pagar, activar temporalmente un BSP con Cloud API / Embedded Signup (comparar **360dialog**, **YCloud** o **Twilio** evaluando costo mensual por número vs soporte de coexistencia) usando la conexión manual ya disponible en Teo.

### Buenas prácticas para mantener la calidad en `GREEN` (`#15`)
- Teo **nunca envía spam ni mensajes promocionales en frío**: solo responde dentro de la ventana de 24 h cuando el cliente escribe primero.
- Si `quality_rating` baja a `YELLOW` o `RED`, el webhook actualiza `whatsapp_accounts.quality_rating` y la alerta aparece inmediatamente en `/admin/metricas` y `/admin/comercios/[id]`.

### Número propio de Teo (`#16`)
- Obtener una línea dedicada para Teo, crear la organización interna `"Teo"` dentro de la propia plataforma, cargar las FAQs de `/ayuda` + planes y conectar ese número para atender ventas y soporte con nuestro propio producto.
