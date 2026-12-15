import { NextResponse } from "next/server";
import { z } from "zod";
import { getPlatformRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!z.uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Identificador inválido." }, { status: 400 });
  }

  const role = await getPlatformRole();
  if (!role) return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  if (role !== "superadmin") {
    return NextResponse.json({ error: "Solo un superadmin puede exportar los datos de un comercio." }, { status: 403 });
  }

  const supabase = await createClient();
  const { data: org } = await supabase
    .from("organizations")
    .select("id, name, slug, rubro, status, timezone, currency, created_at")
    .eq("id", id)
    .maybeSingle();

  if (!org) return NextResponse.json({ error: "Comercio no encontrado." }, { status: 404 });

  const [profile, stores, categories, products, paymentMethods, contacts, cases, orders, payments, messages] = await Promise.all([
    supabase
      .from("business_profiles")
      .select("description, phone, website, instagram, tone, use_usted, use_emojis, policies, faqs")
      .eq("org_id", id)
      .maybeSingle(),
    supabase.from("stores").select("id, name, address, city, phone, hours, delivery_available, delivery_notes, active, created_at").eq("org_id", id).limit(500),
    supabase.from("product_categories").select("id, name, sort_order").eq("org_id", id).limit(500),
    supabase.from("products").select("id, sku, name, description, price, currency, stock, active, category_id, attributes, created_at").eq("org_id", id).limit(5000),
    supabase.from("payment_methods").select("id, type, label, instructions, details, active").eq("org_id", id).limit(100),
    supabase.from("contacts").select("id, wa_id, name, profile_name, email, address, tags, notes, opt_in_marketing, created_at").eq("org_id", id).limit(10000),
    supabase.from("cases").select("id, number, contact_id, type, status, summary, estimated_amount, opened_at, closed_at").eq("org_id", id).limit(10000),
    supabase.from("orders").select("id, case_id, contact_id, status, subtotal, shipping, total, currency, notes, created_at").eq("org_id", id).limit(10000),
    supabase.from("payments").select("id, order_id, status, declared_amount, rejection_reason, created_at, reviewed_at").eq("org_id", id).limit(10000),
    supabase
      .from("messages")
      .select("id, conversation_id, case_id, direction, author, type, body, status, created_at")
      .eq("org_id", id)
      .order("created_at", { ascending: false })
      .limit(20000),
  ]);

  const payload = {
    exported_at: new Date().toISOString(),
    export_version: "1.0",
    organization: org,
    business_profile: profile.data ?? null,
    stores: stores.data ?? [],
    categories: categories.data ?? [],
    products: products.data ?? [],
    payment_methods: paymentMethods.data ?? [],
    contacts: contacts.data ?? [],
    cases: cases.data ?? [],
    orders: orders.data ?? [],
    payments: payments.data ?? [],
    messages: messages.data ?? [],
  };

  await supabase.rpc("log_admin_action", {
    p_action: "org.export_data",
    p_target: org.slug,
    p_org: org.id,
    p_metadata: {
      products: payload.products.length,
      contacts: payload.contacts.length,
      cases: payload.cases.length,
      orders: payload.orders.length,
      messages: payload.messages.length,
    },
  });

  const stamp = new Date().toISOString().slice(0, 10);
  const safeSlug = org.slug.replace(/[^a-z0-9_-]/gi, "-");

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="teo-comercio-${safeSlug}-${stamp}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
