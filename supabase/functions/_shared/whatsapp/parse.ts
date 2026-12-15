// Normaliza el payload del webhook: TODOS los entry[].changes[].value, mensajes, ecos (coexistencia),
// historial/contactos, statuses y eventos de estado de cuenta.
import type { WaEchoMessage, WaMedia, WaMessage, WaStatus, WebhookPayload } from "./types.ts";

export type InboundType = "text" | "image" | "document" | "audio" | "video" | "sticker" | "location" | "interactive" | "reaction" | "unsupported";

export interface InboundMessage {
  phoneNumberId: string;
  wamid: string;
  waId: string;
  profileName: string | null;
  sentAt: Date | null;
  type: InboundType;
  body: string | null;
  media: WaMedia | null;
  /** Mensaje original de Meta (auditoría y contexto del agente). */
  raw: WaMessage;
}

export interface StatusUpdate {
  phoneNumberId: string;
  wamid: string;
  status: "sent" | "delivered" | "read" | "failed";
  error: string | null;
}

export interface EchoMessage {
  phoneNumberId: string;
  wamid: string;
  recipientWaId: string;
  sentAt: Date | null;
  type: InboundType;
  body: string | null;
  media: WaMedia | null;
  raw: WaEchoMessage;
}

export interface ContactSyncItem {
  phoneNumberId: string;
  waId: string;
  profileName: string | null;
}

export interface HistoryMessageItem {
  phoneNumberId: string;
  waId: string;
  wamid: string;
  direction: "in" | "out";
  sentAt: Date | null;
  type: InboundType;
  body: string | null;
  raw: WaEchoMessage;
  progress: number | null;
}

export interface AccountStateEvent {
  phoneNumberId: string | null;
  wabaId: string | null;
  coexistenceStatus: "activo" | "en_riesgo" | "desconectado" | null;
  qualityRating: string | null;
  messagingLimitTier: string | null;
}

export interface ParsedWebhook {
  messages: InboundMessage[];
  echoes: EchoMessage[];
  contactSyncs: ContactSyncItem[];
  historyItems: HistoryMessageItem[];
  accountEvents: AccountStateEvent[];
  statuses: StatusUpdate[];
}

const MEDIA_TYPES = new Set(["image", "document", "audio", "video", "sticker"]);
const STATUS_TYPES = new Set(["sent", "delivered", "read", "failed"]);

function toDate(ts?: string): Date | null {
  const n = Number(ts);
  return Number.isFinite(n) && n > 0 ? new Date(n * 1000) : null;
}

export function describeError(errors?: { code?: number; title?: string; message?: string; error_data?: { details?: string } }[]): string | null {
  const e = errors?.[0];
  if (!e) return null;
  const text = e.error_data?.details || e.message || e.title || "error";
  return e.code ? `${e.code}: ${text}` : text;
}

/** Tipo + cuerpo legible de un mensaje de Meta. */
export function mapMessage(m: WaMessage): { type: InboundType; body: string | null; media: WaMedia | null } {
  if (m.type === "text") return { type: "text", body: m.text?.body ?? "", media: null };

  if (MEDIA_TYPES.has(m.type)) {
    const media = (m as unknown as Record<string, WaMedia | undefined>)[m.type] ?? null;
    return { type: m.type as InboundType, body: media?.caption ?? null, media: media?.id ? media : null };
  }

  if (m.type === "location" && m.location) {
    const { latitude, longitude, name, address } = m.location;
    const label = [name, address].filter(Boolean).join(", ");
    return { type: "location", body: label ? `${label} (${latitude}, ${longitude})` : `${latitude}, ${longitude}`, media: null };
  }

  if (m.type === "interactive" && m.interactive) {
    const reply = m.interactive.button_reply ?? m.interactive.list_reply;
    return { type: "interactive", body: reply?.title ?? null, media: null };
  }

  // respuesta rápida de plantilla
  if (m.type === "button" && m.button) return { type: "interactive", body: m.button.text ?? m.button.payload ?? null, media: null };

  if (m.type === "reaction" && m.reaction) return { type: "reaction", body: m.reaction.emoji ?? "", media: null };

  return { type: "unsupported", body: null, media: null };
}

