/**
 * Preferencias de analítica del sitio de marketing (respeto a LOPDP).
 * Sin consentimiento explícito no se carga ningún script de analítica ni se envían eventos.
 */
export const CONSENT_STORAGE_KEY = "teo_analytics_consent_v1";
export const CONSENT_CHANGE_EVENT = "teo:consent-change";
export const CONSENT_OPEN_EVENT = "teo:consent-open";

export type ConsentChoice = "accepted" | "rejected";

export type StoredConsent = {
  choice: ConsentChoice;
  updatedAt: string;
};

export function parseConsent(raw: string | null): StoredConsent | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredConsent>;
    if (parsed.choice !== "accepted" && parsed.choice !== "rejected") return null;
    if (typeof parsed.updatedAt !== "string" || !parsed.updatedAt.trim()) return null;
    return { choice: parsed.choice, updatedAt: parsed.updatedAt };
  } catch {
    return null;
  }
}

export function serializeConsent(choice: ConsentChoice, now = new Date()): string {
  const payload: StoredConsent = { choice, updatedAt: now.toISOString() };
  return JSON.stringify(payload);
}

export function isAnalyticsAllowed(consent: StoredConsent | null): boolean {
  return consent?.choice === "accepted";
}
