"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { done, fail, zodFail, type ActionState } from "@/lib/action-state";
import { getUser } from "@/lib/auth";
import { ChangePasswordSchema } from "@/lib/schemas/auth";
import { createClient } from "@/lib/supabase/server";

const ProfileSchema = z.object({ full_name: z.string().trim().min(2, "Ingresa tu nombre").max(80, "Máximo 80 caracteres") });

export async function saveProfile(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getUser();
  if (!user) return fail("Tu sesión expiró. Vuelve a iniciar sesión.");
  const parsed = ProfileSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return zodFail(parsed.error);
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ full_name: parsed.data.full_name }).eq("id", user.id);
  if (error) return fail("No pudimos guardar. Inténtalo de nuevo.");
  await supabase.auth.updateUser({ data: { full_name: parsed.data.full_name } });
  revalidatePath("/", "layout");
  return done("Guardamos tu nombre.");
}

export async function changePassword(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getUser();
  if (!user?.email) return fail("Tu sesión expiró. Vuelve a iniciar sesión.");
  const parsed = ChangePasswordSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return zodFail(parsed.error);
  const supabase = await createClient();

  // Verifica la contraseña actual antes de cambiarla (una sesión robada no basta).
  const { error: authError } = await supabase.auth.signInWithPassword({ email: user.email, password: parsed.data.current });
  if (authError) {
    if (authError.status === 429) return fail("Demasiados intentos. Espera un momento y vuelve a intentarlo.");
    return fail("La contraseña actual no es correcta.", { current: "La contraseña actual no es correcta" });
  }
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password") return fail("Usa una contraseña distinta a la actual.", { password: "Usa una contraseña distinta a la actual" });
    if (error.code === "weak_password") return fail("Esa contraseña es muy fácil de adivinar.", { password: "Prueba con otra más segura" });
    return fail("No pudimos cambiar tu contraseña. Inténtalo de nuevo.");
  }
  return done("Listo, cambiamos tu contraseña.");
}
