"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Script from "next/script";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  CONSENT_CHANGE_EVENT,
  CONSENT_OPEN_EVENT,
  CONSENT_STORAGE_KEY,
  isAnalyticsAllowed,
  parseConsent,
  serializeConsent,
  type ConsentChoice,
} from "@/lib/consent";

const PLAUSIBLE_DOMAIN = process.env.NEXT_PUBLIC_ANALYTICS_DOMAIN?.trim() || null;
const PLAUSIBLE_SRC = process.env.NEXT_PUBLIC_ANALYTICS_SRC?.trim() || "https://plausible.io/js/script.js";

function subscribeConsent(callback: () => void) {
  window.addEventListener(CONSENT_CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(CONSENT_CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getClientConsentSnapshot(): string | null {
  try {
    return window.localStorage.getItem(CONSENT_STORAGE_KEY);
  } catch {
    return null;
  }
}

function getServerConsentSnapshot(): string | null {
  return "__ssr__";
}

export function CookieBanner() {
  const raw = useSyncExternalStore(subscribeConsent, getClientConsentSnapshot, getServerConsentSnapshot);
  const [forceOpen, setForceOpen] = useState(false);
  const [memoryChoice, setMemoryChoice] = useState<ConsentChoice | null>(null);

  useEffect(() => {
    const onOpen = () => setForceOpen(true);
    window.addEventListener(CONSENT_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, onOpen);
  }, []);

  if (raw === "__ssr__") return null;

  const stored = parseConsent(raw);
  const effectiveChoice = stored?.choice ?? memoryChoice;
  const allowAnalytics = isAnalyticsAllowed(effectiveChoice ? { choice: effectiveChoice, updatedAt: stored?.updatedAt ?? "" } : null);
  const showBanner = forceOpen || effectiveChoice === null;

  function save(choice: ConsentChoice) {
    const serialized = serializeConsent(choice);
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, serialized);
    } catch {
      // Modo privado estricto: aplicamos en memoria para esta visita.
    }
    setMemoryChoice(choice);
    setForceOpen(false);
    window.dispatchEvent(new Event(CONSENT_CHANGE_EVENT));
  }

  return (
    <>
      {allowAnalytics && PLAUSIBLE_DOMAIN && (
        <Script
          src={PLAUSIBLE_SRC}
          data-domain={PLAUSIBLE_DOMAIN}
          strategy="afterInteractive"
        />
      )}

      {showBanner && (
        <div
          role="region"
          aria-label="Preferencias de privacidad"
          className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card/95 p-4 shadow-xl backdrop-blur sm:bottom-4 sm:left-4 sm:right-auto sm:max-w-lg sm:rounded-2xl sm:border"
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground">
              <ShieldCheck className="size-4" aria-hidden />
            </span>
            <div className="space-y-3 text-sm">
              <div className="space-y-1">
                <p className="font-semibold text-foreground">Tu privacidad primero</p>
                <p className="text-muted-foreground">
                  Usamos cookies esenciales para iniciar sesión. Con tu permiso activamos analítica agregada y sin
                  rastreadores publicitarios para mejorar Teo.{" "}
                  <Link href="/privacidad" className="font-medium text-foreground underline underline-offset-4 hover:opacity-80">
                    Ver política de privacidad
                  </Link>
                  .
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="cta" size="sm" className="cursor-pointer" onClick={() => save("accepted")}>
                  Aceptar analítica
                </Button>
                <Button type="button" variant="outline" size="sm" className="cursor-pointer" onClick={() => save("rejected")}>
                  Solo esenciales
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function PrivacyPreferencesButton({ className }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(CONSENT_OPEN_EVENT))}
      className={className ?? "cursor-pointer text-sm text-muted-foreground transition-colors hover:text-foreground"}
    >
      Preferencias de privacidad
    </button>
  );
}
