import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { getUser } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/schemas/contexto";
import { createClient } from "@/lib/supabase/server";
import { acceptInvitation } from "../../actions";
import { AuthForm } from "../../auth-form";

export const metadata: Metadata = { title: "Invitación a Teo", robots: { index: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const CLOSED: Record<string, string> = {
  aceptada: "Esta invitación ya fue aceptada.",
  revocada: "Esta invitación fue anulada por el comercio.",
  vencida: "Esta invitación venció. Pide que te inviten de nuevo.",
};

export default async function InvitacionPage({ params }: PageProps<"/invitacion/[token]">) {
  const { token } = await params;
  const supabase = await createClient();
  const { data } = UUID.test(token) ? await supabase.rpc("get_invitation", { p_token: token }) : { data: null };
  const inv = data?.[0];
  const user = await getUser();
  const here = `/invitacion/${token}`;

  if (!inv) {
    return (
      <Message title="Invitación no encontrada">
        El enlace no es válido. Revisa que lo hayas copiado completo o pide que te inviten de nuevo.
      </Message>
    );
  }

  if (inv.status !== "pendiente") {
    return (
      <Message title={inv.org_name}>
        {CLOSED[inv.status]}
        {inv.status === "aceptada" && user && (
          <Link href="/app" className={buttonVariants({ variant: "cta", className: "mt-6 h-11 w-full text-base" })}>Ir a mi panel</Link>
        )}
      </Message>
    );
  }

  const intro = (
    <div>
      <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Invitación</p>
      <h1 className="mt-1 text-3xl font-bold">Únete a {inv.org_name}</h1>
      <p className="mt-2 text-muted-foreground">
        {inv.inviter_name ? `${inv.inviter_name} te invitó` : "Te invitaron"} a su equipo en Teo como{" "}
        <span className="font-semibold text-foreground">{ROLE_LABELS[inv.role]}</span>.
      </p>
    </div>
  );

  if (!user) {
    return (
      <div className="space-y-6">
        {intro}
        <p className="rounded-lg bg-muted px-3 py-2 text-sm">
          La invitación es para <span className="font-semibold">{inv.email}</span>.
        </p>
        <div className="space-y-3">
          <Link
            href={`/registro?next=${encodeURIComponent(here)}&email=${encodeURIComponent(inv.email)}`}
            className={buttonVariants({ variant: "cta", className: "h-11 w-full text-base" })}
          >
            Crear mi cuenta
          </Link>
          <Link href={`/login?next=${encodeURIComponent(here)}`} className={buttonVariants({ variant: "outline", className: "h-11 w-full text-base" })}>
            Ya tengo cuenta
          </Link>
        </div>
      </div>
    );
  }

  if (user.email?.toLowerCase() !== inv.email) {
    return (
      <div className="space-y-6">
        {intro}
        <p role="alert" className="rounded-lg bg-warning/15 px-3 py-2 text-sm">
          Entraste como <span className="font-semibold">{user.email}</span>, pero la invitación es para{" "}
          <span className="font-semibold">{inv.email}</span>.
        </p>
        <form action="/auth/salir" method="post">
          <input type="hidden" name="next" value={`/login?next=${encodeURIComponent(here)}`} />
          <button type="submit" className={buttonVariants({ variant: "cta", className: "h-11 w-full text-base" })}>
            Cerrar sesión y entrar con {inv.email}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {intro}
      <AuthForm action={acceptInvitation} submitLabel="Aceptar invitación">
        <input type="hidden" name="token" value={token} />
      </AuthForm>
    </div>
  );
}

function Message({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <h1 className="text-3xl font-bold">{title}</h1>
      <div className="text-muted-foreground">{children}</div>
      <p className="pt-4 text-sm">
        <Link href="/" className="font-semibold underline-offset-4 hover:underline">Ir al inicio</Link>
      </p>
    </div>
  );
}
