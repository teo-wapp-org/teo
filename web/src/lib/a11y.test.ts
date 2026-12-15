import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SRC = path.resolve(import.meta.dirname, "..");

function walkTsx(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) out.push(...walkTsx(full));
    else if (full.endsWith(".tsx")) out.push(full);
  }
  return out;
}

describe("accesibilidad AA estructural (#43)", () => {
  it("RootLayout declara lang='es' y globals.css respeta prefers-reduced-motion", () => {
    const rootLayout = readFileSync(path.join(SRC, "app/layout.tsx"), "utf8");
    const globalsCss = readFileSync(path.join(SRC, "app/globals.css"), "utf8");
    expect(rootLayout).toContain('lang="es"');
    expect(globalsCss).toContain("prefers-reduced-motion: reduce");
  });

  it("los 3 layouts principales incluyen SkipLink y landmark <main id='contenido-principal'>", () => {
    const layouts = [
      "app/app/[org]/layout.tsx",
      "app/admin/layout.tsx",
      "app/(marketing)/layout.tsx",
    ];
    for (const rel of layouts) {
      const content = readFileSync(path.join(SRC, rel), "utf8");
      expect(content, `${rel} debe renderizar <SkipLink />`).toContain("<SkipLink");
      expect(content, `${rel} debe tener id="contenido-principal"`).toContain('id="contenido-principal"');
    }
  });

  it("Kanban soporta teclado con KeyboardSensor y anuncios accesibles; chat usa role='log' + aria-live", () => {
    const kanban = readFileSync(path.join(SRC, "components/operacion/kanban-board.tsx"), "utf8");
    const chat = readFileSync(path.join(SRC, "components/operacion/case-chat.tsx"), "utf8");
    expect(kanban).toContain("KeyboardSensor");
    expect(kanban).toContain("announcements");
    expect(chat).toContain('role="log"');
    expect(chat).toContain('aria-live="polite"');
  });

  it("todas las etiquetas <img> e <Image> en web/src incluyen atributo alt", () => {
    const missingAlt: string[] = [];
    const tagRe = /<(?:img|Image)\b[^>]*>/g;
    for (const file of walkTsx(SRC)) {
      const src = readFileSync(file, "utf8");
      for (const m of src.matchAll(tagRe)) {
        if (!/\balt=/.test(m[0])) {
          missingAlt.push(`${path.relative(SRC, file)}: ${m[0].slice(0, 80)}`);
        }
      }
    }
    expect(missingAlt).toEqual([]);
  });
});
