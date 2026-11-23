// Edge Function `team-invite` (verify_jwt = true): envía por correo (Resend) la invitación al equipo.
//
//   POST /team-invite/send { invitation_id } → { ok: true } | { ok: false, reason }
//
// Autorización: la invitación se lee con el JWT del usuario; la RLS de org_invitations solo la deja ver
// a owner/admin de ese comercio (y al equipo Teo). La key de Resend vive en Vault y nunca sale de aquí.
// reason: sin_correo (falta key de Resend o remitente) · sin_site_url · invitacion_invalida · resend_error
// En esos casos el panel muestra el enlace para copiarlo y compartirlo a mano (WhatsApp).
import { Hono } from "@hono/hono";
import { cors } from "@hono/hono/cors";
import { z } from "zod";
import { ConfigStore, type RpcClient } from "../_shared/config.ts";
import { esc, renderEmail, renderText } from "../_shared/email/layout.ts";

export type Invitation = {
  id: string;
  email: string;
  role: "owner" | "admin" | "operador";
  token: string;
  expires_at: string;
  accepted_at: string | null;
  revoked_at: string | null;
  org_name: string;
  inviter_name: string | null;
};

export type TeamInviteDeps = {
  db: RpcClient; // service role: config y secreto
  /** Lee la invitación con el JWT del usuario (RLS). null si no la puede ver. */
  loadInvitation: (authHeader: string, id: string) => Promise<Invitation | null>;
  markSent: (id: string) => Promise<void>;
  siteUrl: string | undefined;
  fetch?: typeof fetch;
  config?: ConfigStore;
  now?: () => number;
  log?: (event: string, data?: Record<string, unknown>) => void;
};

const ROLE_LABEL = { owner: "dueño", admin: "administrador", operador: "operador" } as const;
const body = z.object({ invitation_id: z.string().uuid() });

export function inviteEmail(inv: Invitation, siteUrl: string) {
  const url = `${siteUrl}/invitacion/${inv.token}`;
  const who = inv.inviter_name ? esc(inv.inviter_name) : "Alguien de tu equipo";
  const org = esc(inv.org_name);
  const content = {
    preview: `Únete a ${org} en Teo.`,
    title: `Te invitaron a ${org}`,
    paragraphs: [
      `${who} te invitó a unirte al equipo de <strong>${org}</strong> en Teo como <strong>${ROLE_LABEL[inv.role]}</strong>.`,
      "Teo atiende el WhatsApp del negocio y te ayuda a cerrar ventas desde un tablero.",
    ],
    cta: { label: "Aceptar invitación", url },
    footnote: "La invitación vence en 7 días. Si no esperabas este correo, puedes ignorarlo.",
  };
  return {
    subject: `${inv.inviter_name ?? "Tu equipo"} te invitó a ${inv.org_name} en Teo`,
    html: renderEmail({ ...content, siteUrl }),
    text: renderText(content),
  };
}

export function createTeamInviteApp(deps: TeamInviteDeps) {
  const f = deps.fetch ?? fetch;
  const store = deps.config ?? new ConfigStore();
  const now = deps.now ?? Date.now;
  const log = deps.log ?? (() => {});

  const app = new Hono().basePath("/team-invite");
  app.use("*", cors({ origin: "*", allowHeaders: ["authorization", "x-client-info", "apikey", "content-type"], allowMethods: ["POST", "OPTIONS"] }));
  app.onError((err, c) => {
    log("team_invite_error", { error: String(err).slice(0, 300) });
    return c.json({ error: "error_interno" }, 500);
  });

  app.post("/send", async (c) => {
    const auth = c.req.header("authorization");
    if (!auth?.startsWith("Bearer ")) return c.json({ error: "no_autenticado" }, 401);
    const parsed = body.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: "entrada_invalida" }, 400);

    const inv = await deps.loadInvitation(auth, parsed.data.invitation_id);
    if (!inv || inv.accepted_at || inv.revoked_at || Date.parse(inv.expires_at) <= now()) {
      return c.json({ ok: false, reason: "invitacion_invalida" });
    }
    const site = deps.siteUrl?.replace(/\/$/, "");
    if (!site) return c.json({ ok: false, reason: "sin_site_url" });

    const cfg = await store.load(deps.db);
    const key = await store.secret(deps.db, "resend_api_key");
    if (!key || !cfg.email.fromEmail) return c.json({ ok: false, reason: "sin_correo" });

    const mail = inviteEmail(inv, site);
    const res = await f("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": `invite-${inv.id}-${Math.floor(now() / 60_000)}` },
      body: JSON.stringify({ from: `${cfg.email.fromName} <${cfg.email.fromEmail}>`, to: [inv.email], subject: mail.subject, html: mail.html, text: mail.text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      log("resend_error", { status: res.status });
      return c.json({ ok: false, reason: "resend_error" });
    }
    await deps.markSent(inv.id);
    log("invite_sent", { invitation: inv.id });
    return c.json({ ok: true });
  });

  return app;
}
