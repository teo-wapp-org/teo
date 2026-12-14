import { requireOrg } from "@/lib/auth";
import { getPublicConfig } from "@/lib/data/public-config";
import { effectivePlatformRate, type ExchangeRateMode } from "@/lib/exchange-rate";
import { canEditConfig } from "@/lib/org-editor";
import { createClient } from "@/lib/supabase/server";
import { OrgExchangeRateCard } from "./exchange-rate-card";
import { PaymentMethods, type PaymentMethodRow } from "./payment-methods";

export const metadata = { title: "Formas de pago" };

export default async function PagosPage({ params }: PageProps<"/app/[org]/configuracion/pagos">) {
  const { org: slug } = await params;
  const ctx = await requireOrg(slug);
  const canEdit = canEditConfig(ctx);
  const supabase = await createClient();

  const [pmRes, profileRes, pub] = await Promise.all([
    supabase
      .from("payment_methods")
      .select("id, type, label, details, instructions, active, sort_order")
      .eq("org_id", ctx.org.id)
      .order("sort_order")
      .order("created_at"),
    supabase
      .from("business_profiles")
      .select("exchange_rate_mode, custom_exchange_rate")
      .eq("org_id", ctx.org.id)
      .maybeSingle(),
    getPublicConfig(),
  ]);

  const rows: PaymentMethodRow[] = (pmRes.data ?? []).map((r) => ({
    id: r.id,
    type: r.type,
    label: r.label,
    instructions: r.instructions ?? "",
    active: r.active,
    details: (r.details ?? {}) as Record<string, string>,
  }));

  const mode = (profileRes.data?.exchange_rate_mode ?? "bcv") as ExchangeRateMode;
  const customRate = profileRes.data?.custom_exchange_rate != null ? Number(profileRes.data.custom_exchange_rate) : null;
  const platformRate = effectivePlatformRate(pub.exchange_rate);

  return (
    <div className="space-y-8">
      <PaymentMethods slug={ctx.org.slug} rows={rows} canEdit={canEdit} />
      <OrgExchangeRateCard
        slug={ctx.org.slug}
        initialMode={mode}
        initialCustomRate={customRate}
        platformRate={platformRate}
        canEdit={canEdit}
      />
    </div>
  );
}
