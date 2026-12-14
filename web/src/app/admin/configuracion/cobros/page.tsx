import { getPlatformConfig } from "@/lib/admin/server";
import { requirePlatformAdmin } from "@/lib/auth";
import { BillingForm } from "../forms";

export default async function AdminConfigCobrosPage() {
  const role = await requirePlatformAdmin();
  const { settings } = await getPlatformConfig();
  return <BillingForm initial={settings.billing} canEdit={role === "superadmin"} />;
}
