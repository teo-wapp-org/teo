import type { Metadata } from "next";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestPasswordReset } from "../actions";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Recuperar contraseña" };

export default async function RecuperarPage({ searchParams }: PageProps<"/recuperar">) {
  const { error } = await searchParams;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">¿Olvidaste tu contraseña?</h1>
        <p className="mt-1 text-muted-foreground">Escribe tu correo y te enviamos un enlace para crear una nueva.</p>
      </div>
      {error && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive-foreground">
          El enlace no es válido o ya expiró. Pide uno nuevo.
        </p>
      )}
      <AuthForm action={requestPasswordReset} submitLabel="Enviar enlace">
        <div className="space-y-2">
          <Label htmlFor="email">Correo</Label>
          <Input id="email" name="email" type="email" autoComplete="email" required className="h-11" />
        </div>
      </AuthForm>
      <p className="text-center text-sm text-muted-foreground">
        <Link href="/login" className="font-semibold text-foreground underline-offset-4 hover:underline">Volver a iniciar sesión</Link>
      </p>
    </div>
  );
}
