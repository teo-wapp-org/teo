import Image from "next/image";
import Link from "next/link";
import { Eye, LifeBuoy } from "lucide-react";
import { MobileShell, type ShellItem } from "@/components/app/mobile-shell";
import { ORG_NAV } from "@/components/app/nav";
import { OrgSwitcher } from "@/components/app/org-switcher";
import { SidebarLink } from "@/components/app/sidebar-link";
import { UserMenu } from "@/components/app/user-menu";
import { RealtimeNotifications } from "@/components/operacion/realtime-notifications";
import { getPlatformRole, requireOrg, requireUser } from "@/lib/auth";
import { getSwitchableOrgs } from "@/lib/data/orgs";
import { countAttention } from "@/lib/data/operacion";
import { getPublicConfig } from "@/lib/data/public-config";
import { DEFAULT_SUPPORT_EMAIL } from "@/lib/support";

export default async function OrgLayout({ children, params }: LayoutProps<"/app/[org]">) {
  const { org: slug } = await params;
  const user = await requireUser();
  const { org, impersonating } = await requireOrg(slug);
  const [orgs, platformRole, attention, pub] = await Promise.all([
    getSwitchableOrgs(),
    getPlatformRole(),
    countAttention(org.id),
    getPublicConfig(),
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
      <UserMenu email={user.email ?? ""} isPlatformAdmin={Boolean(platformRole)} />
    </div>
  );

  return (
    <div className="flex min-h-full flex-1">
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
        <main className="flex-1 p-4 pb-28 sm:p-6 sm:pb-28 md:pb-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
