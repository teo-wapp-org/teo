"use client";

import { useState } from "react";
import { Loader2, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChoiceChips, Field, NativeSelect, Section, Switch, TextInput } from "@/components/forms/fields";
import { useFormAction } from "@/components/forms/use-form-action";
import {
  AI_EFFORTS,
  AI_PROVIDERS,
  EFFORT_LABELS,
  PROVIDER_LABELS,
  DEFAULT_MODELS,
  type AiSettings,
  type BillingSettings,
  type BrandingSettings,
  type EmailSettings,
  type ExchangeRateSettings,
  type MetaSettings,
  type PlacesSettings,
  type SettingKey,
  type SignupSettings,
} from "@/lib/schemas/admin";
import { saveSetting } from "./actions";

/** Envoltura común: campo oculto `key`, fieldset deshabilitado para soporte y botón Guardar. */
function SettingForm({
  settingKey,
  canEdit,
  label,
  children,
}: {
  settingKey: SettingKey;
  canEdit: boolean;
  label: string;
  children: (h: ReturnType<typeof useFormAction>) => React.ReactNode;
}) {
  const h = useFormAction(saveSetting, { idPrefix: `${settingKey}-` });
  return (
    <form onSubmit={h.onSubmit} noValidate aria-label={label}>
      <input type="hidden" name="key" value={settingKey} />
      <fieldset disabled={!canEdit || h.pending} className="space-y-4">
        {children(h)}
        {canEdit && (
          <div className="flex justify-end">
            <Button type="submit" variant="cta" size="lg" className="h-10 px-5">
              {h.pending && <Loader2 className="animate-spin" data-icon="inline-start" />}
              Guardar cambios
            </Button>
          </div>
        )}
      </fieldset>
    </form>
  );
}

