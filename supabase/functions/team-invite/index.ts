import { serviceClient, userClient } from "../_shared/supabase.ts";
import { createTeamInviteApp, type Invitation } from "./app.ts";

const service = serviceClient();

const app = createTeamInviteApp({
  db: service,
  siteUrl: Deno.env.get("SITE_URL"),
  async loadInvitation(authHeader, id) {
    const { data } = await userClient(authHeader)
      .from("org_invitations")
      .select("id, email, role, token, expires_at, accepted_at, revoked_at, invited_by, organizations(name)")
      .eq("id", id)
      .maybeSingle();
    if (!data) return null;
    const row = data as unknown as Omit<Invitation, "org_name" | "inviter_name"> & { invited_by: string | null; organizations: { name: string } | null };
    let inviter: string | null = null;
    if (row.invited_by) {
      const { data: p } = await service.from("profiles").select("full_name").eq("id", row.invited_by).maybeSingle();
      inviter = (p?.full_name as string | undefined) ?? null;
    }
    return { ...row, org_name: row.organizations?.name ?? "tu equipo", inviter_name: inviter };
  },
  async markSent(id) {
    await service.from("org_invitations").update({ email_sent_at: new Date().toISOString() }).eq("id", id);
  },
  log: (event, data) => console.log(JSON.stringify({ fn: "team-invite", event, ...data })),
});

Deno.serve(app.fetch);
