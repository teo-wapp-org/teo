// Cliente ligero de Sentry para Edge Functions (#52).
// Se activa automáticamente si existe `SENTRY_DSN` en los secretos de Edge Runtime.
// Filtra datos personales (teléfonos, correos, tokens) y adjunta etiquetas `org_id`, `case_id`, `run_id`.

export type ErrorContext = {
  fn: string;
  org_id?: string | null;
  case_id?: string | null;
  run_id?: string | null;
  extra?: Record<string, string | number | boolean | null | undefined>;
};

export function scrubPii(input: string): string {
  return input
    .replace(/EAA[A-Za-z0-9-]{10,}/g, "[meta_token]")
    .replace(/\b(?:sk-[A-Za-z0-9_-]{12,}|sbp_[A-Za-z0-9_-]{12,}|re_[A-Za-z0-9_-]{10,})\b/g, "[api_key]")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]")
    .replace(/\b(?:\+?593|0)?9\d{8}\b/g, "[phone]");
}

function parseDsn(dsn: string): { endpoint: string; auth: string } | null {
  try {
    const u = new URL(dsn);
    const projectId = u.pathname.replace(/^\/+/, "");
    if (!u.username || !projectId) return null;
    return {
      endpoint: `${u.protocol}//${u.host}/api/${projectId}/store/`,
      auth: `Sentry sentry_version=7, sentry_key=${u.username}, sentry_client=teo-edge/1.0`,
    };
  } catch {
    return null;
  }
}

export async function captureEdgeError(err: unknown, ctx: ErrorContext, fetchFn: typeof fetch = fetch): Promise<void> {
  const dsn = Deno.env.get("SENTRY_DSN");
  if (!dsn) return;
  const parsed = parseDsn(dsn);
  if (!parsed) return;

  const message = scrubPii(err instanceof Error ? err.message : String(err));
  const stack = err instanceof Error && err.stack ? scrubPii(err.stack).slice(0, 4000) : undefined;
  const tags: Record<string, string> = { fn: ctx.fn };
  if (ctx.org_id) tags.org_id = ctx.org_id;
  if (ctx.case_id) tags.case_id = ctx.case_id;
  if (ctx.run_id) tags.run_id = ctx.run_id;

  const payload = {
    level: "error",
    platform: "javascript",
    environment: Deno.env.get("SENTRY_ENVIRONMENT") ?? "production",
    message,
    tags,
    extra: {
      ...(ctx.extra ?? {}),
      ...(stack ? { stack } : {}),
    },
  };

  try {
    await fetchFn(parsed.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Sentry-Auth": parsed.auth,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(3_000),
    });
  } catch {
    // Nunca romper el flujo principal si Sentry no responde.
  }
}
