/**
 * Serialización pura de exportación de datos personales de un contacto (LOPDP #40).
 */

export type ContactExportBundle = {
  exported_at: string;
  organization: { name: string; slug: string };
  contact: {
    id: string;
    wa_id: string;
    name: string | null;
    profile_name: string | null;
    email: string | null;
    address: string | null;
    tags: string[];
    notes: string | null;
    created_at: string;
    last_message_at: string | null;
  };
  cases: Array<{
    number: number;
    status: string;
    type: string;
    estimated_amount: number | null;
    opened_at: string;
    closed_at: string | null;
  }>;
  orders: Array<{
    id: string;
    status: string;
    total: number;
    created_at: string;
  }>;
  payments: Array<{
    id: string;
    order_id: string;
    status: string;
    amount: number | null;
    created_at: string;
  }>;
  messages: Array<{
    direction: string;
    author: string;
    type: string;
    body: string | null;
    created_at: string;
  }>;
};

export function csvCell(v: unknown): string {
  const s = v == null ? "" : String(v);
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

/** Genera un CSV legible en Excel (UTF-8 con BOM) con los registros del contacto por secciones. */
export function contactBundleToCsv(bundle: ContactExportBundle): string {
  const lines: string[] = [];
  const row = (...cells: unknown[]) => lines.push(cells.map(csvCell).join(","));

  row("seccion", "fecha", "tipo", "estado", "monto_usd", "detalle");
  row(
    "contacto",
    bundle.contact.created_at,
    bundle.contact.wa_id,
    bundle.contact.tags.join(" | "),
    "",
    [bundle.contact.name, bundle.contact.email, bundle.contact.address].filter(Boolean).join(" · "),
  );

  for (const c of bundle.cases) {
    row("caso", c.opened_at, c.type, c.status, c.estimated_amount ?? "", `Caso #${c.number}`);
  }
  for (const o of bundle.orders) {
    row("pedido", o.created_at, "order", o.status, o.total, o.id);
  }
  for (const p of bundle.payments) {
    row("pago", p.created_at, "payment", p.status, p.amount ?? "", p.order_id);
  }
  for (const m of bundle.messages) {
    row("mensaje", m.created_at, `${m.direction}:${m.type}`, m.author, "", m.body ?? "");
  }

  return "\uFEFF" + lines.join("\r\n");
}