// ─────────────────────────────────────────────────────────────
// Inteligencia artificial
// ─────────────────────────────────────────────────────────────
export function AiForm({ initial, canEdit, keys }: { initial: AiSettings; canEdit: boolean; keys: { openai: boolean; gemini: boolean; anthropic: boolean } }) {
  const [enabled, setEnabled] = useState(initial.enabled);
  return (
    <SettingForm settingKey="ai" canEdit={canEdit} label="Ajustes de inteligencia artificial">
      {({ field, errors }) => (
        <>
          <Section title="Interruptor general" description="Afecta a todos los comercios a la vez.">
            <Switch
              id="ai-enabled"
              name="enabled"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              label="Teo responde"
              description="Si lo apagas, Teo deja de responder en TODOS los comercios (solo sugiere respuestas)."
            />
            {!enabled && (
              <p role="alert" className="flex items-start gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive-foreground">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                Con el interruptor apagado ningún cliente recibe respuestas automáticas. Úsalo solo ante una emergencia.
              </p>
            )}
          </Section>

          <Section title="Modelo" description="Proveedor y modelos que usa el agente.">
            <ChoiceChips
              name="provider"
              legend="Proveedor"
              defaultValue={initial.provider}
              options={AI_PROVIDERS.map((p) => ({ value: p, label: PROVIDER_LABELS[p] }))}
            />
            <p className="text-xs text-muted-foreground">
              {!keys.openai && !keys.gemini && !keys.anthropic ? "Para usar OpenAI, Gemini o Anthropic primero guarda su API key más abajo. " : ""}
              El modo de prueba responde con textos fijos, sin costo. Si cambias de proveedor sin tocar los modelos, se usan los predeterminados: {DEFAULT_MODELS.openai.agent_model} y {DEFAULT_MODELS.openai.cheap_model} en OpenAI, {DEFAULT_MODELS.gemini.agent_model} y {DEFAULT_MODELS.gemini.cheap_model} en Gemini, {DEFAULT_MODELS.anthropic.agent_model} y {DEFAULT_MODELS.anthropic.cheap_model} en Anthropic.
            </p>
            {errors.provider && (
              <p role="alert" className="text-xs font-medium text-destructive">
                {errors.provider}
              </p>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field htmlFor="ai-agent_model" label="Modelo del agente" hint="El que conversa con los clientes." error={errors.agent_model}>
                <TextInput {...field("agent_model")} defaultValue={initial.agent_model} maxLength={80} spellCheck={false} />
              </Field>
              <Field htmlFor="ai-cheap_model" label="Modelo económico" hint="Para tareas cortas: resúmenes, clasificación." error={errors.cheap_model}>
                <TextInput {...field("cheap_model")} defaultValue={initial.cheap_model} maxLength={80} spellCheck={false} />
              </Field>
            </div>
            <ChoiceChips name="effort" legend="Esfuerzo de razonamiento" defaultValue={initial.effort} options={AI_EFFORTS.map((e) => ({ value: e, label: EFFORT_LABELS[e] }))} />
          </Section>

          <Section title="Optimización y notas de voz" description="Control de costos por turno y transcripción automática de audios de WhatsApp.">
            <div className="space-y-3">
              <Switch
                id="ai-routing_enabled"
                name="routing_enabled"
                defaultChecked={initial.routing_enabled}
                label="Enrutamiento inteligente de modelos"
                description="Usa el modelo económico en saludos y consultas cortas; sube automáticamente al modelo del agente en pedidos, pagos, reclamos o archivos."
              />
              <Switch
                id="ai-voice_transcription_enabled"
                name="voice_transcription_enabled"
                defaultChecked={initial.voice_transcription_enabled}
                label="Transcripción automática de notas de voz"
                description="Transcribe audios entrantes de WhatsApp (con OpenAI o Gemini) para que Teo y tu equipo los lean como texto."
              />
            </div>
          </Section>

          <Section title="Límites y tiempos">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field htmlFor="ai-max_tool_iterations" label="Máx. iteraciones de herramientas" hint="Entre 1 y 20." error={errors.max_tool_iterations}>
                <TextInput {...field("max_tool_iterations")} type="number" inputMode="numeric" min={1} max={20} defaultValue={initial.max_tool_iterations} />
              </Field>
              <Field htmlFor="ai-timeout_s" label="Tiempo máximo (s)" hint="Por respuesta. Entre 5 y 300." error={errors.timeout_s}>
                <TextInput {...field("timeout_s")} type="number" inputMode="numeric" min={5} max={300} defaultValue={Math.round(initial.timeout_ms / 1000)} />
              </Field>
              <Field htmlFor="ai-debounce_seconds" label="Espera antes de responder (s)" hint="Agrupa mensajes seguidos. Entre 0 y 60." error={errors.debounce_seconds}>
                <TextInput {...field("debounce_seconds")} type="number" inputMode="numeric" min={0} max={60} defaultValue={initial.debounce_seconds} />
              </Field>
            </div>
          </Section>
        </>
      )}
    </SettingForm>
  );
}

// ─────────────────────────────────────────────────────────────
// WhatsApp / Meta
// ─────────────────────────────────────────────────────────────
export function MetaForm({ initial, canEdit }: { initial: MetaSettings; canEdit: boolean }) {
  return (
    <SettingForm settingKey="meta" canEdit={canEdit} label="Ajustes de WhatsApp y Meta">
      {({ field, errors }) => (
        <Section title="App de Meta" description="Datos públicos de la app que conecta los números de WhatsApp de los comercios.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field htmlFor="meta-app_id" label="App ID" hint="En developers.facebook.com → tu app → Configuración básica." error={errors.app_id}>
              <TextInput {...field("app_id")} defaultValue={initial.app_id ?? ""} inputMode="numeric" placeholder="Ej. 1234567890123456" />
            </Field>
            <Field htmlFor="meta-es_config_id" label="Config ID de Embedded Signup" hint="En Facebook Login para empresas → Configuraciones." error={errors.es_config_id}>
              <TextInput {...field("es_config_id")} defaultValue={initial.es_config_id ?? ""} inputMode="numeric" />
            </Field>
            <Field htmlFor="meta-graph_version" label="Versión de Graph API" hint="Formato v24.0" error={errors.graph_version}>
              <TextInput {...field("graph_version")} defaultValue={initial.graph_version} />
            </Field>
          </div>
          <Switch
            id="meta-manual_connection_enabled"
            name="manual_connection_enabled"
            defaultChecked={initial.manual_connection_enabled}
            label="Permitir conexión manual"
            description="Los comercios pueden pegar su token y phone number ID si Embedded Signup no está disponible."
          />
        </Section>
      )}
    </SettingForm>
  );
}

// ─────────────────────────────────────────────────────────────
// Google Places
// ─────────────────────────────────────────────────────────────
export function PlacesForm({ initial, canEdit }: { initial: PlacesSettings; canEdit: boolean }) {
  return (
    <SettingForm settingKey="places" canEdit={canEdit} label="Ajustes de Google Places">
      {() => (
        <Section title="Disponibilidad" description="Permite a los comercios traer sus datos desde su perfil de Google.">
          <Switch
            id="places-enabled"
            name="enabled"
            defaultChecked={initial.enabled}
            label="Google Places habilitado"
            description="Solo funciona si además hay una API key guardada."
          />
        </Section>
      )}
    </SettingForm>
  );
}

// ─────────────────────────────────────────────────────────────
// Registro y acceso
// ─────────────────────────────────────────────────────────────
export function SignupForm({ initial, canEdit, plans }: { initial: SignupSettings; canEdit: boolean; plans: { id: string; name: string; active: boolean }[] }) {
  return (
    <SettingForm settingKey="signup" canEdit={canEdit} label="Ajustes de registro">
      {({ field, errors }) => (
        <Section title="Registro de comercios" description="Cómo entran los comercios nuevos a Teo.">
          <Switch id="signup-enabled" name="enabled" defaultChecked={initial.enabled} label="Registro abierto" description="Si lo apagas, nadie nuevo puede crear un comercio desde la web." />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field htmlFor="signup-trial_plan" label="Plan de prueba" hint="El plan con el que arranca cada comercio nuevo." error={errors.trial_plan}>
              <NativeSelect {...field("trial_plan")} defaultValue={initial.trial_plan}>
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                    {p.active ? "" : " (inactivo)"}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field htmlFor="signup-trial_days" label="Días de prueba" hint="0 = sin prueba, entra directo al plan." error={errors.trial_days}>
              <TextInput {...field("trial_days")} type="number" inputMode="numeric" min={0} max={90} defaultValue={initial.trial_days} />
            </Field>
          </div>
          <Switch
            id="signup-require_email_confirmation"
            name="require_email_confirmation"
            defaultChecked={initial.require_email_confirmation}
            label="Exigir confirmación de correo"
            description="El comercio debe confirmar su correo antes de entrar al panel."
          />
        </Section>
      )}
    </SettingForm>
  );
}

// ─────────────────────────────────────────────────────────────
// Correo
// ─────────────────────────────────────────────────────────────
export function EmailForm({ initial, canEdit }: { initial: EmailSettings; canEdit: boolean }) {
  return (
    <SettingForm settingKey="email" canEdit={canEdit} label="Ajustes de correo">
      {({ field, errors }) => (
        <Section title="Remitente" description="Así ven los comercios los correos que envía Teo.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field htmlFor="email-from_name" label="Nombre del remitente" error={errors.from_name}>
              <TextInput {...field("from_name")} defaultValue={initial.from_name} maxLength={60} />
            </Field>
            <Field htmlFor="email-from_email" label="Correo del remitente" hint="Debe ser de un dominio verificado en Resend." error={errors.from_email}>
              <TextInput {...field("from_email")} type="email" defaultValue={initial.from_email ?? ""} placeholder="hola@tudominio.com" />
            </Field>
          </div>
        </Section>
      )}
    </SettingForm>
  );
}

// ─────────────────────────────────────────────────────────────
// Marca y soporte
// ─────────────────────────────────────────────────────────────
export function BrandingForm({ initial, canEdit }: { initial: BrandingSettings; canEdit: boolean }) {
  return (
    <SettingForm settingKey="branding" canEdit={canEdit} label="Ajustes de marca y soporte">
      {({ field, errors }) => (
        <Section title="Soporte" description="Canales y horario visibles en el Centro de Ayuda, el panel del comercio y la landing.">
          <Field htmlFor="branding-support_email" label="Correo de soporte" error={errors.support_email}>
            <TextInput {...field("support_email")} type="email" defaultValue={initial.support_email ?? ""} placeholder="soporte@soyteo.app" />
          </Field>
          <Field
            htmlFor="branding-support_whatsapp"
            label="WhatsApp de soporte (opcional)"
            hint="Con código de país, por ejemplo +58 412 123 4567."
            error={errors.support_whatsapp}
          >
            <TextInput {...field("support_whatsapp")} type="tel" defaultValue={initial.support_whatsapp ?? ""} placeholder="+58 412 123 4567" />
          </Field>
          <Field
            htmlFor="branding-support_hours"
            label="Horario de atención"
            hint="Si lo dejas vacío se muestra el horario estándar (L–V 09:00–18:00)."
            error={errors.support_hours}
          >
            <TextInput
              {...field("support_hours")}
              defaultValue={initial.support_hours ?? ""}
              placeholder="Lunes a viernes, 09:00 a 18:00 (Venezuela)"
            />
          </Field>
        </Section>
      )}
    </SettingForm>
  );
}

// ─────────────────────────────────────────────────────────────
// Cobros a comercios (#33, #34)
// ─────────────────────────────────────────────────────────────
export function BillingForm({ initial, canEdit }: { initial: BillingSettings; canEdit: boolean }) {
  return (
    <SettingForm settingKey="billing" canEdit={canEdit} label="Ajustes de cobros a comercios">
      {({ field, errors }) => (
        <>
          <Section title="Pago Móvil" description="Datos que verán los comercios en Mi plan para reportar su Pago Móvil.">
            <Switch id="billing-pago_movil_enabled" name="pago_movil_enabled" defaultChecked={initial.pago_movil_enabled} label="Habilitar Pago Móvil" />
            <div className="grid gap-4 sm:grid-cols-3">
              <Field htmlFor="billing-pago_movil_bank" label="Banco receptor" error={errors.pago_movil_bank}>
                <TextInput {...field("pago_movil_bank")} defaultValue={initial.pago_movil_bank ?? ""} placeholder="Ej. Banesco / Mercantil" />
              </Field>
              <Field htmlFor="billing-pago_movil_phone" label="Teléfono" error={errors.pago_movil_phone}>
                <TextInput {...field("pago_movil_phone")} defaultValue={initial.pago_movil_phone ?? ""} placeholder="0414-0000000" />
              </Field>
              <Field htmlFor="billing-pago_movil_id" label="Cédula o RIF" error={errors.pago_movil_id}>
                <TextInput {...field("pago_movil_id")} defaultValue={initial.pago_movil_id ?? ""} placeholder="V-12345678 / J-..." />
              </Field>
            </div>
          </Section>

          <Section title="Zelle" description="Cuenta en EE. UU. para comercios que pagan en dólares.">
            <Switch id="billing-zelle_enabled" name="zelle_enabled" defaultChecked={initial.zelle_enabled} label="Habilitar Zelle" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field htmlFor="billing-zelle_email" label="Correo de Zelle" error={errors.zelle_email}>
                <TextInput {...field("zelle_email")} type="email" defaultValue={initial.zelle_email ?? ""} placeholder="pagos@soyteo.app" />
              </Field>
              <Field htmlFor="billing-zelle_holder" label="Titular de la cuenta" error={errors.zelle_holder}>
                <TextInput {...field("zelle_holder")} defaultValue={initial.zelle_holder ?? ""} placeholder="Teo LLC" />
              </Field>
            </div>
          </Section>

          <Section title="Binance Pay / USDT" description="Cobros en USDT sin comisiones bancarias.">
            <Switch id="billing-binance_enabled" name="binance_enabled" defaultChecked={initial.binance_enabled} label="Habilitar Binance Pay / USDT" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field htmlFor="billing-binance_id" label="Binance Pay ID o correo" error={errors.binance_id}>
                <TextInput {...field("binance_id")} defaultValue={initial.binance_id ?? ""} placeholder="Pay ID o correo Binance" />
              </Field>
              <Field htmlFor="billing-binance_network" label="Red / detalle" error={errors.binance_network}>
                <TextInput {...field("binance_network")} defaultValue={initial.binance_network ?? ""} placeholder="Binance Pay / USDT (TRC20)" />
              </Field>
            </div>
          </Section>

          <Section title="Paquete extra de mensajes y notas" description="Permite sumar mensajes al mes sin cambiar de plan (#34).">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field htmlFor="billing-extra_pack_messages" label="Mensajes del paquete extra" error={errors.extra_pack_messages}>
                <TextInput {...field("extra_pack_messages")} type="number" inputMode="numeric" min={50} max={100000} defaultValue={initial.extra_pack_messages} />
              </Field>
              <Field htmlFor="billing-extra_pack_price_usd" label="Precio del paquete extra (USD)" error={errors.extra_pack_price_usd}>
                <TextInput {...field("extra_pack_price_usd")} type="text" inputMode="decimal" defaultValue={initial.extra_pack_price_usd} />
              </Field>
            </div>
            <Field
              htmlFor="billing-instructions"
              label="Instrucciones adicionales (opcional)"
              hint="Se muestran al comercio antes de reportar su pago (ej. referencia BCV del día)."
              error={errors.instructions}
            >
              <TextInput {...field("instructions")} defaultValue={initial.instructions ?? ""} maxLength={500} placeholder="Usa la tasa oficial BCV del día y guarda tu referencia." />
            </Field>
          </Section>
        </>
      )}
    </SettingForm>
  );
}

// ─────────────────────────────────────────────────────────────
// Tasa de cambio BCV (#115)
// ─────────────────────────────────────────────────────────────
export function ExchangeRateForm({ initial, canEdit }: { initial: ExchangeRateSettings; canEdit: boolean }) {
  return (
    <SettingForm settingKey="exchange_rate" canEdit={canEdit} label="Ajustes de tasa de cambio BCV">
      {({ field, errors }) => (
        <Section
          title="Tasa oficial BCV y respaldo manual"
          description="Si la fuente externa falla, Teo usa automáticamente la última tasa BCV guardada o la tasa manual."
        >
          <Switch
            id="exchange_rate-use_manual"
            name="use_manual"
            defaultChecked={initial.use_manual}
            label="Usar tasa manual en lugar de la BCV automática"
            description="Actívalo solo si necesitas fijar manualmente la tasa global."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              htmlFor="exchange_rate-manual_rate"
              label="Tasa manual / respaldo (Bs por USD)"
              hint="Se usa si el interruptor está activo o si aún no hay tasa BCV sincronizada."
              error={errors.manual_rate}
            >
              <TextInput
                {...field("manual_rate")}
                type="text"
                inputMode="decimal"
                defaultValue={initial.manual_rate != null ? String(initial.manual_rate) : ""}
                placeholder="Ej. 51.25"
              />
            </Field>
            <Field
              htmlFor="exchange_rate-source"
              label="Fuente de tasa BCV (JSON HTTPS)"
              hint="Por defecto: https://ve.dolarapi.com/v1/dolares/oficial"
              error={errors.source}
            >
              <TextInput {...field("source")} type="url" defaultValue={initial.source} spellCheck={false} />
            </Field>
          </div>
        </Section>
      )}
    </SettingForm>
  );
}
