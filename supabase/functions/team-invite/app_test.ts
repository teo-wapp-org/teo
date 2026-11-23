import { assert, assertEquals, assertStringIncludes } from "@std/assert";
import { ConfigStore, type RpcClient } from "../_shared/config.ts";
import { createTeamInviteApp, type Invitation } from "./app.ts";

const ID = "00000000-0000-4000-8000-0000000000aa";
const INV: Invitation = {
  id: ID,
  email: "ana@correo.com",
  role: "operador",
  token: "11111111-1111-4111-8111-111111111111",
  expires_at: new Date(Date.now() + 86_400_000).toISOString(),
  accepted_at: null,
  revoked_at: null,
  org_name: "Pastelería <Dulce>",
  inviter_name: "Eduardo",
};

function setup(opts: { inv?: Invitation | null; key?: string | null; from?: string | null; status?: number; site?: string } = {}) {
  const sent: string[] = [];
  const calls: { url: string; headers: Record<string, string>; body: Record<string, unknown> }[] = [];
  const db: RpcClient = {
    rpc(fn) {
      if (fn === "get_platform_config") return Promise.resolve({ data: { email: { from_name: "Teo", from_email: opts.from === undefined ? "hola@teo.app" : opts.from } }, error: null });
      if (fn === "get_platform_secret") return Promise.resolve({ data: opts.key === undefined ? "re_prueba_1234567890" : opts.key, error: null });
      return Promise.resolve({ data: null, error: { message: "no" } });
    },
  };
  const app = createTeamInviteApp({
    db,
    siteUrl: opts.site ?? "https://teo.test/",
    loadInvitation: (auth, id) => Promise.resolve(auth === "Bearer jwt" && id === ID ? (opts.inv === undefined ? INV : opts.inv) : null),
    markSent: (id) => {
      sent.push(id);
      return Promise.resolve();
    },
    fetch: ((url: string, init: RequestInit = {}) => {
      calls.push({ url: String(url), headers: Object.fromEntries(new Headers(init.headers).entries()), body: JSON.parse(String(init.body)) });
      return Promise.resolve(new Response("{}", { status: opts.status ?? 200 }));
    }) as typeof fetch,
    config: new ConfigStore({ env: { get: () => undefined }, log: () => {} }),
  });
  const post = (b: unknown, auth: string | null = "Bearer jwt") =>
    app.request("/team-invite/send", { method: "POST", headers: { ...(auth ? { Authorization: auth } : {}), "Content-Type": "application/json" }, body: JSON.stringify(b) });
  return { post, sent, calls };
}

Deno.test("team-invite: envía con Resend, escapa el nombre del comercio y marca enviado", async () => {
  const s = setup();
  const res = await s.post({ invitation_id: ID });
  assertEquals(await res.json(), { ok: true });
  assertEquals(s.calls[0].url, "https://api.resend.com/emails");
  assertEquals(s.calls[0].headers.authorization, "Bearer re_prueba_1234567890");
  assertEquals(s.calls[0].body.to, ["ana@correo.com"]);
  assertEquals(s.calls[0].body.from, "Teo <hola@teo.app>");
  const html = String(s.calls[0].body.html);
  assertStringIncludes(html, "https://teo.test/invitacion/11111111-1111-4111-8111-111111111111");
  assertStringIncludes(html, "Pastelería &lt;Dulce&gt;");
  assert(!html.includes("<Dulce>"));
  assertEquals(s.sent, [ID]);
});

Deno.test("team-invite: sin key de Resend o sin remitente → sin_correo (el panel ofrece copiar el enlace)", async () => {
  assertEquals(await (await setup({ key: null }).post({ invitation_id: ID })).json(), { ok: false, reason: "sin_correo" });
  assertEquals(await (await setup({ from: null }).post({ invitation_id: ID })).json(), { ok: false, reason: "sin_correo" });
});

Deno.test("team-invite: invitación ajena, aceptada o vencida → invitacion_invalida; sin token → 401", async () => {
  assertEquals(await (await setup({ inv: null }).post({ invitation_id: ID })).json(), { ok: false, reason: "invitacion_invalida" });
  assertEquals(await (await setup({ inv: { ...INV, accepted_at: new Date().toISOString() } }).post({ invitation_id: ID })).json(), { ok: false, reason: "invitacion_invalida" });
  assertEquals(await (await setup({ inv: { ...INV, expires_at: new Date(Date.now() - 1000).toISOString() } }).post({ invitation_id: ID })).json(), { ok: false, reason: "invitacion_invalida" });
  assertEquals((await setup().post({ invitation_id: ID }, null)).status, 401);
  assertEquals((await setup().post({ invitation_id: "x" })).status, 400);
});

Deno.test("team-invite: error de Resend no marca enviado", async () => {
  const s = setup({ status: 422 });
  assertEquals(await (await s.post({ invitation_id: ID })).json(), { ok: false, reason: "resend_error" });
  assertEquals(s.sent, []);
});
