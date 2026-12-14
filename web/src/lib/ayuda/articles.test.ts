import { describe, expect, it } from "vitest";
import { HELP_ARTICLES, HELP_CATEGORIES, getHelpArticle, searchHelpArticles } from "./articles";

describe("Centro de ayuda (#73)", () => {
  it("tiene al menos 15 artículos con slugs únicos y categorías válidas", () => {
    expect(HELP_ARTICLES.length).toBeGreaterThanOrEqual(15);
    const slugs = new Set(HELP_ARTICLES.map((a) => a.slug));
    expect(slugs.size).toBe(HELP_ARTICLES.length);
    const catIds = new Set(HELP_CATEGORIES.map((c) => c.id));
    for (const a of HELP_ARTICLES) {
      expect(catIds.has(a.category)).toBe(true);
      expect(a.sections.length).toBeGreaterThan(0);
    }
  });

  it("busca ignorando tildes y filtra por categoría", () => {
    const byQuery = searchHelpArticles("catalogo");
    expect(byQuery.length).toBeGreaterThan(0);
    expect(byQuery.some((a) => a.slug === "importar-catalogo-csv-excel")).toBe(true);

    const byCat = searchHelpArticles("", "whatsapp");
    expect(byCat.every((a) => a.category === "whatsapp")).toBe(true);
    expect(byCat.length).toBeGreaterThanOrEqual(3);
  });

  it("encuentra artículos por slug", () => {
    expect(getHelpArticle("tablero-kanban-de-casos")?.title).toContain("Kanban");
    expect(getHelpArticle("no-existe")).toBeUndefined();
  });
});
