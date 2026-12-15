"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Bell, BellOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DEFAULT_NOTIFICATION_PREFS,
  NOTIFICATION_PREFS_KEY,
  classifyCaseNotification,
  parseNotificationPrefs,
  type CaseSnapshot,
  type NotificationPrefs,
} from "@/lib/notifications";
import { useRealtime } from "@/lib/supabase/use-realtime";

const PREFS_EVENT = "teo:notif-prefs";

function subscribePrefs(cb: () => void) {
  window.addEventListener(PREFS_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(PREFS_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

function getPrefsSnapshot(): string | null {
  try {
    return window.localStorage.getItem(NOTIFICATION_PREFS_KEY);
  } catch {
    return null;
  }
}

function getServerSnapshot(): string | null {
  return null;
}

export function RealtimeNotifications({
  orgId,
  slug,
  userId,
}: {
  orgId: string;
  slug: string;
  userId: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const raw = useSyncExternalStore(subscribePrefs, getPrefsSnapshot, getServerSnapshot);
  const prefs = parseNotificationPrefs(raw);

  function savePrefs(next: NotificationPrefs) {
    try {
      window.localStorage.setItem(NOTIFICATION_PREFS_KEY, JSON.stringify(next));
    } catch {
      // Modo privado sin storage
    }
    window.dispatchEvent(new Event(PREFS_EVENT));
  }

  async function toggleBrowserPush() {
    if (prefs.browserPush) {
      savePrefs({ ...prefs, browserPush: false });
      return;
    }
    if (typeof window === "undefined" || !("Notification" in window)) {
      toast.error("Tu navegador no soporta notificaciones de escritorio.");
      return;
    }
    const perm = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    if (perm !== "granted") {
      toast.error("Permiso de notificaciones denegado en el navegador.");
      return;
    }
    savePrefs({ ...prefs, browserPush: true });
    toast.success("Notificaciones del navegador activadas.");
  }

  useRealtime(`alerts:${orgId}`, [{ table: "cases", filter: `org_id=eq.${orgId}` }], (_table, payload) => {
    const prev = (payload.old ?? null) as CaseSnapshot | null;
    const next = (payload.new ?? null) as CaseSnapshot | null;
    const alert = classifyCaseNotification(prev, next, userId, prefs);
    if (!alert) return;

    const href = `/app/${slug}/casos/${alert.caseNumber}`;
    toast(alert.title, {
      description: alert.description,
      action: { label: "Ver caso", onClick: () => router.push(href) },
    });

    if (prefs.browserPush && typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
      const n = new Notification(alert.title, { body: alert.description, icon: "/brand/icon-192.png" });
      n.onclick = () => {
        window.focus();
        router.push(href);
      };
    }

    router.refresh();
  });

  const anyEnabled = prefs.attention || prefs.paymentReceipt || prefs.assignedToMe;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-2 focus-visible:outline-sidebar-ring"
      >
        {anyEnabled ? <Bell className="size-4 shrink-0" aria-hidden /> : <BellOff className="size-4 shrink-0" aria-hidden />}
        <span>Notificaciones</span>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Preferencias de notificaciones</DialogTitle>
            <DialogDescription>
              Elige qué alertas en tiempo real quieres recibir en este dispositivo mientras operas tu panel.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 text-sm">
            {[
              { key: "attention" as const, label: "Caso requiere atención", desc: "Cuando Teo escala una conversación a humano." },
              { key: "paymentReceipt" as const, label: "Comprobante recibido", desc: "Cuando un cliente sube un comprobante por confirmar." },
              { key: "assignedToMe" as const, label: "Caso asignado a mí", desc: "Cuando alguien del equipo te asigna un caso." },
            ].map((item) => (
              <label key={item.key} className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-border p-3">
                <div>
                  <p className="font-medium">{item.label}</p>
                  <p className="text-xs text-muted-foreground">{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={prefs[item.key]}
                  onChange={(e) => savePrefs({ ...prefs, [item.key]: e.target.checked })}
                  className="mt-1 size-4 accent-[var(--cta)]"
                />
              </label>
            ))}

            <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/40 p-3">
              <div>
                <p className="font-medium">Notificaciones del navegador</p>
                <p className="text-xs text-muted-foreground">Te avisa aunque tengas otra pestaña abierta.</p>
              </div>
              <Button type="button" variant={prefs.browserPush ? "outline" : "cta"} size="sm" onClick={toggleBrowserPush}>
                {prefs.browserPush ? "Desactivar" : "Activar"}
              </Button>
            </div>

            <div className="flex justify-end pt-1">
              <Button type="button" variant="ghost" size="sm" onClick={() => savePrefs(DEFAULT_NOTIFICATION_PREFS)}>
                Restaurar por defecto
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
