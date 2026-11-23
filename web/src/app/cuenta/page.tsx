import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, CircleCheck } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { buttonVariants } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PasswordForm, ProfileForm } from "./forms";

export const metadata: Metadata = { title: "Mi cuenta" };

export default async function CuentaPage({ searchParams }: PageProps<"/cuenta">) {
  const user = await requireUser();
  const { ok } = await searchParams;
  const supabase = await createClient();
  const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
  const name = profile?.full_name ?? (user.user_metadata.full_name as string | undefined) ?? "";

  return (
    <div className="flex min-h-full flex-1 flex-col px-4 py-6 sm:px-8">
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4">
        <Logo href="/app" />
        <ThemeToggle />
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 py-8">
        <div className="space-y-2">
          <Link href="/app" className={buttonVariants({ variant: "ghost", size: "sm", className: "-ml-2" })}>
            <ArrowLeft aria-hidden data-icon="inline-start" /> Volver al panel
          </Link>
          <h1 className="text-3xl font-bold">Mi cuenta</h1>
        </div>
        {ok === "clave" && (
          <p role="status" className="flex items-center gap-2 rounded-xl bg-success/15 px-4 py-3 text-sm">
            <CircleCheck className="size-4 shrink-0 text-success-foreground" aria-hidden /> Guardamos tu nueva contraseña.
          </p>
        )}
        <ProfileForm name={name} email={user.email ?? ""} />
        <PasswordForm email={user.email ?? ""} />
      </main>
    </div>
  );
}
