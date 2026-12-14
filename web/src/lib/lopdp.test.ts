import { describe, expect, it } from "vitest";
import { contactBundleToCsv, csvCell, type ContactExportBundle } from "./lopdp";

describe("lopdp export (#40)", () => {
  it("escapa comillas, comas y saltos de línea en CSV", () => {
    expect(csvCell("simple")).toBe("simple");
    expect(csvCell('a, "b"\nc')).toBe('"a, ""b""\nc"');
    expect(csvCell(null)).toBe("");
  });

  it("serializa contacto, casos, pedidos, pagos y mensajes con BOM UTF-8", () => {
    const bundle: ContactExportBundle = {
      exported_at: "2026-12-13T20:00:00Z",
      organization: { name: "Café Ñandú", slug: "cafe-nandu" },
      contact: {
        id: "c1",
        wa_id: "593991234567",
        name: "Ana Pérez",
        profile_name: "Ana",
        email: "ana@example.com",
        address: "Quito, La Carolina",
        tags: ["vip"],
        notes: null,
        created_at: "2026-12-01T10:00:00Z",
        last_message_at: "2026-12-13T19:00:00Z",
      },
      cases: [{ number: 12, status: "cerrado_ganado", type: "venta", estimated_amount: 20.5, opened_at: "2026-12-12T10:00:00Z", closed_at: "2026-12-12T11:00:00Z" }],
      orders: [{ id: "o1", status: "pagado", total: 20.5, created_at: "2026-12-12T10:15:00Z" }],
      payments: [{ id: "p1", order_id: "o1", status: "confirmado", amount: 20.5, created_at: "2026-12-12T10:30:00Z" }],
      messages: [{ direction: "in", author: "contact", type: "text", body: "Hola, quiero una torta", created_at: "2026-12-12T10:00:00Z" }],
    };
    const csv = contactBundleToCsv(bundle);
    expect(csv.startsWith("\uFEFFseccion,fecha,tipo,estado,monto_usd,detalle")).toBe(true);
    expect(csv).toContain("Ana Pérez");
    expect(csv).toContain("Caso #12");
    expect(csv).toContain('"Hola, quiero una torta"');
  });
});
