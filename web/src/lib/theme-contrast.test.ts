import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { CASE_STATUS } from "./case-status";

// Valida el contraste WCAG AA (4.5:1 para texto) de los tokens de globals.css en claro y oscuro,
// incluidos los tintes (bg-x/NN) sobre las superficies donde se usan.
const css = readFileSync(fileURLToPath(new URL("../app/globals.css", import.meta.url)), "utf8");

function block(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  const body = css.slice(start, css.indexOf("}", start));
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6})/g)].map((m) => [m[1], m[2]]));
}

const THEMES = { claro: block(":root"), oscuro: { ...block(":root"), ...block(".dark") } };

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (fg: string, bg: string, alpha: number) => {
  const a = rgb(fg);
  const b = rgb(bg);
  return "#" + a.map((v, i) => Math.round(v * alpha + b[i] * (1 - alpha)).toString(16).padStart(2, "0")).join("");
};
const lum = (hex: string) => {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a: string, b: string) => {
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

/** Resuelve "bg-warning/45" → color compuesto sobre `surface`. */
function bgColor(cls: string, t: Record<string, string>, surface: string) {
  const m = cls.match(/bg-([\w-]+?)(?:\/(\d+))?(?:\s|$)/);
  if (!m) return surface;
  const base = t[m[1]];
  if (!base) throw new Error(`token desconocido: ${m[1]}`);
  return m[2] ? mix(base, surface, Number(m[2]) / 100) : base;
}
function textColor(cls: string, t: Record<string, string>) {
  const m = cls.match(/text-([\w-]+)/);
  return t[m?.[1] ?? "foreground"];
}

describe.each(Object.entries(THEMES))("contraste AA · tema %s", (_, t) => {
  const surfaces = { background: t.background, card: t.card };

  it.each([
    ["foreground", "background"],
    ["foreground", "card"],
    ["muted-foreground", "background"],
    ["muted-foreground", "card"],
    ["primary-foreground", "primary"],
    ["secondary-foreground", "secondary"],
    ["cta-foreground", "cta"],
    ["navy-foreground", "navy"],
    ["sidebar-foreground", "sidebar"],
    ["destructive", "card"],
  ])("%s sobre %s", (fg, bg) => {
    expect(contrast(t[fg], t[bg])).toBeGreaterThanOrEqual(4.5);
  });

  it.each(["warning", "info", "success", "destructive"])("texto %s-foreground sobre su tinte (≤25%%) y sobre las superficies", (name) => {
    for (const s of Object.values(surfaces)) {
      expect(contrast(t[`${name}-foreground`], s)).toBeGreaterThanOrEqual(4.5);
      for (const a of [0.1, 0.15, 0.25]) expect(contrast(t[`${name}-foreground`], mix(t[name], s, a))).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(["warning", "info", "success", "cta"])("texto principal sobre tintes de %s (≤45%%)", (name) => {
    for (const s of Object.values(surfaces)) {
      for (const a of [0.1, 0.15, 0.2, 0.25, 0.35, 0.45]) expect(contrast(t.foreground, mix(t[name], s, a))).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("texto navy sobre fondos sólidos de advertencia (banners)", () => {
    expect(contrast(t.navy, t.warning)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(Object.entries(CASE_STATUS))("chip de estado %s", (_, s) => {
    for (const surface of Object.values(surfaces)) {
      expect(contrast(textColor(s.chip, t), bgColor(s.chip, t, surface))).toBeGreaterThanOrEqual(4.5);
    }
  });
});
