import type { Metadata } from "next";
import Image from "next/image";
import { Logo } from "@/components/brand/logo";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/schemas/contexto";
import { createClient } from "@/lib/supabase/server";
import { OnboardingForm } from "./form";

export const metadata: Metadata = { title: "Crea tu comercio" };

export default async function OnboardingPage() {
  const user = await requireUser();
  const name = (user.user_metadata?.full_name as string | undefined)?.split(" ")[0];
  const supabase = await createClient();
  const { data: invitations } = await supabase.rpc("my_pending_invitations");
  return (
    <div className="flex min-h-full flex-1 flex-col items-center px-4 py-8">
      <div className="w-full max-w-xl">
        <Logo href="/app" />
        {invitations && invitations.length > 0 && (
          <section aria-label="Invitaciones" className="mt-10 space-y-3 rounded-2xl border border-cta/40 bg-cta/10 p-6">
            <h2 className="text-lg font-bold">Te invitaron a un equipo</h2>
            <ul className="space-y-2">
              {invitations.map((i) => (
                <li key={i.token} className="flex flex-col gap-2 rounded-xl bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
                  <span>
                    <span className="font-semibold">{i.org_name}</span>
                    <span className="text-muted-foreground"> · {ROLE_LABELS[i.role]}</span>
                  </span>
                  <Link href={`/invitacion/${i.token}`} className={buttonVariants({ variant: "cta", size: "sm" })}>Ver invitación</Link>
                </li>
              ))}
            </ul>
            <p className="text-sm text-muted-foreground">¿Tienes tu propio negocio? También puedes crearlo abajo.</p>
          </section>
        )}
        <div className="mt-10 rounded-2xl border border-border bg-card p-6 sm:p-8">
          <div className="mb-6 flex items-center gap-4">
            <Image src="/brand/personaje.png" alt="Teo" width={320} height={327} className="size-14 rounded-2xl" />
            <div>
              <h1 className="text-2xl font-bold">¡Hola{name ? `, ${name}` : ""}! Soy Teo.</h1>
              <p className="text-muted-foreground">Empecemos por lo básico: cuéntame de tu negocio.</p>
            </div>
          </div>
          <OnboardingForm />
        </div>
        <p className="mt-4 text-center text-xs text-muted-foreground">
          Después cargarás tus productos, tiendas y formas de pago, y conectarás tu WhatsApp.
        </p>
      </div>
    </div>
  );
}
