"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOrg } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type PrivacyActionResult = { ok: true; messagesCleaned: number; mediaRemoved: number } | { ok: false; error: string };

/**
 * Anonimiza/elimina los datos personales de un contacto (LOPDP #40).
 * Solo dueño o administrador del comercio (bloquea impersonación en solo lectura).
 */
export async function anonymizeContactAction(slug: string, contactId: string): Promise<PrivacyActionResult> {
  if (!z.uuid().safeParse(contactId).success) return { ok: false, error: "Contacto inválido." };

  const ctx = await requireOrg(slug);
  if (ctx.impersonating || (ctx.role !== "owner" && ctx.role !== "admin")) {
    return { ok: false, error: "Solo el dueño o un administrador pueden eliminar los datos de un cliente." };
  }

  const supabase = await createClient();
  // RPC definida en migración 20261213000000_lopdp_contacto_retencion.sql
  const { data, error } = await (supabase.rpc as unknown as (
    fn: string,
    args: Record<string, unknown>,
  ) => Promise<{ data: { messages_cleaned?: number; deleted_media_paths?: string[] } | null; error: { message?: string } | null }>)(
    "anonymize_contact",
    { p_org: ctx.org.id, p_contact: contactId },
  );

  if (error) {
    if (error.message?.includes("anonymize_contact")) {
      return { ok: false, error: "Aún falta aplicar la migración LOPDP en Supabase (20261213000000_lopdp_contacto_retencion.sql)." };
    }
    return { ok: false, error: "No pudimos eliminar los datos del contacto. Inténtalo de nuevo." };
  }

  const paths = Array.isArray(data?.deleted_media_paths) ? data.deleted_media_paths.filter((p): p is string => typeof p === "string" && p.length > 0) : [];
  let mediaRemoved = 0;
  if (paths.length > 0) {
    const { data: removed } = await supabase.storage.from("media").remove(paths);
    mediaRemoved = removed?.length ?? 0;
  }

  revalidatePath(`/app/${ctx.org.slug}/clientes`, "layout");
  revalidatePath(`/app/${ctx.org.slug}/casos`, "layout");
  return { ok: true, messagesCleaned: data?.messages_cleaned ?? 0, mediaRemoved };
}
