import type { Metadata } from "next";
import { Clock, Mail, MessageCircle, ShieldCheck } from "lucide-react";
import { HelpCenter } from "@/components/ayuda/help-center";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { getPublicConfig } from "@/lib/data/public-config";
import {
  DEFAULT_SUPPORT_EMAIL,
  DEFAULT_SUPPORT_HOURS,
  SUPPORT_SLA,
  whatsappSupportHref,
} from "@/lib/support";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Centro de ayuda y soporte",
  description: "Guías prácticas para conectar WhatsApp, cargar tu catálogo, usar el tablero Kanban y canales de soporte de Teo.",
};

export default async function AyudaPage() {
  const pub = await getPublicConfig();
  const supportEmail = pub.support_email ?? DEFAULT_SUPPORT_EMAIL;
  const supportHours = pub.support_hours ?? DEFAULT_SUPPORT_HOURS;
  const waHref = whatsappSupportHref(pub.support_whatsapp, "Hola equipo de Teo, necesito ayuda con mi comercio.");

  return (
    <>
      {/* Encabezado */}
      <section className="bg-navy text-navy-foreground">
        <div className="mx-auto max-w-6xl space-y-4 px-4 py-14 sm:py-16">
          <Badge className="bg-cta/15 text-cta">Centro de ayuda y soporte</Badge>
          <h1 className="max-w-2xl text-3xl font-extrabold sm:text-5xl">¿En qué te ayudamos hoy?</h1>
          <p className="max-w-2xl text-base text-navy-foreground/80 sm:text-lg">
            Guías paso a paso para dejar tu comercio vendiendo por WhatsApp, más nuestros canales directos y tiempos de respuesta por plan.
          </p>
        </div>
      </section>

      {/* Buscador y artículos */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
        <HelpCenter />
      </section>

      {/* Canales de soporte y SLA (#72) */}
      <section id="soporte" className="scroll-mt-20 border-t border-border bg-card">
        <div className="mx-auto max-w-6xl space-y-10 px-4 py-14 sm:py-16">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl font-bold sm:text-3xl">Canales de soporte y tiempos de respuesta</h2>
            <p className="text-muted-foreground">
              ¿No encontraste lo que buscabas? Escríbenos indicando el nombre de tu comercio y, si aplica, el número de caso.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-background p-6">
              <div className="space-y-2">
                <span className="grid size-10 place-items-center rounded-xl bg-navy text-cta">
                  <Mail className="size-5" aria-hidden />
                </span>
                <h3 className="text-lg font-semibold">Correo de soporte</h3>
                <p className="text-sm text-muted-foreground">Disponible para todos los planes. Ideal para consultas detalladas o capturas.</p>
              </div>
              <a href={`mailto:${supportEmail}`} className={cn(buttonVariants({ variant: "outline" }), "w-fit")}>
                {supportEmail}
              </a>
            </div>

            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-background p-6">
              <div className="space-y-2">
                <span className="grid size-10 place-items-center rounded-xl bg-navy text-cta">
                  <MessageCircle className="size-5" aria-hidden />
                </span>
                <h3 className="text-lg font-semibold">WhatsApp de Teo</h3>
                <p className="text-sm text-muted-foreground">
                  Canal ágil para planes Negocio y Pro, y para comercios en programa piloto.
                </p>
              </div>
              {waHref ? (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(buttonVariants({ variant: "cta" }), "w-fit")}
                >
                  Escribir por WhatsApp
                </a>
              ) : (
                <p className="text-sm font-medium text-muted-foreground">
                  Escríbenos a <a href={`mailto:${supportEmail}`} className="underline">{supportEmail}</a> y te damos acceso directo.
                </p>
              )}
            </div>

            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-background p-6">
              <div className="space-y-2">
                <span className="grid size-10 place-items-center rounded-xl bg-secondary text-secondary-foreground">
                  <Clock className="size-5" aria-hidden />
                </span>
                <h3 className="text-lg font-semibold">Horario de atención</h3>
                <p className="text-sm font-medium text-foreground">{supportHours}</p>
                <p className="text-xs text-muted-foreground">
                  Zona horaria America/Guayaquil (ECT). Fuera de horario recibimos tu mensaje y lo atendemos a primera hora hábil.
                </p>
              </div>
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <ShieldCheck className="size-4 shrink-0" aria-hidden /> Teo atiende tu WhatsApp 24/7.
              </p>
            </div>
          </div>

          {/* Tabla de SLA por plan */}
          <div className="overflow-hidden rounded-2xl border border-border bg-background">
            <div className="border-b border-border px-5 py-4">
              <h3 className="font-semibold">Tiempos de primera respuesta (SLA) por plan</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-muted/50 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Plan</th>
                    <th className="px-5 py-3 font-semibold">Nivel</th>
                    <th className="px-5 py-3 font-semibold">Canales</th>
                    <th className="px-5 py-3 font-semibold">Primera respuesta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {SUPPORT_SLA.map((row) => (
                    <tr key={row.plan}>
                      <td className="px-5 py-3.5 font-semibold">{row.plan}</td>
                      <td className="px-5 py-3.5">
                        <Badge variant={row.level === "Dedicado" ? "default" : "secondary"}>{row.level}</Badge>
                      </td>
                      <td className="px-5 py-3.5 text-muted-foreground">{row.channels}</td>
                      <td className="px-5 py-3.5 font-medium">{row.responseTime}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
