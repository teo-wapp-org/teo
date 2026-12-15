import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, Mail, MessageCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { HELP_ARTICLES, HELP_CATEGORIES, getHelpArticle } from "@/lib/ayuda/articles";
import { getPublicConfig } from "@/lib/data/public-config";
import { DEFAULT_SUPPORT_EMAIL, whatsappSupportHref } from "@/lib/support";
import { cn } from "@/lib/utils";

export function generateStaticParams() {
  return HELP_ARTICLES.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: PageProps<"/ayuda/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const article = getHelpArticle(slug);
  if (!article) return { title: "Artículo no encontrado" };
  return {
    title: `${article.title} · Ayuda`,
    description: article.summary,
  };
}

export default async function AyudaArticlePage({ params }: PageProps<"/ayuda/[slug]">) {
  const { slug } = await params;
  const article = getHelpArticle(slug);
  if (!article) notFound();

  const pub = await getPublicConfig();
  const supportEmail = pub.support_email ?? DEFAULT_SUPPORT_EMAIL;
  const waHref = whatsappSupportHref(pub.support_whatsapp, `Hola, tengo una duda sobre "${article.title}".`);
  const category = HELP_CATEGORIES.find((c) => c.id === article.category);
  const related = HELP_ARTICLES.filter((a) => a.category === article.category && a.slug !== article.slug).slice(0, 3);

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
      <Link
        href="/ayuda"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden /> Volver al Centro de ayuda
      </Link>

      <header className="mt-6 space-y-3 border-b border-border pb-6">
        <div className="flex flex-wrap items-center gap-2">
          {category && <Badge variant="secondary">{category.label}</Badge>}
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <BookOpen className="size-3.5" aria-hidden /> Lectura de {article.readTime}
          </span>
        </div>
        <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">{article.title}</h1>
        <p className="text-base text-muted-foreground">{article.summary}</p>
      </header>

      <div className="mt-8 space-y-8">
        {article.sections.map((section) => (
          <section key={section.heading} className="space-y-3">
            <h2 className="text-xl font-bold">{section.heading}</h2>
            {section.body && <p className="leading-relaxed text-foreground/90">{section.body}</p>}
            {section.bullets && (
              <ul className="list-disc space-y-2 pl-5 text-foreground/90">
                {section.bullets.map((b) => (
                  <li key={b} className="leading-relaxed">{b}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      {/* CTA de soporte */}
      <aside className="mt-12 rounded-2xl border border-border bg-card p-6">
        <h2 className="text-lg font-bold">¿Sigues con dudas?</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Escríbenos con el nombre de tu comercio y te ayudamos a resolverlo.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <a href={`mailto:${supportEmail}`} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
            <Mail className="size-4" aria-hidden /> {supportEmail}
          </a>
          {waHref && (
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(buttonVariants({ variant: "cta", size: "sm" }))}
            >
              <MessageCircle className="size-4" aria-hidden /> WhatsApp de soporte
            </a>
          )}
          <Link href="/ayuda#soporte" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
            Ver horarios y SLA
          </Link>
        </div>
      </aside>

      {/* Artículos relacionados */}
      {related.length > 0 && (
        <section className="mt-10 space-y-4">
          <h2 className="text-lg font-bold">Guías relacionadas</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {related.map((r) => (
              <Link
                key={r.slug}
                href={`/ayuda/${r.slug}`}
                className="rounded-xl border border-border bg-card p-4 transition-shadow hover:shadow-sm"
              >
                <p className="text-sm font-semibold leading-snug">{r.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">{r.readTime}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
