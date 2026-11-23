import type { Metadata } from "next";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requireUser } from "@/lib/auth";
import { resetPassword } from "../actions";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Nueva contraseña" };

export default async function RestablecerPage() {
  const user = await requireUser();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Crea tu nueva contraseña</h1>
        <p className="mt-1 text-muted-foreground">
          Para la cuenta <span className="font-medium text-foreground">{user.email}</span>.
        </p>
      </div>
      <AuthForm action={resetPassword} submitLabel="Guardar contraseña">
        <input type="email" name="username" autoComplete="username" defaultValue={user.email} hidden readOnly />
        <div className="space-y-2">
          <Label htmlFor="password">Nueva contraseña</Label>
          <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required className="h-11" />
          <p className="text-xs text-muted-foreground">Mínimo 8 caracteres.</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm">Repite la contraseña</Label>
          <Input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={8} required className="h-11" />
        </div>
      </AuthForm>
    </div>
  );
}
