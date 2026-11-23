import { expect, login, test } from "./fixtures";
import { createQaUser, qaEmail, recoveryTokenHash } from "./supabase-admin";

test("mi cuenta: cambiar contraseña (pide la actual) y entrar con la nueva", async ({ ownerPage: page, owner }) => {
  await page.goto("/cuenta");
  await expect(page.getByRole("heading", { name: "Mi cuenta" })).toBeVisible();
  const form = page.getByRole("form", { name: "Cambiar contraseña" });

  await form.getByLabel("Contraseña actual").fill("no-es-esta-123");
  await form.getByLabel("Nueva contraseña").fill("Nueva-clave-123");
  await form.getByLabel("Repite la nueva").fill("Nueva-clave-123");
  await form.getByRole("button", { name: "Cambiar contraseña" }).click();
  await expect(page.getByText("La contraseña actual no es correcta.").first()).toBeVisible();

  await form.getByLabel("Contraseña actual").fill(owner.password);
  await form.getByLabel("Repite la nueva").fill("Otra-distinta-123");
  await form.getByRole("button", { name: "Cambiar contraseña" }).click();
  await expect(page.getByText("Las contraseñas no coinciden").first()).toBeVisible();

  await form.getByLabel("Repite la nueva").fill("Nueva-clave-123");
  await form.getByRole("button", { name: "Cambiar contraseña" }).click();
  await expect(page.getByText("Listo, cambiamos tu contraseña.")).toBeVisible();

  // nombre
  const datos = page.getByRole("form", { name: "Tus datos" });
  await datos.getByLabel("Nombre").fill("Dueña QA");
  await datos.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText("Guardamos tu nombre.")).toBeVisible();

  await page.context().clearCookies();
  await login(page, { email: owner.email, password: "Nueva-clave-123" });
  await expect(page).toHaveURL(new RegExp(`/app/${owner.orgSlug}$`));
});

test("recuperar contraseña: pedir enlace y crear una nueva desde el enlace del correo", async ({ page }) => {
  const user = await createQaUser({ tag: "recupera", withOrg: `QA Recupera ${Date.now()}` });

  await page.goto("/login");
  await page.getByRole("link", { name: "¿Olvidaste tu contraseña?" }).click();
  await expect(page).toHaveURL(/\/recuperar$/);
  // correo sin cuenta: misma respuesta (no revela quién está registrado) y no envía nada
  await page.getByLabel("Correo").fill(qaEmail("nadie"));
  await page.getByRole("button", { name: "Enviar enlace" }).click();
  await expect(page.getByRole("status")).toContainText("Si ese correo tiene una cuenta en Teo");

  // enlace del correo (plantilla en español: token_hash)
  const hash = await recoveryTokenHash(user.email);
  await page.goto(`/auth/callback?token_hash=${hash}&type=recovery&next=/restablecer`);
  await expect(page).toHaveURL(/\/restablecer$/);
  await expect(page.getByText(user.email)).toBeVisible();
  await page.getByLabel("Nueva contraseña").fill("Recuperada-123");
  await page.getByLabel("Repite la contraseña").fill("Recuperada-123");
  await page.getByRole("button", { name: "Guardar contraseña" }).click();
  await expect(page).toHaveURL(/\/cuenta\?ok=clave$/);
  await expect(page.getByRole("status").filter({ hasText: "Guardamos tu nueva contraseña." })).toBeVisible();

  await page.context().clearCookies();
  await login(page, { email: user.email, password: "Recuperada-123" });
  await expect(page).toHaveURL(new RegExp(`/app/${user.orgSlug}$`));

  // un enlace ya usado no sirve
  await page.context().clearCookies();
  await page.goto(`/auth/callback?token_hash=${hash}&type=recovery&next=/restablecer`);
  await expect(page).toHaveURL(/\/recuperar\?error=link$/);
  await expect(page.getByRole("alert").filter({ hasText: "ya expiró" })).toBeVisible();
});

