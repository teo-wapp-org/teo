import Image from "next/image";
import Link from "next/link";
import { AlertTriangle, Eye, LifeBuoy } from "lucide-react";
import { SkipLink } from "@/components/a11y/skip-link";
import { MobileShell, type ShellItem } from "@/components/app/mobile-shell";
import { ORG_NAV } from "@/components/app/nav";
import { OrgSwitcher } from "@/components/app/org-switcher";
import { PwaInstallPrompt } from "@/components/app/pwa-install-prompt";
import { SidebarLink } from "@/components/app/sidebar-link";
import { UserMenu } from "@/components/app/user-menu";
import { RealtimeNotifications } from "@/components/operacion/realtime-notifications";
import { getPlatformRole, requireOrg, requireUser } from "@/lib/auth";
import { computeQuotaBanner } from "@/lib/billing";
import { getSwitchableOrgs } from "@/lib/data/orgs";
import { countAttention } from "@/lib/data/operacion";
import { getPublicConfig } from "@/lib/data/public-config";
import { createClient } from "@/lib/supabase/server";
import { DEFAULT_SUPPORT_EMAIL } from "@/lib/support";

async function loadQuotaBanner(orgId: string) {
  const supabase = await createClient();
  const [subRes, usageRes] = await Promise.all([
    supabase
      .from("subscriptions")
      .select("status, trial_ends_at, plan:plans(teo_messages_month)")
      .eq("org_id", orgId)
      .maybeSingle(),
    supabase
      .from("usage_counters")
      .select("teo_messages, extra_messages")
      .eq("org_id", orgId)
      .order("period_start", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  const plan = subRes.data?.plan as unknown as { teo_messages_month: number } | null;
  return computeQuotaBanner({
    used: Number(usageRes.data?.teo_messages ?? 0),
    planQuota: plan?.teo_messages_month ?? 100,
    extraMessages: Number(usageRes.data?.extra_messages ?? 0),
    subscriptionStatus: (subRes.data?.status as "trial" | "active" | "past_due" | "canceled" | undefined) ?? null,
    trialEndsAt: subRes.data?.trial_ends_at ?? null,
  });
}

export default async function OrgLayout({ children, params }: LayoutProps<"/app/[org]">) {
  const { org: slug } = await params;
  const user = await requireUser();
  const { org, impersonating } = await requireOrg(slug);
  const [orgs, platformRole, attention, pub, quotaBanner] = await Promise.all([
    getSwitchableOrgs(),
    getPlatformRole(),
    countAttention(org.id),
    getPublicConfig(),
    loadQuotaBanner(org.id),
  ]);
  const supportEmail = pub.support_email ?? DEFAULT_SUPPORT_EMAIL;
  const base = `/app/${org.slug}`;

  const items: ShellItem[] = ORG_NAV.map((item) => ({
    href: item.slug ? `${base}/${item.slug}` : base,
    label: item.label,
    shortLabel: "shortLabel" in item ? item.shortLabel : undefined,
    icon: <item.icon aria-hidden />,
    exact: !item.slug,
    badge: item.slug === "casos" && attention > 0 ? { count: attention, label: "requieren atención" } : undefined,
  }));
  const switcher = <OrgSwitcher orgs={orgs} currentSlug={org.slug} />;
  const footer = (
    <div className="space-y-1">
      {!impersonating && <RealtimeNotifications orgId={org.id} slug={org.slug} userId={user.id} />}
      <Link
        href="/ayuda"
        className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-2 focus-visible:outline-sidebar-ring"
      >
        <LifeBuoy className="size-4 shrink-0" aria-hidden />
        <span>Ayuda y soporte</span>
      </Link>
      <PwaInstallPrompt />
      <UserMenu email={user.email ?? ""} isPlatformAdmin={Boolean(platformRole)} />
    </div>
  );

  return (
    <div className="flex min-h-full flex-1">
      <SkipLink />
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-6 overflow-y-auto bg-sidebar p-4 text-sidebar-foreground md:flex">
        <Link href={base} className="flex items-center gap-2 px-2 pt-1">
          <Image src="/brand/logo-oscuro.svg" alt="Teo" width={640} height={240} className="h-8 w-auto" />
        </Link>
        {switcher}
        <nav aria-label="Panel" className="flex flex-1 flex-col gap-1">
          {items.map((it) => (
            <SidebarLink key={it.href} href={it.href} label={it.label} icon={it.icon} exact={it.exact} badge={it.badge} />
          ))}
        </nav>
        {footer}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <MobileShell homeHref={base} title={org.name} items={items} top={switcher} footer={footer} />
        {impersonating && (
          <div role="status" className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 bg-warning px-4 py-2 text-center text-sm font-semibold text-navy">
            <Eye className="size-4" aria-hidden /> Estás viendo “{org.name}” como equipo Teo (solo lectura).
            <Link href="/admin" className="underline">Volver al admin</Link>
          </div>
        )}
        {org.status === "suspendido" && (
          <div role="alert" className="bg-destructive px-4 py-2 text-center text-sm font-semibold text-white">
            Este comercio está suspendido. Teo no responde mensajes. Escríbenos a{" "}
            <a href={`mailto:${supportEmail}`} className="underline">{supportEmail}</a>.
          </div>
        )}
        {org.status !== "suspendido" && quotaBanner && (
          <div
            role="alert"
            className={
              quotaBanner.severity === "critical"
                ? "flex flex-wrap items-center justify-center gap-x-2 gap-y-1 bg-destructive px-4 py-2 text-center text-sm font-semibold text-white"
                : "flex flex-wrap items-center justify-center gap-x-2 gap-y-1 bg-warning px-4 py-2 text-center text-sm font-semibold text-navy"
            }
          >
            <AlertTriangle className="size-4 shrink-0" aria-hidden />
            <span>{quotaBanner.title}.</span>
            <Link href={`${base}/configuracion/plan`} className="underline">
              Ver Mi plan
            </Link>
          </div>
        )}
        <main id="contenido-principal" tabIndex={-1} className="flex-1 p-4 pb-28 outline-none sm:p-6 sm:pb-28 md:pb-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
