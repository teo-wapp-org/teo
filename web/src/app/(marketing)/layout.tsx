import Link from "next/link";
import { SkipLink } from "@/components/a11y/skip-link";
import { Logo } from "@/components/brand/logo";
import { CookieBanner, PrivacyPreferencesButton } from "@/components/marketing/cookie-banner";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { getUser } from "@/lib/auth";
import { getPublicConfig } from "@/lib/data/public-config";
import { DEFAULT_SUPPORT_EMAIL } from "@/lib/support";
import { cn } from "@/lib/utils";

export default async function MarketingLayout({ children }: { children: React.ReactNode }) {
  const [user, pub] = await Promise.all([getUser(), getPublicConfig()]);
  const supportEmail = pub.support_email ?? DEFAULT_SUPPORT_EMAIL;

  return (
    <div className="flex min-h-full flex-col">
      <SkipLink />
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
          <Logo />
          <nav aria-label="Principal" className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex">
            <Link href="/#como-funciona" className="transition-colors hover:text-foreground">Cómo funciona</Link>
            <Link href="/#casos-de-uso" className="transition-colors hover:text-foreground">Casos de uso</Link>
            <Link href="/#precios" className="transition-colors hover:text-foreground">Precios</Link>
            <Link href="/ayuda" className="transition-colors hover:text-foreground">Ayuda</Link>
          </nav>
          <div className="flex items-center gap-2">
            {user ? (
              <Link href="/app" className={cn(buttonVariants({ variant: "cta", size: "lg" }), "px-4")}>
                Ir a mi panel
              </Link>
            ) : (
              <>
                <Link href="/login" className={cn(buttonVariants({ variant: "ghost", size: "lg" }), "px-3")}>
                  Iniciar sesión
                </Link>
                <Link href="/registro" className={cn(buttonVariants({ variant: "cta", size: "lg" }), "px-4")}>
                  Crear cuenta
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="contenido-principal" tabIndex={-1} className="flex-1 outline-none">{children}</main>

      <footer className="border-t border-border bg-card">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <Logo />
            <p className="max-w-sm text-sm text-muted-foreground">
              Tus conversaciones. Tus clientes. Todo bajo control.
            </p>
          </div>
          <ThemeToggle className="self-start md:order-last" />
          <nav aria-label="Legal" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <Link href="/ayuda" className="transition-colors hover:text-foreground">Centro de ayuda</Link>
            <Link href="/privacidad" className="transition-colors hover:text-foreground">Política de privacidad</Link>
            <Link href="/terminos" className="transition-colors hover:text-foreground">Términos de servicio</Link>
            <PrivacyPreferencesButton />
            <a href={`mailto:${supportEmail}`} className="transition-colors hover:text-foreground">Contacto</a>
          </nav>
        </div>
        <p className="pb-8 text-center text-xs text-muted-foreground">© {new Date().getFullYear()} Teo.</p>
      </footer>

      <CookieBanner />
    </div>
  );
}
