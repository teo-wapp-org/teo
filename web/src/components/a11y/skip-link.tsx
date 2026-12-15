/**
 * Enlace "Saltar al contenido principal" (WCAG 2.1 AA · 2.4.1 Bypass Blocks, #43).
 * Invisible en reposo; aparece arriba a la izquierda al navegar con Tab.
 */
export function SkipLink({ href = "#contenido-principal", label = "Saltar al contenido principal" }: { href?: string; label?: string }) {
  return (
    <a
      href={href}
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-navy focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-navy-foreground focus:shadow-lg focus:outline-2 focus:outline-ring"
    >
      {label}
    </a>
  );
}
