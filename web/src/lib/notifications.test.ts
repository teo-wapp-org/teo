import { describe, expect, it } from "vitest";
import {
  DEFAULT_NOTIFICATION_PREFS,
  classifyCaseNotification,
  parseNotificationPrefs,
} from "./notifications";

describe("operator notifications (#39)", () => {
  it("parsea preferencias válidas y usa defaults ante basura", () => {
    expect(parseNotificationPrefs(null)).toEqual(DEFAULT_NOTIFICATION_PREFS);
    expect(parseNotificationPrefs("{bad")).toEqual(DEFAULT_NOTIFICATION_PREFS);
    expect(parseNotificationPrefs(JSON.stringify({ attention: false, browserPush: true }))).toEqual({
      attention: false,
      paymentReceipt: true,
      assignedToMe: true,
      browserPush: true,
    });
  });

  it("clasifica requiere_atencion, pago_por_confirmar y asignación", () => {
    const a1 = classifyCaseNotification(
      { number: 7, status: "en_conversacion" },
      { number: 7, status: "requiere_atencion" },
      "u1",
      DEFAULT_NOTIFICATION_PREFS,
    );
    expect(a1?.kind).toBe("attention");
    expect(a1?.caseNumber).toBe(7);

    const a2 = classifyCaseNotification(
      { number: 9, status: "esperando_pago" },
      { number: 9, status: "pago_por_confirmar" },
      "u1",
      DEFAULT_NOTIFICATION_PREFS,
    );
    expect(a2?.kind).toBe("payment_receipt");

    const a3 = classifyCaseNotification(
      { number: 12, status: "cotizacion", assignee_id: null },
      { number: 12, status: "cotizacion", assignee_id: "u1" },
      "u1",
      DEFAULT_NOTIFICATION_PREFS,
    );
    expect(a3?.kind).toBe("assigned");

    // No duplica si el estado no cambió
    expect(
      classifyCaseNotification(
        { number: 7, status: "requiere_atencion" },
        { number: 7, status: "requiere_atencion" },
        "u1",
        DEFAULT_NOTIFICATION_PREFS,
      ),
    ).toBeNull();
  });
});