test("invitación al equipo: sin cuenta → enlace → crea cuenta → acepta → entra al panel", async ({ ownerPage: page, owner, browser }) => {
  const email = qaEmail("invitado");
  await page.goto(`/app/${owner.orgSlug}/configuracion/equipo`);
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Rol", { exact: true }).selectOption("operador");
  await page.getByRole("button", { name: "Invitar", exact: true }).click();
  await expect(page.getByText(/Invitación creada|Le enviamos la invitación/).first()).toBeVisible();

  const pending = page.getByRole("list", { name: "Invitaciones pendientes" }).getByRole("listitem").filter({ hasText: email });
  await expect(pending).toContainText("Operador");
  const link = await pending.getByLabel(`Enlace de invitación para ${email}`).inputValue();
  expect(link).toMatch(/\/invitacion\/[0-9a-f-]{36}$/);
  const path = new URL(link).pathname;

  // el dueño (otro correo) ve el aviso de correo distinto
  await page.goto(path);
  await expect(page.getByRole("alert").filter({ hasText: "Entraste como" })).toContainText(`la invitación es para ${email}`);

  // la persona invitada, sin sesión
  const ctx = await browser.newContext();
  const guest = await ctx.newPage();
  await guest.goto(path);
  await expect(guest.getByRole("heading", { name: /Únete a QA Tienda/ })).toBeVisible();
  await guest.getByRole("link", { name: "Crear mi cuenta" }).click();
  await expect(guest).toHaveURL(/\/registro\?next=/);
  await expect(guest.getByLabel("Correo")).toHaveValue(email);
  await expect(guest.getByText("Crea tu cuenta para unirte al equipo que te invitó.")).toBeVisible();

  // (la cuenta se crea por API para no mandar correos de confirmación desde las pruebas)
  const invited = await createQaUser({ tag: "invitado", email });
  await guest.goto(path);
  await guest.getByRole("link", { name: "Ya tengo cuenta" }).click();
  await guest.getByLabel("Correo").fill(invited.email);
  await guest.getByLabel("Contraseña").fill(invited.password);
  await guest.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(guest).toHaveURL(new RegExp(`${path}$`));
  await guest.getByRole("button", { name: "Aceptar invitación" }).click();
  await expect(guest).toHaveURL(new RegExp(`/app/${owner.orgSlug}$`));
  await ctx.close();

  await page.goto(`/app/${owner.orgSlug}/configuracion/equipo`);
  const row = page.getByRole("list", { name: "Miembros del equipo" }).getByRole("listitem").filter({ hasText: email });
  await expect(row).toBeVisible();
  await expect(page.getByRole("list", { name: "Invitaciones pendientes" })).toHaveCount(0);

  // aceptada: el enlace ya no sirve para otro
  await page.goto(path);
  await expect(page.getByText("Esta invitación ya fue aceptada.")).toBeVisible();
});

test("invitación al equipo: anular deja el enlace sin efecto", async ({ ownerPage: page, owner }) => {
  const email = qaEmail("anulada");
  await page.goto(`/app/${owner.orgSlug}/configuracion/equipo`);
  await page.getByLabel("Correo").fill(email);
  await page.getByRole("button", { name: "Invitar", exact: true }).click();
  const pending = page.getByRole("list", { name: "Invitaciones pendientes" }).getByRole("listitem").filter({ hasText: email });
  const path = new URL(await pending.getByLabel(`Enlace de invitación para ${email}`).inputValue()).pathname;

  await pending.getByRole("button", { name: `Anular invitación de ${email}` }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Anular" }).click();
  await expect(page.getByText("Anulamos la invitación.")).toBeVisible();
  await expect(pending).toHaveCount(0);

  await page.goto(path);
  await expect(page.getByText("Esta invitación fue anulada por el comercio.")).toBeVisible();
});

test("onboarding: quien llega con una invitación pendiente la ve primero", async ({ page, owner }) => {
  // el dueño invita por API… vía UI sería igual; aquí basta con crear la invitación y un usuario sin comercio
  const email = qaEmail("onb");
  await login(page, owner);
  await page.goto(`/app/${owner.orgSlug}/configuracion/equipo`);
  await page.getByLabel("Correo").fill(email);
  await page.getByRole("button", { name: "Invitar", exact: true }).click();
  await expect(page.getByRole("list", { name: "Invitaciones pendientes" }).getByText(email, { exact: true })).toBeVisible();
  await page.context().clearCookies();

  const nuevo = await createQaUser({ tag: "onb", email });
  await login(page, nuevo);
  await expect(page).toHaveURL(/\/onboarding$/);
  const inv = page.getByRole("region", { name: "Invitaciones" });
  await expect(inv).toContainText("QA Tienda");
  await inv.getByRole("link", { name: "Ver invitación" }).click();
  await page.getByRole("button", { name: "Aceptar invitación" }).click();
  await expect(page).toHaveURL(new RegExp(`/app/${owner.orgSlug}$`));
});
