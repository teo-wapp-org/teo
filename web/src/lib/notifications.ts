/**
 * Lógica pura de notificaciones en tiempo real al operador (#39).
 * Cubre: caso en `requiere_atencion`, comprobante en `pago_por_confirmar` y caso asignado al usuario.
 */

export const NOTIFICATION_PREFS_KEY = "teo_operator_notifications_v1";

export type NotificationPrefs = {
  attention: boolean;
  paymentReceipt: boolean;
  assignedToMe: boolean;
  browserPush: boolean;
};

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  attention: true,
  paymentReceipt: true,
  assignedToMe: true,
  browserPush: false,
};

export function parseNotificationPrefs(raw: string | null): NotificationPrefs {
  if (!raw) return DEFAULT_NOTIFICATION_PREFS;
  try {
    const p = JSON.parse(raw) as Partial<NotificationPrefs>;
    return {
      attention: typeof p.attention === "boolean" ? p.attention : DEFAULT_NOTIFICATION_PREFS.attention,
      paymentReceipt: typeof p.paymentReceipt === "boolean" ? p.paymentReceipt : DEFAULT_NOTIFICATION_PREFS.paymentReceipt,
      assignedToMe: typeof p.assignedToMe === "boolean" ? p.assignedToMe : DEFAULT_NOTIFICATION_PREFS.assignedToMe,
      browserPush: typeof p.browserPush === "boolean" ? p.browserPush : DEFAULT_NOTIFICATION_PREFS.browserPush,
    };
  } catch {
    return DEFAULT_NOTIFICATION_PREFS;
  }
}

export type CaseSnapshot = {
  number?: number | null;
  status?: string | null;
  assignee_id?: string | null;
};

export type OperatorAlert = {
  kind: "attention" | "payment_receipt" | "assigned";
  caseNumber: number;
  title: string;
  description: string;
};

export function classifyCaseNotification(
  prev: CaseSnapshot | null | undefined,
  next: CaseSnapshot | null | undefined,
  currentUserId: string,
  prefs: NotificationPrefs,
): OperatorAlert | null {
  if (!next || typeof next.number !== "number") return null;

  const statusChanged = prev?.status !== next.status;
  if (prefs.attention && statusChanged && next.status === "requiere_atencion") {
    return {
      kind: "attention",
      caseNumber: next.number,
      title: `Caso #${next.number} requiere atención`,
      description: "Teo escaló la conversación para que tu equipo continúe.",
    };
  }

  if (prefs.paymentReceipt && statusChanged && next.status === "pago_por_confirmar") {
    return {
      kind: "payment_receipt",
      caseNumber: next.number,
      title: `Comprobante recibido · Caso #${next.number}`,
      description: "Revisa el comprobante y confirma el pago para cerrar la venta.",
    };
  }

  if (
    prefs.assignedToMe &&
    next.assignee_id === currentUserId &&
    prev?.assignee_id !== currentUserId
  ) {
    return {
      kind: "assigned",
      caseNumber: next.number,
      title: `Te asignaron el Caso #${next.number}`,
      description: "Abre el caso para responder desde el panel.",
    };
  }

  return null;
}
