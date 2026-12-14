# Runbooks de incidentes — Teo (#55)

> Guías paso a paso para que cualquier persona del equipo resuelva un incidente sin improvisar. Revisar y practicar en un simulacro breve cada trimestre.

---

## Runbook 1 — Número de WhatsApp bloqueado o con calidad baja
**Síntomas:** Meta notifica calidad *Amarilla* o *Roja*, caen las entregas (`status = failed`) o un comercio reporta restricción.

1. **Verificar estado:** entrar a Meta WhatsApp Manager (o pedir captura al comercio) para ver el motivo exacto (reportes de spam, plantilla rechazada o infracción de política de comercio).
2. **Detener riesgo inmediato:** en `/admin/comercios/[id]` pausar el agente de ese comercio (o pedirle cambiar a modo Humano) mientras se revisan los últimos 20 chats salientes en impersonación solo lectura.
3. **Corregir causa raíz:**
   * Si hubo quejas por respuestas erróneas: corregir catálogo/horarios/políticas con el comercio.
   * Si fue envío fuera de política: recordar la regla de opt-in y enlace `soyteo.app/ayuda/cuidar-calidad-numero-whatsapp`.
4. **Apelar en Meta (si aplica):** usar Business Support Home en Meta Business Manager con evidencia de opt-in.
5. **Seguimiento:** monitorear la calidad diariamente durante 7 días antes de reactivar piloto automático.

---

## Runbook 2 — Token de WhatsApp expirado o desconectado
**Síntomas:** los mensajes entrantes llegan al panel, pero los salientes fallan (`status = failed` con error `190 OAuthException` en `whatsapp-send`).

1. **Confirmar en logs:** revisar logs de `whatsapp-send` en Supabase Dashboard para confirmar código `190` / token inválido.
2. **Contactar al comercio:** enviar enlace directo a `/app/[org]/configuracion/whatsapp` y pedir reconectar con **Conectar con Facebook** (Embedded Signup) o actualizar el token permanente de usuario del sistema.
3. **Verificar reconexión:** confirmar que el estado vuelve a `Conectado` y enviar un mensaje de prueba desde el panel a un chat con ventana de 24 h abierta.
4. **Preventivo:** recordar no usar tokens temporales de 24 h de Meta for Developers en producción.

---

## Runbook 3 — Caída del proveedor de IA (OpenAI / Anthropic)
**Síntomas:** pico de errores en `/admin/salud`, latencia > 15 s o alertas de `agent-runner` / `turn_failed`.

1. **Confirmar estado externo:** revisar `https://status.openai.com` o `https://status.anthropic.com`.
2. **Mitigación inmediata (< 2 minutos):**
   * **Opción A (cambio de proveedor):** si tienes el proveedor alterno con API key cargada en `/admin/configuracion`, cambiar temporalmente de `openai` a `anthropic` (o viceversa) y ejecutar el botón de prueba.
   * **Opción B (modo humano seguro):** si no hay proveedor alterno, apagar el **interruptor global del agente** en `/admin/configuracion`. Los mensajes de WhatsApp siguen entrando y saliendo normalmente desde el panel del comercio.
3. **Comunicar a comercios activos:** enviar aviso breve por WhatsApp/correo:
   > “Hola [Nombre], nuestro proveedor de IA está presentando una intermitencia temporal. Tu WhatsApp y tu panel siguen funcionando con normalidad para responder manualmente; te avisamos apenas vuelva a operar en automático.”
4. **Restablecimiento:** cuando el proveedor reporte estado normal, probar en `/admin/configuracion`, reactivar el interruptor global y avisar a los comercios.

---

## Runbook 4 — Caída de Supabase o Vercel
**Síntomas:** alerta de `https://soyteo.app/api/health` caído, errores `5xx` masivos o webhook sin respuesta.

1. **Diagnosticar origen:**
   * Revisar `https://www.vercel-status.com` y `https://status.supabase.com`.
   * Si ambos están en verde, revisar el último despliegue en Vercel (`./scripts/vc ls`): si coincidió con un deploy reciente, ejecutar **Instant Rollback** en Vercel (`docs/tecnico/despliegue-migraciones-rollback.md`).
2. **Si es caída de Vercel (web caída, Supabase sano):** el webhook y el agente siguen respondiendo por WhatsApp; comunicar a comercios que el panel web volverá en breve.
3. **Si es caída de Supabase:** Meta reintenta webhooks automáticamente con backoff hasta ~24 h. Monitorear recuperación, revisar cola `pgmq` al volver y confirmar que `teo-agent-runner` y `whatsapp-send-sweep` retoman ejecución.
4. **Post-mortem:** registrar causa, duración y acción preventiva en un issue de GitHub.

---

## Runbook 5 — Fuga de datos o acceso no autorizado sospechado
**Síntomas:** reporte de datos visibles de otro comercio, credenciales filtradas en logs/repo o actividad anómala en `/admin/auditoria`.

1. **Contención inmediata (< 15 minutos):**
   * Si hubo compromiso de clave/token: **rotar de inmediato** el secreto afectado en el proveedor + `/admin/configuracion` (Vault) o `supabase secrets set`.
   * Si una cuenta de usuario fue comprometida: revocar sesiones desde Supabase Auth y quitar del equipo (`/admin/equipo` o `memberships`).
   * Si hay sospecha de fuga cross-org en código: desactivar el endpoint/función afectada o revertir despliegue.
2. **Investigación y evidencia:**
   * Exportar registros relevantes de `admin_audit_log`, logs de Edge Functions y Supabase Auth.
   * Identificar exactamente qué comercios, qué registros y qué ventana de tiempo se vieron expuestos.
3. **Corrección y verificación:** corregir el fallo, añadir test SQL de RLS en `supabase/tests/` o test unitario, y validar con `./scripts/test-db`.
4. **Cumplimiento LOPDP (Ecuador):** notificar a los comercios afectados y, si existe riesgo para los derechos de los titulares, cumplir con el reporte ante la Superintendencia de Protección de Datos Personales dentro de los plazos legales vigentes.

---

## Simulacro trimestral (criterio de validación)
- [ ] Simular **Runbook 3** (apagar/encender interruptor global o cambiar proveedor en `/admin` en ventana controlada).
- [ ] Simular **Runbook 4** (probar `GET /api/health` y verificar procedimiento de rollback en Vercel Preview).
- [ ] Registrar fecha, participantes y mejoras detectadas en este documento.
