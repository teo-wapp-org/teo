"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  HELP_CATEGORIES,
  searchHelpArticles,
  type HelpCategoryId,
} from "@/lib/ayuda/articles";
import { cn } from "@/lib/utils";

const CATEGORY_LABELS: Record<HelpCategoryId, string> = Object.fromEntries(
  HELP_CATEGORIES.map((c) => [c.id, c.label]),
) as Record<HelpCategoryId, string>;

export function HelpCenter() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<HelpCategoryId | "all">("all");

  const results = useMemo(() => searchHelpArticles(query, category), [query, category]);

  return (
    <div className="space-y-8">
      {/* Buscador y filtros */}
      <div className="space-y-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Busca por tema: WhatsApp, Excel, Kanban, comprobantes, cupos…"
            aria-label="Buscar en el centro de ayuda"
            className="h-12 bg-card pl-10 text-base"
          />
        </div>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Categorías de ayuda">
          <button
            type="button"
            role="tab"
            aria-selected={category === "all"}
            onClick={() => setCategory("all")}
            className={cn(
              "cursor-pointer rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
              category === "all"
                ? "bg-navy text-navy-foreground"
                : "border border-border bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            Todos
          </button>
          {HELP_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={category === cat.id}
              onClick={() => setCategory(cat.id)}
              className={cn(
                "cursor-pointer rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                category === cat.id
                  ? "bg-navy text-navy-foreground"
                  : "border border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Resultados */}
      {results.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center">
          <p className="font-semibold">No encontramos artículos para “{query}”.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Prueba con otra palabra clave o escríbenos directamente por los canales de soporte abajo.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((article) => (
            <Link
              key={article.slug}
              href={`/ayuda/${article.slug}`}
              className="group flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 transition-all hover:border-foreground/25 hover:shadow-md focus-visible:outline-2 focus-visible:outline-ring"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="secondary" className="text-xs">
                    {CATEGORY_LABELS[article.category]}
                  </Badge>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <BookOpen className="size-3.5" aria-hidden /> {article.readTime}
                  </span>
                </div>
                <h3 className="text-base font-semibold leading-snug group-hover:underline">
                  {article.title}
                </h3>
                <p className="text-sm text-muted-foreground">{article.summary}</p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-foreground">
                Leer guía <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