export function parseWebhook(payload: WebhookPayload): ParsedWebhook {
  const out: ParsedWebhook = {
    messages: [],
    echoes: [],
    contactSyncs: [],
    historyItems: [],
    accountEvents: [],
    statuses: [],
  };
  for (const entry of payload.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const field = change.field ?? "messages";
      const value = change.value;
      if (!value) continue;
      const phoneNumberId = value.metadata?.phone_number_id ?? null;

      // 1) Mensajes entrantes + statuses
      if (field === "messages" && phoneNumberId) {
        const names = new Map<string, string>();
        for (const c of value.contacts ?? []) if (c.wa_id && c.profile?.name) names.set(c.wa_id, c.profile.name);

        for (const m of value.messages ?? []) {
          if (!m?.id || !m.from) continue;
          const mapped = mapMessage(m);
          out.messages.push({
            phoneNumberId,
            wamid: m.id,
            waId: m.from,
            profileName: names.get(m.from) ?? null,
            sentAt: toDate(m.timestamp),
            ...mapped,
            raw: m,
          });
        }

        for (const s of (value.statuses ?? []) as WaStatus[]) {
          if (!s?.id || !STATUS_TYPES.has(s.status)) continue;
          out.statuses.push({
            phoneNumberId,
            wamid: s.id,
            status: s.status as StatusUpdate["status"],
            error: s.status === "failed" ? describeError(s.errors) ?? "failed" : null,
          });
        }
        continue;
      }

      // 2) Ecos de mensajes enviados desde la app de WhatsApp Business (#107, #108)
      if (field === "smb_message_echoes" && phoneNumberId) {
        for (const m of value.message_echoes ?? []) {
          const recipient = m?.to?.replace(/\D/g, "") || "";
          if (!m?.id || !recipient) continue;
          const mapped = mapMessage(m);
          out.echoes.push({
            phoneNumberId,
            wamid: m.id,
            recipientWaId: recipient,
            sentAt: toDate(m.timestamp),
            ...mapped,
            raw: m,
          });
        }
        continue;
      }

      // 3) Sincronización de contactos de la app (#109)
      if (field === "smb_app_state_sync" && phoneNumberId) {
        for (const item of value.state_sync ?? []) {
          const phone = item.contact?.phone_number?.replace(/\D/g, "") || "";
          if (!phone || item.action === "remove") continue;
          out.contactSyncs.push({
            phoneNumberId,
            waId: phone,
            profileName: item.contact?.full_name || item.contact?.first_name || null,
          });
        }
        continue;
      }

      // 4) Sincronización de historial reciente (#109)
      if (field === "history" && phoneNumberId) {
        const ownDigits = (value.metadata?.display_phone_number ?? "").replace(/\D/g, "");
        for (const chunk of value.history ?? []) {
          const progress = typeof chunk.metadata?.progress === "number" ? chunk.metadata.progress : null;
          for (const th of chunk.threads ?? []) {
            const threadWaId = (th.id ?? "").replace(/\D/g, "");
            for (const m of th.messages ?? []) {
              if (!m?.id) continue;
              const fromDigits = (m.from ?? "").replace(/\D/g, "");
              const toDigits = (m.to ?? "").replace(/\D/g, "");
              const fromMe = m.history_context?.from_me === true || (Boolean(ownDigits) && fromDigits === ownDigits);
              const waId = fromMe ? (toDigits || threadWaId) : (fromDigits || threadWaId);
              if (!waId) continue;
              const mapped = mapMessage(m);
              out.historyItems.push({
                phoneNumberId,
                waId,
                wamid: m.id,
                direction: fromMe ? "out" : "in",
                sentAt: toDate(m.timestamp),
                ...mapped,
                raw: m,
                progress,
              });
            }
          }
        }
        continue;
      }

      // 5) Cambios de estado de coexistencia o calidad del número (#110)
      if (field === "account_update" || field === "phone_number_quality_update") {
        const ev = String(value.event ?? "").toUpperCase();
        const coexistenceStatus =
          ev.includes("PARTNER_APP_UNINSTALLED") || ev.includes("DISCONNECT") || ev.includes("ACCOUNT_OFFBOARDED")
            ? "desconectado"
            : ev.includes("INACTIVITY") || ev.includes("WARNING") || ev.includes("FLAGGED")
              ? "en_riesgo"
              : ev.includes("CONNECTED") || ev.includes("ONBOARDED")
                ? "activo"
                : null;
        const qualityRating =
          field === "phone_number_quality_update" && typeof value.event === "string"
            ? (ev.includes("GREEN") ? "GREEN" : ev.includes("YELLOW") || ev.includes("FLAGGED") ? "YELLOW" : ev.includes("RED") ? "RED" : null)
            : null;
        const messagingLimitTier =
          field === "phone_number_quality_update" && typeof value.current_limit === "string" && value.current_limit.trim()
            ? value.current_limit.trim().toUpperCase()
            : null;
        if (coexistenceStatus || qualityRating || messagingLimitTier) {
          out.accountEvents.push({
            phoneNumberId,
            wabaId: entry.id ?? null,
            coexistenceStatus,
            qualityRating,
            messagingLimitTier,
          });
        }
      }
    }
  }
  return out;
}

const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "audio/ogg": "ogg",
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "audio/aac": "aac",
  "audio/amr": "amr",
  "video/mp4": "mp4",
  "video/3gpp": "3gp",
  "application/pdf": "pdf",
  "text/plain": "txt",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/vnd.ms-excel": "xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "application/vnd.ms-powerpoint": "ppt",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "pptx",
};

export function extensionFor(mime?: string | null, filename?: string | null): string {
  const base = (mime ?? "").split(";")[0].trim().toLowerCase();
  if (EXT_BY_MIME[base]) return EXT_BY_MIME[base];
  const fromName = filename?.match(/\.([a-z0-9]{1,8})$/i)?.[1];
  return fromName ? fromName.toLowerCase() : "bin";
}

/** Ruta en el bucket privado `media`: {org_id}/{conversation_id}/{wamid}.{ext} */
export function mediaPath(orgId: string, conversationId: string, wamid: string, ext: string): string {
  const safe = wamid.replace(/[^A-Za-z0-9._-]/g, "_");
  return `${orgId}/${conversationId}/${safe}.${ext}`;
}
