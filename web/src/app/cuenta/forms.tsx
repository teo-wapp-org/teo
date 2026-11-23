"use client";

import { useRef } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Section, TextInput } from "@/components/forms/fields";
import { useFormAction } from "@/components/forms/use-form-action";
import { changePassword, saveProfile } from "./actions";

export function ProfileForm({ name, email }: { name: string; email: string }) {
  const { pending, onSubmit, errors, field } = useFormAction(saveProfile, { idPrefix: "perfil-" });
  return (
    <form onSubmit={onSubmit} noValidate aria-label="Tus datos">
      <Section title="Tus datos" description="Así te ve tu equipo en Teo.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field htmlFor="perfil-full_name" label="Nombre" error={errors.full_name}>
            <TextInput {...field("full_name")} defaultValue={name} autoComplete="name" maxLength={80} required />
          </Field>
          <Field htmlFor="perfil-email" label="Correo" hint="Para cambiarlo, escríbenos a soporte.">
            <TextInput id="perfil-email" value={email} readOnly disabled />
          </Field>
        </div>
        <div className="flex justify-end">
          <Button type="submit" disabled={pending}>
            {pending && <Loader2 className="animate-spin" data-icon="inline-start" />}
            Guardar
          </Button>
        </div>
      </Section>
    </form>
  );
}

export function PasswordForm({ email }: { email: string }) {
  const ref = useRef<HTMLFormElement>(null);
  const { pending, onSubmit, errors, field } = useFormAction(changePassword, { idPrefix: "clave-", onSuccess: () => ref.current?.reset() });
  return (
    <form ref={ref} onSubmit={onSubmit} noValidate aria-label="Cambiar contraseña">
      <Section title="Cambiar contraseña" description="Mínimo 8 caracteres. Te pediremos la actual para confirmar que eres tú.">
        <input type="email" name="username" autoComplete="username" defaultValue={email} hidden readOnly />
        <div className="grid gap-4 sm:grid-cols-3">
          <Field htmlFor="clave-current" label="Contraseña actual" error={errors.current}>
            <TextInput {...field("current")} type="password" autoComplete="current-password" required />
          </Field>
          <Field htmlFor="clave-password" label="Nueva contraseña" error={errors.password}>
            <TextInput {...field("password")} type="password" autoComplete="new-password" minLength={8} required />
          </Field>
          <Field htmlFor="clave-confirm" label="Repite la nueva" error={errors.confirm}>
            <TextInput {...field("confirm")} type="password" autoComplete="new-password" minLength={8} required />
          </Field>
        </div>
        <div className="flex justify-end">
          <Button type="submit" variant="cta" disabled={pending}>
            {pending && <Loader2 className="animate-spin" data-icon="inline-start" />}
            Cambiar contraseña
          </Button>
        </div>
      </Section>
    </form>
  );
}
