import { Section } from "@/components/forms/fields";
import { getPlatformConfig } from "@/lib/admin/server";
import { requirePlatformAdmin } from "@/lib/auth";
import { effectivePlatformRate } from "@/lib/exchange-rate";
import { formatDate } from "@/lib/format";
import { ExchangeRateForm } from "../forms";
import { SyncBcvButton } from "./sync-button";

export default async function AdminConfigTasaPage() {
  const role = await requirePlatformAdmin();
  const canEdit = role === "superadmin";
  const { settings } = await getPlatformConfig();
  const er = settings.exchange_rate;
  const active = effectivePlatformRate(er);

  return (
    <div className="space-y-6">
      <Section
        title="Estado actual de la tasa USD → Bs"
        description="Teo usa esta tasa para informar el equivalente en bolívares a los clientes de los comercios con tasa BCV activa."
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="font-heading text-2xl font-bold tabular-nums">
              {active ? `Bs ${active.rate.toLocaleString("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 4 })} / USD` : "Sin tasa configurada"}
            </p>
            <p className="text-xs text-muted-foreground">
              {active
                ? `Activa por ${active.source === "bcv" ? "BCV automática" : "respaldo manual"}`
                : "Sincroniza la tasa BCV o ingresa una tasa manual abajo."}
              {er.updated_at ? ` · Última actualización: ${formatDate(er.updated_at, { withTime: true })}` : ""}
            </p>
          </div>
          {canEdit && <SyncBcvButton />}
        </div>
      </Section>

      <ExchangeRateForm initial={er} canEdit={canEdit} />
    </div>
  );
}
