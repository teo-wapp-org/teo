"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getPublicConfig } from "@/lib/data/platform-config";
import { CURRENT_TERMS_VERSION } from "@/lib/legal";
import { NewPasswordSchema } from "@/lib/schemas/auth";
import { safeNext, siteOrigin } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";

export type AuthState = { error?: string; message?: string };

const RATE_LIMIT = "Demasiados intentos. Espera un momento y vuelve a intentarlo.";
const isRateLimit = (e: { status?: number; code?: string }) =>
  e.status === 429 || e.code === "over_request_rate_limit" || e.code === "over_email_send_rate_limit";

const LoginSchema = z.object({
  email: z.email("Ingresa un correo válido"),
  password: z.string().min(1, "Ingresa tu contraseña"),
});

export async function login(_: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = LoginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.code === "email_not_confirmed") return { error: "Confirma tu correo antes de entrar." };
    if (isRateLimit(error)) return { error: RATE_LIMIT };
    return { error: "Correo o contraseña incorrectos." };
  }
  redirect(safeNext(formData.get("next")));
}

const SignupSchema = z.object({
  full_name: z.string().trim().min(2, "Ingresa tu nombre"),
  email: z.email("Ingresa un correo válido"),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres"),
  terms: z.literal("on", { error: "Debes aceptar los términos, la privacidad y la declaración de comercio privado" }),
});

export async function signup(_: AuthState, formData: FormData): Promise<AuthState> {
  if (!(await getPublicConfig()).signup_enabled) return { error: "El registro está cerrado por ahora." };
  const parsed = SignupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const next = safeNext(formData.get("next"), "/onboarding");
  const origin = await siteOrigin();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        full_name: parsed.data.full_name,
        terms_version: CURRENT_TERMS_VERSION,
        terms_accepted_at: new Date().toISOString(),
        ofac_private_attestation: true,
      },
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });
  if (error) {
    if (isRateLimit(error)) return { error: RATE_LIMIT };
    if (error.code === "weak_password") return { error: "Esa contraseña es muy fácil de adivinar. Prueba con otra." };
    return { error: error.code === "user_already_exists" ? "Ya existe una cuenta con ese correo." : "No pudimos crear tu cuenta. Inténtalo de nuevo." };
  }
  if (data.session) redirect(next);
  return { message: "¡Listo! Te enviamos un correo para confirmar tu cuenta." };
}

// ─────────────────────────────────────────────────────────────
// Recuperar contraseña
// ─────────────────────────────────────────────────────────────
const RecoverSchema = z.object({ email: z.email("Ingresa un correo válido") });

export async function requestPasswordReset(_: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = RecoverSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const origin = await siteOrigin();
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${origin}/auth/callback?next=/restablecer`,
  });
  if (error && isRateLimit(error)) return { error: RATE_LIMIT };
  // Misma respuesta exista o no la cuenta (no revelar qué correos están registrados).
  return { message: "Si ese correo tiene una cuenta en Teo, te llegará un enlace para crear una contraseña nueva. Revisa también tu carpeta de spam." };
}

export async function resetPassword(_: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = NewPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) return { error: "El enlace expiró. Pide uno nuevo desde “¿Olvidaste tu contraseña?”." };
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password") return { error: "Usa una contraseña distinta a la anterior." };
    if (error.code === "weak_password") return { error: "Esa contraseña es muy fácil de adivinar. Prueba con otra." };
    if (isRateLimit(error)) return { error: RATE_LIMIT };
    return { error: "No pudimos guardar tu contraseña. Inténtalo de nuevo." };
  }
  redirect("/cuenta?ok=clave");
}

// ─────────────────────────────────────────────────────────────
// Invitaciones al equipo
// ─────────────────────────────────────────────────────────────
export async function acceptInvitation(_: AuthState, formData: FormData): Promise<AuthState> {
  const token = z.uuid().safeParse(formData.get("token"));
  if (!token.success) return { error: "La invitación no es válida." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("accept_invitation", { p_token: token.data });
  if (error) {
    if (error.message.includes("email_mismatch")) return { error: "Esta invitación es para otro correo. Entra con la cuenta a la que te invitaron." };
    return { error: "La invitación ya no es válida. Pide que te inviten de nuevo." };
  }
  redirect(`/app/${data}`);
}
