import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Logo oficial en SVG vectorial. Mínimo 120 px de ancho (horizontal) y 24 px (isotipo).
 * - "auto" (por defecto): versión con texto azul en tema claro y texto blanco en tema oscuro.
 * - "claro" / "oscuro": fuerza la versión para fondo claro u oscuro (p. ej. sidebar azul).
 * - "mono-oscuro" / "mono-claro": versiones monocromáticas para usos técnicos o fondos especiales.
 */
export function Logo({
  variant = "auto",
  className,
  href = "/",
}: {
  variant?: "auto" | "claro" | "oscuro" | "mono-oscuro" | "mono-claro";
  className?: string;
  href?: string | null;
}) {
  const cls = cn("h-10 w-auto", className);
  const light = <Image src="/brand/logo-claro.svg" alt="Teo" width={640} height={240} priority className={cn(cls, variant === "auto" && "dark:hidden")} />;
  const dark = <Image src="/brand/logo-oscuro.svg" alt="Teo" width={640} height={240} priority className={cn(cls, variant === "auto" && "hidden dark:block")} />;
  const img =
    variant === "claro" ? light :
    variant === "oscuro" ? dark :
    variant === "mono-oscuro" ? <Image src="/brand/logo-mono-oscuro.svg" alt="Teo" width={640} height={240} className={cls} /> :
    variant === "mono-claro" ? <Image src="/brand/logo-mono-claro.svg" alt="Teo" width={640} height={240} className={cls} /> : (
      <>
        {light}
        {dark}
      </>
    );
  return href ? (
    <Link href={href} aria-label="Teo, inicio" className="inline-flex shrink-0 items-center rounded-md focus-visible:outline-2 focus-visible:outline-ring">
      {img}
    </Link>
  ) : (
    <span className="inline-flex shrink-0 items-center">{img}</span>
  );
}
