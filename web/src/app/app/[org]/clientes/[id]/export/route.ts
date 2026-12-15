import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireOrg } from "@/lib/auth";
import { contactBundleToCsv, type ContactExportBundle } from "@/lib/lopdp";
import { createClient } from "@/lib/supabase/server";

/**
 * Exportación de datos de un contacto en JSON o CSV (LOPDP #40).
 * Valida sesión y membresía con requireOrg(slug) y filtra todas las consultas por org_id.
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ org: string; id: string }> },
) {
  const { org: slug, id } = await context.params;
  if (!z.uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Contacto inválido" }, { status: 400 });
  }

  const { org } = await requireOrg(slug);
  const format = request.nextUrl.searchParams.get("format") === "csv" ? "csv" : "json";
  const supabase = await createClient();

  const { data: c } = await supabase
    .from("contacts")
    .select("id, wa_id, name, profile_name, email, address, tags, notes, created_at, last_message_at")
    .eq("org_id", org.id)
    .eq("id", id)
    .maybeSingle();
  if (!c) return NextResponse.json({ error: "Contacto no encontrado" }, { status: 404 });

  const [{ data: convs }, { data: cases }, { data: orders }] = await Promise.all([
    supabase.from("conversations").select("id").eq("org_id", org.id).eq("contact_id", id),
    supabase
      .from("cases")
      .select("number, status, type, estimated_amount, opened_at, closed_at")
      .eq("org_id", org.id)
      .eq("contact_id", id)
      .order("opened_at", { ascending: false })
      .limit(500),
    supabase
      .from("orders")
      .select("id, status, total, created_at")
      .eq("org_id", org.id)
      .eq("contact_id", id)
      .order("created_at", { ascending: false })
      .limit(500),
  ]);

  const convIds = (convs ?? []).map((x) => x.id);
  const orderIds = (orders ?? []).map((x) => x.id);

  const [messagesRes, paymentsRes] = await Promise.all([
    convIds.length
      ? supabase
          .from("messages")
          .select("direction, author, type, body, created_at")
          .eq("org_id", org.id)
          .in("conversation_id", convIds)
          .order("created_at", { ascending: true })
          .limit(5000)
      : Promise.resolve({ data: [] }),
    orderIds.length
      ? supabase
          .from("payments")
          .select("id, order_id, status, declared_amount, created_at")
          .eq("org_id", org.id)
          .in("order_id", orderIds)
          .order("created_at", { ascending: false })
          .limit(500)
      : Promise.resolve({ data: [] }),
  ]);

  const bundle: ContactExportBundle = {
    exported_at: new Date().toISOString(),
    organization: { name: org.name, slug: org.slug },
    contact: {
      id: c.id,
      wa_id: c.wa_id,
      name: c.name,
      profile_name: c.profile_name,
      email: c.email,
      address: c.address,
      tags: (c.tags as string[]) ?? [],
      notes: c.notes,
      created_at: c.created_at,
      last_message_at: c.last_message_at,
    },
    cases: (cases ?? []).map((k) => ({
      number: k.number,
      status: k.status,
      type: k.type,
      estimated_amount: k.estimated_amount == null ? null : Number(k.estimated_amount),
      opened_at: k.opened_at,
      closed_at: k.closed_at,
    })),
    orders: (orders ?? []).map((o) => ({
      id: o.id,
      status: o.status,
      total: Number(o.total),
      created_at: o.created_at,
    })),
    payments: (paymentsRes.data ?? []).map((p) => ({
      id: p.id,
      order_id: p.order_id,
      status: p.status,
      amount: p.declared_amount == null ? null : Number(p.declared_amount),
      created_at: p.created_at,
    })),
    messages: (messagesRes.data ?? []).map((m) => ({
      direction: m.direction,
      author: m.author,
      type: m.type,
      body: m.body,
      created_at: m.created_at,
    })),
  };

  const safeSlug = org.slug.replace(/[^a-z0-9-]/gi, "");
  const fileBase = `contacto-${safeSlug}-${id.slice(0, 8)}`;

  if (format === "csv") {
    return new NextResponse(contactBundleToCsv(bundle), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${fileBase}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }

  return new NextResponse(JSON.stringify(bundle, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileBase}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
