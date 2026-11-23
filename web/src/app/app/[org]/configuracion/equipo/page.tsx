import { getUser, requireOrg } from "@/lib/auth";
import { getPlanLimits } from "@/lib/data/plan-limits";
import { canEditConfig } from "@/lib/org-editor";
import { siteOrigin } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";
import { Team, type Invitation, type Member } from "./team";

export const metadata = { title: "Equipo" };

export default async function EquipoPage({ params }: PageProps<"/app/[org]/configuracion/equipo">) {
  const { org: slug } = await params;
  const ctx = await requireOrg(slug);
  const supabase = await createClient();
  const [{ data }, limits, me] = await Promise.all([supabase.rpc("org_members", { p_org: ctx.org.id }), getPlanLimits(supabase, ctx.org.id), getUser()]);
  const members: Member[] = (data ?? []).map((m) => ({ userId: m.user_id, role: m.role, name: m.full_name ?? "", email: m.email ?? "" }));
  const canEdit = canEditConfig(ctx);
  let invitations: Invitation[] = [];
  if (canEdit) {
    const [{ data: inv }, origin] = await Promise.all([
      supabase
        .from("org_invitations")
        .select("id, email, role, token, expires_at, email_sent_at")
        .eq("org_id", ctx.org.id)
        .is("accepted_at", null)
        .is("revoked_at", null)
        .order("created_at", { ascending: false }),
      siteOrigin(),
    ]);
    invitations = (inv ?? []).map((i) => ({
      id: i.id,
      email: i.email,
      role: i.role,
      link: `${origin}/invitacion/${i.token}`,
      expiresAt: i.expires_at,
      emailSent: Boolean(i.email_sent_at),
    }));
  }

  return (
    <Team
      slug={ctx.org.slug}
      members={members}
      meId={me?.id ?? ""}
      myRole={ctx.role}
      canEdit={canEdit}
      invitations={invitations}
      maxUsers={limits.maxUsers}
      planName={limits.planName}
    />
  );
}
